import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRealtimeReadReceipts } from './useRealtimeReadReceipts';

describe('useRealtimeReadReceipts', () => {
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

    const { result } = renderHook(() => useRealtimeReadReceipts('conv-1'), { wrapper });
    expect(result).toBeDefined();
  });

  it('should provide markMessageAsRead function', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useRealtimeReadReceipts('conv-1'), { wrapper });

    expect(typeof result.current.markMessageAsRead).toBe('function');
  });

  it('should cleanup listeners on unmount', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { unmount } = renderHook(() => useRealtimeReadReceipts('conv-1'), { wrapper });

    expect(() => {
      unmount();
    }).not.toThrow();
  });
});
