/**
 * Audit Repository
 * Defines the interface for audit logging operations
 * Implementations will handle persistence to database
 */

import type { AuditLogEntry, AuditLogFilter, AuditActionType } from "../../shared/business-types";

/**
 * Audit Repository Interface
 * Defines all audit logging operations
 * Implementation uses getDb() pattern for database access
 */
export interface IAuditRepository {
  /**
   * Log an audit event
   * Creates an immutable record of an action
   */
  logEvent(entry: Omit<AuditLogEntry, "id" | "createdAt">): Promise<AuditLogEntry>;

  /**
   * Get audit logs by user
   */
  getByUser(userId: string, limit?: number, offset?: number): Promise<AuditLogEntry[]>;

  /**
   * Get audit logs by business
   */
  getByBusiness(businessId: string, limit?: number, offset?: number): Promise<AuditLogEntry[]>;

  /**
   * Get audit logs by action type
   */
  getByAction(action: AuditActionType, limit?: number, offset?: number): Promise<AuditLogEntry[]>;

  /**
   * Get audit logs by date range
   */
  getByDateRange(startDate: Date, endDate: Date, limit?: number, offset?: number): Promise<AuditLogEntry[]>;

  /**
   * Get audit logs with flexible filtering
   */
  search(filter: AuditLogFilter): Promise<AuditLogEntry[]>;

  /**
   * Count audit logs matching filter
   */
  count(filter: AuditLogFilter): Promise<number>;

  /**
   * Delete old audit logs (for retention policies)
   * Returns number of deleted records
   */
  deleteOlderThan(date: Date): Promise<number>;
}

/**
 * Audit Log Entry for creation (without id and createdAt)
 */
export type CreateAuditLogEntry = Omit<AuditLogEntry, "id" | "createdAt">;

/**
 * Audit event context
 * Contains information about who performed an action and how
 */
export interface AuditEventContext {
  userId: string;
  businessId?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

/**
 * Audit event payload
 * Contains what action was performed and on what
 */
export interface AuditEventPayload {
  action: AuditActionType;
  entityType: string;
  entityId: string;
  changes?: Record<string, any>;
}

/**
 * Helper to create audit log entry from context and payload
 */
export function createAuditLogEntry(
  context: AuditEventContext,
  payload: AuditEventPayload
): CreateAuditLogEntry {
  return {
    userId: context.userId,
    businessId: context.businessId,
    action: payload.action,
    entityType: payload.entityType,
    entityId: payload.entityId,
    changes: payload.changes,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: context.metadata,
  };
}
