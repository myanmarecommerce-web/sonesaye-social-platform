# 🎨 Frontend Component & Architecture Guide

## Overview

This guide documents the production-ready frontend architecture for Myanmarecommerce Social Media Platform. It covers component usage, hooks, utilities, and best practices.

---

## Table of Contents

1. [Component Library](#component-library)
2. [Hooks](#hooks)
3. [Utilities](#utilities)
4. [API Integration](#api-integration)
5. [Theme System](#theme-system)
6. [Accessibility](#accessibility)
7. [Best Practices](#best-practices)

---

## Component Library

### Base Components

#### Button

Versatile button component with multiple variants and sizes.

```tsx
import { Button } from '@/components/shared/ui/Button';

// Basic usage
<Button>Click me</Button>

// Variants
<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="link">Link</Button>
<Button variant="destructive">Delete</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="default">Default</Button>
<Button size="lg">Large</Button>
<Button size="icon">🔔</Button>

// With icons
<Button leftIcon={<Icon />}>Left Icon</Button>
<Button rightIcon={<Icon />}>Right Icon</Button>

// Loading state
<Button isLoading>Loading...</Button>

// Disabled
<Button disabled>Disabled</Button>
```

#### Card

Container component for content grouping.

```tsx
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/shared/ui/Card';

<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
    <CardDescription>Card description</CardDescription>
  </CardHeader>
  <CardContent>
    Card content goes here
  </CardContent>
  <CardFooter>
    <Button>Action</Button>
  </CardFooter>
</Card>
```

#### Input

Text input with error states and accessibility.

```tsx
import { Input } from '@/components/shared/ui/Input';

<Input
  type="text"
  placeholder="Enter text"
  label="Username"
  error={errors.username}
  helperText="Username must be 3-20 characters"
  leftIcon={<Icon />}
  rightIcon={<Icon />}
/>
```

#### Modal

Dialog component with keyboard support.

```tsx
import { Modal, ModalCloseButton } from '@/components/shared/ui/Modal';
import { useDisclosure } from '@/hooks';

const { isOpen, onOpen, onClose } = useDisclosure();

<Modal open={isOpen} onClose={onClose} size="md">
  <Modal.Header>
    <h2>Modal Title</h2>
    <ModalCloseButton onClick={onClose} />
  </Modal.Header>
  <Modal.Body>
    Modal content
  </Modal.Body>
  <Modal.Footer>
    <Button onClick={onClose}>Cancel</Button>
    <Button onClick={handleSubmit}>Submit</Button>
  </Modal.Footer>
</Modal>
```

#### Avatar

User avatar with fallback system.

```tsx
import { Avatar, AvatarGroup } from '@/components/shared/ui/Avatar';

// Single avatar
<Avatar src="https://..." alt="User" name="John Doe" size="md" />

// Avatar group
<AvatarGroup
  avatars={[
    { name: 'John Doe', src: '...' },
    { name: 'Jane Smith', src: '...' },
    { name: 'Bob Johnson', src: '...' },
  ]}
  max={3}
  size="sm"
/>
```

### Feedback Components

#### Skeleton

Loading placeholder.

```tsx
import { Skeleton, PostSkeleton, CardSkeleton } from '@/components/shared/feedback/Skeleton';

// Generic skeleton
<Skeleton count={3} height={20} />

// Specialized skeletons
<PostSkeleton />
<CardSkeleton />
```

#### ErrorBoundary

Catch and handle component errors.

```tsx
import { ErrorBoundary } from '@/components/shared/feedback/ErrorBoundary';

<ErrorBoundary onError={(error, info) => console.error(error)}>
  <YourComponent />
</ErrorBoundary>
```

#### EmptyState

Display when no content available.

```tsx
import { EmptyState } from '@/components/shared/feedback/EmptyState';

<EmptyState
  icon={<Icon />}
  title="No posts yet"
  description="Start by creating your first post"
  action={{
    label: 'Create Post',
    onClick: () => navigate('/create'),
  }}
/>
```

### Layout Components

#### MobileBottomNav

Mobile-optimized bottom navigation.

```tsx
import { MobileBottomNav } from '@/components/shared/layout/MobileBottomNav';
import { Home, Search, Plus, Heart, User } from 'lucide-react';

<MobileBottomNav
  items={[
    { id: 'home', label: 'Home', icon: <Home />, href: '/' },
    { id: 'search', label: 'Search', icon: <Search />, href: '/search' },
    { id: 'create', label: 'Create', icon: <Plus />, href: '/create' },
    { id: 'likes', label: 'Likes', icon: <Heart />, href: '/likes', badge: 5 },
    { id: 'profile', label: 'Profile', icon: <User />, href: '/profile' },
  ]}
/>
```

#### ResponsiveGrid

Responsive grid layout.

```tsx
import { ResponsiveGrid } from '@/components/shared/layout/ResponsiveGrid';

<ResponsiveGrid
  columns={{ base: 1, sm: 2, md: 3, lg: 4 }}
  gap={{ base: 4, md: 6 }}
>
  {items.map(item => <Card key={item.id} {...item} />)}
</ResponsiveGrid>
```

---

## Hooks

### Data Fetching

#### useApi

Wrapper for tRPC procedures.

```tsx
import { useApi } from '@/hooks';

const { data, isLoading, error, refetch } = useApi(
  'feed.getFollowing',
  { limit: 20 },
  {
    skip: false,
    refetchInterval: 30000,
    onSuccess: (data) => console.log('Loaded:', data),
    onError: (error) => console.error('Error:', error),
  }
);

if (isLoading) return <Skeleton />;
if (error) return <ErrorMessage error={error} />;

return <Feed posts={data} />;
```

### State Management

#### useLocalStorage

Persistent state management.

```tsx
import { useLocalStorage } from '@/hooks';

const [theme, setTheme] = useLocalStorage('theme', 'light');
const [favorites, setFavorites] = useLocalStorage('favorites', []);

setTheme('dark');
setFavorites([...favorites, newItem]);
```

#### useDebounce

Debounce values for search, etc.

```tsx
import { useDebounce } from '@/hooks';

const [searchQuery, setSearchQuery] = useState('');
const debouncedQuery = useDebounce(searchQuery, 300);

useEffect(() => {
  // Search API call with debouncedQuery
}, [debouncedQuery]);
```

#### useDisclosure

Modal/drawer state management.

```tsx
import { useDisclosure } from '@/hooks';

const { isOpen, onOpen, onClose, onToggle } = useDisclosure();

<>
  <Button onClick={onOpen}>Open Modal</Button>
  <Modal open={isOpen} onClose={onClose}>
    Content
  </Modal>
</>
```

### UI Hooks

#### useMediaQuery

Responsive media queries.

```tsx
import { useMediaQuery, useIsMobile, useIsTablet } from '@/hooks';

const isMobile = useIsMobile();
const isTablet = useIsTablet();
const isLandscape = useMediaQuery('(orientation: landscape)');

return isMobile ? <MobileLayout /> : <DesktopLayout />;
```

#### useTheme

Theme management.

```tsx
import { useTheme } from '@/contexts/ThemeProvider';

const { theme, setTheme, isDark } = useTheme();

<Button onClick={() => setTheme(isDark ? 'light' : 'dark')}>
  Toggle Theme
</Button>
```

---

## Utilities

### Class Name Merging

```tsx
import { cn } from '@/utils/cn';

const className = cn(
  'px-4 py-2',
  'bg-blue-500',
  isActive && 'bg-blue-700', // Conditional
  customClass // Override
);
```

### Error Handling

```tsx
import { parseApiError, getStatusMessage, isRetriableError } from '@/utils/errorHandler';

try {
  await apiCall();
} catch (error) {
  const apiError = parseApiError(error);
  console.error(apiError.message);
  
  if (isRetriableError(apiError)) {
    // Retry logic
  }
}
```

### Accessibility

```tsx
import {
  generateId,
  isFocusable,
  trapFocus,
  announceToScreenReader,
  getContrastRatio,
} from '@/utils/accessibility';

// Generate unique IDs
const inputId = generateId('input');

// Trap focus in modal
const handleKeyDown = (e) => trapFocus(modalRef.current, e);

// Announce to screen readers
announceToScreenReader('Post created successfully', 'polite');

// Check color contrast
const ratio = getContrastRatio('#003366', '#FFFFFF');
```

---

## API Integration

### Basic Usage

```tsx
import { apiGet, apiPost, apiPut, apiDelete } from '@/services/api';

// GET
const posts = await apiGet('/posts', { params: { limit: 20 } });

// POST
const newPost = await apiPost('/posts', { content: 'Hello' });

// PUT
const updated = await apiPut(`/posts/${id}`, { content: 'Updated' });

// DELETE
await apiDelete(`/posts/${id}`);
```

### Error Handling

```tsx
import { api } from '@/services/api';
import { parseApiError } from '@/utils/errorHandler';

try {
  const data = await apiGet('/posts');
} catch (error) {
  const apiError = parseApiError(error);
  toast.error(apiError.message);
}
```

---

## Theme System

### Using Theme Provider

```tsx
import { ThemeProvider } from '@/contexts/ThemeProvider';

<ThemeProvider>
  <App />
</ThemeProvider>
```

### CSS Variables

Theme colors are defined as CSS variables:

```css
/* Light mode */
--color-primary: #003366
--color-secondary: #FFD700
--color-background: #FFFFFF
--color-foreground: #000000

/* Dark mode */
[data-theme="dark"] {
  --color-background: #0F0F0F
  --color-foreground: #FFFFFF
}
```

Use in components:

```tsx
<div style={{ backgroundColor: 'var(--color-background)' }}>
  Content
</div>
```

---

## Accessibility

### ARIA Labels

```tsx
<button aria-label="Close modal" onClick={onClose}>
  ×
</button>

<input aria-describedby="email-error" type="email" />
<span id="email-error">{error}</span>
```

### Keyboard Navigation

```tsx
const handleKeyDown = (e) => {
  if (e.key === 'Escape') onClose();
  if (e.key === 'Enter') onSubmit();
};
```

### Focus Management

```tsx
const inputRef = useRef<HTMLInputElement>(null);

useEffect(() => {
  inputRef.current?.focus();
}, []);

<input ref={inputRef} />
```

---

## Best Practices

### 1. Component Composition

```tsx
// ❌ Avoid monolithic components
<div>
  {/* 500 lines of code */}
</div>

// ✅ Compose smaller components
<PostCard>
  <PostHeader />
  <PostContent />
  <PostActions />
</PostCard>
```

### 2. Prop Drilling Prevention

```tsx
// ❌ Avoid prop drilling
<Parent theme={theme} user={user} posts={posts}>
  <Child theme={theme} user={user} posts={posts}>
    <GrandChild theme={theme} user={user} posts={posts} />
  </Child>
</Parent>

// ✅ Use context
<ThemeProvider>
  <AuthProvider>
    <App />
  </AuthProvider>
</ThemeProvider>
```

### 3. Memoization

```tsx
import { memo, useMemo, useCallback } from 'react';

// Memoize expensive components
const PostCard = memo(({ post }) => <div>{post.content}</div>);

// Memoize values
const filteredPosts = useMemo(() => posts.filter(p => p.published), [posts]);

// Memoize callbacks
const handleClick = useCallback(() => doSomething(), []);
```

### 4. Error Boundaries

```tsx
<ErrorBoundary>
  <Feed />
</ErrorBoundary>
```

### 5. Loading States

```tsx
{isLoading ? (
  <Skeleton />
) : error ? (
  <ErrorMessage error={error} />
) : (
  <Content data={data} />
)}
```

---

## File Structure

```
client/src/
├── components/
│   ├── shared/
│   │   ├── ui/              # Base UI components
│   │   ├── layout/          # Layout components
│   │   └── feedback/        # Feedback components
│   ├── features/            # Feature-specific components
│   └── ...
├── hooks/                   # Custom hooks
├── contexts/                # React contexts
├── services/                # API services
├── utils/                   # Utility functions
├── styles/                  # Global styles
├── types/                   # TypeScript types
└── pages/                   # Page components
```

---

## Testing

### Component Testing

```tsx
import { render, screen } from '@testing-library/react';
import { Button } from '@/components/shared/ui/Button';

test('renders button with text', () => {
  render(<Button>Click me</Button>);
  expect(screen.getByText('Click me')).toBeInTheDocument();
});
```

### Hook Testing

```tsx
import { renderHook, act } from '@testing-library/react';
import { useDisclosure } from '@/hooks';

test('toggles disclosure state', () => {
  const { result } = renderHook(() => useDisclosure());
  
  act(() => {
    result.current.onOpen();
  });
  
  expect(result.current.isOpen).toBe(true);
});
```

---

## Performance Tips

1. **Code Splitting**: Use React.lazy for route-based splitting
2. **Image Optimization**: Use next-gen formats (WebP)
3. **Memoization**: Memoize expensive components and callbacks
4. **Bundle Analysis**: Monitor bundle size regularly
5. **Lazy Loading**: Load components on demand

---

## Troubleshooting

### Issue: Infinite re-renders

**Solution**: Check for unstable references in dependencies

```tsx
// ❌ Bad
const { data } = useApi('feed', { filters: { type: 'post' } });

// ✅ Good
const filters = useMemo(() => ({ type: 'post' }), []);
const { data } = useApi('feed', filters);
```

### Issue: Memory leaks

**Solution**: Clean up side effects

```tsx
useEffect(() => {
  const subscription = subscribe();
  return () => subscription.unsubscribe();
}, []);
```

### Issue: Stale closures

**Solution**: Use useCallback

```tsx
const handleClick = useCallback(() => {
  doSomething(value);
}, [value]);
```

---

**Last Updated**: 2026-05-29
**Status**: Production Ready
