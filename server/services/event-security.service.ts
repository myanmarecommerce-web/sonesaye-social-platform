/**
 * Event Security Service
 * Authorization, validation, and audit logging for events
 */

import { TRPCError } from '@trpc/server';

/**
 * Event Security Service
 */
export class EventSecurityService {
  private static auditLog: Array<{
    eventId: string;
    action: string;
    timestamp: number;
    details: string;
  }> = [];

  private static blockedModules = new Set<string>();
  private static rateLimit = new Map<string, { count: number; resetTime: number }>();

  /**
   * Validate event
   */
  static async validateEvent(
    eventType: string,
    sourceModule: string,
    payload: Record<string, any>
  ): Promise<boolean> {
    try {
      // Check if source module is blocked
      if (this.blockedModules.has(sourceModule)) {
        throw new Error('Source module is blocked');
      }

      // Validate event type
      if (!eventType || eventType.length === 0) {
        throw new Error('Invalid event type');
      }

      // Validate source module
      if (!sourceModule || sourceModule.length === 0) {
        throw new Error('Invalid source module');
      }

      // Validate payload
      if (!payload || typeof payload !== 'object') {
        throw new Error('Invalid payload');
      }

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Event validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check authorization
   */
  static async checkAuthorization(
    sourceModule: string,
    targetModule: string | undefined,
    eventType: string
  ): Promise<boolean> {
    try {
      // Check if source module is authorized
      if (this.blockedModules.has(sourceModule)) {
        return false;
      }

      // In production, check role-based access control
      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `Authorization check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check rate limit
   */
  static async checkRateLimit(sourceModule: string): Promise<boolean> {
    try {
      const limit = this.rateLimit.get(sourceModule) || {
        count: 0,
        resetTime: Date.now() + 3600000, // 1 hour
      };

      if (Date.now() > limit.resetTime) {
        limit.count = 0;
        limit.resetTime = Date.now() + 3600000;
      }

      // Allow 1000 events per hour
      if (limit.count >= 1000) {
        return false;
      }

      limit.count++;
      this.rateLimit.set(sourceModule, limit);

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Rate limit check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Log event
   */
  static async logEvent(eventId: string, action: string, details: string): Promise<void> {
    try {
      this.auditLog.push({
        eventId,
        action,
        timestamp: Date.now(),
        details,
      });

      // Keep only last 100000 entries
      if (this.auditLog.length > 100000) {
        this.auditLog = this.auditLog.slice(-100000);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to log event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Block module
   */
  static async blockModule(module: string): Promise<void> {
    try {
      this.blockedModules.add(module);

      this.auditLog.push({
        eventId: 'system',
        action: 'block_module',
        timestamp: Date.now(),
        details: `Module ${module} blocked`,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to block module: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Unblock module
   */
  static async unblockModule(module: string): Promise<void> {
    try {
      this.blockedModules.delete(module);

      this.auditLog.push({
        eventId: 'system',
        action: 'unblock_module',
        timestamp: Date.now(),
        details: `Module ${module} unblocked`,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to unblock module: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get audit logs
   */
  static async getAuditLogs(eventId?: string, limit: number = 100): Promise<any[]> {
    try {
      let logs = this.auditLog;

      if (eventId) {
        logs = logs.filter((log) => log.eventId === eventId);
      }

      return logs.slice(-limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get audit logs: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    blockedModules: number;
    auditLogSize: number;
    activeRateLimits: number;
  } {
    return {
      blockedModules: this.blockedModules.size,
      auditLogSize: this.auditLog.length,
      activeRateLimits: this.rateLimit.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const eventSecurityService = EventSecurityService;
