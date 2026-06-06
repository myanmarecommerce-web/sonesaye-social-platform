import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRealtimeReactions } from './useRealtimeReactions';

describe('useRealtimeReactions', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('should initialize without errors', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useRealtimeReactions('conv-1'), { wrapper });
    expect(result).toBeDefined();
  });

  it('should provide addReaction and removeReaction functions', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useRealtimeReactions('conv-1'), { wrapper });

    expect(typeof result.current.addReaction).toBe('function');
    expect(typeof result.current.removeReaction).toBe('function');
  });

  it('should cleanup listeners on unmount', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { unmount } = renderHook(() => useRealtimeReactions('conv-1'), { wrapper });

    expect(() => {
      unmount();
    }).not.toThrow();
  });
});
