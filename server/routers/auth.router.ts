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
import { getDb } from '../db';
import { users, devices, loginHistory, sessions } from '../../drizzle/schema';
import { eq, and } from 'drizzle-orm';
import { AUTH_ERRORS, AUTH_CONSTANTS } from '../../shared/types';
import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import { RATE_LIMITS, checkRateLimit } from '../_core/security';

// ============================================================================
// RATE LIMITING MIDDLEWARE
// ============================================================================

// Simple in-memory rate limit tracking (in production, use Redis)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function trackRateLimit(key: string, limit: { windowMs: number; maxRequests: number }): void {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  
  if (!entry || now > entry.resetTime) {
    // New window
    rateLimitMap.set(key, { count: 1, resetTime: now + limit.windowMs });
  } else {
    // Existing window
    entry.count++;
    if (entry.count > limit.maxRequests) {
      throw new TRPCError({
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests. Please try again later.',
      });
    }
  }
}

// ============================================================================
// AUTHENTICATION ROUTER
// ============================================================================

export const authRouter = router({
  // ========================================================================
  // REGISTRATION
  // ========================================================================

  register: publicProcedure
    .input(registerSchema)
    .mutation(async ({ input }) => {
      try {
        // SECURITY: Apply rate limiting to prevent brute force registration attacks
        trackRateLimit(`register_${input.email || input.phone}`, RATE_LIMITS.AUTH);
        
        // Check if user already exists
        let existingUser = null;
        if (input.email) {
          existingUser = await findUserByEmail(input.email);
        } else if (input.phone) {
          existingUser = await findUserByPhone(input.phone);
        }

        if (existingUser) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: AUTH_ERRORS.USER_ALREADY_EXISTS.message,
          });
        }

        // Hash password
        const { hash, salt } = await hashPassword(input.password);

        // Create user
        const userId = crypto.randomUUID();
        const db = await getDb();
        if (!db) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Database connection failed',
          });
        }

        await db.insert(users).values({
          id: userId,
          email: input.email || null,
          phone: input.phone || null,
          username: input.username,
          displayName: input.displayName || null,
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
          await createOTP(userId, input.email, null, 'email_verification');
        } else if (input.phone) {
          await createOTP(userId, null, input.phone, 'phone_verification');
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
        // SECURITY: Apply rate limiting to prevent brute force login attacks
        trackRateLimit(`login_${input.email || input.phone}`, RATE_LIMITS.AUTH);
        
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
          (user as any).passwordHash || '',
        );

        if (!passwordValid) {
          await recordFailedLoginAttempt(input.email || input.phone || '');
          await recordLoginAttempt(
            user.id,
            null,
            'failed',
            input.email ? 'email' : 'phone',
            (ctx as any).ipAddress,
            (ctx as any).userAgent,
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
          (ctx as any).deviceId || crypto.randomUUID(),
          (ctx as any).deviceName || 'Unknown Device',
          (ctx as any).deviceType || 'web',
          (ctx as any).browser,
          (ctx as any).os,
          (ctx as any).ipAddress,
        );

        // Create session
        const { accessToken, refreshToken, sessionId } = await createSession(
          user.id,
          deviceId,
          (ctx as any).ipAddress,
          (ctx as any).userAgent,
        );

        // Record successful login
        const db = await getDb();
        if (db) {
          await db
            .update(users)
            .set({
              lastLoginAt: new Date(),
              lastActivityAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(users.id, user.id));
        }

        await recordLoginAttempt(
          user.id,
          deviceId,
          'success',
          input.email ? 'email' : 'phone',
          (ctx as any).ipAddress,
          (ctx as any).userAgent,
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
  // OTP
  // ========================================================================

  sendOTP: publicProcedure
    .input(otpSendSchema)
    .mutation(async ({ input }) => {
      try {
        const { email, phone, type } = input;

        if (!email && !phone) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Email or phone is required',
          });
        }

        await createOTP(null, email || null, phone || null, type);

        return {
          success: true,
          message: 'OTP sent successfully',
          expiresIn: AUTH_CONSTANTS.OTP_EXPIRY,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send OTP',
        });
      }
    }),

  verifyOTP: publicProcedure
    .input(otpVerifySchema)
    .mutation(async ({ input }) => {
      try {
        const verified = await verifyOTP(
          input.email ?? null,
          input.phone ?? null,
          input.code,
          input.type,
        );

        if (!verified) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: AUTH_ERRORS.INVALID_OTP.message,
          });
        }

        // Mark email/phone as verified
        if (input.email) {
          const user = await findUserByEmail(input.email);
          if (user) {
            const db = await getDb();
            if (db) {
              await db
                .update(users)
                .set({
                  isEmailVerified: true,
                  updatedAt: new Date(),
                })
                .where(eq(users.id, user.id));
            }
          }
        } else if (input.phone) {
          const user = await findUserByPhone(input.phone);
          if (user) {
            const db = await getDb();
            if (db) {
              await db
                .update(users)
                .set({
                  isPhoneVerified: true,
                  updatedAt: new Date(),
                })
                .where(eq(users.id, user.id));
            }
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
  // PASSWORD MANAGEMENT
  // ========================================================================

  requestPasswordReset: publicProcedure
    .input(passwordResetSchema)
    .mutation(async ({ input }) => {
      try {
        const user = await findUserByEmail(input.email);

        if (!user) {
          // Don't reveal if email exists
          return {
            success: true,
            message: 'If email exists, password reset link will be sent',
          };
        }

        const token = await createPasswordResetToken(user.id);

        // TODO: Send email with reset link
        // const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
        // await sendEmail(user.email, 'Password Reset', resetLink);

        return {
          success: true,
          message: 'Password reset link sent to email',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Password reset request failed',
        });
      }
    }),

  resetPassword: publicProcedure
    .input(passwordResetConfirmSchema)
    .mutation(async ({ input }) => {
      try {
        const userId = await verifyPasswordResetToken(input.token);

        if (!userId) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: AUTH_ERRORS.INVALID_TOKEN.message,
          });
        }

        const { hash, salt } = await hashPassword(input.newPassword);

        const db = await getDb();
        if (!db) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Database connection failed',
          });
        }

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
          (user as any).passwordHash || '',
        );

        if (!passwordValid) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Current password is incorrect',
          });
        }

        const { hash, salt } = await hashPassword(input.newPassword);

        const db = await getDb();
        if (!db) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Database connection failed',
          });
        }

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
        const dbConn = await getDb();
        if (!dbConn) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Database connection failed',
          });
        }

        const allSessions = await dbConn
          .select()
          .from(sessions)
          .where(eq(sessions.userId, ctx.user.id));

        for (const session of allSessions) {
          if (session.id !== (ctx as any).sessionId) {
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
          message: 'Password change failed',
        });
      }
    }),

  // ========================================================================
  // TOKEN MANAGEMENT
  // ========================================================================

  refreshToken: publicProcedure
    .input(refreshTokenSchema)
    .mutation(async ({ input }) => {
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
          message: 'Token refresh failed',
        });
      }
    }),

  // ========================================================================
  // SESSION MANAGEMENT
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
        message: 'Failed to fetch user',
      });
    }
  }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      if ((ctx as any).sessionId) {
        await invalidateSession((ctx as any).sessionId);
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

  logoutAllDevices: protectedProcedure.mutation(async ({ ctx }) => {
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
          (ctx as any).deviceId || crypto.randomUUID(),
          (ctx as any).deviceName || 'Unknown Device',
          (ctx as any).deviceType || 'web',
          (ctx as any).browser,
          (ctx as any).os,
          (ctx as any).ipAddress,
        );

        const { accessToken, refreshToken, sessionId } = await createSession(
          user.id,
          deviceId,
          (ctx as any).ipAddress,
          (ctx as any).userAgent,
        );

        const db = await getDb();
        if (db) {
          await db
            .update(users)
            .set({
              lastLoginAt: new Date(),
              lastActivityAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(users.id, user.id));
        }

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
          (ctx as any).deviceId || crypto.randomUUID(),
          (ctx as any).deviceName || 'Unknown Device',
          (ctx as any).deviceType || 'web',
          (ctx as any).browser,
          (ctx as any).os,
          (ctx as any).ipAddress,
        );

        const { accessToken, refreshToken, sessionId } = await createSession(
          user.id,
          deviceId,
          (ctx as any).ipAddress,
          (ctx as any).userAgent,
        );

        const db = await getDb();
        if (db) {
          await db
            .update(users)
            .set({
              lastLoginAt: new Date(),
              lastActivityAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(users.id, user.id));
        }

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
  // DEVICE MANAGEMENT
  // ========================================================================

  getDevices: protectedProcedure.query(async ({ ctx }) => {
    try {
      const dbConn = await getDb();
      if (!dbConn) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database connection failed',
        });
      }

      const userDevices = await dbConn
        .select()
        .from(devices)
        .where(eq(devices.userId, ctx.user.id));

      return userDevices;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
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
        const dbConn = await getDb();
        if (!dbConn) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Database connection failed',
          });
        }

        const [device] = await dbConn
          .select()
          .from(devices)
          .where(
            and(
              eq(devices.id, input.deviceId),
              eq(devices.userId, ctx.user.id),
            ),
          )
          .limit(1);

        if (!device) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Device not found',
          });
        }

        await dbConn
          .update(devices)
          .set({ isActive: false, updatedAt: new Date() })
          .where(eq(devices.id, input.deviceId));

        // Invalidate sessions for this device
        const deviceSessions = await dbConn
          .select()
          .from(sessions)
          .where(eq(sessions.deviceId, input.deviceId));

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
      const dbConn = await getDb();
      if (!dbConn) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database connection failed',
        });
      }

      const history = await dbConn
        .select()
        .from(loginHistory)
        .where(eq(loginHistory.userId, ctx.user.id));

      return history;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch login history',
      });
    }
  }),

  // ========================================================================
  // PROFILE MANAGEMENT
  // ========================================================================

  updateProfile: protectedProcedure
    .input(updateProfileSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Database connection failed',
          });
        }

        await db
          .update(users)
          .set({
            displayName: input.displayName,
            avatar: input.avatar,
            language: input.language,
            timezone: input.timezone,
            updatedAt: new Date(),
          })
          .where(eq(users.id, ctx.user.id));

        const updated = await findUserById(ctx.user.id);
        return updated;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update profile',
        });
      }
    }),

  // ========================================================================
  // 2FA
  // ========================================================================

  enable2FA: protectedProcedure
    .input(enable2FASchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // TODO: Implement 2FA setup
        return {
          success: true,
          message: '2FA setup initiated',
          secret: 'mock-secret',
          qrCode: 'mock-qr-code',
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to enable 2FA',
        });
      }
    }),

  verify2FA: protectedProcedure
    .input(verify2FASchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // TODO: Implement 2FA verification
        return {
          success: true,
          message: '2FA enabled successfully',
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to verify 2FA',
        });
      }
    }),

  disable2FA: protectedProcedure
    .input(disable2FASchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // TODO: Implement 2FA disable
        return {
          success: true,
          message: '2FA disabled successfully',
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to disable 2FA',
        });
      }
    }),
});
