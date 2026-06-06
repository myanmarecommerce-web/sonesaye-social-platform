/**
 * Socket.IO Rate Limiting Middleware
 * Prevents abuse of realtime events (messages, typing, reactions, read receipts)
 */

import type { Socket } from 'socket.io';

/**
 * Rate limit configuration for Socket.IO events
 */
export interface SocketRateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxEvents: number; // Maximum events per window
  keyGenerator?: (socket: Socket, eventName: string) => string;
}

/**
 * In-memory store for Socket.IO rate limiting
 * Tracks event counts per user/conversation/event type
 */
class SocketRateLimitStore {
  private store = new Map<string, { count: number; resetTime: number }>();

  /**
   * Check if event is rate limited
   */
  isLimited(key: string, maxEvents: number, windowMs: number): boolean {
    const now = Date.now();
    const entry = this.store.get(key);

    if (!entry || now > entry.resetTime) {
      // Create new entry
      this.store.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });
      return false;
    }

    // Increment count
    entry.count++;

    if (entry.count > maxEvents) {
      return true; // Limited
    }

    return false;
  }

  /**
   * Get remaining events in current window
   */
  getRemaining(key: string, maxEvents: number): number {
    const entry = this.store.get(key);
    if (!entry) return maxEvents;
    return Math.max(0, maxEvents - entry.count);
  }

  /**
   * Get reset time for current window
   */
  getResetTime(key: string): number {
    const entry = this.store.get(key);
    if (!entry) return 0;
    return entry.resetTime;
  }

  /**
   * Cleanup old entries
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of Array.from(this.store.entries())) {
      if (now > entry.resetTime) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Get store size (for monitoring)
   */
  getSize(): number {
    return this.store.size;
  }

  /**
   * Clear all entries
   */
  clear(): void {
    this.store.clear();
  }
}

// Global rate limit store
const globalStore = new SocketRateLimitStore();

// Run cleanup every 5 minutes
const cleanupInterval = setInterval(() => {
  globalStore.cleanup();
}, 5 * 60 * 1000);

/**
 * Stop cleanup interval (for testing/shutdown)
 */
export function stopRateLimitCleanup(): void {
  clearInterval(cleanupInterval);
}

/**
 * Create Socket.IO rate limit middleware
 */
export function createSocketRateLimiter(config: SocketRateLimitConfig) {
  const {
    windowMs,
    maxEvents,
    keyGenerator = (socket: Socket, eventName: string) =>
      `${socket.data.userId}:${eventName}`,
  } = config;

  return (socket: Socket, next: (err?: Error) => void) => {
    // Store config on socket for use in event handlers
    socket.data.rateLimitConfig = {
      windowMs,
      maxEvents,
      keyGenerator,
    };

    next();
  };
}

/**
 * Create event rate limiter (to be called in event handlers)
 */
export function createEventRateLimiter(config: SocketRateLimitConfig) {
  const {
    windowMs,
    maxEvents,
    keyGenerator = (socket: Socket, eventName: string) =>
      `${socket.data.userId}:${eventName}`,
  } = config;

  return (socket: Socket, eventName: string): boolean => {
    const key = keyGenerator(socket, eventName);
    return globalStore.isLimited(key, maxEvents, windowMs);
  };
}

/**
 * Get remaining events for a key
 */
export function getRemainingEvents(
  socket: Socket,
  eventName: string,
  config: SocketRateLimitConfig
): number {
  const { maxEvents, keyGenerator = (socket: Socket, eventName: string) => `${socket.data.userId}:${eventName}` } = config;
  const key = keyGenerator(socket, eventName);
  return globalStore.getRemaining(key, maxEvents);
}

/**
 * Get reset time for a key
 */
export function getResetTime(
  socket: Socket,
  eventName: string,
  config: SocketRateLimitConfig
): number {
  const { keyGenerator = (socket: Socket, eventName: string) => `${socket.data.userId}:${eventName}` } = config;
  const key = keyGenerator(socket, eventName);
  return globalStore.getResetTime(key);
}

/**
 * Predefined rate limiters for different event types
 */

// Message rate limiter: 1 message per 500ms per user per conversation
export const messageRateLimiter = createEventRateLimiter({
  windowMs: 500,
  maxEvents: 1,
  keyGenerator: (socket: Socket, eventName: string) => {
    // Rate limit by user + conversation (from socket data)
    const conversationId = socket.handshake.auth.conversationId || 'unknown';
    return `${socket.data.userId}:${eventName}:${conversationId}`;
  },
});

// Typing rate limiter: 1 event per 300ms per user per conversation
export const typingRateLimiter = createEventRateLimiter({
  windowMs: 300,
  maxEvents: 1,
  keyGenerator: (socket: Socket, eventName: string) => {
    const conversationId = socket.handshake.auth.conversationId || 'unknown';
    return `${socket.data.userId}:${eventName}:${conversationId}`;
  },
});

// Reaction rate limiter: 1 event per 500ms per user per message
export const reactionRateLimiter = createEventRateLimiter({
  windowMs: 500,
  maxEvents: 1,
  keyGenerator: (socket: Socket, eventName: string) => {
    const messageId = socket.handshake.auth.messageId || 'unknown';
    return `${socket.data.userId}:${eventName}:${messageId}`;
  },
});

// Read receipt rate limiter: 1 event per 500ms per user per conversation
export const readReceiptRateLimiter = createEventRateLimiter({
  windowMs: 500,
  maxEvents: 1,
  keyGenerator: (socket: Socket, eventName: string) => {
    const conversationId = socket.handshake.auth.conversationId || 'unknown';
    return `${socket.data.userId}:${eventName}:${conversationId}`;
  },
});

// Connection rate limiter: max 5 connections per user
export const connectionRateLimiter = createEventRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxEvents: 5,
  keyGenerator: (socket: Socket, eventName: string) => {
    return `${socket.data.userId}:connection`;
  },
});

/**
 * Get rate limit store for monitoring/testing
 */
export function getRateLimitStore(): SocketRateLimitStore {
  return globalStore;
}

/**
 * Export store class for testing
 */
export { SocketRateLimitStore };
