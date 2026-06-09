/**
 * AI Audit Trail Service
 * Tracks all actions, approvals, and executions
 */

export interface AuditEntry {
  id: string;
  timestamp: number;
  userId: string;
  actionType: 'action_executed' | 'approval_requested' | 'approval_granted' | 'approval_rejected' | 'execution_started' | 'execution_completed' | 'execution_failed' | 'permission_denied';
  actionId: string;
  planId?: string;
  approvalRequestId?: string;
  details: Record<string, any>;
  result: 'success' | 'failure' | 'pending';
  metadata?: Record<string, any>;
}

export interface AuditStats {
  totalEntries: number;
  entriesByType: Record<string, number>;
  entriesByResult: Record<string, number>;
  entriesByUser: Record<string, number>;
  successRate: number;
  failureRate: number;
}

export interface AuditReport {
  period: { start: number; end: number };
  totalActions: number;
  successfulActions: number;
  failedActions: number;
  approvalsRequested: number;
  approvalsGranted: number;
  approvalsRejected: number;
  permissionDenials: number;
  topActions: Array<{ actionId: string; count: number }>;
  topUsers: Array<{ userId: string; count: number }>;
}

export class AIAuditTrailService {
  private auditLog: AuditEntry[] = [];
  private auditIndex: Map<string, AuditEntry[]> = new Map();
  private stats: AuditStats = {
    totalEntries: 0,
    entriesByType: {},
    entriesByResult: {},
    entriesByUser: {},
    successRate: 0,
    failureRate: 0,
  };

  /**
   * Record action execution
   */
  recordAction(
    userId: string,
    actionId: string,
    planId: string,
    details: Record<string, any>,
    result: 'success' | 'failure'
  ): AuditEntry {
    const entry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      userId,
      actionType: 'action_executed',
      actionId,
      planId,
      details,
      result,
    };

    this.addEntry(entry);
    return entry;
  }

  /**
   * Record approval request
   */
  recordApproval(
    userId: string,
    actionId: string,
    approvalRequestId: string,
    details: Record<string, any>
  ): AuditEntry {
    const entry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      userId,
      actionType: 'approval_requested',
      actionId,
      approvalRequestId,
      details,
      result: 'pending',
    };

    this.addEntry(entry);
    return entry;
  }

  /**
   * Record approval decision
   */
  recordApprovalDecision(
    userId: string,
    approverId: string,
    approvalRequestId: string,
    decision: 'approved' | 'rejected',
    reason: string
  ): AuditEntry {
    const actionType = decision === 'approved' ? 'approval_granted' : 'approval_rejected';
    const entry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      userId: approverId,
      actionType,
      actionId: 'approval',
      approvalRequestId,
      details: {
        decision,
        reason,
        originalUser: userId,
      },
      result: 'success',
    };

    this.addEntry(entry);
    return entry;
  }

  /**
   * Record execution event
   */
  recordExecution(
    userId: string,
    planId: string,
    executionStatus: 'started' | 'completed' | 'failed',
    details: Record<string, any>
  ): AuditEntry {
    const actionTypeMap = {
      started: 'execution_started',
      completed: 'execution_completed',
      failed: 'execution_failed',
    };

    const entry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      userId,
      actionType: actionTypeMap[executionStatus] as any,
      actionId: 'execution',
      planId,
      details,
      result: executionStatus === 'failed' ? 'failure' : 'success',
    };

    this.addEntry(entry);
    return entry;
  }

  /**
   * Record permission denial
   */
  recordPermissionDenial(
    userId: string,
    actionId: string,
    reason: string,
    requiredPermissions: string[]
  ): AuditEntry {
    const entry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      userId,
      actionType: 'permission_denied',
      actionId,
      details: {
        reason,
        requiredPermissions,
      },
      result: 'failure',
    };

    this.addEntry(entry);
    return entry;
  }

  /**
   * Add entry to audit log
   */
  private addEntry(entry: AuditEntry): void {
    this.auditLog.push(entry);

    // Index by user
    if (!this.auditIndex.has(entry.userId)) {
      this.auditIndex.set(entry.userId, []);
    }
    this.auditIndex.get(entry.userId)!.push(entry);

    // Update stats
    this.updateStats();
  }

  /**
   * Update statistics
   */
  private updateStats(): void {
    this.stats.totalEntries = this.auditLog.length;

    // Count by type
    this.stats.entriesByType = {};
    this.stats.entriesByResult = {};
    this.stats.entriesByUser = {};

    for (const entry of this.auditLog) {
      // By type
      if (!this.stats.entriesByType[entry.actionType]) {
        this.stats.entriesByType[entry.actionType] = 0;
      }
      this.stats.entriesByType[entry.actionType]++;

      // By result
      if (!this.stats.entriesByResult[entry.result]) {
        this.stats.entriesByResult[entry.result] = 0;
      }
      this.stats.entriesByResult[entry.result]++;

      // By user
      if (!this.stats.entriesByUser[entry.userId]) {
        this.stats.entriesByUser[entry.userId] = 0;
      }
      this.stats.entriesByUser[entry.userId]++;
    }

    // Calculate rates
    const successCount = this.stats.entriesByResult['success'] || 0;
    const failureCount = this.stats.entriesByResult['failure'] || 0;
    const total = successCount + failureCount;

    this.stats.successRate = total > 0 ? (successCount / total) * 100 : 0;
    this.stats.failureRate = total > 0 ? (failureCount / total) * 100 : 0;
  }

  /**
   * Get audit trail
   */
  getAuditTrail(userId?: string, limit: number = 100): AuditEntry[] {
    let trail = this.auditLog;

    if (userId) {
      trail = this.auditIndex.get(userId) || [];
    }

    return trail.slice(-limit);
  }

  /**
   * Search audit log
   */
  searchAuditLog(query: {
    userId?: string;
    actionId?: string;
    actionType?: string;
    result?: string;
    startTime?: number;
    endTime?: number;
  }): AuditEntry[] {
    let results = this.auditLog;

    if (query.userId) {
      results = results.filter((e) => e.userId === query.userId);
    }

    if (query.actionId) {
      results = results.filter((e) => e.actionId === query.actionId);
    }

    if (query.actionType) {
      results = results.filter((e) => e.actionType === query.actionType);
    }

    if (query.result) {
      results = results.filter((e) => e.result === query.result);
    }

    if (query.startTime) {
      results = results.filter((e) => e.timestamp >= query.startTime!);
    }

    if (query.endTime) {
      results = results.filter((e) => e.timestamp <= query.endTime!);
    }

    return results;
  }

  /**
   * Generate audit report
   */
  generateAuditReport(startTime: number, endTime: number): AuditReport {
    const entries = this.searchAuditLog({ startTime, endTime });

    const actionCounts = new Map<string, number>();
    const userCounts = new Map<string, number>();

    let approvalsRequested = 0;
    let approvalsGranted = 0;
    let approvalsRejected = 0;
    let permissionDenials = 0;

    for (const entry of entries) {
      // Count actions
      if (!actionCounts.has(entry.actionId)) {
        actionCounts.set(entry.actionId, 0);
      }
      actionCounts.set(entry.actionId, actionCounts.get(entry.actionId)! + 1);

      // Count users
      if (!userCounts.has(entry.userId)) {
        userCounts.set(entry.userId, 0);
      }
      userCounts.set(entry.userId, userCounts.get(entry.userId)! + 1);

      // Count approvals
      if (entry.actionType === 'approval_requested') approvalsRequested++;
      if (entry.actionType === 'approval_granted') approvalsGranted++;
      if (entry.actionType === 'approval_rejected') approvalsRejected++;
      if (entry.actionType === 'permission_denied') permissionDenials++;
    }

    const topActions = Array.from(actionCounts.entries())
      .map(([actionId, count]) => ({ actionId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const topUsers = Array.from(userCounts.entries())
      .map(([userId, count]) => ({ userId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const successfulActions = entries.filter((e) => e.result === 'success').length;
    const failedActions = entries.filter((e) => e.result === 'failure').length;

    return {
      period: { start: startTime, end: endTime },
      totalActions: entries.length,
      successfulActions,
      failedActions,
      approvalsRequested,
      approvalsGranted,
      approvalsRejected,
      permissionDenials,
      topActions,
      topUsers,
    };
  }

  /**
   * Get audit statistics
   */
  getAuditStats(): AuditStats {
    return { ...this.stats };
  }

  /**
   * Export audit log
   */
  exportAuditLog(format: 'json' | 'csv' = 'json'): string {
    if (format === 'json') {
      return JSON.stringify(this.auditLog, null, 2);
    } else {
      // CSV format
      const headers = ['ID', 'Timestamp', 'User ID', 'Action Type', 'Action ID', 'Result'];
      const rows = this.auditLog.map((e) => [
        e.id,
        new Date(e.timestamp).toISOString(),
        e.userId,
        e.actionType,
        e.actionId,
        e.result,
      ]);

      const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
      return csv;
    }
  }

  /**
   * Get entries by action
   */
  getEntriesByAction(actionId: string): AuditEntry[] {
    return this.auditLog.filter((e) => e.actionId === actionId);
  }

  /**
   * Get entries by user
   */
  getEntriesByUser(userId: string): AuditEntry[] {
    return this.auditIndex.get(userId) || [];
  }

  /**
   * Clear old entries
   */
  clearOldEntries(olderThanDays: number): number {
    const cutoffTime = Date.now() - olderThanDays * 24 * 60 * 60 * 1000;
    const initialLength = this.auditLog.length;

    this.auditLog = this.auditLog.filter((e) => e.timestamp > cutoffTime);

    // Rebuild index
    this.auditIndex.clear();
    for (const entry of this.auditLog) {
      if (!this.auditIndex.has(entry.userId)) {
        this.auditIndex.set(entry.userId, []);
      }
      this.auditIndex.get(entry.userId)!.push(entry);
    }

    this.updateStats();
    return initialLength - this.auditLog.length;
  }

  /**
   * Reset audit trail (for testing)
   */
  reset(): void {
    this.auditLog = [];
    this.auditIndex.clear();
    this.stats = {
      totalEntries: 0,
      entriesByType: {},
      entriesByResult: {},
      entriesByUser: {},
      successRate: 0,
      failureRate: 0,
    };
  }
}
