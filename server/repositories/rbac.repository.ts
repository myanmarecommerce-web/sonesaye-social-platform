/**
 * RBAC Repository
 * Defines the interface for role-based access control operations
 * Implementations will handle persistence to database
 */

import type { RoleType, PermissionType } from "../../shared/business-types";
import { ROLES, UserRole } from "../../shared/business-types";

/**
 * User Role Assignment
 */
export interface UserRoleAssignment {
  id: string;
  userId: string;
  businessId?: string;
  role: RoleType;
  assignedAt: Date;
  assignedBy: string;
}

/**
 * Role Permission Assignment
 */
export interface RolePermissionAssignment {
  id: string;
  role: RoleType;
  permission: PermissionType;
  grantedAt: Date;
}

/**
 * RBAC Repository Interface
 * Defines all role and permission operations
 */
export interface IRBACRepository {
  // Role operations
  assignRole(userId: string, role: RoleType, businessId?: string, assignedBy?: string): Promise<UserRoleAssignment>;
  revokeRole(userId: string, businessId?: string): Promise<void>;
  getUserRole(userId: string, businessId?: string): Promise<RoleType | undefined>;
  getUserRoles(userId: string): Promise<UserRoleAssignment[]>;

  // Permission operations
  grantPermission(role: RoleType, permission: PermissionType): Promise<RolePermissionAssignment>;
  revokePermission(role: RoleType, permission: PermissionType): Promise<void>;
  hasPermission(userId: string, permission: PermissionType, businessId?: string): Promise<boolean>;
  getUserPermissions(userId: string, businessId?: string): Promise<PermissionType[]>;

  // Batch operations
  getUsersByRole(role: RoleType, businessId?: string): Promise<string[]>;
  getRolePermissions(role: RoleType): Promise<PermissionType[]>;
}

/**
 * Permission Check Context
 * Contains information needed to check permissions
 */
export interface PermissionCheckContext {
  userId: string;
  businessId?: string;
  requiredPermission: PermissionType;
  userRole?: RoleType;
}

/**
 * Permission Check Result
 */
export interface PermissionCheckResult {
  allowed: boolean;
  reason?: string;
  userRole?: RoleType;
}

/**
 * Helper to create permission check context
 */
export function createPermissionCheckContext(
  userId: string,
  requiredPermission: PermissionType,
  businessId?: string
): PermissionCheckContext {
  return {
    userId,
    businessId,
    requiredPermission,
  };
}

/**
 * Role Hierarchy
 * Defines which roles can perform actions on which other roles
 */
export const ROLE_HIERARCHY: Record<RoleType, RoleType[]> = {
  [UserRole.USER]: [],
  [UserRole.BUSINESS_OWNER]: [UserRole.USER],
  [UserRole.ADMIN]: [UserRole.USER, UserRole.BUSINESS_OWNER],
  [UserRole.SUPER_ADMIN]: [UserRole.USER, UserRole.BUSINESS_OWNER, UserRole.ADMIN],
};

/**
 * Check if a role can manage another role
 */
export function canManageRole(managerRole: RoleType, targetRole: RoleType): boolean {
  const hierarchy = ROLE_HIERARCHY[managerRole] as RoleType[] | undefined;
  return hierarchy?.includes(targetRole) ?? false;
}

/**
 * Get all roles that a role can manage
 */
export function getManagedRoles(role: RoleType): RoleType[] {
  return ROLE_HIERARCHY[role] ?? [];
}
