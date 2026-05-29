# 🔐 Complete Authentication System Guide

## Overview

This guide documents the production-ready authentication system for Myanmarecommerce Social Media Platform. It includes email/phone registration, OTP verification, JWT token handling, session persistence, and role-based access control.

---

## Table of Contents

1. [Architecture](#architecture)
2. [Setup & Installation](#setup--installation)
3. [API Integration](#api-integration)
4. [Frontend Implementation](#frontend-implementation)
5. [Token Management](#token-management)
6. [Protected Routes](#protected-routes)
7. [Session Persistence](#session-persistence)
8. [Error Handling](#error-handling)
9. [Security Best Practices](#security-best-practices)
10. [Troubleshooting](#troubleshooting)

---

## Architecture

### Components

**Backend:**
- tRPC authentication procedures
- JWT token generation & validation
- Password hashing (Argon2)
- OTP service
- Session management with Redis
- Device tracking
- Login history

**Frontend:**
- AuthContext for state management
- Sign-up & Login pages with validation
- Protected routes middleware
- Token utilities for JWT handling
- API service layer with interceptors
- Mobile-responsive authentication UI

### Flow

```
User Sign-up
    ↓
Form Validation (Zod)
    ↓
API Request → Backend
    ↓
Backend Validation & User Creation
    ↓
JWT Token Generation
    ↓
Token Storage (localStorage)
    ↓
AuthContext Update
    ↓
Redirect to Home
```

---

## Setup & Installation

### 1. Install Dependencies

```bash
pnpm install react-hook-form @hookform/resolvers zod axios sonner
```

### 2. Environment Variables

Create `.env.local`:

```env
VITE_API_URL=http://localhost:3000/api
VITE_APP_ID=your_app_id
VITE_OAUTH_PORTAL_URL=https://oauth.manus.im
```

### 3. Backend Setup

Ensure backend has these endpoints:

```
POST /api/auth/signup
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/refresh-token
GET /api/auth/me
POST /api/auth/verify-otp
POST /api/auth/request-password-reset
POST /api/auth/reset-password
```

---

## API Integration

### Sign-up

```tsx
import { signUp } from '@/services/auth.service';

const response = await signUp({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  phone: '+95912345678',
  password: 'SecurePass123!',
});

// Response
{
  token: 'eyJhbGc...',
  refreshToken: 'eyJhbGc...',
  user: {
    id: 'user_123',
    email: 'john@example.com',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+95912345678',
    role: 'user'
  }
}
```

### Login

```tsx
import { login } from '@/services/auth.service';

const response = await login({
  email: 'john@example.com',
  password: 'SecurePass123!',
  rememberMe: true,
});
```

### Logout

```tsx
import { logout } from '@/services/auth.service';

await logout();
```

### Refresh Token

```tsx
import { refreshToken } from '@/services/auth.service';

const response = await refreshToken(refreshTokenValue);
```

---

## Frontend Implementation

### 1. Wrap App with AuthProvider

```tsx
import { AuthProvider } from '@/contexts/AuthContext';

function App() {
  return (
    <AuthProvider>
      <YourApp />
    </AuthProvider>
  );
}
```

### 2. Use Auth Hook

```tsx
import { useAuth } from '@/contexts/AuthContext';

function MyComponent() {
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();

  if (isLoading) return <Spinner />;

  if (!isAuthenticated) {
    return <p>Please log in</p>;
  }

  return (
    <div>
      <p>Welcome, {user?.firstName}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

### 3. Sign-up Page

```tsx
import { SignUp } from '@/pages/Auth/SignUp';

// Already implemented with:
// - Zod validation
// - React Hook Form integration
// - Error handling
// - Loading states
// - Accessibility support
// - Mobile responsive design
```

### 4. Login Page

```tsx
import { Login } from '@/pages/Auth/Login';

// Already implemented with:
// - Email/password login
// - OAuth integration
// - Remember me option
// - Error handling
// - Loading states
```

---

## Token Management

### Store Token

```tsx
import * as tokenUtils from '@/utils/token';

tokenUtils.setAccessToken(token);
tokenUtils.setRefreshToken(refreshToken);
tokenUtils.setUser(user);
```

### Retrieve Token

```tsx
const token = tokenUtils.getAccessToken();
const refreshToken = tokenUtils.getRefreshToken();
const user = tokenUtils.getUser();
```

### Check Token Status

```tsx
const isExpired = tokenUtils.isTokenExpired();
const expiryIn = tokenUtils.getTokenExpiryIn(); // seconds
const isAuth = tokenUtils.isAuthenticated();
```

### Decode Token

```tsx
const payload = tokenUtils.getTokenPayload();
const userId = tokenUtils.getUserIdFromToken();
const role = tokenUtils.getUserRoleFromToken();
```

### Clear Tokens

```tsx
tokenUtils.clearAuthData();
```

---

## Protected Routes

### Basic Protected Route

```tsx
import { ProtectedRoute } from '@/components/ProtectedRoute';

<ProtectedRoute>
  <Dashboard />
</ProtectedRoute>
```

### Role-Based Access

```tsx
// Admin only
<ProtectedRoute requiredRole="admin">
  <AdminPanel />
</ProtectedRoute>

// Creator only
<ProtectedRoute requiredRole="creator">
  <CreatorStudio />
</ProtectedRoute>

// Multiple roles
<ProtectedRoute requiredRole={['admin', 'creator']}>
  <Content />
</ProtectedRoute>
```

### Public Routes (redirect if authenticated)

```tsx
import { PublicRoute } from '@/components/ProtectedRoute';

<PublicRoute>
  <Login />
</PublicRoute>
```

---

## Session Persistence

### Auto-Login

The AuthProvider automatically restores session on app load:

```tsx
// On app mount:
1. Check for stored token
2. Validate token expiry
3. If expired, try to refresh
4. If valid, fetch user data
5. Update AuthContext
```

### Token Refresh

Tokens are automatically refreshed 5 minutes before expiry:

```tsx
// Runs every 60 seconds
if (expiryIn < 300) {
  // Refresh token
}
```

### Remember Me

```tsx
// Login with remember me
await login(email, password, { rememberMe: true });

// Token persists across browser sessions
```

---

## Error Handling

### API Errors

```tsx
import { parseApiError } from '@/utils/errorHandler';

try {
  await login(email, password);
} catch (error) {
  const apiError = parseApiError(error);
  console.error(apiError.message);
  console.error(apiError.code);
}
```

### Validation Errors

```tsx
import { signUpSchema } from '@/shared/auth-validation';

const errors = await signUpSchema.parseAsync(data)
  .catch(err => err.errors);

// Returns field-specific errors
```

### Error Messages

```tsx
const { error, clearError } = useAuth();

{error && (
  <Alert>
    {error}
    <button onClick={clearError}>Dismiss</button>
  </Alert>
)}
```

---

## Security Best Practices

### 1. Token Storage

✅ **DO:**
- Store tokens in localStorage (accessible to JavaScript)
- Use httpOnly cookies for sensitive tokens (server-side only)
- Clear tokens on logout
- Validate token expiry

❌ **DON'T:**
- Store tokens in sessionStorage (cleared on tab close)
- Log tokens to console
- Send tokens in URL parameters
- Store passwords

### 2. HTTPS Only

```tsx
// Ensure API calls use HTTPS in production
const API_URL = process.env.NODE_ENV === 'production'
  ? 'https://api.example.com'
  : 'http://localhost:3000';
```

### 3. CSRF Protection

```tsx
// API service automatically includes CSRF tokens
// Ensure backend validates CSRF tokens
```

### 4. Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (!@#$%^&*)

### 5. Rate Limiting

```tsx
// Backend should implement rate limiting
// Limit login attempts to prevent brute force
// Limit OTP requests
```

### 6. 2FA Support

```tsx
import { enable2FA, verify2FA } from '@/services/auth.service';

// Enable 2FA
const { secret, qrCode } = await enable2FA();

// Verify 2FA
await verify2FA(code);
```

---

## Troubleshooting

### Issue: Token Expired Immediately

**Solution:** Check token expiry calculation

```tsx
// Verify backend token expiry time
// Ensure frontend expiry matches backend
// Check system clock synchronization
```

### Issue: Auto-Login Not Working

**Solution:** Check stored tokens

```tsx
// Open DevTools → Application → LocalStorage
// Verify auth_token and refresh_token exist
// Check token format (should be JWT)
```

### Issue: Protected Routes Not Working

**Solution:** Verify AuthProvider wrapping

```tsx
// Ensure AuthProvider wraps entire app
// Check useAuth() is called within AuthProvider
// Verify user role matches required role
```

### Issue: CORS Errors

**Solution:** Configure backend CORS

```tsx
// Backend should allow frontend origin
// Add credentials: 'include' to requests
// Check API_URL environment variable
```

### Issue: Password Reset Not Working

**Solution:** Check email service

```tsx
// Verify backend email service is configured
// Check email templates
// Verify reset token expiry
```

---

## Testing

### Unit Tests

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { SignUp } from '@/pages/Auth/SignUp';

test('sign-up form submits with valid data', async () => {
  render(<SignUp />);
  
  fireEvent.change(screen.getByLabelText('First Name'), {
    target: { value: 'John' },
  });
  
  fireEvent.click(screen.getByText('Create Account'));
  
  // Assert success
});
```

### Integration Tests

```tsx
// Test full auth flow:
// 1. Sign up
// 2. Verify email
// 3. Login
// 4. Access protected route
// 5. Logout
```

---

## Performance Optimization

### 1. Lazy Load Auth Pages

```tsx
const SignUp = lazy(() => import('@/pages/Auth/SignUp'));
const Login = lazy(() => import('@/pages/Auth/Login'));
```

### 2. Memoize Auth Context

```tsx
const value = useMemo(() => ({
  user,
  isAuthenticated,
  // ...
}), [user, isAuthenticated]);
```

### 3. Debounce Token Refresh

```tsx
const debouncedRefresh = useCallback(
  debounce(() => refreshToken(), 1000),
  []
);
```

---

## Deployment Checklist

- [ ] Environment variables configured
- [ ] Backend auth endpoints deployed
- [ ] HTTPS enabled
- [ ] CORS configured
- [ ] Rate limiting enabled
- [ ] Email service configured
- [ ] Database migrations applied
- [ ] Token expiry times set
- [ ] Error logging configured
- [ ] Security headers added
- [ ] 2FA optional feature enabled
- [ ] Password reset working
- [ ] Session timeout configured

---

## Support

For issues or questions:
1. Check troubleshooting section
2. Review error logs
3. Contact support team

---

**Last Updated**: 2026-05-29
**Status**: Production Ready
**Version**: 1.0.0
