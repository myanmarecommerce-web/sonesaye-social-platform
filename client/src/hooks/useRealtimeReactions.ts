import { useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getSocket,
  addReaction,
  removeReaction,
  onReactionCreated,
  onReactionRemoved,
  removeListener,
} from '@/lib/socket';

interface Reaction {
  conversationId: string;
  messageId: string;
  reactionId: string;
  reactionType: string;
  userId: string;
  timestamp: number;
}

/**
 * Hook to handle realtime reactions
 * Automatically updates the reactions cache when reactions arrive
 */
export function useRealtimeReactions(conversationId: string) {
  const queryClient = useQueryClient();

  const handleReactionCreated = useCallback(
    (data: Reaction) => {
      if (data.conversationId !== conversationId) return;

      // Invalidate the reactions query to trigger a refetch
      queryClient.invalidateQueries({
        queryKey: ['reactions', data.conversationId, data.messageId],
      });
    },
    [conversationId, queryClient]
  );

  const handleReactionRemoved = useCallback(
    (data: Reaction) => {
      if (data.conversationId !== conversationId) return;

      // Invalidate the reactions query to trigger a refetch
      queryClient.invalidateQueries({
        queryKey: ['reactions', data.conversationId, data.messageId],
      });
    },
    [conversationId, queryClient]
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Register event listeners
    onReactionCreated(handleReactionCreated);
    onReactionRemoved(handleReactionRemoved);

    // Cleanup
    return () => {
      removeListener('reaction.created', handleReactionCreated);
      removeListener('reaction.removed', handleReactionRemoved);
    };
  }, [handleReactionCreated, handleReactionRemoved]);

  return {
    addReaction: (messageId: string, reactionType: string) =>
      addReaction(conversationId, messageId, reactionType),
    removeReaction: (messageId: string, reactionType: string) =>
      removeReaction(conversationId, messageId, reactionType),
  };
}
