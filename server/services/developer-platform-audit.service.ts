/**
 * Developer Platform Audit Service
 * Comprehensive audit logging for compliance and security
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Audit Log Entry
 */
export interface AuditLogEntry {
  id: string;
  developerId: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

/**
 * Developer Platform Audit Service
 */
export class DeveloperPlatformAuditService {
  private static auditLogs: AuditLogEntry[] = [];

  private static readonly AUDIT_ACTIONS = [
    'developer_account_created',
    'developer_account_verified',
    'developer_account_suspended',
    'project_created',
    'project_updated',
    'project_deleted',
    'mini_program_created',
    'mini_program_published',
    'mini_program_suspended',
    'api_key_created',
    'api_key_revoked',
    'permission_requested',
    'permission_approved',
    'permission_denied',
    'build_started',
    'build_completed',
    'build_failed',
    'app_listed',
    'app_featured',
    'app_verified',
  ];

  /**
   * Log audit event
   */
  static async logAuditEvent(
    developerId: string,
    action: string,
    resourceType: string,
    resourceId: string | undefined,
    details: Record<string, any>,
    ipAddress?: string,
    userAgent?: string
  ): Promise<AuditLogEntry> {
    try {
      if (!this.AUDIT_ACTIONS.includes(action)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Invalid audit action: ${action}`,
        });
      }

      const id = uuidv4();
      const now = new Date();

      const entry: AuditLogEntry = {
        id,
        developerId,
        action,
        resourceType,
        resourceId,
        details,
        ipAddress,
        userAgent,
        createdAt: now,
      };

      this.auditLogs.push(entry);

      return entry;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to log audit event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get audit logs by developer
   */
  static async getAuditLogsByDeveloper(developerId: string, limit: number = 100): Promise<AuditLogEntry[]> {
    try {
      return this.auditLogs
        .filter((log) => log.developerId === developerId)
        .slice(-limit)
        .reverse();
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get audit logs: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get audit logs by action
   */
  static async getAuditLogsByAction(action: string, limit: number = 100): Promise<AuditLogEntry[]> {
    try {
      return this.auditLogs
        .filter((log) => log.action === action)
        .slice(-limit)
        .reverse();
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get audit logs: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all audit logs
   */
  static async getAllAuditLogs(limit: number = 1000): Promise<AuditLogEntry[]> {
    try {
      return this.auditLogs.slice(-limit).reverse();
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
    totalLogs: number;
    actionsLogged: number;
    developersAudited: number;
  } {
    const actions = new Set<string>();
    const developers = new Set<string>();

    for (const log of this.auditLogs) {
      actions.add(log.action);
      developers.add(log.developerId);
    }

    return {
      totalLogs: this.auditLogs.length,
      actionsLogged: actions.size,
      developersAudited: developers.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const developerPlatformAuditService = DeveloperPlatformAuditService;
