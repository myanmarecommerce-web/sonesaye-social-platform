import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';

// Create a test query client
export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

// Custom render function with providers
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  queryClient?: QueryClient;
}

export function renderWithProviders(
  ui: ReactElement,
  {
    queryClient = createTestQueryClient(),
    ...renderOptions
  }: CustomRenderOptions = {}
) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  }

  return {
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
    queryClient,
  };
}

// Mock API responses
export const mockApiResponse = <T,>(data: T, delay = 0) =>
  new Promise<T>(resolve => setTimeout(() => resolve(data), delay));

export const mockApiError = (error: Error, delay = 0) =>
  new Promise((_, reject) => setTimeout(() => reject(error), delay));

// Mock authentication
export const mockAuthUser = {
  id: 'test-user-123',
  email: 'test@example.com',
  name: 'Test User',
  avatar: 'https://example.com/avatar.jpg',
  role: 'user' as const,
};

export const mockAuthContext = {
  user: mockAuthUser,
  isLoading: false,
  isAuthenticated: true,
  login: vi.fn(),
  logout: vi.fn(),
  signup: vi.fn(),
};

// Mock Socket.IO
export const mockSocket = {
  on: vi.fn(),
  off: vi.fn(),
  emit: vi.fn(),
  connect: vi.fn(),
  disconnect: vi.fn(),
  connected: true,
  id: 'socket-123',
};

// Mock fetch
export const mockFetch = (response: any, status = 200) => {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(response),
      text: () => Promise.resolve(JSON.stringify(response)),
      blob: () => Promise.resolve(new Blob()),
    } as Response)
  );
};

// Mock IntersectionObserver for infinite scroll tests
export const mockIntersectionObserver = () => {
  const mockIntersectionObserver = vi.fn();
  mockIntersectionObserver.mockReturnValue({
    observe: () => null,
    unobserve: () => null,
    disconnect: () => null,
  });
  window.IntersectionObserver = mockIntersectionObserver as any;
};

// Mock ResizeObserver
export const mockResizeObserver = () => {
  const mockResizeObserver = vi.fn();
  mockResizeObserver.mockReturnValue({
    observe: () => null,
    unobserve: () => null,
    disconnect: () => null,
  });
  window.ResizeObserver = mockResizeObserver as any;
};

// Test data generators
export const generateMockUser = (overrides = {}) => ({
  id: 'user-' + Math.random().toString(36).substr(2, 9),
  email: 'user@example.com',
  name: 'Test User',
  avatar: 'https://example.com/avatar.jpg',
  role: 'user' as const,
  ...overrides,
});

export const generateMockPost = (overrides = {}) => ({
  id: 'post-' + Math.random().toString(36).substr(2, 9),
  content: 'Test post content',
  authorId: 'user-123',
  createdAt: new Date(),
  likes: 0,
  comments: 0,
  shares: 0,
  ...overrides,
});

export const generateMockMessage = (overrides = {}) => ({
  id: 'msg-' + Math.random().toString(36).substr(2, 9),
  conversationId: 'conv-123',
  senderId: 'user-123',
  content: 'Test message',
  type: 'text' as const,
  createdAt: new Date(),
  ...overrides,
});

export const generateMockProduct = (overrides = {}) => ({
  id: 'product-' + Math.random().toString(36).substr(2, 9),
  name: 'Test Product',
  description: 'Test product description',
  price: 99.99,
  sellerId: 'seller-123',
  category: 'electronics',
  image: 'https://example.com/product.jpg',
  stock: 10,
  rating: 4.5,
  ...overrides,
});

// Async utilities
export const waitForAsync = () =>
  new Promise(resolve => setTimeout(resolve, 0));

export const waitForElement = async (
  callback: () => HTMLElement | null,
  options = { timeout: 1000 }
) => {
  const startTime = Date.now();
  while (Date.now() - startTime < options.timeout) {
    const element = callback();
    if (element) return element;
    await waitForAsync();
  }
  throw new Error('Element not found within timeout');
};

// Re-export everything from React Testing Library
export * from '@testing-library/react';
export { default as userEvent } from '@testing-library/user-event';
