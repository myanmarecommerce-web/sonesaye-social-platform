/**
 * Return Audit Logging Service
 * Comprehensive audit trail for returns and refunds
 */

import { TRPCError } from '@trpc/server';

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  returnRequestId?: string;
  refundRequestId?: string;
  exchangeRequestId?: string;
  action: string;
  actor: 'system' | 'user' | 'admin';
  actorId?: string;
  details: Record<string, any>;
  severity: 'info' | 'warning' | 'error' | 'critical';
  ipAddress?: string;
  userAgent?: string;
  timestamp: number;
}

/**
 * Return Audit Service
 */
export class ReturnAuditService {
  private static auditLogs: AuditLogEntry[] = [];

  /**
   * Log return initiated
   */
  static logReturnInitiated(
    returnRequestId: string,
    orderId: string,
    userId: string,
    reason: string,
    details?: Record<string, any>
  ): void {
    this.log({
      returnRequestId,
      action: 'return_initiated',
      actor: 'user',
      actorId: userId,
      details: {
        orderId,
        reason,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log return approved
   */
  static logReturnApproved(
    returnRequestId: string,
    adminId: string,
    refundAmount: number,
    details?: Record<string, any>
  ): void {
    this.log({
      returnRequestId,
      action: 'return_approved',
      actor: 'admin',
      actorId: adminId,
      details: {
        refundAmount,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log return rejected
   */
  static logReturnRejected(
    returnRequestId: string,
    adminId: string,
    reason: string,
    details?: Record<string, any>
  ): void {
    this.log({
      returnRequestId,
      action: 'return_rejected',
      actor: 'admin',
      actorId: adminId,
      details: {
        reason,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log refund initiated
   */
  static logRefundInitiated(
    refundRequestId: string,
    returnRequestId: string,
    amount: number,
    method: string,
    details?: Record<string, any>
  ): void {
    this.log({
      refundRequestId,
      returnRequestId,
      action: 'refund_initiated',
      actor: 'system',
      details: {
        amount,
        method,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log refund approved
   */
  static logRefundApproved(
    refundRequestId: string,
    adminId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      refundRequestId,
      action: 'refund_approved',
      actor: 'admin',
      actorId: adminId,
      details,
      severity: 'info',
    });
  }

  /**
   * Log refund processed
   */
  static logRefundProcessed(
    refundRequestId: string,
    transactionId: string,
    method: string,
    amount: number,
    details?: Record<string, any>
  ): void {
    this.log({
      refundRequestId,
      action: 'refund_processed',
      actor: 'system',
      details: {
        transactionId,
        method,
        amount,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log refund completed
   */
  static logRefundCompleted(
    refundRequestId: string,
    transactionId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      refundRequestId,
      action: 'refund_completed',
      actor: 'system',
      details: {
        transactionId,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log refund failed
   */
  static logRefundFailed(
    refundRequestId: string,
    reason: string,
    details?: Record<string, any>
  ): void {
    this.log({
      refundRequestId,
      action: 'refund_failed',
      actor: 'system',
      details: {
        reason,
        ...details,
      },
      severity: 'error',
    });
  }

  /**
   * Log exchange initiated
   */
  static logExchangeInitiated(
    exchangeRequestId: string,
    returnRequestId: string,
    originalProductId: string,
    exchangeProductId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      exchangeRequestId,
      returnRequestId,
      action: 'exchange_initiated',
      actor: 'user',
      details: {
        originalProductId,
        exchangeProductId,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log exchange approved
   */
  static logExchangeApproved(
    exchangeRequestId: string,
    adminId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      exchangeRequestId,
      action: 'exchange_approved',
      actor: 'admin',
      actorId: adminId,
      details,
      severity: 'info',
    });
  }

  /**
   * Log exchange shipped
   */
  static logExchangeShipped(
    exchangeRequestId: string,
    trackingNumber: string,
    provider: string,
    details?: Record<string, any>
  ): void {
    this.log({
      exchangeRequestId,
      action: 'exchange_shipped',
      actor: 'system',
      details: {
        trackingNumber,
        provider,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log exchange completed
   */
  static logExchangeCompleted(
    exchangeRequestId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      exchangeRequestId,
      action: 'exchange_completed',
      actor: 'system',
      details,
      severity: 'info',
    });
  }

  /**
   * Log return cancelled
   */
  static logReturnCancelled(
    returnRequestId: string,
    userId: string,
    reason: string,
    details?: Record<string, any>
  ): void {
    this.log({
      returnRequestId,
      action: 'return_cancelled',
      actor: 'user',
      actorId: userId,
      details: {
        reason,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log fraud detection
   */
  static logFraudDetection(
    returnRequestId: string,
    reason: string,
    riskLevel: string,
    details?: Record<string, any>
  ): void {
    this.log({
      returnRequestId,
      action: 'fraud_detected',
      actor: 'system',
      details: {
        reason,
        riskLevel,
        ...details,
      },
      severity: 'warning',
    });
  }

  /**
   * Log authorization check
   */
  static logAuthorizationCheck(
    userId: string,
    action: string,
    authorized: boolean,
    details?: Record<string, any>
  ): void {
    this.log({
      action: `authorization_check_${action}`,
      actor: 'system',
      actorId: userId,
      details: {
        authorized,
        ...details,
      },
      severity: authorized ? 'info' : 'warning',
    });
  }

  /**
   * Internal logging method
   */
  private static log(entry: Partial<AuditLogEntry>): void {
    const logEntry: AuditLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      severity: 'info',
      details: {},
      actor: 'system',
      ...entry,
    } as AuditLogEntry;

    // Add to in-memory log (would be persisted to database in production)
    this.auditLogs.push(logEntry);

    // Keep only last 10000 entries in memory
    if (this.auditLogs.length > 10000) {
      this.auditLogs = this.auditLogs.slice(-10000);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[RETURN AUDIT] ${logEntry.action}:`, logEntry.details);
    }
  }

  /**
   * Get audit logs
   */
  static getAuditLogs(
    filters?: {
      returnRequestId?: string;
      action?: string;
      actor?: string;
      startTime?: number;
      endTime?: number;
      limit?: number;
    }
  ): AuditLogEntry[] {
    let logs = [...this.auditLogs];

    if (filters?.returnRequestId) {
      logs = logs.filter((l) => l.returnRequestId === filters.returnRequestId);
    }

    if (filters?.action) {
      logs = logs.filter((l) => l.action === filters.action);
    }

    if (filters?.actor) {
      logs = logs.filter((l) => l.actor === filters.actor);
    }

    if (filters?.startTime) {
      logs = logs.filter((l) => l.timestamp >= filters.startTime!);
    }

    if (filters?.endTime) {
      logs = logs.filter((l) => l.timestamp <= filters.endTime!);
    }

    // Sort by timestamp descending
    logs.sort((a, b) => b.timestamp - a.timestamp);

    // Apply limit
    if (filters?.limit) {
      logs = logs.slice(0, filters.limit);
    }

    return logs;
  }

  /**
   * Clear old logs
   */
  static clearOldLogs(olderThanMs: number): number {
    const cutoffTime = Date.now() - olderThanMs;
    const beforeCount = this.auditLogs.length;
    this.auditLogs = this.auditLogs.filter((l) => l.timestamp > cutoffTime);
    return beforeCount - this.auditLogs.length;
  }
}

/**
 * Export singleton instance
 */
export const returnAuditService = ReturnAuditService;
