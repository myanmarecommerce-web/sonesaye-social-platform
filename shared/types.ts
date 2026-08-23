// ============================================================================
// AUTHENTICATION TYPES
// ============================================================================

export type UserRole = 'user' | 'business_owner' | 'admin' | 'super_admin' | 'moderator';
export type AuthProvider = 'email' | 'phone' | 'google' | 'facebook';
export type DeviceType = 'web' | 'mobile' | 'tablet' | 'desktop';
export type LoginStatus = 'success' | 'failed' | 'blocked';

// ============================================================================
// USER TYPES
// ============================================================================

export interface User {
  id: string;
  email?: string;
  phone?: string;
  username: string;
  displayName?: string;
  avatar?: string;
  bio?: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isActive: boolean;
  isBanned: boolean;
  role: UserRole;
  isVerified: boolean;
  twoFactorEnabled: boolean;
  language: string;
  timezone: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfile extends User {
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
}

// ============================================================================
// AUTHENTICATION REQUEST/RESPONSE TYPES
// ============================================================================

export interface RegisterRequest {
  email?: string;
  phone?: string;
  username: string;
  password: string;
  displayName?: string;
  language?: string;
  timezone?: string;
}

export interface LoginRequest {
  email?: string;
  phone?: string;
  password: string;
  rememberMe?: boolean;
}

export interface OTPVerifyRequest {
  email?: string;
  phone?: string;
  code: string;
  type: 'email_verification' | 'phone_verification' | 'password_reset' | 'login';
}

export interface OTPSendRequest {
  email?: string;
  phone?: string;
  type: 'email_verification' | 'phone_verification' | 'password_reset' | 'login';
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirmRequest {
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface GoogleOAuthRequest {
  idToken: string;
  accessToken: string;
}

export interface FacebookOAuthRequest {
  accessToken: string;
  userId: string;
}

// ============================================================================
// AUTHENTICATION RESPONSE TYPES
// ============================================================================

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface OTPResponse {
  success: boolean;
  message: string;
  expiresIn: number;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface SessionResponse {
  id: string;
  userId: string;
  deviceId: string;
  ipAddress?: string;
  userAgent?: string;
  isActive: boolean;
  createdAt: Date;
  lastActivityAt: Date;
  expiresAt: Date;
}

// ============================================================================
// DEVICE TYPES
// ============================================================================

export interface Device {
  id: string;
  userId: string;
  deviceName: string;
  deviceType: DeviceType;
  deviceId?: string;
  browser?: string;
  os?: string;
  ipAddress?: string;
  country?: string;
  city?: string;
  isActive: boolean;
  isTrusted: boolean;
  lastUsedAt: Date;
  createdAt: Date;
}

export interface DeviceInfo {
  deviceName: string;
  deviceType: DeviceType;
  browser?: string;
  browserVersion?: string;
  os?: string;
  osVersion?: string;
  ipAddress?: string;
  userAgent?: string;
}

// ============================================================================
// LOGIN HISTORY TYPES
// ============================================================================

export interface LoginHistoryEntry {
  id: string;
  userId: string;
  deviceId?: string;
  status: LoginStatus;
  method: AuthProvider;
  ipAddress?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  errorMessage?: string;
  createdAt: Date;
}

// ============================================================================
// JWT PAYLOAD TYPES
// ============================================================================

export interface JWTPayload {
  sub: string; // user id
  email?: string;
  phone?: string;
  username: string;
  role: UserRole;
  sessionId: string;
  deviceId: string;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string; // user id
  sessionId: string;
  deviceId: string;
  iat: number;
  exp: number;
}

// ============================================================================
// OAUTH TYPES
// ============================================================================

export interface GoogleOAuthProfile {
  id: string;
  email: string;
  name: string;
  picture?: string;
  email_verified: boolean;
}

export interface FacebookOAuthProfile {
  id: string;
  email: string;
  name: string;
  picture?: {
    data: {
      height: number;
      width: number;
      is_silhouette: boolean;
      url: string;
    };
  };
}

export interface OAuthProfile {
  provider: AuthProvider;
  providerId: string;
  email?: string;
  displayName?: string;
  avatar?: string;
  metadata?: Record<string, any>;
}

// ============================================================================
// AUDIT LOG TYPES
// ============================================================================

export interface AuditLog {
  id: string;
  userId?: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  changes?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress?: string;
  createdAt: Date;
}

// ============================================================================
// ERROR TYPES
// ============================================================================

export interface AuthError {
  code: string;
  message: string;
  statusCode: number;
}

export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: {
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid email/phone or password',
    statusCode: 401,
  },
  USER_NOT_FOUND: {
    code: 'USER_NOT_FOUND',
    message: 'User not found',
    statusCode: 404,
  },
  USER_ALREADY_EXISTS: {
    code: 'USER_ALREADY_EXISTS',
    message: 'User already exists',
    statusCode: 409,
  },
  EMAIL_ALREADY_REGISTERED: {
    code: 'EMAIL_ALREADY_REGISTERED',
    message: 'Email already registered',
    statusCode: 409,
  },
  PHONE_ALREADY_REGISTERED: {
    code: 'PHONE_ALREADY_REGISTERED',
    message: 'Phone already registered',
    statusCode: 409,
  },
  INVALID_OTP: {
    code: 'INVALID_OTP',
    message: 'Invalid OTP code',
    statusCode: 400,
  },
  OTP_EXPIRED: {
    code: 'OTP_EXPIRED',
    message: 'OTP has expired',
    statusCode: 400,
  },
  OTP_MAX_ATTEMPTS: {
    code: 'OTP_MAX_ATTEMPTS',
    message: 'Maximum OTP attempts exceeded',
    statusCode: 429,
  },
  INVALID_TOKEN: {
    code: 'INVALID_TOKEN',
    message: 'Invalid or expired token',
    statusCode: 401,
  },
  TOKEN_EXPIRED: {
    code: 'TOKEN_EXPIRED',
    message: 'Token has expired',
    statusCode: 401,
  },
  UNAUTHORIZED: {
    code: 'UNAUTHORIZED',
    message: 'Unauthorized access',
    statusCode: 401,
  },
  FORBIDDEN: {
    code: 'FORBIDDEN',
    message: 'Forbidden access',
    statusCode: 403,
  },
  ACCOUNT_DISABLED: {
    code: 'ACCOUNT_DISABLED',
    message: 'Account is disabled',
    statusCode: 403,
  },
  ACCOUNT_BANNED: {
    code: 'ACCOUNT_BANNED',
    message: 'Account is banned',
    statusCode: 403,
  },
  EMAIL_NOT_VERIFIED: {
    code: 'EMAIL_NOT_VERIFIED',
    message: 'Email not verified',
    statusCode: 403,
  },
  PHONE_NOT_VERIFIED: {
    code: 'PHONE_NOT_VERIFIED',
    message: 'Phone not verified',
    statusCode: 403,
  },
  TWO_FACTOR_REQUIRED: {
    code: 'TWO_FACTOR_REQUIRED',
    message: '2FA verification required',
    statusCode: 403,
  },
  INVALID_PASSWORD: {
    code: 'INVALID_PASSWORD',
    message: 'Invalid password',
    statusCode: 400,
  },
  WEAK_PASSWORD: {
    code: 'WEAK_PASSWORD',
    message: 'Password is too weak',
    statusCode: 400,
  },
  RATE_LIMIT_EXCEEDED: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests',
    statusCode: 429,
  },
  IP_BLOCKED: {
    code: 'IP_BLOCKED',
    message: 'IP address is blocked',
    statusCode: 403,
  },
  CSRF_TOKEN_INVALID: {
    code: 'CSRF_TOKEN_INVALID',
    message: 'CSRF token is invalid',
    statusCode: 403,
  },
} as const;

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

export const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
};

export const USERNAME_REQUIREMENTS = {
  minLength: 3,
  maxLength: 30,
  pattern: /^[a-zA-Z0-9_-]+$/,
};

export const PHONE_PATTERN = /^\+?[1-9]\d{1,14}$/; // E.164 format

export const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ============================================================================
// CONSTANTS
// ============================================================================

export const AUTH_CONSTANTS = {
  // Token expiration times
  ACCESS_TOKEN_EXPIRY: 15 * 60, // 15 minutes in seconds
  REFRESH_TOKEN_EXPIRY: 7 * 24 * 60 * 60, // 7 days in seconds
  OTP_EXPIRY: 10 * 60, // 10 minutes in seconds
  PASSWORD_RESET_TOKEN_EXPIRY: 1 * 60 * 60, // 1 hour in seconds
  SESSION_EXPIRY: 30 * 24 * 60 * 60, // 30 days in seconds

  // Rate limiting
  LOGIN_MAX_ATTEMPTS: 5,
  LOGIN_ATTEMPT_WINDOW: 15 * 60, // 15 minutes in seconds
  OTP_MAX_ATTEMPTS: 5,
  OTP_ATTEMPT_WINDOW: 1 * 60 * 60, // 1 hour in seconds
  PASSWORD_RESET_MAX_ATTEMPTS: 3,
  PASSWORD_RESET_ATTEMPT_WINDOW: 1 * 60 * 60, // 1 hour in seconds

  // IP blocking
  IP_BLOCK_DURATION: 1 * 60 * 60, // 1 hour in seconds
  IP_BLOCK_THRESHOLD: 10, // failed attempts before blocking

  // Session
  MAX_SESSIONS_PER_USER: 5,
  SESSION_TIMEOUT: 30 * 60, // 30 minutes in seconds
  SESSION_ABSOLUTE_TIMEOUT: 24 * 60 * 60, // 24 hours in seconds

  // Device
  MAX_DEVICES_PER_USER: 10,

  // OTP
  OTP_LENGTH: 6,
};
