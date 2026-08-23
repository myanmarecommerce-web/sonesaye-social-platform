/**
 * Communication Security Service
 * Security, privacy, and compliance for communication layer
 */

import { TRPCError } from '@trpc/server';

/**
 * Communication Security Service
 */
export class CommunicationSecurityService {
  private static blockedUsers = new Map<string, Set<string>>();
  private static reportedMessages = new Map<string, number>();
  private static rateLimits = new Map<string, { count: number; resetTime: number }>();

  /**
   * Check if user can send message
   */
  static async checkSendPermission(
    senderId: string,
    conversationId: string,
    recipientId?: string
  ): Promise<boolean> {
    try {
      // Check if sender is blocked by recipient
      if (recipientId && this.isUserBlocked(recipientId, senderId)) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are blocked by this user',
        });
      }

      // Check rate limiting
      if (this.isRateLimited(senderId)) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: 'Too many messages. Please wait before sending again.',
        });
      }

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Permission check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Block user
   */
  static async blockUser(userId: string, blockedUserId: string): Promise<void> {
    try {
      const blocked = this.blockedUsers.get(userId) || new Set();
      blocked.add(blockedUserId);
      this.blockedUsers.set(userId, blocked);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to block user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Unblock user
   */
  static async unblockUser(userId: string, blockedUserId: string): Promise<void> {
    try {
      const blocked = this.blockedUsers.get(userId);
      if (blocked) {
        blocked.delete(blockedUserId);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to unblock user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check if user is blocked
   */
  static isUserBlocked(userId: string, potentialBlocker: string): boolean {
    const blocked = this.blockedUsers.get(potentialBlocker);
    return blocked ? blocked.has(userId) : false;
  }

  /**
   * Get blocked users
   */
  static async getBlockedUsers(userId: string): Promise<string[]> {
    try {
      const blocked = this.blockedUsers.get(userId) || new Set();
      return Array.from(blocked);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get blocked users: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Report message
   */
  static async reportMessage(
    messageId: string,
    reportedBy: string,
    reason: string
  ): Promise<void> {
    try {
      const count = (this.reportedMessages.get(messageId) || 0) + 1;
      this.reportedMessages.set(messageId, count);

      // If message has 3+ reports, flag for review
      if (count >= 3) {
        // Placeholder for moderation queue
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to report message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check rate limit
   */
  private static isRateLimited(userId: string): boolean {
    const limit = this.rateLimits.get(userId);
    if (!limit) {
      this.rateLimits.set(userId, { count: 1, resetTime: Date.now() + 60000 });
      return false;
    }

    if (Date.now() > limit.resetTime) {
      this.rateLimits.set(userId, { count: 1, resetTime: Date.now() + 60000 });
      return false;
    }

    limit.count++;
    // Allow 100 messages per minute
    return limit.count > 100;
  }

  /**
   * Detect spam
   */
  static async detectSpam(content: string, userId: string): Promise<number> {
    try {
      let spamScore = 0;

      // Check for repeated characters
      if (/(.)\1{10,}/.test(content)) {
        spamScore += 20;
      }

      // Check for excessive links
      const linkCount = (content.match(/https?:\/\//g) || []).length;
      if (linkCount > 5) {
        spamScore += 30;
      }

      // Check for all caps
      if (content.length > 10 && content === content.toUpperCase()) {
        spamScore += 15;
      }

      // Check for common spam patterns
      if (
        /viagra|cialis|casino|lottery|winner|congratulations|claim.*prize/i.test(
          content
        )
      ) {
        spamScore += 50;
      }

      return Math.min(spamScore, 100);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to detect spam: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Sanitize message content
   */
  static async sanitizeContent(content: string): Promise<string> {
    try {
      // Remove script tags
      let sanitized = content.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

      // Remove event handlers
      sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');

      // Remove javascript: protocol
      sanitized = sanitized.replace(/javascript:/gi, '');

      return sanitized;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to sanitize content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check for sensitive content
   */
  static async checkSensitiveContent(content: string): Promise<{
    hasSensitiveContent: boolean;
    categories: string[];
  }> {
    try {
      const categories: string[] = [];

      // Placeholder for sensitive content detection
      // In production, use ML model or external API

      return {
        hasSensitiveContent: categories.length > 0,
        categories,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to check sensitive content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get security statistics
   */
  static getStatistics(): {
    totalBlockedUsers: number;
    totalReportedMessages: number;
    totalRateLimitedUsers: number;
  } {
    let totalBlockedUsers = 0;
    for (const blocked of this.blockedUsers.values()) {
      totalBlockedUsers += blocked.size;
    }

    return {
      totalBlockedUsers,
      totalReportedMessages: this.reportedMessages.size,
      totalRateLimitedUsers: this.rateLimits.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const communicationSecurityService = CommunicationSecurityService;
