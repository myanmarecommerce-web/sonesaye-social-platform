# 🏗️ Frontend Architecture Refactor Plan

## Executive Summary

This document outlines the comprehensive refactor of the Myanmarecommerce Social Media Platform frontend from a feature-driven architecture to a **production-grade, scalable component-based architecture**. The refactor focuses on stability, maintainability, accessibility, and performance before implementing ERP and Admin systems.

---

## Current State Assessment

### Existing Structure

```
client/src/
├── pages/              # Page components
├── components/         # UI components (mixed concerns)
├── hooks/              # Custom hooks
├── contexts/           # React contexts
├── lib/                # Utilities
├── _core/              # Core functionality
└── index.css           # Global styles
```

### Current Issues

| Issue | Impact | Priority |
|-------|--------|----------|
| Image rendering failures | Broken UI, poor UX | 🔴 Critical |
| No fallback avatar system | Inconsistent avatars | 🟠 High |
| Mixed component concerns | Hard to maintain | 🟠 High |
| No loading states | Poor UX during loading | 🟠 High |
| No error boundaries | App crashes on errors | 🔴 Critical |
| Missing TypeScript types | Type safety issues | 🟠 High |
| No dark mode | Limited accessibility | 🟡 Medium |
| No ARIA labels | Accessibility issues | 🟡 Medium |
| Monolithic layouts | Hard to scale | 🟡 Medium |
| No API layer abstraction | Tight coupling | 🟡 Medium |

---

## Target Architecture

### New Structure

```
client/src/
├── components/
│   ├── shared/              # Reusable components
│   │   ├── ui/              # Base UI components
│   │   ├── layout/          # Layout components
│   │   ├── forms/           # Form components
│   │   └── feedback/        # Loading, error, empty states
│   ├── features/            # Feature-specific components
│   ├── Messenger/
│   ├── Feed/
│   └── Marketplace/
├── hooks/
│   ├── useApi.ts            # API integration
│   ├── useFetch.ts          # Data fetching
│   ├── useLocalStorage.ts   # Local storage
│   ├── useMediaQuery.ts     # Responsive
│   ├── useDebounce.ts       # Debounce
│   ├── useTheme.ts          # Theme management
│   └── index.ts             # Exports
├── contexts/
│   ├── ThemeContext.tsx     # Theme provider
│   ├── AuthContext.tsx      # Auth provider
│   ├── NotificationContext.tsx
│   └── index.ts
├── services/
│   ├── api.ts               # Axios instance
│   ├── interceptors.ts      # Request/response interceptors
│   └── errorHandler.ts      # Error handling
├── types/
│   ├── common.ts            # Common types
│   ├── api.ts               # API types
│   ├── ui.ts                # UI types
│   └── index.ts
├── utils/
│   ├── cn.ts                # Class name utility
│   ├── formatters.ts        # Data formatters
│   ├── validators.ts        # Form validators
│   └── constants.ts         # Constants
├── styles/
│   ├── globals.css          # Global styles
│   ├── variables.css        # CSS variables
│   ├── animations.css       # Animations
│   └── responsive.css       # Responsive styles
├── pages/
│   ├── Home.tsx
│   ├── Feed.tsx
│   ├── Profile.tsx
│   └── ...
├── App.tsx                  # Main app with providers
├── main.tsx
└── index.css
```

---

## Refactor Phases

### Phase 1: Foundation (Weeks 1-2)

**Objectives:**
- Audit all components
- Create architecture documentation
- Setup TypeScript strict mode
- Create base component library

**Deliverables:**
- Architecture documentation
- Component inventory
- TypeScript configuration
- Base UI components (Button, Input, Card)

### Phase 2: Component Library (Weeks 2-3)

**Objectives:**
- Build reusable component library
- Implement shared UI patterns
- Add loading skeletons
- Create modal system

**Deliverables:**
- 30+ reusable components
- Component documentation
- Storybook setup (optional)
- Component usage guide

### Phase 3: Hooks & Services (Weeks 3-4)

**Objectives:**
- Create reusable hooks
- Build API integration layer
- Implement error handling
- Add Axios interceptors

**Deliverables:**
- 10+ custom hooks
- API service layer
- Error handling system
- Request/response interceptors

### Phase 4: Theme & Accessibility (Weeks 4-5)

**Objectives:**
- Implement dark mode
- Add ARIA labels
- Improve keyboard navigation
- Add accessibility features

**Deliverables:**
- Dark mode implementation
- Accessibility audit
- ARIA labels throughout
- Keyboard navigation support

### Phase 5: Responsive & Mobile (Weeks 5-6)

**Objectives:**
- Build mobile bottom navigation
- Implement responsive layouts
- Add mobile optimizations
- Test on multiple devices

**Deliverables:**
- Mobile bottom navigation
- Responsive layout system
- Mobile-first design
- Device testing report

### Phase 6: Polish & Documentation (Weeks 6-7)

**Objectives:**
- Fix image rendering
- Add fallback systems
- Create comprehensive documentation
- Create testing checklist

**Deliverables:**
- Image rendering fixes
- Fallback avatar system
- Frontend documentation
- UI testing checklist

---

## Component Library Structure

### Base Components (Tier 1)

```typescript
// Button variants
<Button variant="primary" size="md" disabled={false}>
  Click me
</Button>

// Input types
<Input type="text" placeholder="Enter text" error="Error message" />

// Card layouts
<Card className="p-4">
  <Card.Header>Title</Card.Header>
  <Card.Body>Content</Card.Body>
  <Card.Footer>Footer</Card.Footer>
</Card>

// Modal system
<Modal open={isOpen} onClose={handleClose}>
  <Modal.Header>Title</Modal.Header>
  <Modal.Body>Content</Modal.Body>
  <Modal.Footer>Actions</Modal.Footer>
</Modal>
```

### Composite Components (Tier 2)

```typescript
// Form components
<FormField label="Email" error={errors.email}>
  <Input type="email" {...register('email')} />
</FormField>

// Loading states
<LoadingSkeleton count={3} />

// Empty states
<EmptyState icon={<Icon />} title="No items" description="Create one" />

// Error states
<ErrorBoundary fallback={<ErrorFallback />}>
  <Component />
</ErrorBoundary>
```

### Layout Components (Tier 3)

```typescript
// Responsive layouts
<ResponsiveGrid columns={{ base: 1, md: 2, lg: 3 }}>
  <Card />
  <Card />
  <Card />
</ResponsiveGrid>

// Sidebar layout
<SidebarLayout sidebar={<Sidebar />} main={<Main />} />

// Header layout
<HeaderLayout header={<Header />} content={<Content />} />
```

---

## Hooks Architecture

### Data Fetching Hooks

```typescript
// useApi - Wrapper around tRPC
const { data, isLoading, error } = useApi('feed.getFollowing', { limit: 20 });

// useFetch - Generic fetch hook
const { data, isLoading, error } = useFetch('/api/posts', { method: 'GET' });

// useMutation - Data mutation
const { mutate, isPending } = useMutation('posts.create', { onSuccess: () => {} });
```

### State Management Hooks

```typescript
// useLocalStorage - Persistent state
const [theme, setTheme] = useLocalStorage('theme', 'light');

// useDebounce - Debounced value
const debouncedSearch = useDebounce(searchQuery, 300);

// useAsync - Async operations
const { data, error, status } = useAsync(() => fetchData());
```

### UI Hooks

```typescript
// useMediaQuery - Responsive queries
const isMobile = useMediaQuery('(max-width: 768px)');

// useTheme - Theme management
const { theme, toggleTheme } = useTheme();

// useDisclosure - Modal/drawer state
const { isOpen, onOpen, onClose } = useDisclosure();
```

---

## API Integration Layer

### Axios Configuration

```typescript
// services/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.VITE_API_URL,
  timeout: 10000,
});

// Request interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized
    }
    return Promise.reject(error);
  }
);

export default api;
```

### Service Layer

```typescript
// services/postService.ts
export const postService = {
  getAll: (params) => api.get('/posts', { params }),
  getById: (id) => api.get(`/posts/${id}`),
  create: (data) => api.post('/posts', data),
  update: (id, data) => api.put(`/posts/${id}`, data),
  delete: (id) => api.delete(`/posts/${id}`),
};
```

---

## Error Handling Strategy

### Global Error Boundary

```typescript
// components/ErrorBoundary.tsx
class ErrorBoundary extends React.Component {
  componentDidCatch(error, errorInfo) {
    console.error('Error caught:', error, errorInfo);
    // Report to error tracking service
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

### API Error Handling

```typescript
// Centralized error handler
const handleApiError = (error) => {
  if (error.response?.status === 400) {
    return 'Invalid request';
  }
  if (error.response?.status === 401) {
    return 'Unauthorized';
  }
  if (error.response?.status === 403) {
    return 'Forbidden';
  }
  if (error.response?.status === 404) {
    return 'Not found';
  }
  if (error.response?.status === 500) {
    return 'Server error';
  }
  return 'Unknown error';
};
```

---

## Theme System

### CSS Variables Approach

```css
/* styles/variables.css */
:root {
  --color-primary: #003366;
  --color-secondary: #FFD700;
  --color-background: #FFFFFF;
  --color-text: #000000;
  --color-border: #E0E0E0;
  
  --spacing-xs: 0.25rem;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --spacing-lg: 1.5rem;
  --spacing-xl: 2rem;
  
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 1rem;
  
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);
}

[data-theme="dark"] {
  --color-primary: #003366;
  --color-background: #1A1A1A;
  --color-text: #FFFFFF;
  --color-border: #333333;
}
```

### React Theme Provider

```typescript
// contexts/ThemeContext.tsx
export const ThemeProvider: React.FC = ({ children }) => {
  const [theme, setTheme] = useLocalStorage('theme', 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
```

---

## Accessibility Standards

### ARIA Implementation

```typescript
// Semantic HTML
<button aria-label="Close modal" onClick={onClose}>
  ×
</button>

// ARIA roles
<div role="status" aria-live="polite" aria-atomic="true">
  {message}
</div>

// ARIA descriptions
<input aria-describedby="email-error" type="email" />
<span id="email-error">{error}</span>
```

### Keyboard Navigation

```typescript
// Keyboard event handling
const handleKeyDown = (e: React.KeyboardEvent) => {
  if (e.key === 'Escape') {
    onClose();
  }
  if (e.key === 'Enter') {
    onSubmit();
  }
};
```

---

## Responsive Design System

### Mobile-First Breakpoints

| Breakpoint | Width | Device |
|-----------|-------|--------|
| `base` | 0px | Mobile |
| `sm` | 640px | Small tablet |
| `md` | 768px | Tablet |
| `lg` | 1024px | Desktop |
| `xl` | 1280px | Large desktop |
| `2xl` | 1536px | Extra large |

### Responsive Components

```typescript
// Responsive grid
<ResponsiveGrid
  columns={{ base: 1, sm: 2, md: 3, lg: 4 }}
  gap={{ base: 2, md: 4 }}
>
  {items.map((item) => <Card key={item.id} {...item} />)}
</ResponsiveGrid>

// Responsive text
<Text
  fontSize={{ base: 'sm', md: 'md', lg: 'lg' }}
  lineHeight={{ base: 1.4, md: 1.6 }}
>
  Responsive text
</Text>
```

---

## Image Rendering Strategy

### Fallback System

```typescript
// components/Image.tsx
export const Image: React.FC<ImageProps> = ({
  src,
  alt,
  fallback = <ImagePlaceholder />,
  ...props
}) => {
  const [error, setError] = useState(false);

  if (error) {
    return fallback;
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setError(true)}
      {...props}
    />
  );
};

// Avatar with fallback
export const Avatar: React.FC<AvatarProps> = ({ src, name }) => {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div className="avatar">
      {src ? (
        <Image src={src} alt={name} fallback={<Initials>{initials}</Initials>} />
      ) : (
        <Initials>{initials}</Initials>
      )}
    </div>
  );
};
```

---

## Testing Checklist

### Component Testing

- [ ] All components render without errors
- [ ] Props are correctly applied
- [ ] Event handlers work correctly
- [ ] Loading states display properly
- [ ] Error states display properly
- [ ] Empty states display properly

### Accessibility Testing

- [ ] All interactive elements are keyboard accessible
- [ ] All images have alt text
- [ ] All form inputs have labels
- [ ] Color contrast meets WCAG standards
- [ ] Screen reader announces content correctly
- [ ] Focus indicators are visible

### Responsive Testing

- [ ] Mobile (320px - 480px)
- [ ] Tablet (481px - 768px)
- [ ] Desktop (769px - 1024px)
- [ ] Large desktop (1025px+)
- [ ] All components adapt correctly
- [ ] Touch targets are 44px minimum

### Performance Testing

- [ ] Components render in < 100ms
- [ ] No unnecessary re-renders
- [ ] Images are optimized
- [ ] Bundle size is reasonable
- [ ] Lighthouse score > 90

### Browser Testing

- [ ] Chrome/Edge (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Mobile browsers (iOS Safari, Chrome Mobile)

---

## Implementation Timeline

| Week | Phase | Deliverables |
|------|-------|--------------|
| 1 | Audit & Plan | Architecture doc, component inventory |
| 2 | Foundation | TypeScript setup, base components |
| 3 | Component Library | 30+ reusable components |
| 4 | Hooks & Services | API layer, custom hooks |
| 5 | Theme & A11y | Dark mode, ARIA labels |
| 6 | Responsive | Mobile nav, responsive layouts |
| 7 | Polish | Image fixes, documentation |

---

## Success Metrics

✅ **Code Quality**
- TypeScript strict mode enabled
- 100% component coverage
- 0 console errors/warnings

✅ **Performance**
- Lighthouse score > 90
- First contentful paint < 2s
- Time to interactive < 3s

✅ **Accessibility**
- WCAG 2.1 AA compliance
- Keyboard navigation 100%
- Screen reader compatible

✅ **Maintainability**
- Component reusability > 80%
- Code duplication < 10%
- Documentation coverage 100%

---

## Next Steps

1. ✅ Review and approve architecture
2. ✅ Setup TypeScript strict mode
3. ✅ Create component inventory
4. ✅ Begin Phase 1 implementation
5. ✅ Weekly progress reviews

---

**Document Version**: 1.0
**Last Updated**: 2026-05-29
**Status**: Ready for Implementation
