import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useRealtimeTyping } from './useRealtimeTyping';

describe('useRealtimeTyping', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should initialize with empty typing users', () => {
    const { result } = renderHook(() => useRealtimeTyping('conv-1'));

    expect(result.current.typingUsers).toEqual([]);
  });

  it('should provide startTyping and stopTyping functions', () => {
    const { result } = renderHook(() => useRealtimeTyping('conv-1'));

    expect(typeof result.current.startTyping).toBe('function');
    expect(typeof result.current.stopTyping).toBe('function');
  });

  it('should cleanup on unmount', () => {
    const { unmount } = renderHook(() => useRealtimeTyping('conv-1'));

    expect(() => {
      unmount();
    }).not.toThrow();
  });

  it('should handle typing timeout', async () => {
    const { result } = renderHook(() => useRealtimeTyping('conv-1'));

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(result.current.typingUsers).toEqual([]);
    });
  });
});
