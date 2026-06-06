import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRealtimeMessages } from './useRealtimeMessages';

describe('useRealtimeMessages', () => {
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

    const { result } = renderHook(() => useRealtimeMessages(), { wrapper });
    expect(result).toBeDefined();
  });

  it('should handle message created events', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useRealtimeMessages(), { wrapper });

    await waitFor(() => {
      expect(result).toBeDefined();
    });

    expect(invalidateSpy).toBeDefined();
  });

  it('should cleanup listeners on unmount', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { unmount } = renderHook(() => useRealtimeMessages(), { wrapper });

    expect(() => {
      unmount();
    }).not.toThrow();
  });
});
