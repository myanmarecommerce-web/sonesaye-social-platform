import { z } from 'zod';
import {
  PASSWORD_REQUIREMENTS,
  USERNAME_REQUIREMENTS,
  PHONE_PATTERN,
  EMAIL_PATTERN,
} from './types';

// ============================================================================
// PASSWORD VALIDATION
// ============================================================================

export const passwordSchema = z
  .string()
  .min(
    PASSWORD_REQUIREMENTS.minLength,
    `Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`,
  )
  .refine(
    (pwd) => !PASSWORD_REQUIREMENTS.requireUppercase || /[A-Z]/.test(pwd),
    'Password must contain at least one uppercase letter',
  )
  .refine(
    (pwd) => !PASSWORD_REQUIREMENTS.requireLowercase || /[a-z]/.test(pwd),
    'Password must contain at least one lowercase letter',
  )
  .refine(
    (pwd) => !PASSWORD_REQUIREMENTS.requireNumbers || /\d/.test(pwd),
    'Password must contain at least one number',
  )
  .refine(
    (pwd) =>
      !PASSWORD_REQUIREMENTS.requireSpecialChars || /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd),
    'Password must contain at least one special character',
  );

// ============================================================================
// USERNAME VALIDATION
// ============================================================================

export const usernameSchema = z
  .string()
  .min(
    USERNAME_REQUIREMENTS.minLength,
    `Username must be at least ${USERNAME_REQUIREMENTS.minLength} characters`,
  )
  .max(
    USERNAME_REQUIREMENTS.maxLength,
    `Username must be at most ${USERNAME_REQUIREMENTS.maxLength} characters`,
  )
  .regex(
    USERNAME_REQUIREMENTS.pattern,
    'Username can only contain letters, numbers, underscores, and hyphens',
  );

// ============================================================================
// EMAIL VALIDATION
// ============================================================================

export const emailSchema = z
  .string()
  .email('Invalid email address')
  .toLowerCase();

// ============================================================================
// PHONE VALIDATION
// ============================================================================

export const phoneSchema = z
  .string()
  .regex(PHONE_PATTERN, 'Invalid phone number format (use E.164 format)');

// ============================================================================
// AUTHENTICATION SCHEMAS
// ============================================================================

export const registerSchema = z
  .object({
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    displayName: z.string().max(255).optional(),
    language: z.string().default('en'),
    timezone: z.string().default('UTC'),
  })
  .refine((data) => data.email || data.phone, {
    message: 'Either email or phone is required',
    path: ['email'],
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    password: z.string().min(1, 'Password is required'),
    rememberMe: z.boolean().default(false),
  })
  .refine((data) => data.email || data.phone, {
    message: 'Either email or phone is required',
    path: ['email'],
  });

export type LoginInput = z.infer<typeof loginSchema>;

export const otpVerifySchema = z
  .object({
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    code: z
      .string()
      .length(6, 'OTP must be 6 digits')
      .regex(/^\d+$/, 'OTP must contain only numbers'),
    type: z.enum([
      'email_verification',
      'phone_verification',
      'password_reset',
      'login',
    ]),
  })
  .refine((data) => data.email || data.phone, {
    message: 'Either email or phone is required',
    path: ['email'],
  });

export type OTPVerifyInput = z.infer<typeof otpVerifySchema>;

export const otpSendSchema = z
  .object({
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    type: z.enum([
      'email_verification',
      'phone_verification',
      'password_reset',
      'login',
    ]),
  })
  .refine((data) => data.email || data.phone, {
    message: 'Either email or phone is required',
    path: ['email'],
  });

export type OTPSendInput = z.infer<typeof otpSendSchema>;

export const passwordResetSchema = z.object({
  email: emailSchema,
});

export type PasswordResetInput = z.infer<typeof passwordResetSchema>;

export const passwordResetConfirmSchema = z
  .object({
    token: z.string().min(1, 'Token is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type PasswordResetConfirmInput = z.infer<
  typeof passwordResetConfirmSchema
>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export const googleOAuthSchema = z.object({
  idToken: z.string().min(1, 'ID token is required'),
  accessToken: z.string().min(1, 'Access token is required'),
});

export type GoogleOAuthInput = z.infer<typeof googleOAuthSchema>;

export const facebookOAuthSchema = z.object({
  accessToken: z.string().min(1, 'Access token is required'),
  userId: z.string().min(1, 'User ID is required'),
});

export type FacebookOAuthInput = z.infer<typeof facebookOAuthSchema>;

// ============================================================================
// PROFILE SCHEMAS
// ============================================================================

export const updateProfileSchema = z.object({
  displayName: z.string().max(255).optional(),
  avatar: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  language: z.string().optional(),
  timezone: z.string().optional(),
  notificationsEnabled: z.boolean().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// ============================================================================
// DEVICE SCHEMAS
// ============================================================================

export const deviceSchema = z.object({
  deviceName: z.string().min(1).max(255),
  deviceType: z.enum(['web', 'mobile', 'tablet', 'desktop']),
  browser: z.string().optional(),
  os: z.string().optional(),
});

export type DeviceInput = z.infer<typeof deviceSchema>;

// ============================================================================
// TWO-FACTOR AUTHENTICATION SCHEMAS
// ============================================================================

export const enable2FASchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

export type Enable2FAInput = z.infer<typeof enable2FASchema>;

export const verify2FASchema = z.object({
  code: z
    .string()
    .length(6, '2FA code must be 6 digits')
    .regex(/^\d+$/, '2FA code must contain only numbers'),
});

export type Verify2FAInput = z.infer<typeof verify2FASchema>;

export const disable2FASchema = z.object({
  password: z.string().min(1, 'Password is required'),
  code: z
    .string()
    .length(6, '2FA code must be 6 digits')
    .regex(/^\d+$/, '2FA code must contain only numbers'),
});

export type Disable2FAInput = z.infer<typeof disable2FASchema>;

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

export const validateEmail = (email: string): boolean => {
  return emailSchema.safeParse(email).success;
};

export const validatePhone = (phone: string): boolean => {
  return phoneSchema.safeParse(phone).success;
};

export const validatePassword = (password: string): boolean => {
  return passwordSchema.safeParse(password).success;
};

export const validateUsername = (username: string): boolean => {
  return usernameSchema.safeParse(username).success;
};

export const getPasswordRequirements = (password: string) => {
  return {
    minLength: password.length >= PASSWORD_REQUIREMENTS.minLength,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    numbers: /\d/.test(password),
    specialChars: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };
};
