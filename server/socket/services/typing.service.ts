/**
 * Socket.IO Typing Indicator Service
 * Manages typing indicators with auto-timeout and spam prevention
 */

import type { Server as SocketIOServer } from 'socket.io';
import { broadcastToTypingRoom } from './room.service';

interface TypingIndicator {
  conversationId: string;
  userId: string;
  startedAt: Date;
  timeoutId: NodeJS.Timeout;
}

interface TypingStats {
  conversationId: string;
  typingUsers: string[];
  count: number;
}

/**
 * Typing service configuration
 */
export interface TypingServiceConfig {
  timeoutMs: number; // Auto-stop typing after this duration
  minIntervalMs: number; // Minimum interval between typing events
}

/**
 * Typing Indicator Service
 */
export class TypingService {
  private typingIndicators: Map<string, TypingIndicator> = new Map();
  private lastTypingEventTime: Map<string, number> = new Map();
  private config: TypingServiceConfig;

  constructor(config?: Partial<TypingServiceConfig>) {
    this.config = {
      timeoutMs: config?.timeoutMs || 3000, // 3 seconds default
      minIntervalMs: config?.minIntervalMs || 300, // 300ms minimum interval
    };
  }

  /**
   * Generate typing indicator key
   */
  private getKey(conversationId: string, userId: string): string {
    return `${conversationId}:${userId}`;
  }

  /**
   * Start typing indicator
   */
  public startTyping(
    io: SocketIOServer,
    conversationId: string,
    userId: string
  ): boolean {
    const key = this.getKey(conversationId, userId);

    // Check rate limiting
    const lastEventTime = this.lastTypingEventTime.get(key) || 0;
    const now = Date.now();
    if (now - lastEventTime < this.config.minIntervalMs) {
      return false; // Rate limited
    }

    // Clear existing timeout
    const existing = this.typingIndicators.get(key);
    if (existing) {
      clearTimeout(existing.timeoutId);
    }

    // Set new timeout
    const timeoutId = setTimeout(() => {
      this.stopTyping(io, conversationId, userId);
    }, this.config.timeoutMs);

    // Store typing indicator
    this.typingIndicators.set(key, {
      conversationId,
      userId,
      startedAt: new Date(),
      timeoutId,
    });

    // Update last event time
    this.lastTypingEventTime.set(key, now);

    // Broadcast to conversation room
    broadcastToTypingRoom(io, conversationId, 'typing:started', {
      conversationId,
      userId,
      timestamp: new Date(),
    });

    return true;
  }

  /**
   * Stop typing indicator
   */
  public stopTyping(
    io: SocketIOServer,
    conversationId: string,
    userId: string
  ): boolean {
    const key = this.getKey(conversationId, userId);
    const indicator = this.typingIndicators.get(key);

    if (!indicator) {
      return false; // Not typing
    }

    // Clear timeout
    clearTimeout(indicator.timeoutId);

    // Remove from map
    this.typingIndicators.delete(key);
    this.lastTypingEventTime.delete(key);

    // Broadcast to conversation room
    broadcastToTypingRoom(io, conversationId, 'typing:stopped', {
      conversationId,
      userId,
      timestamp: new Date(),
    });

    return true;
  }

  /**
   * Check if user is typing
   */
  public isTyping(conversationId: string, userId: string): boolean {
    const key = this.getKey(conversationId, userId);
    return this.typingIndicators.has(key);
  }

  /**
   * Get typing users in conversation
   */
  public getTypingUsers(conversationId: string): string[] {
    const typingUsers: string[] = [];

    this.typingIndicators.forEach((indicator) => {
      if (indicator.conversationId === conversationId) {
        typingUsers.push(indicator.userId);
      }
    });

    return typingUsers;
  }

  /**
   * Get typing statistics
   */
  public getTypingStats(conversationId: string): TypingStats {
    const typingUsers = this.getTypingUsers(conversationId);

    return {
      conversationId,
      typingUsers,
      count: typingUsers.length,
    };
  }

  /**
   * Clean up typing indicators for user (on disconnect)
   */
  public cleanupUserTyping(io: SocketIOServer, userId: string): void {
    const keysToDelete: string[] = [];

    this.typingIndicators.forEach((indicator, key) => {
      if (indicator.userId === userId) {
        clearTimeout(indicator.timeoutId);
        keysToDelete.push(key);

        // Broadcast stop typing
        broadcastToTypingRoom(io, indicator.conversationId, 'typing:stopped', {
          conversationId: indicator.conversationId,
          userId,
          timestamp: new Date(),
        });
      }
    });

    // Remove from maps
    keysToDelete.forEach((key) => {
      this.typingIndicators.delete(key);
      this.lastTypingEventTime.delete(key);
    });
  }

  /**
   * Clean up typing indicators for conversation (on conversation delete)
   */
  public cleanupConversationTyping(
    io: SocketIOServer,
    conversationId: string
  ): void {
    const keysToDelete: string[] = [];

    this.typingIndicators.forEach((indicator, key) => {
      if (indicator.conversationId === conversationId) {
        clearTimeout(indicator.timeoutId);
        keysToDelete.push(key);
      }
    });

    // Remove from maps
    keysToDelete.forEach((key) => {
      this.typingIndicators.delete(key);
      this.lastTypingEventTime.delete(key);
    });
  }

  /**
   * Get all active typing indicators
   */
  public getAllTypingIndicators(): TypingIndicator[] {
    return Array.from(this.typingIndicators.values());
  }

  /**
   * Get typing indicator count
   */
  public getTypingCount(): number {
    return this.typingIndicators.size;
  }

  /**
   * Clear all typing indicators (for testing or cleanup)
   */
  public clearAll(): void {
    this.typingIndicators.forEach((indicator) => {
      clearTimeout(indicator.timeoutId);
    });

    this.typingIndicators.clear();
    this.lastTypingEventTime.clear();
  }

  /**
   * Update configuration
   */
  public updateConfig(config: Partial<TypingServiceConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get configuration
   */
  public getConfig(): TypingServiceConfig {
    return { ...this.config };
  }
}

/**
 * Create singleton typing service
 */
let typingService: TypingService | null = null;

export function getTypingService(): TypingService {
  if (!typingService) {
    typingService = new TypingService();
  }
  return typingService;
}

export function initializeTypingService(
  config?: Partial<TypingServiceConfig>
): TypingService {
  typingService = new TypingService(config);
  return typingService;
}
