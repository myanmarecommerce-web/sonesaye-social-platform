/**
 * Loyalty Audit Logging Service
 * Comprehensive audit trail for loyalty program activities
 */

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  membershipId?: string;
  programId?: string;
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
 * Loyalty Audit Service
 */
export class LoyaltyAuditService {
  private static auditLogs: AuditLogEntry[] = [];

  /**
   * Log loyalty enrollment
   */
  static logLoyaltyEnrollment(
    membershipId: string,
    programId: string,
    userId: string,
    tier: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'loyalty_enrolled',
      actor: 'user',
      actorId: userId,
      details: {
        tier,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log points earned
   */
  static logPointsEarned(
    membershipId: string,
    programId: string,
    points: number,
    reason: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'points_earned',
      actor: 'system',
      details: {
        points,
        reason,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log points redeemed
   */
  static logPointsRedeemed(
    membershipId: string,
    programId: string,
    points: number,
    reason: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'points_redeemed',
      actor: 'user',
      details: {
        points,
        reason,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log points expired
   */
  static logPointsExpired(
    membershipId: string,
    programId: string,
    points: number,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'points_expired',
      actor: 'system',
      details: {
        points,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log tier upgrade
   */
  static logTierUpgrade(
    membershipId: string,
    programId: string,
    previousTier: string,
    newTier: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'tier_upgraded',
      actor: 'system',
      details: {
        previousTier,
        newTier,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log coupon redeemed
   */
  static logCouponRedeemed(
    membershipId: string,
    programId: string,
    couponCode: string,
    discountAmount: number,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'coupon_redeemed',
      actor: 'user',
      details: {
        couponCode,
        discountAmount,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log referral created
   */
  static logReferralCreated(
    membershipId: string,
    programId: string,
    referralCode: string,
    referredUserId: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'referral_created',
      actor: 'user',
      details: {
        referralCode,
        referredUserId,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log referral completed
   */
  static logReferralCompleted(
    membershipId: string,
    programId: string,
    referralCode: string,
    referrerPoints: number,
    referredPoints: number,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'referral_completed',
      actor: 'system',
      details: {
        referralCode,
        referrerPoints,
        referredPoints,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log fraud detection
   */
  static logFraudDetection(
    membershipId: string,
    programId: string,
    reason: string,
    riskLevel: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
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
   * Log promotion applied
   */
  static logPromotionApplied(
    membershipId: string,
    programId: string,
    promotionId: string,
    benefit: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: 'promotion_applied',
      actor: 'system',
      details: {
        promotionId,
        benefit,
        ...details,
      },
      severity: 'info',
    });
  }

  /**
   * Log admin action
   */
  static logAdminAction(
    membershipId: string,
    programId: string,
    adminId: string,
    action: string,
    details?: Record<string, any>
  ): void {
    this.log({
      membershipId,
      programId,
      action: `admin_${action}`,
      actor: 'admin',
      actorId: adminId,
      details,
      severity: 'info',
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
      console.log(`[LOYALTY AUDIT] ${logEntry.action}:`, logEntry.details);
    }
  }

  /**
   * Get audit logs
   */
  static getAuditLogs(
    filters?: {
      membershipId?: string;
      action?: string;
      actor?: string;
      startTime?: number;
      endTime?: number;
      limit?: number;
    }
  ): AuditLogEntry[] {
    let logs = [...this.auditLogs];

    if (filters?.membershipId) {
      logs = logs.filter((l) => l.membershipId === filters.membershipId);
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
export const loyaltyAuditService = LoyaltyAuditService;
