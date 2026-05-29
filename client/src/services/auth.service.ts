import { api, apiPost, apiGet } from './api';
import { SignUpFormData, LoginFormData, OTPFormData, PasswordResetFormData, NewPasswordFormData } from '@/shared/auth-validation';

/**
 * Authentication API service
 */

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    profilePicture?: string;
    role: 'user' | 'admin' | 'creator';
  };
}

export interface OTPResponse {
  message: string;
  expiresIn: number;
}

export interface PasswordResetResponse {
  message: string;
  resetToken: string;
}

/**
 * Sign up with email and password
 */
export async function signUp(data: SignUpFormData): Promise<AuthResponse> {
  return apiPost('/auth/signup', {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    password: data.password,
  });
}

/**
 * Sign up with phone number
 */
export async function signUpWithPhone(phone: string, password: string): Promise<AuthResponse> {
  return apiPost('/auth/signup-phone', {
    phone,
    password,
  });
}

/**
 * Login with email and password
 */
export async function login(data: LoginFormData): Promise<AuthResponse> {
  return apiPost('/auth/login', {
    email: data.email,
    password: data.password,
  });
}

/**
 * Login with phone and password
 */
export async function loginWithPhone(phone: string, password: string): Promise<AuthResponse> {
  return apiPost('/auth/login-phone', {
    phone,
    password,
  });
}

/**
 * Request OTP for phone verification
 */
export async function requestOTP(phone: string): Promise<OTPResponse> {
  return apiPost('/auth/request-otp', { phone });
}

/**
 * Verify OTP
 */
export async function verifyOTP(phone: string, otp: string): Promise<AuthResponse> {
  return apiPost('/auth/verify-otp', {
    phone,
    otp,
  });
}

/**
 * Request password reset
 */
export async function requestPasswordReset(data: PasswordResetFormData): Promise<PasswordResetResponse> {
  return apiPost('/auth/request-password-reset', {
    email: data.email,
  });
}

/**
 * Reset password with token
 */
export async function resetPassword(token: string, data: NewPasswordFormData): Promise<{ message: string }> {
  return apiPost('/auth/reset-password', {
    token,
    password: data.password,
  });
}

/**
 * Refresh access token
 */
export async function refreshToken(refreshToken: string): Promise<AuthResponse> {
  return apiPost('/auth/refresh-token', {
    refreshToken,
  });
}

/**
 * Logout
 */
export async function logout(): Promise<{ message: string }> {
  return apiPost('/auth/logout', {});
}

/**
 * Get current user profile
 */
export async function getCurrentUser(): Promise<AuthResponse['user']> {
  return apiGet('/auth/me');
}

/**
 * Google OAuth sign in
 */
export async function signInWithGoogle(idToken: string): Promise<AuthResponse> {
  return apiPost('/auth/google', {
    idToken,
  });
}

/**
 * Facebook OAuth sign in
 */
export async function signInWithFacebook(accessToken: string): Promise<AuthResponse> {
  return apiPost('/auth/facebook', {
    accessToken,
  });
}

/**
 * Verify email
 */
export async function verifyEmail(token: string): Promise<{ message: string }> {
  return apiPost('/auth/verify-email', {
    token,
  });
}

/**
 * Resend verification email
 */
export async function resendVerificationEmail(email: string): Promise<{ message: string }> {
  return apiPost('/auth/resend-verification-email', {
    email,
  });
}

/**
 * Enable 2FA
 */
export async function enable2FA(): Promise<{ secret: string; qrCode: string }> {
  return apiPost('/auth/2fa/enable', {});
}

/**
 * Verify 2FA
 */
export async function verify2FA(code: string): Promise<{ message: string; backupCodes: string[] }> {
  return apiPost('/auth/2fa/verify', {
    code,
  });
}

/**
 * Disable 2FA
 */
export async function disable2FA(password: string): Promise<{ message: string }> {
  return apiPost('/auth/2fa/disable', {
    password,
  });
}

export default {
  signUp,
  signUpWithPhone,
  login,
  loginWithPhone,
  requestOTP,
  verifyOTP,
  requestPasswordReset,
  resetPassword,
  refreshToken,
  logout,
  getCurrentUser,
  signInWithGoogle,
  signInWithFacebook,
  verifyEmail,
  resendVerificationEmail,
  enable2FA,
  verify2FA,
  disable2FA,
};
