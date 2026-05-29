# Testing Guide - Myanmarecommerce Social Media Platform

## Overview

This guide provides comprehensive testing standards, patterns, and best practices for the Myanmarecommerce platform. All tests are written using Vitest, React Testing Library, and follow industry best practices for quality assurance.

---

## Test Setup

### Configuration Files

**vitest.config.ts** - Main Vitest configuration
- Environment: jsdom (browser environment)
- Coverage targets: 80% lines, functions, statements; 75% branches
- Reporters: verbose, HTML
- Timeout: 10 seconds

**test/setup.ts** - Global test setup
- Cleanup after each test
- Mock window APIs (matchMedia, IntersectionObserver, ResizeObserver)
- Mock storage (localStorage, sessionStorage)
- Console error suppression

**test/test-utils.tsx** - Reusable test utilities
- Custom render function with providers
- Mock API responses and errors
- Mock authentication context
- Mock Socket.IO
- Test data generators

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:coverage

# Run specific test file
pnpm test src/components/Button.test.tsx

# Run tests matching pattern
pnpm test --grep "Button"
```

---

## Testing Patterns

### Component Unit Tests

**Location**: `src/components/__tests__/Component.test.tsx`

**Pattern**:
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../Button';

describe('Button Component', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('calls onClick handler when clicked', async () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    
    await userEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Click</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
```

### Integration Tests

**Location**: `src/pages/__tests__/Login.integration.test.tsx`

**Pattern**:
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderWithProviders, mockApiResponse, screen } from '@/test/test-utils';
import { LoginPage } from '../LoginPage';

describe('Login Flow Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('completes login flow successfully', async () => {
    const mockUser = { id: '123', email: 'test@example.com' };
    global.fetch = vi.fn(() =>
      mockApiResponse({ success: true, user: mockUser })
    );

    renderWithProviders(<LoginPage />);
    
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const submitButton = screen.getByRole('button', { name: /login/i });

    await userEvent.type(emailInput, 'test@example.com');
    await userEvent.type(passwordInput, 'password123');
    await userEvent.click(submitButton);

    expect(screen.getByText(/welcome/i)).toBeInTheDocument();
  });
});
```

### API Contract Tests

**Location**: `src/services/__tests__/api.contract.test.ts`

**Pattern**:
```typescript
import { describe, it, expect } from 'vitest';
import { AuthService } from '../auth.service';

describe('AuthService API Contracts', () => {
  it('login returns user with required fields', async () => {
    const response = await AuthService.login('test@example.com', 'password');
    
    expect(response).toHaveProperty('user');
    expect(response.user).toHaveProperty('id');
    expect(response.user).toHaveProperty('email');
    expect(response.user).toHaveProperty('name');
    expect(response).toHaveProperty('token');
  });

  it('signup validates email format', async () => {
    await expect(
      AuthService.signup('invalid-email', 'password')
    ).rejects.toThrow('Invalid email');
  });
});
```

### Real-time Tests

**Location**: `src/hooks/__tests__/useRealtimeConnection.test.ts`

**Pattern**:
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useRealtimeConnection } from '../useRealtimeConnection';
import { mockSocket } from '@/test/test-utils';

describe('useRealtimeConnection Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('connects to socket on mount', () => {
    renderHook(() => useRealtimeConnection({ token: 'test-token' }));
    
    expect(mockSocket.connect).toHaveBeenCalled();
  });

  it('emits event correctly', () => {
    const { result } = renderHook(() => useRealtimeConnection({ token: 'test-token' }));
    
    act(() => {
      result.current.emit('test:event', { data: 'test' });
    });
    
    expect(mockSocket.emit).toHaveBeenCalledWith('test:event', { data: 'test' });
  });
});
```

---

## Test Coverage Goals

| Category | Target | Current |
|----------|--------|---------|
| Statements | 80% | TBD |
| Branches | 75% | TBD |
| Functions | 80% | TBD |
| Lines | 80% | TBD |

### Coverage by Module

| Module | Target | Priority |
|--------|--------|----------|
| Authentication | 90% | High |
| Components | 85% | High |
| Hooks | 85% | High |
| Services | 80% | High |
| Utils | 75% | Medium |
| Pages | 70% | Medium |

---

## Test Data Factories

### User Factory

```typescript
import { generateMockUser } from '@/test/test-utils';

// Basic user
const user = generateMockUser();

// Custom user
const admin = generateMockUser({ role: 'admin', name: 'Admin User' });
```

### Post Factory

```typescript
import { generateMockPost } from '@/test/test-utils';

const post = generateMockPost({
  content: 'Custom post',
  likes: 100,
});
```

### Message Factory

```typescript
import { generateMockMessage } from '@/test/test-utils';

const message = generateMockMessage({
  content: 'Hello world',
  type: 'text',
});
```

### Product Factory

```typescript
import { generateMockProduct } from '@/test/test-utils';

const product = generateMockProduct({
  name: 'Laptop',
  price: 999.99,
  stock: 5,
});
```

---

## Mocking Strategies

### API Mocking

```typescript
import { mockApiResponse, mockApiError } from '@/test/test-utils';

// Mock successful response
await mockApiResponse({ success: true }, 100); // 100ms delay

// Mock error response
await mockApiError(new Error('API Error'), 100);
```

### Socket.IO Mocking

```typescript
import { mockSocket } from '@/test/test-utils';

// Mock socket events
mockSocket.on.mockImplementation((event, callback) => {
  if (event === 'message:new') {
    callback({ id: '1', content: 'Test' });
  }
});
```

### Authentication Mocking

```typescript
import { mockAuthContext } from '@/test/test-utils';

// Use in tests
const { user, isAuthenticated } = mockAuthContext;
```

---

## Best Practices

### 1. Use Semantic Queries

```typescript
// ✅ Good - uses semantic queries
screen.getByRole('button', { name: /submit/i });
screen.getByLabelText(/email/i);
screen.getByPlaceholderText(/search/i);

// ❌ Bad - uses implementation details
screen.getByTestId('submit-btn');
screen.getByClassName('email-input');
```

### 2. Test User Behavior

```typescript
// ✅ Good - tests user interaction
await userEvent.click(button);
await userEvent.type(input, 'text');

// ❌ Bad - tests implementation
fireEvent.click(button);
input.value = 'text';
```

### 3. Avoid Testing Implementation Details

```typescript
// ✅ Good - tests output
expect(screen.getByText('Success')).toBeInTheDocument();

// ❌ Bad - tests internal state
expect(component.state.isLoading).toBe(false);
```

### 4. Use Descriptive Test Names

```typescript
// ✅ Good - describes what should happen
it('displays error message when login fails', () => {});

// ❌ Bad - vague description
it('handles error', () => {});
```

### 5. Keep Tests Isolated

```typescript
// ✅ Good - each test is independent
describe('Button', () => {
  it('renders', () => {});
  it('handles click', () => {});
});

// ❌ Bad - tests depend on each other
describe('Button', () => {
  let button;
  it('renders', () => {
    button = render(<Button />);
  });
  it('handles click', () => {
    // Depends on previous test
    userEvent.click(button);
  });
});
```

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '22'
      
      - name: Install dependencies
        run: pnpm install
      
      - name: Run tests
        run: pnpm test:coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
```

---

## Debugging Tests

### Debug Mode

```typescript
import { screen, debug } from '@testing-library/react';

// Print DOM
debug();

// Print specific element
debug(screen.getByRole('button'));
```

### Verbose Logging

```bash
pnpm test --reporter=verbose
```

### Watch Mode

```bash
pnpm test:watch
```

---

## Common Issues & Solutions

### Issue: "Cannot find module" errors

**Solution**: Check path aliases in `vitest.config.ts`

### Issue: Tests timeout

**Solution**: Increase timeout in vitest.config.ts or specific test

```typescript
it('slow test', async () => {
  // test code
}, 20000); // 20 second timeout
```

### Issue: Mock not working

**Solution**: Clear mocks between tests

```typescript
beforeEach(() => {
  vi.clearAllMocks();
});
```

### Issue: Async state not updating

**Solution**: Use `waitFor` from React Testing Library

```typescript
import { waitFor } from '@testing-library/react';

await waitFor(() => {
  expect(screen.getByText('Loaded')).toBeInTheDocument();
});
```

---

## Performance Testing

### Component Render Performance

```typescript
import { performance } from 'perf_hooks';

it('renders quickly', () => {
  const start = performance.now();
  render(<HeavyComponent />);
  const end = performance.now();
  
  expect(end - start).toBeLessThan(100); // < 100ms
});
```

---

## Accessibility Testing

### ARIA Testing

```typescript
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

it('has no accessibility violations', async () => {
  const { container } = render(<Component />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

---

## Test Reporting

### Coverage Report

```bash
pnpm test:coverage
```

Generates:
- `coverage/index.html` - HTML report
- `coverage/lcov.info` - LCOV format for CI
- Console summary

---

## Continuous Improvement

### Monthly Review

- [ ] Review coverage metrics
- [ ] Identify untested code paths
- [ ] Update test data factories
- [ ] Refactor flaky tests
- [ ] Update documentation

---

**Last Updated**: May 2026
**Status**: Production Ready
**Next Phase**: Stories Foundation Implementation
