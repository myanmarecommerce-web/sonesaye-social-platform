/**
 * Live Platform Audit Logging Service
 * Comprehensive audit trail for live platform activities
 */

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  sessionId?: string;
  miniProgramId?: string;
  action: string;
  actor: 'system' | 'user' | 'admin' | 'host';
  actorId?: string;
  details: Record<string, any>;
  severity: 'info' | 'warning' | 'error' | 'critical';
  ipAddress?: string;
  userAgent?: string;
  timestamp: number;
}

/**
 * Live Platform Audit Service
 */
export class LivePlatformAuditService {
  private static auditLogs: AuditLogEntry[] = [];

  /**
   * Log live session created
   */
  static logSessionCreated(sessionId: string, hostId: string, businessId: string): void {
    this.log({
      sessionId,
      action: 'session_created',
      actor: 'host',
      actorId: hostId,
      details: {
        businessId,
      },
      severity: 'info',
    });
  }

  /**
   * Log live session started
   */
  static logSessionStarted(sessionId: string, hostId: string): void {
    this.log({
      sessionId,
      action: 'session_started',
      actor: 'host',
      actorId: hostId,
      details: {},
      severity: 'info',
    });
  }

  /**
   * Log live session ended
   */
  static logSessionEnded(sessionId: string, hostId: string, duration: number): void {
    this.log({
      sessionId,
      action: 'session_ended',
      actor: 'host',
      actorId: hostId,
      details: {
        duration,
      },
      severity: 'info',
    });
  }

  /**
   * Log product pinned
   */
  static logProductPinned(sessionId: string, hostId: string, productId: string): void {
    this.log({
      sessionId,
      action: 'product_pinned',
      actor: 'host',
      actorId: hostId,
      details: {
        productId,
      },
      severity: 'info',
    });
  }

  /**
   * Log product unpinned
   */
  static logProductUnpinned(sessionId: string, hostId: string, productId: string): void {
    this.log({
      sessionId,
      action: 'product_unpinned',
      actor: 'host',
      actorId: hostId,
      details: {
        productId,
      },
      severity: 'info',
    });
  }

  /**
   * Log mini program attached
   */
  static logMiniProgramAttached(
    sessionId: string,
    miniProgramId: string,
    hostId: string
  ): void {
    this.log({
      sessionId,
      miniProgramId,
      action: 'mini_program_attached',
      actor: 'host',
      actorId: hostId,
      details: {},
      severity: 'info',
    });
  }

  /**
   * Log mini program detached
   */
  static logMiniProgramDetached(
    sessionId: string,
    miniProgramId: string,
    hostId: string
  ): void {
    this.log({
      sessionId,
      miniProgramId,
      action: 'mini_program_detached',
      actor: 'host',
      actorId: hostId,
      details: {},
      severity: 'info',
    });
  }

  /**
   * Log interaction
   */
  static logInteraction(
    sessionId: string,
    userId: string,
    interactionType: string,
    details?: Record<string, any>
  ): void {
    this.log({
      sessionId,
      action: `interaction_${interactionType}`,
      actor: 'user',
      actorId: userId,
      details: details || {},
      severity: 'info',
    });
  }

  /**
   * Log purchase in live session
   */
  static logLiveCommerceOrder(
    sessionId: string,
    userId: string,
    orderId: string,
    amount: number
  ): void {
    this.log({
      sessionId,
      action: 'live_commerce_order',
      actor: 'user',
      actorId: userId,
      details: {
        orderId,
        amount,
      },
      severity: 'info',
    });
  }

  /**
   * Log sharing
   */
  static logSharing(sessionId: string, userId: string, shareType: string): void {
    this.log({
      sessionId,
      action: `sharing_${shareType}`,
      actor: 'user',
      actorId: userId,
      details: {},
      severity: 'info',
    });
  }

  /**
   * Log fraud detection
   */
  static logFraudDetection(
    sessionId: string,
    reason: string,
    severity: 'warning' | 'error' | 'critical'
  ): void {
    this.log({
      sessionId,
      action: 'fraud_detected',
      actor: 'system',
      details: {
        reason,
      },
      severity,
    });
  }

  /**
   * Log authorization check
   */
  static logAuthorizationCheck(
    sessionId: string,
    userId: string,
    action: string,
    authorized: boolean
  ): void {
    this.log({
      sessionId,
      action: `authorization_check_${action}`,
      actor: 'system',
      actorId: userId,
      details: {
        authorized,
      },
      severity: authorized ? 'info' : 'warning',
    });
  }

  /**
   * Log admin action
   */
  static logAdminAction(
    sessionId: string,
    adminId: string,
    action: string,
    details?: Record<string, any>
  ): void {
    this.log({
      sessionId,
      action: `admin_${action}`,
      actor: 'admin',
      actorId: adminId,
      details: details || {},
      severity: 'info',
    });
  }

  /**
   * Log API call
   */
  static logAPICall(
    endpoint: string,
    method: string,
    statusCode: number,
    userId?: string
  ): void {
    this.log({
      action: `api_call_${method}`,
      actor: userId ? 'user' : 'system',
      actorId: userId,
      details: {
        endpoint,
        statusCode,
      },
      severity: statusCode >= 400 ? 'warning' : 'info',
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

    // Add to in-memory log
    this.auditLogs.push(logEntry);

    // Keep only last 10000 entries in memory
    if (this.auditLogs.length > 10000) {
      this.auditLogs = this.auditLogs.slice(-10000);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[LIVE PLATFORM AUDIT] ${logEntry.action}:`, logEntry.details);
    }
  }

  /**
   * Get audit logs
   */
  static getAuditLogs(
    filters?: {
      sessionId?: string;
      action?: string;
      actor?: string;
      startTime?: number;
      endTime?: number;
      limit?: number;
    }
  ): AuditLogEntry[] {
    let logs = [...this.auditLogs];

    if (filters?.sessionId) {
      logs = logs.filter((l) => l.sessionId === filters.sessionId);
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
export const livePlatformAuditService = LivePlatformAuditService;
