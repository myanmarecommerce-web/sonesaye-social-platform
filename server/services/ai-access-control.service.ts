/**
 * AI Access Control Service
 *
 * Enforces access control for Ask Sonesaye MVP.
 *
 * Rules:
 * - Only admins and internal testers can access AI features
 * - Regular users get access denied
 * - All access is logged for audit purposes
 */

export interface AccessCheckResult {
  allowed: boolean;
  reason?: string;
  userId: string;
  timestamp: Date;
}

export interface AccessLog {
  userId: string;
  action: string;
  allowed: boolean;
  reason?: string;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}

export class AIAccessControlService {
  private accessLogs: AccessLog[] = [];

  /**
   * Check if user has access to AI features
   */
  checkAccess(
    userId: string,
    isAdmin: boolean,
    isTester: boolean,
    action: string = "access_ai"
  ): AccessCheckResult {
    const timestamp = new Date();
    const allowed = isAdmin || isTester;
    const reason = allowed
      ? undefined
      : "User must be admin or internal tester to access AI features";

    // Log access attempt
    this.logAccess({
      userId,
      action,
      allowed,
      reason,
      timestamp,
    });

    return {
      allowed,
      reason,
      userId,
      timestamp,
    };
  }

  /**
   * Check if user can perform AI action
   */
  canPerformAction(
    userId: string,
    isAdmin: boolean,
    isTester: boolean,
    action: "search" | "summarize" | "recommend" | "help"
  ): AccessCheckResult {
    return this.checkAccess(userId, isAdmin, isTester, `ai_${action}`);
  }

  /**
   * Log access attempt
   */
  private logAccess(log: Omit<AccessLog, "ipAddress" | "userAgent">): void {
    this.accessLogs.push({
      ...log,
      ipAddress: undefined, // Would be set from request context
      userAgent: undefined, // Would be set from request context
    });

    // Keep only last 10000 logs in memory
    if (this.accessLogs.length > 10000) {
      this.accessLogs = this.accessLogs.slice(-10000);
    }
  }

  /**
   * Get access logs for user
   */
  getUserAccessLogs(userId: string, limit: number = 100): AccessLog[] {
    return this.accessLogs
      .filter((log) => log.userId === userId)
      .slice(-limit);
  }

  /**
   * Get all access logs
   */
  getAllAccessLogs(limit: number = 1000): AccessLog[] {
    return this.accessLogs.slice(-limit);
  }

  /**
   * Get access statistics
   */
  getAccessStatistics(): {
    totalAttempts: number;
    allowedAttempts: number;
    deniedAttempts: number;
    uniqueUsers: number;
    allowedRate: number;
  } {
    const totalAttempts = this.accessLogs.length;
    const allowedAttempts = this.accessLogs.filter((log) => log.allowed).length;
    const deniedAttempts = totalAttempts - allowedAttempts;
    const uniqueUsers = new Set(this.accessLogs.map((log) => log.userId)).size;
    const allowedRate = totalAttempts > 0 ? allowedAttempts / totalAttempts : 0;

    return {
      totalAttempts,
      allowedAttempts,
      deniedAttempts,
      uniqueUsers,
      allowedRate,
    };
  }

  /**
   * Clear access logs (admin only)
   */
  clearAccessLogs(): void {
    this.accessLogs = [];
  }
}

export const aiAccessControlService = new AIAccessControlService();
