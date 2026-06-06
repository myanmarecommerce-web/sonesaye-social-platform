import { useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getSocket,
  onMessageCreated,
  onMessageUpdated,
  onMessageDeleted,
  removeListener,
} from '@/lib/socket';

interface RealtimeMessage {
  conversationId: string;
  messageId: string;
  senderId: string;
  content: string;
  timestamp: number;
}

/**
 * Hook to handle realtime message updates
 * Automatically updates the message cache when new messages arrive
 */
export function useRealtimeMessages() {
  const queryClient = useQueryClient();

  const handleMessageCreated = useCallback(
    (data: RealtimeMessage) => {
      // Invalidate the messages query to trigger a refetch
      queryClient.invalidateQueries({
        queryKey: ['messages', data.conversationId],
      });
    },
    [queryClient]
  );

  const handleMessageUpdated = useCallback(
    (data: RealtimeMessage) => {
      // Invalidate the messages query to trigger a refetch
      queryClient.invalidateQueries({
        queryKey: ['messages', data.conversationId],
      });
    },
    [queryClient]
  );

  const handleMessageDeleted = useCallback(
    (data: { conversationId: string; messageId: string }) => {
      // Invalidate the messages query to trigger a refetch
      queryClient.invalidateQueries({
        queryKey: ['messages', data.conversationId],
      });
    },
    [queryClient]
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Register event listeners
    onMessageCreated(handleMessageCreated);
    onMessageUpdated(handleMessageUpdated);
    onMessageDeleted(handleMessageDeleted);

    // Cleanup
    return () => {
      removeListener('message.created', handleMessageCreated);
      removeListener('message.updated', handleMessageUpdated);
      removeListener('message.deleted', handleMessageDeleted);
    };
  }, [handleMessageCreated, handleMessageUpdated, handleMessageDeleted]);
}
