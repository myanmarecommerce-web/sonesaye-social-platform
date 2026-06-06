import { useState, useEffect, useCallback } from 'react';
import {
  getSocket,
  startTyping,
  stopTyping,
  onTypingStarted,
  onTypingStopped,
  removeListener,
} from '@/lib/socket';

interface TypingUser {
  userId: string;
  userName: string;
}

/**
 * Hook to handle realtime typing indicators
 * Manages typing state for a conversation
 */
export function useRealtimeTyping(conversationId: string) {
  const [typingUsers, setTypingUsers] = useState<Map<string, TypingUser>>(new Map());
  const typingTimeouts = new Map<string, NodeJS.Timeout>();

  const handleTypingStarted = useCallback(
    (data: { conversationId: string; userId: string; userName: string }) => {
      if (data.conversationId !== conversationId) return;

      // Clear existing timeout for this user
      if (typingTimeouts.has(data.userId)) {
        clearTimeout(typingTimeouts.get(data.userId));
      }

      // Add user to typing list
      setTypingUsers((prev) => {
        const updated = new Map(prev);
        updated.set(data.userId, { userId: data.userId, userName: data.userName });
        return updated;
      });

      // Set timeout to remove user from typing list after 3 seconds
      const timeout = setTimeout(() => {
        setTypingUsers((prev) => {
          const updated = new Map(prev);
          updated.delete(data.userId);
          return updated;
        });
        typingTimeouts.delete(data.userId);
      }, 3000);

      typingTimeouts.set(data.userId, timeout);
    },
    [conversationId, typingTimeouts]
  );

  const handleTypingStopped = useCallback(
    (data: { conversationId: string; userId: string }) => {
      if (data.conversationId !== conversationId) return;

      // Clear timeout for this user
      if (typingTimeouts.has(data.userId)) {
        clearTimeout(typingTimeouts.get(data.userId));
        typingTimeouts.delete(data.userId);
      }

      // Remove user from typing list
      setTypingUsers((prev) => {
        const updated = new Map(prev);
        updated.delete(data.userId);
        return updated;
      });
    },
    [conversationId, typingTimeouts]
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Register event listeners
    onTypingStarted(handleTypingStarted);
    onTypingStopped(handleTypingStopped);

    // Cleanup
    return () => {
      removeListener('typing.started', handleTypingStarted);
      removeListener('typing.stopped', handleTypingStopped);

      // Clear all timeouts
      typingTimeouts.forEach((timeout) => clearTimeout(timeout));
      typingTimeouts.clear();
    };
  }, [handleTypingStarted, handleTypingStopped, typingTimeouts]);

  return {
    typingUsers: Array.from(typingUsers.values()),
    startTyping: () => startTyping(conversationId),
    stopTyping: () => stopTyping(conversationId),
  };
}
