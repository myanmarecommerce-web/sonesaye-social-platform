import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
// import * as tokenUtils from '@/utils/token';
// import * as authService from '@/services/auth.service';
// import { parseApiError } from '@/utils/errorHandler';
import { trpc } from '@/lib/trpc';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  profilePicture?: string;
  role: 'user' | 'admin' | 'creator';
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// TODO: Implement auth service using tRPC instead of external service

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Initialize auth state from stored tokens
   */
  const initializeAuth = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Check if token exists and is valid
      const token = tokenUtils.getAccessToken();
      const storedUser = tokenUtils.getUser();

      if (!token) {
        setUser(null);
        return;
      }

      // Check if token is expired
      if (tokenUtils.isTokenExpired()) {
        // Try to refresh token
        const refreshToken = tokenUtils.getRefreshToken();
        if (refreshToken) {
          try {
            const response = await authService.refreshToken(refreshToken);
            tokenUtils.setAccessToken(response.token);
            tokenUtils.setRefreshToken(response.refreshToken);
            tokenUtils.setUser(response.user);
            setUser(response.user);
          } catch (err) {
            // Refresh failed, clear auth
            tokenUtils.clearAuthData();
            setUser(null);
          }
        } else {
          // No refresh token, clear auth
          tokenUtils.clearAuthData();
          setUser(null);
        }
      } else if (storedUser) {
        // Token is valid and user exists in storage
        setUser(storedUser);
      } else {
        // Token exists but no user in storage, fetch user
        try {
          const currentUser = await authService.getCurrentUser();
          tokenUtils.setUser(currentUser);
          setUser(currentUser);
        } catch (err) {
          // Failed to fetch user, clear auth
          tokenUtils.clearAuthData();
          setUser(null);
        }
      }
    } catch (err) {
      console.error('Failed to initialize auth:', err);
      tokenUtils.clearAuthData();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Login user
   */
  const login = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await authService.login({ email, password, rememberMe: false });

      // Store tokens and user
      tokenUtils.setAccessToken(response.token);
      tokenUtils.setRefreshToken(response.refreshToken);
      tokenUtils.setUser(response.user);

      setUser(response.user);
    } catch (err) {
      const apiError = parseApiError(err);
      setError(apiError.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Sign up user
   */
  const signup = useCallback(async (data: any) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await authService.signUp(data);

      // Store tokens and user
      tokenUtils.setAccessToken(response.token);
      tokenUtils.setRefreshToken(response.refreshToken);
      tokenUtils.setUser(response.user);

      setUser(response.user);
    } catch (err) {
      const apiError = parseApiError(err);
      setError(apiError.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Logout user
   */
  const logout = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Call logout API
      await authService.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // Clear auth data regardless of API response
      tokenUtils.clearAuthData();
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  /**
   * Refresh user data
   */
  const refreshUser = useCallback(async () => {
    try {
      setError(null);

      const currentUser = await authService.getCurrentUser();
      tokenUtils.setUser(currentUser);
      setUser(currentUser);
    } catch (err) {
      const apiError = parseApiError(err);
      setError(apiError.message);
      throw err;
    }
  }, []);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Initialize auth on mount
   */
  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  /**
   * Setup token refresh interval
   */
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      const expiryIn = tokenUtils.getTokenExpiryIn();

      // Refresh token 5 minutes before expiry
      if (expiryIn < 300) {
        const refreshToken = tokenUtils.getRefreshToken();
        if (refreshToken) {
          authService
            .refreshToken(refreshToken)
            .then((response) => {
              tokenUtils.setAccessToken(response.token);
              tokenUtils.setRefreshToken(response.refreshToken);
            })
            .catch(() => {
              // Refresh failed, logout user
              logout();
            });
        }
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [user, logout]);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    signup,
    logout,
    refreshUser,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Hook to use auth context
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthProvider;
