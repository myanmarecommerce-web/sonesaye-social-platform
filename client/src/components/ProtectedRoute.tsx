import React from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/_core/hooks/useAuth';
import { Spinner } from '@/components/ui/spinner';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'user' | 'admin' | 'creator' | string[];
  fallback?: React.ReactNode;
}

interface PublicRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Protected route component that requires authentication
 */
export function ProtectedRoute({
  children,
  requiredRole,
  fallback,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [, navigate] = useLocation();

  // Show loading state
  if (isLoading) {
    return (
      fallback || (
        <div className="flex items-center justify-center min-h-screen">
          <Spinner className="h-8 w-8" />
        </div>
      )
    );
  }

  // Not authenticated, redirect to login
  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  // Check role if required
  if (requiredRole && user && user.role) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!roles.includes(user.role)) {
      navigate('/');
      return null;
    }
  }

  // Render children
  return <>{children}</>;
}

/**
 * Public route component that redirects authenticated users
 */
export function PublicRoute({
  children,
  fallback,
}: PublicRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const [, navigate] = useLocation();

  // Show loading state
  if (isLoading) {
    return (
      fallback || (
        <div className="flex items-center justify-center min-h-screen">
          <Spinner className="h-8 w-8" />
        </div>
      )
    );
  }

  // Already authenticated, redirect to home
  if (isAuthenticated) {
    navigate('/');
    return null;
  }

  // Render children
  return <>{children}</>;
}

/**
 * Admin-only route component
 */
export function AdminRoute({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute requiredRole="admin">{children}</ProtectedRoute>;
}

/**
 * Creator-only route component
 */
export function CreatorRoute({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute requiredRole="creator">{children}</ProtectedRoute>;
}

export default ProtectedRoute;
