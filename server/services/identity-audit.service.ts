/**
 * Identity Audit Logging Service
 * Comprehensive audit logging for compliance and security
 */

import { TRPCError } from '@trpc/server';

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  identityId: string;
  action: string;
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  riskScore: number;
  timestamp: number;
}

/**
 * Identity Audit Service
 */
export class IdentityAuditService {
  private static auditLogs: AuditLogEntry[] = [];
  private static readonly MAX_LOGS = 100000;

  /**
   * Log identity created
   */
  static async logIdentityCreated(
    identityId: string,
    type: string,
    email: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'IDENTITY_CREATED',
        details: {
          type,
          email,
        },
        ipAddress,
        userAgent,
        riskScore: 0,
      });
    } catch (error) {
      console.error('Failed to log identity created:', error);
    }
  }

  /**
   * Log identity verified
   */
  static async logIdentityVerified(
    identityId: string,
    verificationType: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'IDENTITY_VERIFIED',
        details: {
          verificationType,
        },
        ipAddress,
        userAgent,
        riskScore: 0,
      });
    } catch (error) {
      console.error('Failed to log identity verified:', error);
    }
  }

  /**
   * Log role assigned
   */
  static async logRoleAssigned(
    identityId: string,
    roleName: string,
    roleScope: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'ROLE_ASSIGNED',
        details: {
          roleName,
          roleScope,
        },
        ipAddress,
        userAgent,
        riskScore: 0,
      });
    } catch (error) {
      console.error('Failed to log role assigned:', error);
    }
  }

  /**
   * Log permission granted
   */
  static async logPermissionGranted(
    identityId: string,
    permissionName: string,
    permissionScope: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'PERMISSION_GRANTED',
        details: {
          permissionName,
          permissionScope,
        },
        ipAddress,
        userAgent,
        riskScore: 0,
      });
    } catch (error) {
      console.error('Failed to log permission granted:', error);
    }
  }

  /**
   * Log permission revoked
   */
  static async logPermissionRevoked(
    identityId: string,
    permissionName: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'PERMISSION_REVOKED',
        details: {
          permissionName,
        },
        ipAddress,
        userAgent,
        riskScore: 0,
      });
    } catch (error) {
      console.error('Failed to log permission revoked:', error);
    }
  }

  /**
   * Log suspicious login
   */
  static async logSuspiciousLogin(
    identityId: string,
    riskScore: number,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'SUSPICIOUS_LOGIN',
        details: {
          riskScore,
        },
        ipAddress,
        userAgent,
        riskScore,
      });
    } catch (error) {
      console.error('Failed to log suspicious login:', error);
    }
  }

  /**
   * Log identity blocked
   */
  static async logIdentityBlocked(
    identityId: string,
    reason: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'IDENTITY_BLOCKED',
        details: {
          reason,
        },
        ipAddress,
        userAgent,
        riskScore: 100,
      });
    } catch (error) {
      console.error('Failed to log identity blocked:', error);
    }
  }

  /**
   * Log device added
   */
  static async logDeviceAdded(
    identityId: string,
    deviceName: string,
    deviceType: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'DEVICE_ADDED',
        details: {
          deviceName,
          deviceType,
        },
        ipAddress,
        userAgent,
        riskScore: 0,
      });
    } catch (error) {
      console.error('Failed to log device added:', error);
    }
  }

  /**
   * Log session created
   */
  static async logSessionCreated(
    identityId: string,
    deviceId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      this.addLog({
        identityId,
        action: 'SESSION_CREATED',
        details: {
          deviceId,
        },
        ipAddress,
        userAgent,
        riskScore: 0,
      });
    } catch (error) {
      console.error('Failed to log session created:', error);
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
      identityId?: string;
      action?: string;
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
          if (filters.identityId && log.identityId !== filters.identityId) return false;
          if (filters.action && log.action !== filters.action) return false;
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
    highRiskActions: number;
  } {
    const actionCounts: Record<string, number> = {};
    let highRiskActions = 0;

    for (const log of this.auditLogs) {
      actionCounts[log.action] = (actionCounts[log.action] || 0) + 1;
      if (log.riskScore > 50) {
        highRiskActions++;
      }
    }

    return {
      totalLogs: this.auditLogs.length,
      actionCounts,
      highRiskActions,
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
export const identityAuditService = IdentityAuditService;
