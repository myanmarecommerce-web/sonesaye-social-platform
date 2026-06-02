/**
 * Audit Service
 * Handles audit logging for RBAC and business operations
 * Uses EnhancedContext for metadata extraction
 */

import type { EnhancedContext } from "../_core/context-enhanced";
import type { AuditActionType, PermissionType, RoleType } from "../../shared/business-types";
import { AUDIT_ACTIONS } from "../../shared/business-types";

/**
 * Audit Log Entry
 * Immutable record of an action
 */
export interface AuditLogEntry {
  id: string;
  userId: string;
  businessId?: string;
  action: AuditActionType;
  entityType: string;
  entityId: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

/**
 * Audit Service
 * Logs all security-relevant events
 */
export class AuditService {
  /**
   * Log a generic event
   */
  async logEvent(
    ctx: EnhancedContext,
    action: AuditActionType,
    entityType: string,
    entityId: string,
    changes?: Record<string, any>
  ): Promise<AuditLogEntry> {
    const entry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: ctx.user?.id || "anonymous",
      action,
      entityType,
      entityId,
      changes,
      ipAddress: ctx.metadata?.ipAddress,
      userAgent: ctx.metadata?.userAgent,
      metadata: {
        method: ctx.metadata?.method,
        path: ctx.metadata?.path,
        origin: ctx.metadata?.origin,
      },
      createdAt: new Date(),
    };

    // TODO: Persist to database
    console.log("[AUDIT]", entry);

    return entry;
  }

  /**
   * Log a permission denied event
   */
  async logPermissionDenied(
    ctx: EnhancedContext,
    details: {
      userId: string;
      permission: PermissionType;
      userRole?: RoleType;
      businessId?: string;
    }
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.PERMISSION_DENIED,
      "permission",
      details.permission,
      {
        userId: details.userId,
        userRole: details.userRole,
        businessId: details.businessId,
      }
    );
  }

  /**
   * Log a role assignment
   */
  async logRoleAssigned(
    ctx: EnhancedContext,
    details: {
      userId: string;
      role: RoleType;
      businessId?: string;
      assignedBy: string;
    }
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.ROLE_ASSIGNED,
      "user_role",
      details.userId,
      {
        role: details.role,
        businessId: details.businessId,
        assignedBy: details.assignedBy,
      }
    );
  }

  /**
   * Log a role revocation
   */
  async logRoleRevoked(
    ctx: EnhancedContext,
    details: {
      userId: string;
      role: RoleType;
      businessId?: string;
      revokedBy: string;
    }
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.ROLE_REVOKED,
      "user_role",
      details.userId,
      {
        role: details.role,
        businessId: details.businessId,
        revokedBy: details.revokedBy,
      }
    );
  }

  /**
   * Log a business creation
   */
  async logBusinessCreated(
    ctx: EnhancedContext,
    businessId: string,
    changes?: Record<string, any>
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.BUSINESS_CREATED,
      "business",
      businessId,
      changes
    );
  }

  /**
   * Log a business update
   */
  async logBusinessUpdated(
    ctx: EnhancedContext,
    businessId: string,
    changes?: Record<string, any>
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.BUSINESS_UPDATED,
      "business",
      businessId,
      changes
    );
  }

  /**
   * Log a verification submission
   */
  async logVerificationSubmitted(
    ctx: EnhancedContext,
    verificationId: string,
    businessId: string
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.VERIFICATION_SUBMITTED,
      "verification",
      verificationId,
      { businessId }
    );
  }

  /**
   * Log a verification approval
   */
  async logVerificationApproved(
    ctx: EnhancedContext,
    verificationId: string,
    businessId: string
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.VERIFICATION_APPROVED,
      "verification",
      verificationId,
      { businessId }
    );
  }

  /**
   * Log a verification rejection
   */
  async logVerificationRejected(
    ctx: EnhancedContext,
    verificationId: string,
    businessId: string,
    reason?: string
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.VERIFICATION_REJECTED,
      "verification",
      verificationId,
      { businessId, reason }
    );
  }

  /**
   * Log a security event
   */
  async logSecurityEvent(
    ctx: EnhancedContext,
    eventType: string,
    details?: Record<string, any>
  ): Promise<AuditLogEntry> {
    return this.logEvent(
      ctx,
      AUDIT_ACTIONS.SECURITY_EVENT,
      "security",
      eventType,
      details
    );
  }
}

/**
 * Singleton instance
 */
let auditService: AuditService | null = null;

/**
 * Get or create audit service instance
 */
export function getAuditService(): AuditService {
  if (!auditService) {
    auditService = new AuditService();
  }
  return auditService;
}
