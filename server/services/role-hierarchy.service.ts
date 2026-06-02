/**
 * Role Hierarchy Service
 * Enforces role hierarchy and role management rules
 * Prevents unauthorized role assignments
 */

import type { EnhancedContext } from "../_core/context-enhanced";
import type { RoleType } from "../../shared/business-types";
import { ROLE_HIERARCHY } from "../repositories/rbac.repository";
import { getRBACRepository } from "../repositories/rbac.repository.impl";
import { getAuditService } from "./audit.service";

/**
 * Role Hierarchy Service
 * Enforces role management rules
 */
export class RoleHierarchyService {
  private rbacRepository = getRBACRepository();
  private auditService = getAuditService();

  /**
   * Check if a manager role can assign a target role
   */
  canManageRole(managerRole: RoleType, targetRole: RoleType): boolean {
    const managedRoles = ROLE_HIERARCHY[managerRole] || [];
    return managedRoles.includes(targetRole);
  }

  /**
   * Check if a user can assign a role to another user
   */
  async canUserManageRole(
    ctx: EnhancedContext,
    targetRole: RoleType,
    businessId?: string
  ): Promise<boolean> {
    if (!ctx.user) {
      return false;
    }

    // Get user's role
    const userRole = await this.rbacRepository.getUserRole(ctx.user.id, businessId);
    if (!userRole) {
      return false;
    }

    // Check if user's role can manage the target role
    return this.canManageRole(userRole, targetRole);
  }

  /**
   * Assert that a user can manage a role
   * Throws error if not allowed
   */
  async assertCanManageRole(
    ctx: EnhancedContext,
    targetRole: RoleType,
    businessId?: string
  ): Promise<void> {
    const canManage = await this.canUserManageRole(ctx, targetRole, businessId);

    if (!canManage) {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      // Log security event
      await this.auditService.logSecurityEvent(ctx, "unauthorized_role_assignment", {
        userId: ctx.user.id,
        targetRole,
        businessId,
      });

      throw new Error(`Cannot manage role: ${targetRole}`);
    }
  }

  /**
   * Get all roles that a user can assign
   */
  async getManagedRoles(
    ctx: EnhancedContext,
    businessId?: string
  ): Promise<RoleType[]> {
    if (!ctx.user) {
      return [];
    }

    const userRole = await this.rbacRepository.getUserRole(ctx.user.id, businessId);
    if (!userRole) {
      return [];
    }

    return ROLE_HIERARCHY[userRole] || [];
  }

  /**
   * Check if a role is senior to another role
   * Senior roles can manage junior roles
   */
  isRoleSenior(role1: RoleType, role2: RoleType): boolean {
    const managedRoles = ROLE_HIERARCHY[role1] || [];
    return managedRoles.includes(role2);
  }

  /**
   * Get role hierarchy level
   * Higher level = more senior
   */
  getRoleLevel(role: RoleType): number {
    const levels: Record<RoleType, number> = {
      user: 0,
      business_owner: 1,
      admin: 2,
      super_admin: 3,
    };
    return levels[role] || -1;
  }

  /**
   * Check if a role is at least as senior as another role
   */
  isRoleAtLeastAsHigh(role1: RoleType, role2: RoleType): boolean {
    return this.getRoleLevel(role1) >= this.getRoleLevel(role2);
  }
}

/**
 * Singleton instance
 */
let roleHierarchyService: RoleHierarchyService | null = null;

/**
 * Get or create role hierarchy service instance
 */
export function getRoleHierarchyService(): RoleHierarchyService {
  if (!roleHierarchyService) {
    roleHierarchyService = new RoleHierarchyService();
  }
  return roleHierarchyService;
}

/**
 * Helper to check if user can manage a role
 */
export async function canUserManageRole(
  ctx: EnhancedContext,
  targetRole: RoleType,
  businessId?: string
): Promise<boolean> {
  const service = getRoleHierarchyService();
  return service.canUserManageRole(ctx, targetRole, businessId);
}

/**
 * Helper to assert user can manage a role
 */
export async function assertCanManageRole(
  ctx: EnhancedContext,
  targetRole: RoleType,
  businessId?: string
): Promise<void> {
  const service = getRoleHierarchyService();
  return service.assertCanManageRole(ctx, targetRole, businessId);
}
