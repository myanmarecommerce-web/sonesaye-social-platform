/**
 * JWT Token management utilities
 */

const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user';
const TOKEN_EXPIRY_KEY = 'token_expiry';

/**
 * Store access token
 */
export function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  
  // Calculate and store expiry time (assuming token expires in 1 hour)
  const expiryTime = new Date().getTime() + 60 * 60 * 1000;
  localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());
}

/**
 * Get access token
 */
export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Store refresh token
 */
export function setRefreshToken(token: string): void {
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

/**
 * Get refresh token
 */
export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

/**
 * Store user data
 */
export function setUser(user: any): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/**
 * Get user data
 */
export function getUser(): any {
  const user = localStorage.getItem(USER_KEY);
  return user ? JSON.parse(user) : null;
}

/**
 * Check if token is expired
 */
export function isTokenExpired(): boolean {
  const expiryTime = localStorage.getItem(TOKEN_EXPIRY_KEY);
  if (!expiryTime) return true;
  
  return new Date().getTime() > parseInt(expiryTime);
}

/**
 * Get token expiry time in seconds
 */
export function getTokenExpiryIn(): number {
  const expiryTime = localStorage.getItem(TOKEN_EXPIRY_KEY);
  if (!expiryTime) return 0;
  
  const remaining = parseInt(expiryTime) - new Date().getTime();
  return Math.max(0, Math.floor(remaining / 1000));
}

/**
 * Clear all auth data
 */
export function clearAuthData(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  const token = getAccessToken();
  return !!token && !isTokenExpired();
}

/**
 * Decode JWT token (without verification)
 */
export function decodeToken(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const decoded = atob(parts[1]);
    return JSON.parse(decoded);
  } catch (error) {
    console.error('Failed to decode token:', error);
    return null;
  }
}

/**
 * Get token payload
 */
export function getTokenPayload(): any {
  const token = getAccessToken();
  if (!token) return null;
  
  return decodeToken(token);
}

/**
 * Get user ID from token
 */
export function getUserIdFromToken(): string | null {
  const payload = getTokenPayload();
  return payload?.sub || payload?.userId || null;
}

/**
 * Get user role from token
 */
export function getUserRoleFromToken(): string | null {
  const payload = getTokenPayload();
  return payload?.role || null;
}

/**
 * Check if user has role
 */
export function hasRole(role: string): boolean {
  const userRole = getUserRoleFromToken();
  return userRole === role;
}

/**
 * Check if user has any of the roles
 */
export function hasAnyRole(roles: string[]): boolean {
  const userRole = getUserRoleFromToken();
  return roles.includes(userRole || '');
}

export default {
  setAccessToken,
  getAccessToken,
  setRefreshToken,
  getRefreshToken,
  setUser,
  getUser,
  isTokenExpired,
  getTokenExpiryIn,
  clearAuthData,
  isAuthenticated,
  decodeToken,
  getTokenPayload,
  getUserIdFromToken,
  getUserRoleFromToken,
  hasRole,
  hasAnyRole,
};
