import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { hash, verify } from 'argon2';
import { db } from './db';
import {
  users,
  otps,
  sessions,
  devices,
  loginHistory,
  passwordResetTokens,
  authProviders,
} from '../drizzle/schema';
import { eq, and, gt, lt, desc } from 'drizzle-orm';
import {
  User,
  JWTPayload,
  RefreshTokenPayload,
  AuthResponse,
  AUTH_CONSTANTS,
  OAuthProfile,
} from '../shared/types';

// ============================================================================
// PASSWORD HASHING
// ============================================================================

export async function hashPassword(password: string): Promise<{
  hash: string;
  salt: string;
}> {
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = await hash(password, {
    type: 2, // Argon2id
    memoryCost: 2 ** 16, // 64MB
    timeCost: 3,
    parallelism: 1,
  });
  return { hash: passwordHash, salt };
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  try {
    return await verify(hash, password);
  } catch {
    return false;
  }
}

// ============================================================================
// JWT TOKEN GENERATION
// ============================================================================

export function generateAccessToken(
  userId: string,
  sessionId: string,
  deviceId: string,
  user: User,
): string {
  const payload: JWTPayload = {
    sub: userId,
    email: user.email,
    phone: user.phone,
    username: user.username,
    role: user.role,
    sessionId,
    deviceId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
  };

  return jwt.sign(payload, process.env.JWT_SECRET || 'your-secret-key', {
    algorithm: 'HS256',
  });
}

export function generateRefreshToken(
  userId: string,
  sessionId: string,
  deviceId: string,
): string {
  const payload: RefreshTokenPayload = {
    sub: userId,
    sessionId,
    deviceId,
    iat: Math.floor(Date.now() / 1000),
    exp:
      Math.floor(Date.now() / 1000) + AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY,
  };

  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET || 'your-refresh-secret', {
    algorithm: 'HS256',
  });
}

export function verifyAccessToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', {
      algorithms: ['HS256'],
    }) as JWTPayload;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload | null {
  try {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'your-refresh-secret', {
      algorithms: ['HS256'],
    }) as RefreshTokenPayload;
  } catch {
    return null;
  }
}

// ============================================================================
// OTP GENERATION AND VERIFICATION
// ============================================================================

export function generateOTP(length: number = 6): string {
  return Math.floor(Math.random() * Math.pow(10, length))
    .toString()
    .padStart(length, '0');
}

export async function createOTP(
  userId: string | null,
  email: string | null,
  phone: string | null,
  type: string,
): Promise<string> {
  const code = generateOTP();
  const expiresAt = new Date(Date.now() + AUTH_CONSTANTS.OTP_EXPIRY * 1000);

  await db.insert(otps).values({
    id: crypto.randomUUID(),
    userId,
    email,
    phone,
    code,
    type,
    expiresAt,
    isVerified: false,
    attempts: 0,
    maxAttempts: AUTH_CONSTANTS.OTP_MAX_ATTEMPTS,
    createdAt: new Date(),
  });

  return code;
}

export async function verifyOTP(
  email: string | null,
  phone: string | null,
  code: string,
  type: string,
): Promise<boolean> {
  const otp = await db.query.otps.findFirst({
    where: and(
      email ? eq(otps.email, email) : undefined,
      phone ? eq(otps.phone, phone) : undefined,
      eq(otps.type, type),
      eq(otps.isVerified, false),
      gt(otps.expiresAt, new Date()),
    ),
  });

  if (!otp) return false;

  if (otp.attempts >= otp.maxAttempts) return false;

  if (otp.code !== code) {
    await db
      .update(otps)
      .set({ attempts: otp.attempts + 1 })
      .where(eq(otps.id, otp.id));
    return false;
  }

  await db
    .update(otps)
    .set({ isVerified: true, verifiedAt: new Date() })
    .where(eq(otps.id, otp.id));

  return true;
}

// ============================================================================
// SESSION MANAGEMENT
// ============================================================================

export async function createSession(
  userId: string,
  deviceId: string,
  ipAddress: string | null,
  userAgent: string | null,
): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user) throw new Error('User not found');

  const sessionId = crypto.randomUUID();
  const accessToken = generateAccessToken(userId, sessionId, deviceId, user as User);
  const refreshToken = generateRefreshToken(userId, sessionId, deviceId);

  const accessTokenExpiresAt = new Date(
    Date.now() + AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY * 1000,
  );
  const refreshTokenExpiresAt = new Date(
    Date.now() + AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY * 1000,
  );

  await db.insert(sessions).values({
    id: sessionId,
    userId,
    deviceId,
    accessToken,
    refreshToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
    ipAddress,
    userAgent,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastActivityAt: new Date(),
    expiresAt: refreshTokenExpiresAt,
  });

  // Enforce max sessions per user
  const userSessions = await db.query.sessions.findMany({
    where: and(eq(sessions.userId, userId), eq(sessions.isActive, true)),
    orderBy: desc(sessions.createdAt),
  });

  if (userSessions.length > AUTH_CONSTANTS.MAX_SESSIONS_PER_USER) {
    const sessionsToDelete = userSessions.slice(
      AUTH_CONSTANTS.MAX_SESSIONS_PER_USER,
    );
    for (const session of sessionsToDelete) {
      await db
        .update(sessions)
        .set({ isActive: false })
        .where(eq(sessions.id, session.id));
    }
  }

  return { accessToken, refreshToken, sessionId };
}

export async function refreshAccessToken(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  const payload = verifyRefreshToken(refreshToken);
  if (!payload) throw new Error('Invalid refresh token');

  const session = await db.query.sessions.findFirst({
    where: eq(sessions.id, payload.sessionId),
  });

  if (!session || !session.isActive) throw new Error('Session not found or inactive');

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.sub),
  });

  if (!user) throw new Error('User not found');

  const newAccessToken = generateAccessToken(
    payload.sub,
    payload.sessionId,
    payload.deviceId,
    user as User,
  );
  const newRefreshToken = generateRefreshToken(
    payload.sub,
    payload.sessionId,
    payload.deviceId,
  );

  const accessTokenExpiresAt = new Date(
    Date.now() + AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY * 1000,
  );
  const refreshTokenExpiresAt = new Date(
    Date.now() + AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY * 1000,
  );

  await db
    .update(sessions)
    .set({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      accessTokenExpiresAt,
      refreshTokenExpiresAt,
      expiresAt: refreshTokenExpiresAt,
      updatedAt: new Date(),
    })
    .where(eq(sessions.id, payload.sessionId));

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function invalidateSession(sessionId: string): Promise<void> {
  await db
    .update(sessions)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(sessions.id, sessionId));
}

export async function invalidateAllSessions(userId: string): Promise<void> {
  await db
    .update(sessions)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(sessions.userId, userId));
}

// ============================================================================
// DEVICE MANAGEMENT
// ============================================================================

export async function createOrUpdateDevice(
  userId: string,
  deviceId: string,
  deviceName: string,
  deviceType: string,
  browser: string | null,
  os: string | null,
  ipAddress: string | null,
): Promise<string> {
  const existingDevice = await db.query.devices.findFirst({
    where: and(eq(devices.userId, userId), eq(devices.deviceId, deviceId)),
  });

  if (existingDevice) {
    await db
      .update(devices)
      .set({
        lastUsedAt: new Date(),
        ipAddress,
        updatedAt: new Date(),
      })
      .where(eq(devices.id, existingDevice.id));
    return existingDevice.id;
  }

  const newDeviceId = crypto.randomUUID();
  await db.insert(devices).values({
    id: newDeviceId,
    userId,
    deviceId,
    deviceName,
    deviceType: deviceType as any,
    browser,
    os,
    ipAddress,
    isActive: true,
    isTrusted: false,
    lastUsedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return newDeviceId;
}

// ============================================================================
// LOGIN HISTORY
// ============================================================================

export async function recordLoginAttempt(
  userId: string | null,
  deviceId: string | null,
  status: 'success' | 'failed' | 'blocked',
  method: string,
  ipAddress: string | null,
  userAgent: string | null,
  errorMessage: string | null = null,
): Promise<void> {
  await db.insert(loginHistory).values({
    id: crypto.randomUUID(),
    userId,
    deviceId,
    status,
    method,
    ipAddress,
    userAgent,
    errorMessage,
    createdAt: new Date(),
  });
}

// ============================================================================
// PASSWORD RESET
// ============================================================================

export async function createPasswordResetToken(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const expiresAt = new Date(
    Date.now() + AUTH_CONSTANTS.PASSWORD_RESET_TOKEN_EXPIRY * 1000,
  );

  await db.insert(passwordResetTokens).values({
    id: crypto.randomUUID(),
    userId,
    token,
    tokenHash,
    isUsed: false,
    expiresAt,
    createdAt: new Date(),
  });

  return token;
}

export async function verifyPasswordResetToken(token: string): Promise<string | null> {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const resetToken = await db.query.passwordResetTokens.findFirst({
    where: and(
      eq(passwordResetTokens.tokenHash, tokenHash),
      eq(passwordResetTokens.isUsed, false),
      gt(passwordResetTokens.expiresAt, new Date()),
    ),
  });

  return resetToken?.userId || null;
}

export async function markPasswordResetTokenAsUsed(token: string): Promise<void> {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  await db
    .update(passwordResetTokens)
    .set({ isUsed: true, usedAt: new Date() })
    .where(eq(passwordResetTokens.tokenHash, tokenHash));
}

// ============================================================================
// OAUTH
// ============================================================================

export async function findOrCreateOAuthUser(
  profile: OAuthProfile,
): Promise<{ user: User; isNew: boolean }> {
  // Check if auth provider exists
  const existingAuth = await db.query.authProviders.findFirst({
    where: and(
      eq(authProviders.provider, profile.provider as any),
      eq(authProviders.providerUserId, profile.providerId),
    ),
  });

  if (existingAuth) {
    const user = await db.query.users.findFirst({
      where: eq(users.id, existingAuth.userId),
    });
    return { user: user as User, isNew: false };
  }

  // Check if email exists
  if (profile.email) {
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, profile.email),
    });

    if (existingUser) {
      // Link OAuth provider to existing user
      await db.insert(authProviders).values({
        id: crypto.randomUUID(),
        userId: existingUser.id,
        provider: profile.provider as any,
        providerUserId: profile.providerId,
        email: profile.email,
        displayName: profile.displayName,
        avatar: profile.avatar,
        metadata: profile.metadata,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return { user: existingUser as User, isNew: false };
    }
  }

  // Create new user
  const userId = crypto.randomUUID();
  const username =
    profile.displayName?.replace(/\s+/g, '_').toLowerCase() ||
    `user_${crypto.randomBytes(4).toString('hex')}`;

  await db.insert(users).values({
    id: userId,
    email: profile.email,
    username,
    displayName: profile.displayName,
    avatar: profile.avatar,
    isEmailVerified: profile.email ? true : false,
    isPhoneVerified: false,
    isActive: true,
    isBanned: false,
    role: 'user',
    isVerified: false,
    twoFactorEnabled: false,
    language: 'en',
    timezone: 'UTC',
    notificationsEnabled: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await db.insert(authProviders).values({
    id: crypto.randomUUID(),
    userId,
    provider: profile.provider as any,
    providerUserId: profile.providerId,
    email: profile.email,
    displayName: profile.displayName,
    avatar: profile.avatar,
    metadata: profile.metadata,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const newUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  return { user: newUser as User, isNew: true };
}

// ============================================================================
// USER LOOKUP
// ============================================================================

export async function findUserByEmail(email: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });
  return user as User | null;
}

export async function findUserByPhone(phone: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.phone, phone),
  });
  return user as User | null;
}

export async function findUserByUsername(username: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.username, username),
  });
  return user as User | null;
}

export async function findUserById(userId: string): Promise<User | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });
  return user as User | null;
}

// ============================================================================
// LOGIN ATTEMPT TRACKING
// ============================================================================

export async function recordFailedLoginAttempt(
  identifier: string, // email or phone
): Promise<void> {
  const user = await db.query.users.findFirst({
    where: (u: any) =>
      identifier.includes('@')
        ? eq(u.email, identifier)
        : eq(u.phone, identifier),
  });

  if (!user) return;

  const attempts = (user.loginAttempts || 0) + 1;

  if (attempts >= AUTH_CONSTANTS.LOGIN_MAX_ATTEMPTS) {
    const blockedUntil = new Date(
      Date.now() + AUTH_CONSTANTS.LOGIN_ATTEMPT_WINDOW * 1000,
    );
    await db
      .update(users)
      .set({
        loginAttempts: attempts,
        loginBlockedUntil: blockedUntil,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
  } else {
    await db
      .update(users)
      .set({
        loginAttempts: attempts,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
  }
}

export async function resetLoginAttempts(userId: string): Promise<void> {
  await db
    .update(users)
    .set({
      loginAttempts: 0,
      loginBlockedUntil: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}

export async function isLoginBlocked(userId: string): Promise<boolean> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!user || !user.loginBlockedUntil) return false;

  if (user.loginBlockedUntil < new Date()) {
    await resetLoginAttempts(userId);
    return false;
  }

  return true;
}
