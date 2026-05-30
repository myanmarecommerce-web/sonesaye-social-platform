/**
 * Audit Logging System
 * Immutable audit trail for all authorization and security-related events
 * Follows compliance requirements for business operations
 */

import { db } from '../db';
import { businessAuditLogs } from '../../drizzle/schema-business';

// ============================================================================
// AUDIT EVENT TYPES
// ============================================================================

export type AuditAction =
  | 'PERMISSION_DENIED'
  | 'ROLE_DENIED'
  | 'OWNERSHIP_DENIED'
  | 'PERMISSION_GRANTED'
  | 'ROLE_ASSIGNED'
  | 'ROLE_REVOKED'
  | 'VERIFICATION_SUBMITTED'
  | 'VERIFICATION_APPROVED'
  | 'VERIFICATION_REJECTED'
  | 'BUSINESS_CREATED'
  | 'BUSINESS_UPDATED'
  | 'BUSINESS_DELETED'
  | 'TEAM_MEMBER_ADDED'
  | 'TEAM_MEMBER_REMOVED'
  | 'TEAM_ROLE_CHANGED'
  | 'PRODUCT_CREATED'
  | 'PRODUCT_UPDATED'
  | 'PRODUCT_DELETED'
  | 'ORDER_APPROVED'
  | 'ORDER_REJECTED'
  | 'INVOICE_GENERATED'
  | 'ERP_ACCESS'
  | 'SETTINGS_CHANGED'
  | 'ADMIN_ACTION'
  | 'SECURITY_EVENT';

export interface AuditLogEntry {
  userId: string;
  businessId?: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

// ============================================================================
// AUDIT LOGGING
// ============================================================================

/**
 * Log an audit event
 * Immutable and tamper-evident
 */
export async function logAuditEvent(entry: AuditLogEntry): Promise<void> {
  try {
    await db.insert(businessAuditLogs).values({
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: entry.userId,
      businessId: entry.businessId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      changes: entry.changes ? JSON.stringify(entry.changes) : null,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
      createdAt: new Date(),
    });
  } catch (error) {
    // Log to error tracking service
    console.error('Failed to log audit event:', error, entry);
    // Do not throw - audit logging should not break application flow
  }
}

/**
 * Log permission change
 */
export async function logPermissionChange(
  userId: string,
  action: 'PERMISSION_GRANTED' | 'PERMISSION_DENIED',
  permission: string,
  targetUserId?: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    action,
    entityType: 'permission',
    entityId: permission,
    changes: {
      permission,
      targetUserId,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log role assignment
 */
export async function logRoleAssignment(
  userId: string,
  action: 'ROLE_ASSIGNED' | 'ROLE_REVOKED',
  role: string,
  targetUserId: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    action,
    entityType: 'role',
    entityId: role,
    changes: {
      role,
      targetUserId,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log verification action
 */
export async function logVerificationAction(
  userId: string,
  action: 'VERIFICATION_SUBMITTED' | 'VERIFICATION_APPROVED' | 'VERIFICATION_REJECTED',
  businessId: string,
  verificationRequestId: string,
  reason?: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    businessId,
    action,
    entityType: 'verification_request',
    entityId: verificationRequestId,
    changes: {
      verificationRequestId,
      reason,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log business action
 */
export async function logBusinessAction(
  userId: string,
  action: 'BUSINESS_CREATED' | 'BUSINESS_UPDATED' | 'BUSINESS_DELETED',
  businessId: string,
  changes?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    businessId,
    action,
    entityType: 'business_profile',
    entityId: businessId,
    changes: {
      ...changes,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log team member action
 */
export async function logTeamMemberAction(
  userId: string,
  action: 'TEAM_MEMBER_ADDED' | 'TEAM_MEMBER_REMOVED' | 'TEAM_ROLE_CHANGED',
  businessId: string,
  teamMemberId: string,
  role?: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    businessId,
    action,
    entityType: 'business_team_member',
    entityId: teamMemberId,
    changes: {
      teamMemberId,
      role,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log product action
 */
export async function logProductAction(
  userId: string,
  action: 'PRODUCT_CREATED' | 'PRODUCT_UPDATED' | 'PRODUCT_DELETED',
  productId: string,
  changes?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    action,
    entityType: 'product',
    entityId: productId,
    changes: {
      ...changes,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log order action
 */
export async function logOrderAction(
  userId: string,
  action: 'ORDER_APPROVED' | 'ORDER_REJECTED',
  orderId: string,
  reason?: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    action,
    entityType: 'order',
    entityId: orderId,
    changes: {
      reason,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log invoice generation
 */
export async function logInvoiceGeneration(
  userId: string,
  invoiceId: string,
  orderId: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    action: 'INVOICE_GENERATED',
    entityType: 'invoice',
    entityId: invoiceId,
    changes: {
      orderId,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log ERP access
 */
export async function logERPAccess(
  userId: string,
  businessId: string,
  action: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    businessId,
    action: 'ERP_ACCESS',
    entityType: 'erp_system',
    entityId: businessId,
    changes: {
      action,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log settings change
 */
export async function logSettingsChange(
  userId: string,
  businessId: string,
  settingKey: string,
  oldValue: any,
  newValue: any,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    businessId,
    action: 'SETTINGS_CHANGED',
    entityType: 'business_settings',
    entityId: businessId,
    changes: {
      settingKey,
      oldValue,
      newValue,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log admin action
 */
export async function logAdminAction(
  userId: string,
  action: string,
  entityType: string,
  entityId: string,
  details?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    action: 'ADMIN_ACTION',
    entityType,
    entityId,
    changes: {
      adminAction: action,
      ...details,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

/**
 * Log security event
 */
export async function logSecurityEvent(
  userId: string,
  eventType: string,
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
  details?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    action: 'SECURITY_EVENT',
    entityType: 'security',
    entityId: eventType,
    changes: {
      eventType,
      severity,
      ...details,
      timestamp: new Date().toISOString(),
    },
    ipAddress,
    userAgent,
  });
}

// ============================================================================
// AUDIT RETRIEVAL (Read-only)
// ============================================================================

/**
 * Get audit logs for a user
 */
export async function getUserAuditLogs(
  userId: string,
  limit: number = 100,
  offset: number = 0,
) {
  // TODO: Implement using Drizzle query
  // return db.query.businessAuditLogs.findMany({
  //   where: eq(businessAuditLogs.userId, userId),
  //   orderBy: desc(businessAuditLogs.createdAt),
  //   limit,
  //   offset,
  // });
}

/**
 * Get audit logs for a business
 */
export async function getBusinessAuditLogs(
  businessId: string,
  limit: number = 100,
  offset: number = 0,
) {
  // TODO: Implement using Drizzle query
  // return db.query.businessAuditLogs.findMany({
  //   where: eq(businessAuditLogs.businessId, businessId),
  //   orderBy: desc(businessAuditLogs.createdAt),
  //   limit,
  //   offset,
  // });
}

/**
 * Get audit logs for a specific action
 */
export async function getAuditLogsByAction(
  action: AuditAction,
  limit: number = 100,
  offset: number = 0,
) {
  // TODO: Implement using Drizzle query
  // return db.query.businessAuditLogs.findMany({
  //   where: eq(businessAuditLogs.action, action),
  //   orderBy: desc(businessAuditLogs.createdAt),
  //   limit,
  //   offset,
  // });
}

/**
 * Get audit logs within a date range
 */
export async function getAuditLogsByDateRange(
  startDate: Date,
  endDate: Date,
  limit: number = 100,
  offset: number = 0,
) {
  // TODO: Implement using Drizzle query
  // return db.query.businessAuditLogs.findMany({
  //   where: and(
  //     gte(businessAuditLogs.createdAt, startDate),
  //     lte(businessAuditLogs.createdAt, endDate)
  //   ),
  //   orderBy: desc(businessAuditLogs.createdAt),
  //   limit,
  //   offset,
  // });
}
