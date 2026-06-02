/**
 * Permission Service
 * Resolves and checks permissions for users
 * Integrates with RBAC repository and audit logging
 */

import type { EnhancedContext } from "../_core/context-enhanced";
import type { PermissionType, RoleType } from "../../shared/business-types";
import { getRBACRepository } from "../repositories/rbac.repository.impl";
import { getAuditService } from "./audit.service";

/**
 * Permission check result with detailed information
 */
export interface PermissionCheckResult {
  allowed: boolean;
  userId: string;
  permission: PermissionType;
  userRole?: RoleType;
  reason?: string;
  businessId?: string;
}

/**
 * Permission Service
 * Handles all permission-related operations
 */
export class PermissionService {
  private rbacRepository = getRBACRepository();
  private auditService = getAuditService();

  /**
   * Check if a user has a specific permission
   * Logs the check to audit trail
   */
  async checkPermission(
    ctx: EnhancedContext,
    permission: PermissionType,
    businessId?: string
  ): Promise<PermissionCheckResult> {
    if (!ctx.user) {
      return {
        allowed: false,
        userId: "anonymous",
        permission,
        reason: "User not authenticated",
        businessId,
      };
    }

    try {
      // Check permission
      const hasPermission = await this.rbacRepository.hasPermission(
        ctx.user.id,
        permission,
        businessId
      );

      // Get user role for logging
      const userRole = await this.rbacRepository.getUserRole(ctx.user.id, businessId);

      // Log permission check (especially denials)
      if (!hasPermission) {
        await this.auditService.logPermissionDenied(ctx, {
          userId: ctx.user.id,
          permission,
          userRole,
          businessId,
        });
      }

      return {
        allowed: hasPermission,
        userId: ctx.user.id,
        permission,
        userRole,
        businessId,
      };
    } catch (error) {
      console.error("Permission check failed:", error);
      return {
        allowed: false,
        userId: ctx.user.id,
        permission,
        reason: "Permission check failed",
        businessId,
      };
    }
  }

  /**
   * Assert that a user has a specific permission
   * Throws error if permission is denied
   */
  async assertPermission(
    ctx: EnhancedContext,
    permission: PermissionType,
    businessId?: string
  ): Promise<void> {
    const result = await this.checkPermission(ctx, permission, businessId);

    if (!result.allowed) {
      throw new Error(
        `Permission denied: ${permission} (${result.reason || "insufficient privileges"})`
      );
    }
  }

  /**
   * Check if a user has any of the specified permissions
   */
  async hasAnyPermission(
    ctx: EnhancedContext,
    permissions: PermissionType[],
    businessId?: string
  ): Promise<boolean> {
    if (!ctx.user) {
      return false;
    }

    for (const permission of permissions) {
      const result = await this.checkPermission(ctx, permission, businessId);
      if (result.allowed) {
        return true;
      }
    }

    return false;
  }

  /**
   * Check if a user has all of the specified permissions
   */
  async hasAllPermissions(
    ctx: EnhancedContext,
    permissions: PermissionType[],
    businessId?: string
  ): Promise<boolean> {
    if (!ctx.user) {
      return false;
    }

    for (const permission of permissions) {
      const result = await this.checkPermission(ctx, permission, businessId);
      if (!result.allowed) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get all permissions for a user
   */
  async getUserPermissions(
    userId: string,
    businessId?: string
  ): Promise<PermissionType[]> {
    return this.rbacRepository.getUserPermissions(userId, businessId);
  }

  /**
   * Get all permissions for a role
   */
  async getRolePermissions(role: RoleType): Promise<PermissionType[]> {
    return this.rbacRepository.getRolePermissions(role);
  }
}

/**
 * Singleton instance
 */
let permissionService: PermissionService | null = null;

/**
 * Get or create permission service instance
 */
export function getPermissionService(): PermissionService {
  if (!permissionService) {
    permissionService = new PermissionService();
  }
  return permissionService;
}

/**
 * Helper to check permission in a single call
 */
export async function checkPermission(
  ctx: EnhancedContext,
  permission: PermissionType,
  businessId?: string
): Promise<PermissionCheckResult> {
  const service = getPermissionService();
  return service.checkPermission(ctx, permission, businessId);
}

/**
 * Helper to assert permission in a single call
 */
export async function assertPermission(
  ctx: EnhancedContext,
  permission: PermissionType,
  businessId?: string
): Promise<void> {
  const service = getPermissionService();
  return service.assertPermission(ctx, permission, businessId);
}
