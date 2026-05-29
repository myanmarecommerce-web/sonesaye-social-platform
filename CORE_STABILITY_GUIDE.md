# Core Stability Guide

## Overview

This guide documents the Core Stability phase implementation, which establishes a solid foundation for the platform before expanding feature complexity.

---

## 1. Rate Limiting

### Implementation

Rate limiting is implemented using an in-memory store with automatic cleanup. For production, migrate to Redis for distributed rate limiting.

**Location**: `server/middleware/rate-limit.ts`

### Available Limiters

```typescript
// Global: 1000 requests per 15 minutes
globalRateLimiter

// Auth: 5 login attempts per 15 minutes
authRateLimiter

// Sign-up: 3 sign-ups per hour per IP
signUpRateLimiter

// OTP: 3 OTP requests per 10 minutes
otpRateLimiter

// API: 100 requests per minute per user
apiRateLimiter

// Search: 30 searches per minute
searchRateLimiter

// Upload: 10 uploads per hour per user
uploadRateLimiter
```

### Usage

```typescript
import { authRateLimiter, apiRateLimiter } from '@/middleware/rate-limit';

// Apply to specific routes
app.post('/auth/login', authRateLimiter, loginHandler);
app.get('/api/posts', apiRateLimiter, getPostsHandler);
```

### Response Headers

Rate limiters automatically add these headers:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1234567890
```

---

## 2. Input Sanitization

### Implementation

Input sanitization prevents XSS, SQL injection, and other input-based attacks.

**Location**: `server/utils/sanitize.ts`

### Available Functions

```typescript
// HTML sanitization (allows safe tags)
sanitizeHTML(input)

// Plain text (removes all HTML)
sanitizeText(input)

// Email validation and normalization
sanitizeEmail(input)

// Phone number validation
sanitizePhone(input)

// URL validation
sanitizeURL(input)

// Username validation
sanitizeUsername(input)

// Search query sanitization
sanitizeSearchQuery(input)

// URL-friendly slug
sanitizeSlug(input)

// JSON validation
sanitizeJSON(input)

// Recursive object sanitization
sanitizeObject(obj, options)

// Database string escaping
escapeDatabaseString(input)

// File upload validation
sanitizeFileUpload(file)
```

### Usage

```typescript
import { sanitizeText, sanitizeEmail, sanitizeObject } from '@/utils/sanitize';

// Sanitize user input
const title = sanitizeText(userInput.title);
const email = sanitizeEmail(userInput.email);

// Sanitize entire object
const sanitized = sanitizeObject(userInput, { sanitizeHTML: false });
```

---

## 3. Responsive Layout System

### Breakpoints

```typescript
const BREAKPOINTS = {
  xs: 320,    // Mobile
  sm: 640,    // Small mobile
  md: 768,    // Tablet
  lg: 1024,   // Desktop
  xl: 1280,   // Large desktop
  '2xl': 1536 // Ultra-wide
};
```

### Responsive Utilities

**Location**: `client/src/utils/responsive.ts`

```typescript
// Device detection
deviceDetection.isMobile()
deviceDetection.isTablet()
deviceDetection.isDesktop()
deviceDetection.isTouchDevice()

// Responsive classes
responsiveClasses.gridResponsive
responsiveClasses.paddingResponsive
responsiveClasses.flexResponsive

// Spacing scale
spacingScale.xs  // gap-1 p-1
spacingScale.md  // gap-4 p-4
spacingScale.xl  // gap-8 p-8

// Font sizes
fontSizeScale.sm  // text-sm sm:text-base
fontSizeScale.lg  // text-lg sm:text-xl
```

### Usage

```tsx
import { responsiveClasses, deviceDetection } from '@/utils/responsive';

export function MyComponent() {
  const isMobile = deviceDetection.isMobile();

  return (
    <div className={responsiveClasses.gridResponsive}>
      {/* Responsive grid layout */}
    </div>
  );
}
```

---

## 4. Empty States

### Available Components

**Location**: `client/src/components/shared/feedback/EmptyStates.tsx`

```typescript
// Generic empty state
<EmptyState
  icon="📝"
  title="No posts"
  description="Start sharing"
  action={{ label: 'Create', onClick: () => {} }}
/>

// Specific empty states
<NoPostsEmpty onCreatePost={handleCreate} />
<NoMessagesEmpty onStartChat={handleChat} />
<NoResultsEmpty query="search term" onClear={handleClear} />
<NoSavedEmpty onExplore={handleExplore} />
<NoGroupsEmpty onCreateGroup={handleCreate} onDiscover={handleDiscover} />

// Error and loading states
<ErrorState
  title="Something went wrong"
  description="Please try again"
  action={{ label: 'Retry', onClick: () => {} }}
/>

<LoadingState message="Loading..." />
```

### Usage

```tsx
import { NoPostsEmpty } from '@/components/shared/feedback/EmptyStates';

export function Feed() {
  const { data: posts, isLoading } = useQuery();

  if (isLoading) return <LoadingState />;
  if (!posts?.length) return <NoPostsEmpty onCreatePost={handleCreate} />;

  return <PostsList posts={posts} />;
}
```

---

## 5. Accessibility Audit

### WCAG 2.1 AA Compliance

All components follow WCAG 2.1 AA standards:

- ✅ Semantic HTML elements
- ✅ ARIA labels and roles
- ✅ Keyboard navigation
- ✅ Color contrast (4.5:1 for text)
- ✅ Focus indicators
- ✅ Screen reader support

### Accessibility Utilities

**Location**: `client/src/utils/accessibility.ts`

```typescript
// Announce to screen readers
announceToScreenReader(message, 'polite' | 'assertive')

// Generate unique IDs
generateId(prefix)

// Get accessible label
getAccessibleLabel(text)

// Focus management
setFocus(element)
```

### Checklist

- [ ] All interactive elements are keyboard accessible
- [ ] All images have alt text
- [ ] Color is not the only means of conveying information
- [ ] Forms have associated labels
- [ ] Error messages are announced to screen readers
- [ ] Focus is visible and logical
- [ ] Page structure is semantic

---

## 6. Error Boundaries

### Implementation

**Location**: `client/src/components/shared/feedback/ErrorBoundary.tsx`

```tsx
import { ErrorBoundary } from '@/components/shared/feedback/ErrorBoundary';

export function App() {
  return (
    <ErrorBoundary>
      <YourApp />
    </ErrorBoundary>
  );
}
```

### Features

- Catches React component errors
- Displays fallback UI
- Logs errors for debugging
- Prevents app crash

---

## 7. Component Testing

### Test Structure

```typescript
// Location: component.test.tsx
import { render, screen } from '@testing-library/react';
import { MyComponent } from './MyComponent';

describe('MyComponent', () => {
  it('renders correctly', () => {
    render(<MyComponent />);
    expect(screen.getByText('Expected text')).toBeInTheDocument();
  });

  it('handles user interaction', () => {
    const { getByRole } = render(<MyComponent />);
    const button = getByRole('button', { name: /click me/i });
    fireEvent.click(button);
    // Assert expected behavior
  });
});
```

### Critical Components to Test

- [ ] Authentication pages (Login, Sign-up)
- [ ] Feed components
- [ ] Message components
- [ ] User profile
- [ ] Navigation

---

## 8. API Documentation

### Endpoint Documentation Template

```markdown
## POST /api/auth/login

**Description**: Authenticate user and return JWT token

**Request**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response** (200):
```json
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "user": { "id": "1", "email": "user@example.com" }
}
```

**Errors**:
- 400: Invalid credentials
- 429: Too many login attempts
- 500: Server error
```

### Rate Limits

All endpoints are protected by rate limiting. Check response headers for limits.

---

## 9. Security Review Checklist

### Authentication & Authorization

- [ ] JWT tokens are signed and verified
- [ ] Refresh tokens are stored securely
- [ ] Passwords are hashed with Argon2
- [ ] Session tokens are httpOnly cookies
- [ ] Protected routes verify user authentication

### Input Validation & Sanitization

- [ ] All user inputs are validated
- [ ] HTML is sanitized to prevent XSS
- [ ] Database queries use parameterized statements
- [ ] File uploads are validated

### API Security

- [ ] Rate limiting is enabled
- [ ] CORS is configured correctly
- [ ] API keys are not exposed in frontend
- [ ] Sensitive data is not logged

### Data Protection

- [ ] Sensitive data is encrypted at rest
- [ ] HTTPS is enforced in production
- [ ] Database backups are encrypted
- [ ] User data is not shared with third parties

### Infrastructure

- [ ] Environment variables are not committed
- [ ] Secrets are managed securely
- [ ] Dependencies are up to date
- [ ] Security headers are configured

---

## 10. Deployment Preparation

### Pre-Deployment Checklist

- [ ] All tests pass
- [ ] No console errors or warnings
- [ ] Environment variables are configured
- [ ] Database migrations are applied
- [ ] SSL certificate is valid
- [ ] Backups are configured
- [ ] Monitoring is set up
- [ ] Error tracking is enabled

### Production Configuration

```env
NODE_ENV=production
DATABASE_URL=postgresql://...
JWT_SECRET=<strong-random-secret>
REDIS_URL=redis://...
LOG_LEVEL=info
```

---

## Performance Optimization

### Frontend

- [ ] Code splitting enabled
- [ ] Lazy loading for routes
- [ ] Image optimization
- [ ] CSS minification
- [ ] JavaScript minification

### Backend

- [ ] Database query optimization
- [ ] Caching enabled
- [ ] Connection pooling
- [ ] Compression enabled

---

## Monitoring & Maintenance

### Monitoring

- [ ] Error tracking (Sentry)
- [ ] Performance monitoring (New Relic)
- [ ] Log aggregation (ELK Stack)
- [ ] Uptime monitoring

### Regular Maintenance

- [ ] Update dependencies monthly
- [ ] Review and rotate secrets quarterly
- [ ] Audit logs monthly
- [ ] Performance review quarterly

---

## Next Steps

After Core Stability is complete:

1. **Marketplace System** - Product management and commerce
2. **Groups System** - Community management
3. **Stories System** - Temporary content sharing
4. **Live Streaming** - Real-time video
5. **Memories** - Historical content

---

## Support & Resources

- **Rate Limiting**: See `server/middleware/rate-limit.ts`
- **Sanitization**: See `server/utils/sanitize.ts`
- **Responsive Design**: See `client/src/utils/responsive.ts`
- **Empty States**: See `client/src/components/shared/feedback/EmptyStates.tsx`
- **Accessibility**: See `client/src/utils/accessibility.ts`
- **Error Handling**: See `client/src/utils/errorHandler.ts`

---

**Last Updated**: May 2026
**Status**: Production Ready
