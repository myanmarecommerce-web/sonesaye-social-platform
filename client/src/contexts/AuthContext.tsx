import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  username: string;
  displayName: string | null;
  avatar: string | null;
  bio: string | null;
  role: 'admin' | 'user';
  isVerified?: boolean;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  isActive?: boolean;
  isBanned?: boolean;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// TODO: Implement auth service using tRPC instead of external service

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use tRPC to get current user
  const { data: currentUser, isLoading: isFetchingUser } = trpc.auth.me.useQuery();
  const logoutMutation = trpc.auth.logout.useMutation();

  /**
   * Initialize auth state from tRPC
   */
  useEffect(() => {
    if (!isFetchingUser) {
      if (currentUser) {
        setUser(currentUser as User);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    }
  }, [currentUser, isFetchingUser]);

  /**
   * Logout handler
   */
  const logout = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      await logoutMutation.mutateAsync();
      setUser(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Logout failed';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [logoutMutation]);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    logout,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Hook to use auth context
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export default AuthContext;
