# Authentication System Documentation

**Myanmarecommerce Social Media Platform** - Complete production-ready authentication system.

## 📋 Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Architecture](#architecture)
4. [Database Schema](#database-schema)
5. [API Endpoints](#api-endpoints)
6. [Frontend Integration](#frontend-integration)
7. [Security](#security)
8. [Configuration](#configuration)
9. [Troubleshooting](#troubleshooting)

---

## Overview

This authentication system provides enterprise-grade security with support for multiple authentication methods, device tracking, session management, and comprehensive audit logging.

### Key Components

- **Password Hashing**: Argon2id with salt
- **Token Management**: JWT with refresh token rotation
- **OTP Verification**: Email and SMS OTP
- **OAuth Integration**: Google and Facebook
- **Session Management**: Redis-based session storage
- **Device Tracking**: Device fingerprinting and management
- **Rate Limiting**: IP-based and user-based rate limiting
- **CSRF Protection**: Token-based CSRF protection

---

## Features

### Authentication Methods

✅ **Email/Password Registration**
- Email verification via OTP
- Strong password requirements (8+ chars, uppercase, lowercase, numbers, special chars)
- Password hashing with Argon2id

✅ **Phone/Password Registration**
- Phone verification via OTP
- E.164 format validation
- SMS OTP delivery

✅ **OAuth Integration**
- Google OAuth 2.0
- Facebook OAuth 2.0
- Automatic account linking

✅ **Session Management**
- JWT access tokens (15 min expiry)
- Refresh token rotation (7 days expiry)
- Multiple concurrent sessions per user
- Session invalidation on logout

✅ **Device Management**
- Device fingerprinting
- Device trust management
- Device-specific session tracking
- Login history per device

✅ **Security Features**
- Rate limiting (5 failed attempts = 15 min block)
- CSRF protection
- IP blocking for suspicious activity
- 2FA support (TOTP)
- Password reset with secure tokens
- Audit logging

---

## Architecture

### Database Schema

```
Users Table
├── id (UUID)
├── email (unique, nullable)
├── phone (unique, nullable)
├── username (unique)
├── passwordHash (Argon2id)
├── passwordSalt
├── isEmailVerified
├── isPhoneVerified
├── isActive
├── isBanned
├── role (user, admin, moderator)
├── twoFactorEnabled
├── lastLoginAt
├── loginAttempts
├── loginBlockedUntil
└── timestamps

Auth Providers Table
├── id (UUID)
├── userId (FK)
├── provider (email, phone, google, facebook)
├── providerUserId
├── accessToken
├── refreshToken
└── metadata

OTP Table
├── id (UUID)
├── userId (FK, nullable)
├── email
├── phone
├── code (6 digits)
├── type (email_verification, phone_verification, password_reset, login)
├── isVerified
├── expiresAt
├── attempts
└── maxAttempts

Sessions Table
├── id (UUID)
├── userId (FK)
├── deviceId (FK)
├── accessToken
├── refreshToken
├── accessTokenExpiresAt
├── refreshTokenExpiresAt
├── ipAddress
├── userAgent
├── isActive
└── expiresAt

Devices Table
├── id (UUID)
├── userId (FK)
├── deviceId (unique)
├── deviceName
├── deviceType (web, mobile, tablet, desktop)
├── browser
├── os
├── ipAddress
├── country
├── city
├── isTrusted
└── lastUsedAt

Login History Table
├── id (UUID)
├── userId (FK)
├── deviceId (FK, nullable)
├── status (success, failed, blocked)
├── method (email, phone, google, facebook)
├── ipAddress
├── userAgent
├── errorMessage
└── createdAt

Password Reset Tokens Table
├── id (UUID)
├── userId (FK)
├── token (unique)
├── tokenHash (unique)
├── isUsed
├── expiresAt
└── createdAt

Blocked IPs Table
├── id (UUID)
├── ipAddress (unique)
├── reason
├── blockedUntil
└── createdAt

Audit Logs Table
├── id (UUID)
├── userId (FK, nullable)
├── action
├── resourceType
├── resourceId
├── changes (JSON)
├── metadata (JSON)
├── ipAddress
└── createdAt
```

---

## API Endpoints

### Authentication

#### Register
```
POST /api/trpc/auth.register
Content-Type: application/json

{
  "email": "user@example.com",
  "phone": "+1234567890",
  "username": "username",
  "password": "StrongPassword123!",
  "displayName": "User Name",
  "language": "en",
  "timezone": "UTC"
}

Response:
{
  "success": true,
  "message": "Registration successful. Please verify your email/phone.",
  "userId": "uuid"
}
```

#### Login
```
POST /api/trpc/auth.login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "StrongPassword123!",
  "rememberMe": true
}

Response:
{
  "user": { ... },
  "accessToken": "jwt_token",
  "refreshToken": "jwt_token",
  "expiresIn": 900
}
```

#### Send OTP
```
POST /api/trpc/auth.sendOTP
Content-Type: application/json

{
  "email": "user@example.com",
  "type": "email_verification"
}

Response:
{
  "success": true,
  "message": "OTP sent successfully",
  "expiresIn": 600
}
```

#### Verify OTP
```
POST /api/trpc/auth.verifyOTP
Content-Type: application/json

{
  "email": "user@example.com",
  "code": "123456",
  "type": "email_verification"
}

Response:
{
  "success": true,
  "message": "OTP verified successfully"
}
```

#### Refresh Token
```
POST /api/trpc/auth.refreshToken
Content-Type: application/json

{
  "refreshToken": "jwt_token"
}

Response:
{
  "accessToken": "jwt_token",
  "refreshToken": "jwt_token",
  "expiresIn": 900
}
```

#### Logout
```
POST /api/trpc/auth.logout
Authorization: Bearer access_token

Response:
{
  "success": true,
  "message": "Logged out successfully"
}
```

#### Get Current User
```
GET /api/trpc/auth.me
Authorization: Bearer access_token

Response:
{
  "id": "uuid",
  "email": "user@example.com",
  "username": "username",
  "role": "user",
  ...
}
```

### Device Management

#### Get Devices
```
GET /api/trpc/auth.getDevices
Authorization: Bearer access_token

Response:
[
  {
    "id": "uuid",
    "deviceName": "Chrome on macOS",
    "deviceType": "web",
    "browser": "Chrome",
    "os": "macOS",
    "ipAddress": "192.168.1.1",
    "isTrusted": false,
    "lastUsedAt": "2024-01-15T10:30:00Z"
  }
]
```

#### Remove Device
```
POST /api/trpc/auth.removeDevice
Authorization: Bearer access_token
Content-Type: application/json

{
  "deviceId": "uuid"
}

Response:
{
  "success": true,
  "message": "Device removed successfully"
}
```

### Login History

#### Get Login History
```
GET /api/trpc/auth.getLoginHistory
Authorization: Bearer access_token

Response:
[
  {
    "id": "uuid",
    "status": "success",
    "method": "email",
    "ipAddress": "192.168.1.1",
    "browser": "Chrome",
    "os": "macOS",
    "country": "US",
    "city": "San Francisco",
    "createdAt": "2024-01-15T10:30:00Z"
  }
]
```

### Password Management

#### Request Password Reset
```
POST /api/trpc/auth.requestPasswordReset
Content-Type: application/json

{
  "email": "user@example.com"
}

Response:
{
  "success": true,
  "message": "Password reset link sent to email"
}
```

#### Reset Password
```
POST /api/trpc/auth.resetPassword
Content-Type: application/json

{
  "token": "reset_token",
  "newPassword": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}

Response:
{
  "success": true,
  "message": "Password reset successfully"
}
```

#### Change Password
```
POST /api/trpc/auth.changePassword
Authorization: Bearer access_token
Content-Type: application/json

{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}

Response:
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

## Frontend Integration

### Setup

1. **Install dependencies**
```bash
npm install react-hook-form zod @hookform/resolvers sonner
```

2. **Setup Auth Context**
```tsx
import { AuthProvider } from './contexts/AuthContext';

export function App() {
  return (
    <AuthProvider>
      {/* Your routes */}
    </AuthProvider>
  );
}
```

3. **Use Auth Hook**
```tsx
import { useAuth } from './contexts/AuthContext';

export function MyComponent() {
  const { user, isAuthenticated, logout } = useAuth();

  if (!isAuthenticated) return <div>Not logged in</div>;

  return (
    <div>
      <p>Welcome, {user?.displayName}</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

### Protected Routes

```tsx
import { ProtectedRoute } from './components/ProtectedRoute';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole={['admin']}>
            <AdminPanel />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
```

### Form Validation

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from './shared/validation';

export function LoginForm() {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('email')} />
      {errors.email && <span>{errors.email.message}</span>}
    </form>
  );
}
```

---

## Security

### Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### Rate Limiting

| Endpoint | Limit | Window |
|----------|-------|--------|
| Login | 5 attempts | 15 minutes |
| OTP Verification | 5 attempts | 1 hour |
| Password Reset | 3 attempts | 1 hour |
| General API | 100 requests | 15 minutes |

### Token Expiration

| Token | Expiry |
|-------|--------|
| Access Token | 15 minutes |
| Refresh Token | 7 days |
| OTP | 10 minutes |
| Password Reset | 1 hour |
| Session | 30 days |

### CSRF Protection

All state-changing requests require CSRF token:
```
X-CSRF-Token: token_value
```

### IP Blocking

- Automatic blocking after 10 failed login attempts
- Block duration: 1 hour
- Manual IP blocking available for admins

---

## Configuration

### Environment Variables

```env
# JWT
JWT_SECRET=your-secret-key-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-min-32-chars

# OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
FACEBOOK_APP_ID=your-facebook-app-id
FACEBOOK_APP_SECRET=your-facebook-app-secret

# Email (for OTP and password reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# SMS (for OTP)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Redis (for session storage)
REDIS_URL=redis://localhost:6379

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
```

---

## Troubleshooting

### Common Issues

#### "Invalid credentials"
- Check email/phone and password
- Ensure account is not banned
- Check if account is verified (if required)

#### "OTP expired"
- Request new OTP
- OTP valid for 10 minutes only

#### "Too many login attempts"
- Wait 15 minutes
- Try from different IP address
- Contact support

#### "Token expired"
- Use refresh token to get new access token
- Re-login if refresh token also expired

#### "CSRF token invalid"
- Ensure X-CSRF-Token header is sent
- Token must match cookie value

### Debug Mode

Enable debug logging:
```env
DEBUG=auth:*
```

View logs:
```bash
tail -f .manus-logs/devserver.log
```

---

## Best Practices

1. **Always use HTTPS** in production
2. **Store tokens securely** (HttpOnly cookies or secure storage)
3. **Rotate refresh tokens** regularly
4. **Implement 2FA** for sensitive operations
5. **Monitor login history** for suspicious activity
6. **Use strong passwords** and enforce requirements
7. **Implement rate limiting** to prevent brute force
8. **Log all authentication events** for audit trail
9. **Keep dependencies updated** for security patches
10. **Use environment variables** for secrets

---

## Support

For issues or questions:
- Check this documentation
- Review test files for examples
- Check browser console for errors
- Review server logs: `.manus-logs/devserver.log`
- Open GitHub issue with details

---

**Last Updated**: May 28, 2026
