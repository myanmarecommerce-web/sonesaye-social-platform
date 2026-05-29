import React from 'react';
import { Route, Switch, useLocation } from 'wouter';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/contexts/ThemeProvider';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ErrorBoundary } from '@/components/shared/feedback/ErrorBoundary';
import { ProtectedRoute, PublicRoute } from '@/components/ProtectedRoute';
import { MobileBottomNav, NavItem } from '@/components/shared/layout/MobileBottomNav';

// Pages
import NotFound from '@/pages/NotFound';
import Login from '@/pages/Auth/Login';
import SignUp from '@/pages/Auth/SignUp';
import Feed from '@/pages/Feed';
import Reels from '@/pages/Reels';
import Marketplace from '@/pages/Marketplace';
import Messenger from '@/pages/Messenger';
import Profile from '@/pages/Profile';
import Groups from '@/pages/Groups';
import Watch from '@/pages/Watch';
import Saved from '@/pages/Saved';
import AdsManager from '@/pages/AdsManager';

// Icons (using lucide-react or similar)
import { Home, Search, Plus, Heart, User, MessageCircle, ShoppingBag, Users, Video, Zap } from 'lucide-react';

/**
 * Router component with route definitions
 */
function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Define mobile nav items for authenticated users
  const navItems: NavItem[] = isAuthenticated
    ? [
        { id: 'home', label: 'Home', icon: <Home size={24} />, href: '/' },
        { id: 'search', label: 'Search', icon: <Search size={24} />, href: '/search' },
        { id: 'create', label: 'Create', icon: <Plus size={24} />, href: '/create' },
        { id: 'messages', label: 'Messages', icon: <MessageCircle size={24} />, href: '/messenger', badge: 0 },
        { id: 'profile', label: 'Profile', icon: <User size={24} />, href: '/profile/me' },
      ]
    : [];

  // Hide bottom nav on auth pages
  const showBottomNav = isAuthenticated && !['/login', '/signup'].includes(location);

  return (
    <>
      <Switch>
        {/* Public Routes */}
        <Route path="/login">
          <PublicRoute>
            <Login />
          </PublicRoute>
        </Route>

        <Route path="/signup">
          <PublicRoute>
            <SignUp />
          </PublicRoute>
        </Route>

        {/* Protected Routes */}
        <Route path="/">
          <ProtectedRoute>
            <Feed />
          </ProtectedRoute>
        </Route>

        <Route path="/profile/:id">
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        </Route>

        <Route path="/groups">
          <ProtectedRoute>
            <Groups />
          </ProtectedRoute>
        </Route>

        <Route path="/watch">
          <ProtectedRoute>
            <Watch />
          </ProtectedRoute>
        </Route>

        <Route path="/reels">
          <ProtectedRoute>
            <Reels />
          </ProtectedRoute>
        </Route>

        <Route path="/marketplace">
          <ProtectedRoute>
            <Marketplace />
          </ProtectedRoute>
        </Route>

        <Route path="/messenger">
          <ProtectedRoute>
            <Messenger />
          </ProtectedRoute>
        </Route>

        <Route path="/ads-manager">
          <ProtectedRoute>
            <AdsManager />
          </ProtectedRoute>
        </Route>

        <Route path="/saved">
          <ProtectedRoute>
            <Saved />
          </ProtectedRoute>
        </Route>

        {/* 404 */}
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>

      {/* Mobile Bottom Navigation */}
      {showBottomNav && <MobileBottomNav items={navItems} />}
    </>
  );
}

/**
 * Main App component
 */
function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster position="top-center" />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
