/**
 * RBAC Audit Module
 * Provides audit logging functions used by services.
 * These functions log to the database via the audit repository pattern.
 */
import { getDb } from '../db';
import { businessAuditLogs } from '../../drizzle/schema-business';
import { v4 as uuidv4 } from 'uuid';

/**
 * Log a generic audit event
 * Accepts both entityType/entityId and resourceType/resourceId patterns
 */
export async function logAuditEvent(params: {
  userId: string;
  businessId?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  resourceType?: string;
  resourceId?: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;
    const entityType = params.entityType || params.resourceType || 'unknown';
    const entityId = params.entityId || params.resourceId || '';
    await db.insert(businessAuditLogs).values({
      id: uuidv4(),
      userId: params.userId,
      businessId: params.businessId || '',
      action: params.action as any,
      entityType,
      entityId,
      changes: params.changes ? JSON.stringify(params.changes) : null,
      ipAddress: params.ipAddress || null,
      userAgent: params.userAgent || null,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error('[Audit] Failed to log event:', error);
  }
}

/**
 * Log a verification-specific action
 */
export async function logVerificationAction(
  userId: string,
  action: string,
  businessId: string,
  entityId: string,
  changes?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await logAuditEvent({
    userId,
    businessId,
    action,
    entityType: 'verification_request',
    entityId,
    changes,
    ipAddress,
    userAgent,
  });
}

/**
 * Log an audit event (alternative signature used by notification-service)
 */
export async function auditLog(params: {
  userId: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, any>;
}): Promise<void> {
  await logAuditEvent({
    userId: params.userId,
    action: params.action,
    entityType: params.resourceType,
    entityId: params.resourceId,
    changes: params.details,
  });
}
