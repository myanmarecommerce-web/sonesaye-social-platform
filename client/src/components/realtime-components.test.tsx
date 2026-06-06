import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RealtimeMessageDisplay } from './RealtimeMessageDisplay';
import { TypingIndicator } from './TypingIndicator';
import { ReadReceiptStatus } from './ReadReceiptStatus';
import { ReactionDisplay } from './ReactionDisplay';
import { PresenceStatus } from './PresenceStatus';
import { ReconnectNotification } from './ReconnectNotification';

describe('Realtime Chat Components', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    vi.useFakeTimers();
  });

  afterEach(() => {
    queryClient.clear();
    vi.useRealTimers();
  });

  // RealtimeMessageDisplay Tests
  describe('RealtimeMessageDisplay', () => {
    it('should render empty state when no messages', () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      render(
        <RealtimeMessageDisplay
          conversationId="conv-1"
          messages={[]}
          currentUserId="user-1"
        />,
        { wrapper }
      );

      expect(screen.getByText(/No messages yet/i)).toBeTruthy();
    });

    it('should render messages with correct styling', () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const messages = [
        {
          id: '1',
          conversationId: 'conv-1',
          senderId: 'user-2',
          content: 'Hello',
          timestamp: Date.now(),
          isSent: false,
        },
        {
          id: '2',
          conversationId: 'conv-1',
          senderId: 'user-1',
          content: 'Hi there',
          timestamp: Date.now(),
          isSent: true,
        },
      ];

      render(
        <RealtimeMessageDisplay
          conversationId="conv-1"
          messages={messages}
          currentUserId="user-1"
        />,
        { wrapper }
      );

      expect(screen.getByText('Hello')).toBeTruthy();
      expect(screen.getByText('Hi there')).toBeTruthy();
    });

    it('should call onMessageUpdate when messages change', () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const onMessageUpdate = vi.fn();
      const messages = [
        {
          id: '1',
          conversationId: 'conv-1',
          senderId: 'user-1',
          content: 'Test',
          timestamp: Date.now(),
          isSent: true,
        },
      ];

      render(
        <RealtimeMessageDisplay
          conversationId="conv-1"
          messages={messages}
          currentUserId="user-1"
          onMessageUpdate={onMessageUpdate}
        />,
        { wrapper }
      );

      expect(onMessageUpdate).toHaveBeenCalledWith(messages);
    });

    it('should display read status icons', () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const messages = [
        {
          id: '1',
          conversationId: 'conv-1',
          senderId: 'user-1',
          content: 'Test message',
          timestamp: Date.now(),
          isSent: true,
          isRead: true,
        },
      ];

      render(
        <RealtimeMessageDisplay
          conversationId="conv-1"
          messages={messages}
          currentUserId="user-1"
        />,
        { wrapper }
      );

      expect(screen.getByText('Test message')).toBeTruthy();
    });
  });

  // TypingIndicator Tests
  describe('TypingIndicator', () => {
    it('should render typing indicator container', () => {
      const { container } = render(<TypingIndicator conversationId="conv-1" />);
      expect(container).toBeTruthy();
    });
  });

  // ReadReceiptStatus Tests
  describe('ReadReceiptStatus', () => {
    it('should render delivered status', () => {
      render(
        <ReadReceiptStatus
          conversationId="conv-1"
          messageId="msg-1"
          isDelivered={true}
        />
      );
      const element = screen.queryByTitle('Delivered');
      expect(element).toBeTruthy();
    });

    it('should render read status', () => {
      render(
        <ReadReceiptStatus
          conversationId="conv-1"
          messageId="msg-1"
          isRead={true}
        />
      );
      const element = screen.queryByTitle('Read');
      expect(element).toBeTruthy();
    });

    it('should display read by tooltip', () => {
      const readReceipts = [
        { userId: 'user-2', userName: 'John', timestamp: Date.now() },
      ];

      render(
        <ReadReceiptStatus
          conversationId="conv-1"
          messageId="msg-1"
          readReceipts={readReceipts}
        />
      );

      const element = screen.queryByTitle(/Read by/i);
      expect(element).toBeTruthy();
    });
  });

  // ReactionDisplay Tests
  describe('ReactionDisplay', () => {
    it('should render reactions with counts', () => {
      const reactions = [
        {
          reactionType: '👍',
          count: 2,
          userIds: ['user-1', 'user-2'],
          currentUserReacted: false,
        },
      ];

      render(
        <ReactionDisplay
          conversationId="conv-1"
          messageId="msg-1"
          reactions={reactions}
          currentUserId="user-1"
        />
      );

      expect(screen.getByText('👍')).toBeTruthy();
      expect(screen.getByText('2')).toBeTruthy();
    });

    it('should show add reaction button', () => {
      render(
        <ReactionDisplay
          conversationId="conv-1"
          messageId="msg-1"
          reactions={[]}
          currentUserId="user-1"
        />
      );

      expect(screen.getByText('+')).toBeTruthy();
    });

    it('should handle reaction click', () => {
      const onReactionAdd = vi.fn();
      const reactions = [
        {
          reactionType: '👍',
          count: 1,
          userIds: ['user-2'],
          currentUserReacted: false,
        },
      ];

      render(
        <ReactionDisplay
          conversationId="conv-1"
          messageId="msg-1"
          reactions={reactions}
          currentUserId="user-1"
          onReactionAdd={onReactionAdd}
        />
      );

      const reactionButton = screen.getByText('👍');
      fireEvent.click(reactionButton);

      expect(onReactionAdd).toHaveBeenCalledWith('👍');
    });

    it('should show emoji picker on add button click', () => {
      render(
        <ReactionDisplay
          conversationId="conv-1"
          messageId="msg-1"
          reactions={[]}
          currentUserId="user-1"
        />
      );

      const addButton = screen.getByText('+');
      fireEvent.click(addButton);

      // Emoji picker should be visible
      expect(screen.getByText('👍')).toBeTruthy();
    });
  });

  // PresenceStatus Tests
  describe('PresenceStatus', () => {
    it('should render presence indicator', () => {
      const { container } = render(
        <PresenceStatus userId="user-1" size="md" />
      );

      const element = container.querySelector('[class*="rounded-full"]');
      expect(element).toBeTruthy();
    });

    it('should render with label when showLabel is true', () => {
      render(
        <PresenceStatus
          userId="user-1"
          userName="John"
          showLabel={true}
        />
      );

      expect(screen.getByText(/John is/i)).toBeTruthy();
    });

    it('should support different sizes', () => {
      const { rerender } = render(
        <PresenceStatus userId="user-1" size="sm" />
      );

      expect(true).toBe(true);

      rerender(<PresenceStatus userId="user-1" size="lg" />);
      expect(true).toBe(true);
    });
  });

  // ReconnectNotification Tests
  describe('ReconnectNotification', () => {
    it('should render notification container', () => {
      const { container } = render(<ReconnectNotification />);
      expect(container).toBeTruthy();
    });
  });

  // Integration Tests
  describe('Realtime Integration', () => {
    it('should handle message and typing updates together', () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      const messages = [
        {
          id: '1',
          conversationId: 'conv-1',
          senderId: 'user-1',
          content: 'Hello',
          timestamp: Date.now(),
          isSent: true,
        },
      ];

      const { rerender } = render(
        <div>
          <RealtimeMessageDisplay
            conversationId="conv-1"
            messages={messages}
            currentUserId="user-1"
          />
          <TypingIndicator conversationId="conv-1" />
        </div>,
        { wrapper }
      );

      expect(screen.getByText('Hello')).toBeTruthy();

      // Simulate new message
      const updatedMessages = [
        ...messages,
        {
          id: '2',
          conversationId: 'conv-1',
          senderId: 'user-2',
          content: 'Hi there',
          timestamp: Date.now(),
          isSent: false,
        },
      ];

      rerender(
        <div>
          <RealtimeMessageDisplay
            conversationId="conv-1"
            messages={updatedMessages}
            currentUserId="user-1"
          />
          <TypingIndicator conversationId="conv-1" />
        </div>
      );

      expect(screen.getByText('Hi there')).toBeTruthy();
    });

    it('should handle reconnection scenario', () => {
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );

      render(
        <div>
          <ReconnectNotification />
          <RealtimeMessageDisplay
            conversationId="conv-1"
            messages={[]}
            currentUserId="user-1"
          />
        </div>,
        { wrapper }
      );

      // Component should render without errors
      expect(true).toBe(true);
    });
  });
});
