/**
 * Communication Audit Logging Service
 * Comprehensive audit logging for compliance and security
 */

import { TRPCError } from '@trpc/server';

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  userId?: string;
  action: string;
  conversationId?: string;
  messageId?: string;
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: number;
}

/**
 * Communication Audit Service
 */
export class CommunicationAuditService {
  private static auditLogs: AuditLogEntry[] = [];
  private static readonly MAX_LOGS = 100000;

  /**
   * Log conversation created
   */
  static async logConversationCreated(
    conversationId: string,
    createdBy: string,
    type: string,
    participants: string[],
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId: createdBy,
        action: 'CONVERSATION_CREATED',
        conversationId,
        details: {
          type,
          participantCount: participants.length,
        },
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log conversation created:', error);
    }
  }

  /**
   * Log message sent
   */
  static async logMessageSent(
    messageId: string,
    conversationId: string,
    senderId: string,
    originalLanguage: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId: senderId,
        action: 'MESSAGE_SENT',
        conversationId,
        messageId,
        details: {
          originalLanguage,
        },
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log message sent:', error);
    }
  }

  /**
   * Log message translated
   */
  static async logMessageTranslated(
    messageId: string,
    conversationId: string,
    userId: string,
    sourceLanguage: string,
    targetLanguage: string,
    confidence: number,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId,
        action: 'MESSAGE_TRANSLATED',
        conversationId,
        messageId,
        details: {
          sourceLanguage,
          targetLanguage,
          confidence,
        },
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log message translated:', error);
    }
  }

  /**
   * Log message read
   */
  static async logMessageRead(
    messageId: string,
    conversationId: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId,
        action: 'MESSAGE_READ',
        conversationId,
        messageId,
        details: {},
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log message read:', error);
    }
  }

  /**
   * Log message deleted
   */
  static async logMessageDeleted(
    messageId: string,
    conversationId: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId,
        action: 'MESSAGE_DELETED',
        conversationId,
        messageId,
        details: {},
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log message deleted:', error);
    }
  }

  /**
   * Log message edited
   */
  static async logMessageEdited(
    messageId: string,
    conversationId: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId,
        action: 'MESSAGE_EDITED',
        conversationId,
        messageId,
        details: {},
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log message edited:', error);
    }
  }

  /**
   * Log user blocked
   */
  static async logUserBlocked(
    userId: string,
    blockedUserId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId,
        action: 'USER_BLOCKED',
        details: {
          blockedUserId,
        },
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log user blocked:', error);
    }
  }

  /**
   * Log message reported
   */
  static async logMessageReported(
    messageId: string,
    conversationId: string,
    reportedBy: string,
    reason: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId: reportedBy,
        action: 'MESSAGE_REPORTED',
        conversationId,
        messageId,
        details: {
          reason,
        },
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log message reported:', error);
    }
  }

  /**
   * Log reaction added
   */
  static async logReactionAdded(
    messageId: string,
    conversationId: string,
    userId: string,
    reaction: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId,
        action: 'REACTION_ADDED',
        conversationId,
        messageId,
        details: {
          reaction,
        },
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log reaction added:', error);
    }
  }

  /**
   * Log typing indicator
   */
  static async logTypingIndicator(
    conversationId: string,
    userId: string,
    isTyping: boolean,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        userId,
        action: isTyping ? 'TYPING_STARTED' : 'TYPING_STOPPED',
        conversationId,
        details: {},
        ipAddress,
        userAgent,
      });
    } catch (error) {
      console.error('Failed to log typing indicator:', error);
    }
  }

  /**
   * Add log entry
   */
  private static addLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
    const logEntry: AuditLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...entry,
      timestamp: Date.now(),
    };

    this.auditLogs.push(logEntry);

    // Maintain max logs limit
    if (this.auditLogs.length > this.MAX_LOGS) {
      this.auditLogs = this.auditLogs.slice(-this.MAX_LOGS);
    }
  }

  /**
   * Get audit logs
   */
  static async getAuditLogs(
    filters?: {
      userId?: string;
      action?: string;
      conversationId?: string;
      startTime?: number;
      endTime?: number;
    },
    limit: number = 100,
    offset: number = 0
  ): Promise<AuditLogEntry[]> {
    try {
      let filtered = this.auditLogs;

      if (filters) {
        filtered = filtered.filter((log) => {
          if (filters.userId && log.userId !== filters.userId) return false;
          if (filters.action && log.action !== filters.action) return false;
          if (filters.conversationId && log.conversationId !== filters.conversationId)
            return false;
          if (filters.startTime && log.timestamp < filters.startTime) return false;
          if (filters.endTime && log.timestamp > filters.endTime) return false;
          return true;
        });
      }

      return filtered.slice(-limit - offset, -offset || undefined).reverse();
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get audit logs: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get audit statistics
   */
  static getStatistics(): {
    totalLogs: number;
    actionCounts: Record<string, number>;
    topUsers: Array<{ userId: string; count: number }>;
  } {
    const actionCounts: Record<string, number> = {};
    const userCounts: Record<string, number> = {};

    for (const log of this.auditLogs) {
      actionCounts[log.action] = (actionCounts[log.action] || 0) + 1;
      if (log.userId) {
        userCounts[log.userId] = (userCounts[log.userId] || 0) + 1;
      }
    }

    const topUsers = Object.entries(userCounts)
      .map(([userId, count]) => ({ userId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalLogs: this.auditLogs.length,
      actionCounts,
      topUsers,
    };
  }

  /**
   * Clear old logs
   */
  static clearOldLogs(olderThanMs: number): number {
    const before = this.auditLogs.length;
    const cutoffTime = Date.now() - olderThanMs;
    this.auditLogs = this.auditLogs.filter((log) => log.timestamp > cutoffTime);
    return before - this.auditLogs.length;
  }
}

/**
 * Export singleton instance
 */
export const communicationAuditService = CommunicationAuditService;
