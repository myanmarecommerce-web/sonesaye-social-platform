import { useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getSocket,
  markMessageAsRead,
  onReadReceiptUpdated,
  removeListener,
} from '@/lib/socket';

interface ReadReceipt {
  conversationId: string;
  messageId: string;
  userId: string;
  timestamp: number;
}

/**
 * Hook to handle realtime read receipts
 * Automatically updates the read receipt cache when receipts arrive
 */
export function useRealtimeReadReceipts(conversationId: string) {
  const queryClient = useQueryClient();

  const handleReadReceiptUpdated = useCallback(
    (data: ReadReceipt) => {
      if (data.conversationId !== conversationId) return;

      // Invalidate the read receipts query to trigger a refetch
      queryClient.invalidateQueries({
        queryKey: ['readReceipts', data.conversationId],
      });
    },
    [conversationId, queryClient]
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Register event listener
    onReadReceiptUpdated(handleReadReceiptUpdated);

    // Cleanup
    return () => {
      removeListener('read.receipt.updated', handleReadReceiptUpdated);
    };
  }, [handleReadReceiptUpdated]);

  return {
    markMessageAsRead: (messageId: string) => markMessageAsRead(conversationId, messageId),
  };
}
