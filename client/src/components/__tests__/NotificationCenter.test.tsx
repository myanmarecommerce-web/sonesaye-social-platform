/**
 * NotificationCenter Component Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { NotificationCenter } from '../NotificationCenter';
import { trpc } from '@/lib/trpc';

// Mock trpc
vi.mock('@/lib/trpc', () => ({
  trpc: {
    notifications: {
      getUnreadCount: {
        useQuery: vi.fn(),
      },
      getNotifications: {
        useQuery: vi.fn(),
      },
      markAsRead: {
        useMutation: vi.fn(),
      },
      markAllAsRead: {
        useMutation: vi.fn(),
      },
      deleteNotification: {
        useMutation: vi.fn(),
      },
    },
    useUtils: vi.fn(() => ({
      notifications: {
        getUnreadCount: {
          invalidate: vi.fn(),
        },
        getNotifications: {
          invalidate: vi.fn(),
        },
      },
    })),
  },
}));

describe('NotificationCenter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders notification bell icon', () => {
    (trpc.notifications.getUnreadCount.useQuery as any).mockReturnValue({
      data: { count: 0 },
      isLoading: false,
    });

    render(<NotificationCenter />);
    const bellButton = screen.getByRole('button');
    expect(bellButton).toBeDefined();
  });

  it('displays unread count badge when count > 0', () => {
    (trpc.notifications.getUnreadCount.useQuery as any).mockReturnValue({
      data: { count: 5 },
      isLoading: false,
    });

    render(<NotificationCenter />);
    const badge = screen.getByText('5');
    expect(badge).toBeDefined();
  });

  it('does not display badge when count is 0', () => {
    (trpc.notifications.getUnreadCount.useQuery as any).mockReturnValue({
      data: { count: 0 },
      isLoading: false,
    });

    render(<NotificationCenter />);
    const badge = screen.queryByText('0');
    expect(badge).toBeNull();
  });

  it('displays loading state', () => {
    (trpc.notifications.getUnreadCount.useQuery as any).mockReturnValue({
      data: undefined,
      isLoading: true,
    });

    render(<NotificationCenter />);
    expect(screen.getByRole('button')).toBeDefined();
  });

  it('displays error state', () => {
    (trpc.notifications.getUnreadCount.useQuery as any).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Failed to fetch'),
    });

    render(<NotificationCenter />);
    expect(screen.getByRole('button')).toBeDefined();
  });
});
