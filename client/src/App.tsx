import React from 'react';
import { Route, Switch, useLocation } from 'wouter';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/contexts/ThemeProvider';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import { ProtectedRoute, PublicRoute } from '@/components/ProtectedRoute';

// Pages
import NotFound from '@/pages/NotFound';

// Auth pages
import AuthLogin from '@/pages/AuthLogin';
import Feed from '@/pages/Feed';
import Reels from '@/pages/Reels';
import Marketplace from '@/pages/Marketplace';
import Messenger from '@/pages/Messenger';
import Profile from '@/pages/Profile';
import FollowersFollowing from '@/pages/FollowersFollowing';
import Groups from '@/pages/Groups';
import Watch from '@/pages/Watch';
import Saved from '@/pages/Saved';
import AdsManager from '@/pages/AdsManager';
import { NotificationsPage } from '@/pages/Notifications';
import { NotificationSettingsPage } from '@/pages/NotificationSettings';
import { VerificationDashboard } from '@/pages/VerificationDashboard';
import { VerificationForm } from '@/pages/VerificationForm';
import { VerificationSubmit } from '@/pages/VerificationSubmit';
import { AdminVerificationQueue } from '@/pages/AdminVerificationQueue';
import { AdminVerificationDetail } from '@/pages/AdminVerificationDetail';
import Onboarding from '@/pages/Onboarding';
import Settings from '@/pages/Settings';
import BusinessPage from '@/pages/BusinessPage';
import ProductManagement from '@/pages/ProductManagement';

// Icons (using lucide-react or similar)
import { Home, MessageCircle, ShoppingBag, Video, User } from 'lucide-react';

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

  // TODO: Mobile nav items and bottom nav to be implemented
  // const navItems: NavItem[] = isAuthenticated
  //   ? [
  //       { id: 'home', label: 'Home', icon: <Home size={24} />, href: '/' },
  //       { id: 'reels', label: 'Reels', icon: <Video size={24} />, href: '/reels' },
  //       { id: 'marketplace', label: 'Shop', icon: <ShoppingBag size={24} />, href: '/marketplace' },
  //       { id: 'messages', label: 'Messages', icon: <MessageCircle size={24} />, href: '/messenger', badge: 0 },
  //       { id: 'profile', label: 'Profile', icon: <User size={24} />, href: '/profile/me' },
  //     ]
  //   : [];

  // const showBottomNav = isAuthenticated && !['/login', '/signup'].includes(location);

  return (
    <>
      <Switch>
        {/* Public Routes */}
        <Route path="/auth">
          <PublicRoute>
            <AuthLogin />
          </PublicRoute>
        </Route>

        {/* Protected Routes */}
        <Route path="/">
          <ProtectedRoute>
            <Feed />
          </ProtectedRoute>
        </Route>

        {/* Profile Routes */}
        <Route path="/profile">
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        </Route>

        <Route path="/profile/edit">
        <ProtectedRoute>
          <Settings />
        </ProtectedRoute>
      </Route>

      <Route path="/profile/:id">
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        </Route>

      <Route path="/profile/:id/followers">
        <ProtectedRoute>
          <FollowersFollowing mode="followers" />
        </ProtectedRoute>
      </Route>

      <Route path="/profile/:id/following">
        <ProtectedRoute>
          <FollowersFollowing mode="following" />
        </ProtectedRoute>
      </Route>

        {/* Business Page Routes */}
        <Route path="/business/:id">
          <ProtectedRoute>
            <BusinessPage />
          </ProtectedRoute>
        </Route>

        <Route path="/business">
          <ProtectedRoute>
            <BusinessPage />
          </ProtectedRoute>
        </Route>

        {/* Product Management Routes */}
        <Route path="/products">
          <ProtectedRoute>
            <ProductManagement />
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

        {/* Sonesaye Chat (new - primary) */}
        <Route path="/chat">
          <ProtectedRoute>
            <Messenger />
          </ProtectedRoute>
        </Route>

        {/* Sonesaye Chat (alternate path) */}
        <Route path="/sonesaye-chat">
          <ProtectedRoute>
            <Messenger />
          </ProtectedRoute>
        </Route>

        {/* Messenger (legacy - backward compatibility redirect) */}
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

        <Route path="/notifications">
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        </Route>

        <Route path="/notification-settings">
          <ProtectedRoute>
            <NotificationSettingsPage />
          </ProtectedRoute>
        </Route>

        <Route path="/verification">
          <ProtectedRoute>
            <VerificationDashboard />
          </ProtectedRoute>
        </Route>

        <Route path="/verification/start">
          <ProtectedRoute>
            <VerificationSubmit />
          </ProtectedRoute>
        </Route>

        <Route path="/verification/form">
          <ProtectedRoute>
            <VerificationForm />
          </ProtectedRoute>
        </Route>

        <Route path="/verification/resubmit">
          <ProtectedRoute>
            <VerificationSubmit />
          </ProtectedRoute>
        </Route>

        {/* Onboarding Route */}
        <Route path="/onboarding">
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        </Route>

        <Route path="/settings">
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        </Route>

        {/* Admin Routes */}
        <Route path="/admin/verifications">
          <ProtectedRoute>
            <AdminVerificationQueue />
          </ProtectedRoute>
        </Route>

        <Route path="/admin/verifications/:id">
          <ProtectedRoute>
            <AdminVerificationDetail />
          </ProtectedRoute>
        </Route>

        {/* 404 */}
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>

      {/* TODO: Mobile Bottom Navigation to be implemented */}
      {/* {showBottomNav && <MobileBottomNav items={navItems} />} */}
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
