import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import crypto from 'crypto';
import {
  registerSchema,
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
  passwordResetSchema,
  passwordResetConfirmSchema,
  changePasswordSchema,
  refreshTokenSchema,
  googleOAuthSchema,
  facebookOAuthSchema,
  updateProfileSchema,
  enable2FASchema,
  verify2FASchema,
  disable2FASchema,
} from '../../shared/validation';
import {
  hashPassword,
  verifyPassword,
  createOTP,
  verifyOTP,
  createSession,
  refreshAccessToken,
  invalidateSession,
  invalidateAllSessions,
  recordLoginAttempt,
  resetLoginAttempts,
  isLoginBlocked,
  createPasswordResetToken,
  verifyPasswordResetToken,
  markPasswordResetTokenAsUsed,
  findUserByEmail,
  findUserByPhone,
  findUserById,
  findOrCreateOAuthUser,
  recordFailedLoginAttempt,
  createOrUpdateDevice,
} from '../auth.service';
import { db } from '../db';
import { users, devices, loginHistory, sessions } from '../../drizzle/schema';
import { eq, and } from 'drizzle-orm';
import { AUTH_ERRORS, AUTH_CONSTANTS } from '../../shared/types';

// ============================================================================
// AUTHENTICATION ROUTER
// ============================================================================

export const authRouter = router({
  // ========================================================================
  // REGISTRATION
  // ========================================================================

  register: publicProcedure
    .input(registerSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // Check if user already exists
        if (input.email) {
          const existingEmail = await findUserByEmail(input.email);
          if (existingEmail) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: AUTH_ERRORS.EMAIL_ALREADY_REGISTERED.message,
            });
          }
        }

        if (input.phone) {
          const existingPhone = await findUserByPhone(input.phone);
          if (existingPhone) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: AUTH_ERRORS.PHONE_ALREADY_REGISTERED.message,
            });
          }
        }

        // Hash password
        const { hash, salt } = await hashPassword(input.password);

        // Create user
        const userId = crypto.randomUUID();
        await db.insert(users).values({
          id: userId,
          email: input.email,
          phone: input.phone,
          username: input.username,
          displayName: input.displayName,
          passwordHash: hash,
          passwordSalt: salt,
          isEmailVerified: false,
          isPhoneVerified: false,
          isActive: true,
          isBanned: false,
          role: 'user',
          isVerified: false,
          twoFactorEnabled: false,
          language: input.language,
          timezone: input.timezone,
          notificationsEnabled: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Send OTP for verification
        if (input.email) {
          const otp = await createOTP(userId, input.email, null, 'email_verification');
          // TODO: Send OTP via email
          console.log(`Email OTP for ${input.email}: ${otp}`);
        }

        if (input.phone) {
          const otp = await createOTP(userId, null, input.phone, 'phone_verification');
          // TODO: Send OTP via SMS
          console.log(`Phone OTP for ${input.phone}: ${otp}`);
        }

        return {
          success: true,
          message: 'Registration successful. Please verify your email/phone.',
          userId,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Registration failed',
        });
      }
    }),

  // ========================================================================
  // LOGIN
  // ========================================================================

  login: publicProcedure
    .input(loginSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // Find user
        let user = null;
        if (input.email) {
          user = await findUserByEmail(input.email);
        } else if (input.phone) {
          user = await findUserByPhone(input.phone);
        }

        if (!user) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: AUTH_ERRORS.INVALID_CREDENTIALS.message,
          });
        }

        // Check if account is active
        if (!user.isActive) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: AUTH_ERRORS.ACCOUNT_DISABLED.message,
          });
        }

        if (user.isBanned) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: AUTH_ERRORS.ACCOUNT_BANNED.message,
          });
        }

        // Check if login is blocked
        if (await isLoginBlocked(user.id)) {
          throw new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Too many failed login attempts. Please try again later.',
          });
        }

        // Verify password
        const passwordValid = await verifyPassword(
          input.password,
          user.passwordHash || '',
        );

        if (!passwordValid) {
          await recordFailedLoginAttempt(input.email || input.phone || '');
          await recordLoginAttempt(
            user.id,
            null,
            'failed',
            input.email ? 'email' : 'phone',
            ctx.ipAddress,
            ctx.userAgent,
            'Invalid password',
          );

          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: AUTH_ERRORS.INVALID_CREDENTIALS.message,
          });
        }

        // Reset login attempts
        await resetLoginAttempts(user.id);

        // Create device
        const deviceId = await createOrUpdateDevice(
          user.id,
          ctx.deviceId || crypto.randomUUID(),
          ctx.deviceName || 'Unknown Device',
          ctx.deviceType || 'web',
          ctx.browser,
          ctx.os,
          ctx.ipAddress,
        );

        // Create session
        const { accessToken, refreshToken, sessionId } = await createSession(
          user.id,
          deviceId,
          ctx.ipAddress,
          ctx.userAgent,
        );

        // Record successful login
        await resetLoginAttempts(user.id);
        await db
          .update(users)
          .set({
            lastLoginAt: new Date(),
            lastActivityAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(users.id, user.id));

        await recordLoginAttempt(
          user.id,
          deviceId,
          'success',
          input.email ? 'email' : 'phone',
          ctx.ipAddress,
          ctx.userAgent,
        );

        return {
          user,
          accessToken,
          refreshToken,
          expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Login failed',
        });
      }
    }),

  // ========================================================================
  // OTP VERIFICATION
  // ========================================================================

  sendOTP: publicProcedure
    .input(otpSendSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // Find user if exists
        let userId = null;
        if (input.email) {
          const user = await findUserByEmail(input.email);
          userId = user?.id;
        } else if (input.phone) {
          const user = await findUserByPhone(input.phone);
          userId = user?.id;
        }

        // Create OTP
        const otp = await createOTP(
          userId,
          input.email,
          input.phone,
          input.type,
        );

        // TODO: Send OTP via email/SMS
        console.log(`OTP for ${input.email || input.phone}: ${otp}`);

        return {
          success: true,
          message: 'OTP sent successfully',
          expiresIn: AUTH_CONSTANTS.OTP_EXPIRY,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send OTP',
        });
      }
    }),

  verifyOTP: publicProcedure
    .input(otpVerifySchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const verified = await verifyOTP(
          input.email,
          input.phone,
          input.code,
          input.type,
        );

        if (!verified) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: AUTH_ERRORS.INVALID_OTP.message,
          });
        }

        // Update user verification status
        if (input.type === 'email_verification' && input.email) {
          const user = await findUserByEmail(input.email);
          if (user) {
            await db
              .update(users)
              .set({
                isEmailVerified: true,
                updatedAt: new Date(),
              })
              .where(eq(users.id, user.id));
          }
        }

        if (input.type === 'phone_verification' && input.phone) {
          const user = await findUserByPhone(input.phone);
          if (user) {
            await db
              .update(users)
              .set({
                isPhoneVerified: true,
                updatedAt: new Date(),
              })
              .where(eq(users.id, user.id));
          }
        }

        return {
          success: true,
          message: 'OTP verified successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'OTP verification failed',
        });
      }
    }),

  // ========================================================================
  // PASSWORD RESET
  // ========================================================================

  requestPasswordReset: publicProcedure
    .input(passwordResetSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const user = await findUserByEmail(input.email);

        if (!user) {
          // Don't reveal if email exists
          return {
            success: true,
            message: 'If email exists, password reset link has been sent',
          };
        }

        const token = await createPasswordResetToken(user.id);

        // TODO: Send reset link via email
        console.log(`Password reset token for ${input.email}: ${token}`);

        return {
          success: true,
          message: 'Password reset link sent to email',
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to request password reset',
        });
      }
    }),

  resetPassword: publicProcedure
    .input(passwordResetConfirmSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const userId = await verifyPasswordResetToken(input.token);

        if (!userId) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: AUTH_ERRORS.INVALID_TOKEN.message,
          });
        }

        const { hash, salt } = await hashPassword(input.newPassword);

        await db
          .update(users)
          .set({
            passwordHash: hash,
            passwordSalt: salt,
            passwordChangedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));

        await markPasswordResetTokenAsUsed(input.token);

        // Invalidate all sessions
        await invalidateAllSessions(userId);

        return {
          success: true,
          message: 'Password reset successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Password reset failed',
        });
      }
    }),

  // ========================================================================
  // TOKEN MANAGEMENT
  // ========================================================================

  refreshToken: publicProcedure
    .input(refreshTokenSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const { accessToken, refreshToken } = await refreshAccessToken(
          input.refreshToken,
        );

        return {
          accessToken,
          refreshToken,
          expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: AUTH_ERRORS.INVALID_TOKEN.message,
        });
      }
    }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      if (ctx.sessionId) {
        await invalidateSession(ctx.sessionId);
      }

      return {
        success: true,
        message: 'Logged out successfully',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Logout failed',
      });
    }
  }),

  logoutAll: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      await invalidateAllSessions(ctx.user.id);

      return {
        success: true,
        message: 'Logged out from all devices',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Logout failed',
      });
    }
  }),

  // ========================================================================
  // OAUTH
  // ========================================================================

  googleOAuth: publicProcedure
    .input(googleOAuthSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // TODO: Verify Google token and get profile
        // For now, using mock profile
        const profile = {
          provider: 'google' as const,
          providerId: 'google_' + crypto.randomUUID(),
          email: 'user@example.com',
          displayName: 'User Name',
          avatar: 'https://example.com/avatar.jpg',
        };

        const { user, isNew } = await findOrCreateOAuthUser(profile);

        const deviceId = await createOrUpdateDevice(
          user.id,
          ctx.deviceId || crypto.randomUUID(),
          ctx.deviceName || 'Unknown Device',
          ctx.deviceType || 'web',
          ctx.browser,
          ctx.os,
          ctx.ipAddress,
        );

        const { accessToken, refreshToken, sessionId } = await createSession(
          user.id,
          deviceId,
          ctx.ipAddress,
          ctx.userAgent,
        );

        await db
          .update(users)
          .set({
            lastLoginAt: new Date(),
            lastActivityAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(users.id, user.id));

        return {
          user,
          accessToken,
          refreshToken,
          expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
          isNew,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Google OAuth failed',
        });
      }
    }),

  facebookOAuth: publicProcedure
    .input(facebookOAuthSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // TODO: Verify Facebook token and get profile
        // For now, using mock profile
        const profile = {
          provider: 'facebook' as const,
          providerId: input.userId,
          email: 'user@example.com',
          displayName: 'User Name',
          avatar: 'https://example.com/avatar.jpg',
        };

        const { user, isNew } = await findOrCreateOAuthUser(profile);

        const deviceId = await createOrUpdateDevice(
          user.id,
          ctx.deviceId || crypto.randomUUID(),
          ctx.deviceName || 'Unknown Device',
          ctx.deviceType || 'web',
          ctx.browser,
          ctx.os,
          ctx.ipAddress,
        );

        const { accessToken, refreshToken, sessionId } = await createSession(
          user.id,
          deviceId,
          ctx.ipAddress,
          ctx.userAgent,
        );

        await db
          .update(users)
          .set({
            lastLoginAt: new Date(),
            lastActivityAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(users.id, user.id));

        return {
          user,
          accessToken,
          refreshToken,
          expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
          isNew,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Facebook OAuth failed',
        });
      }
    }),

  // ========================================================================
  // PROFILE MANAGEMENT
  // ========================================================================

  me: protectedProcedure.query(async ({ ctx }) => {
    try {
      const user = await findUserById(ctx.user.id);
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: AUTH_ERRORS.USER_NOT_FOUND.message,
        });
      }
      return user;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch user profile',
      });
    }
  }),

  updateProfile: protectedProcedure
    .input(updateProfileSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        await db
          .update(users)
          .set({
            displayName: input.displayName,
            avatar: input.avatar,
            bio: input.bio,
            language: input.language,
            timezone: input.timezone,
            notificationsEnabled: input.notificationsEnabled,
            updatedAt: new Date(),
          })
          .where(eq(users.id, ctx.user.id));

        const user = await findUserById(ctx.user.id);
        return user;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update profile',
        });
      }
    }),

  changePassword: protectedProcedure
    .input(changePasswordSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const user = await findUserById(ctx.user.id);
        if (!user) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: AUTH_ERRORS.USER_NOT_FOUND.message,
          });
        }

        const passwordValid = await verifyPassword(
          input.currentPassword,
          user.passwordHash || '',
        );

        if (!passwordValid) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Current password is incorrect',
          });
        }

        const { hash, salt } = await hashPassword(input.newPassword);

        await db
          .update(users)
          .set({
            passwordHash: hash,
            passwordSalt: salt,
            passwordChangedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(users.id, ctx.user.id));

        // Invalidate all sessions except current
        const allSessions = await db.query.sessions.findMany({
          where: eq(sessions.userId, ctx.user.id),
        });

        for (const session of allSessions) {
          if (session.id !== ctx.sessionId) {
            await invalidateSession(session.id);
          }
        }

        return {
          success: true,
          message: 'Password changed successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to change password',
        });
      }
    }),

  // ========================================================================
  // DEVICE MANAGEMENT
  // ========================================================================

  getDevices: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userDevices = await db.query.devices.findMany({
        where: eq(devices.userId, ctx.user.id),
      });
      return userDevices;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch devices',
      });
    }
  }),

  removeDevice: protectedProcedure
    .input(z.object({ deviceId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        const device = await db.query.devices.findFirst({
          where: and(
            eq(devices.id, input.deviceId),
            eq(devices.userId, ctx.user.id),
          ),
        });

        if (!device) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Device not found',
          });
        }

        await db
          .update(devices)
          .set({ isActive: false, updatedAt: new Date() })
          .where(eq(devices.id, input.deviceId));

        // Invalidate sessions for this device
        const deviceSessions = await db.query.sessions.findMany({
          where: eq(sessions.deviceId, input.deviceId),
        });

        for (const session of deviceSessions) {
          await invalidateSession(session.id);
        }

        return {
          success: true,
          message: 'Device removed successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to remove device',
        });
      }
    }),

  // ========================================================================
  // LOGIN HISTORY
  // ========================================================================

  getLoginHistory: protectedProcedure.query(async ({ ctx }) => {
    try {
      const history = await db.query.loginHistory.findMany({
        where: eq(loginHistory.userId, ctx.user.id),
      });
      return history;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch login history',
      });
    }
  }),
});
