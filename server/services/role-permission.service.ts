/**
 * Role & Permission Engine Service
 * Enterprise-grade role and permission management
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Role
 */
export interface Role {
  id: string;
  identityId: string;
  roleName: string;
  roleScope: string;
  isActive: boolean;
  createdAt: number;
}

/**
 * Permission
 */
export interface Permission {
  id: string;
  identityId: string;
  permissionName: string;
  permissionScope: string;
  isGranted: boolean;
  createdAt: number;
}

/**
 * Role & Permission Service
 */
export class RolePermissionService {
  private static roles = new Map<string, Role>();
  private static permissions = new Map<string, Permission>();
  private static rolePermissions = new Map<string, Set<string>>(); // roleId -> permissionIds

  /**
   * Create role
   */
  static async createRole(
    identityId: string,
    roleName: string,
    roleScope: string = 'global'
  ): Promise<Role> {
    try {
      const id = uuidv4();
      const role: Role = {
        id,
        identityId,
        roleName,
        roleScope,
        isActive: true,
        createdAt: Date.now(),
      };

      this.roles.set(id, role);
      return role;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create role: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Grant permission
   */
  static async grantPermission(
    identityId: string,
    permissionName: string,
    permissionScope: string = 'global'
  ): Promise<Permission> {
    try {
      const id = uuidv4();
      const permission: Permission = {
        id,
        identityId,
        permissionName,
        permissionScope,
        isGranted: true,
        createdAt: Date.now(),
      };

      this.permissions.set(id, permission);
      return permission;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to grant permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Revoke permission
   */
  static async revokePermission(permissionId: string): Promise<void> {
    try {
      const permission = this.permissions.get(permissionId);
      if (!permission) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Permission not found',
        });
      }

      permission.isGranted = false;
      this.permissions.set(permissionId, permission);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to revoke permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check permission
   */
  static async hasPermission(
    identityId: string,
    permissionName: string
  ): Promise<boolean> {
    try {
      for (const permission of this.permissions.values()) {
        if (
          permission.identityId === identityId &&
          permission.permissionName === permissionName &&
          permission.isGranted
        ) {
          return true;
        }
      }
      return false;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to check permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get identity roles
   */
  static async getIdentityRoles(identityId: string): Promise<Role[]> {
    try {
      const results: Role[] = [];
      for (const role of this.roles.values()) {
        if (role.identityId === identityId && role.isActive) {
          results.push(role);
        }
      }
      return results;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get identity roles: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get identity permissions
   */
  static async getIdentityPermissions(identityId: string): Promise<Permission[]> {
    try {
      const results: Permission[] = [];
      for (const permission of this.permissions.values()) {
        if (permission.identityId === identityId && permission.isGranted) {
          results.push(permission);
        }
      }
      return results;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get identity permissions: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Assign role to identity
   */
  static async assignRole(identityId: string, roleName: string): Promise<Role> {
    try {
      // Check if role already exists for this identity
      for (const role of this.roles.values()) {
        if (role.identityId === identityId && role.roleName === roleName) {
          return role;
        }
      }

      return this.createRole(identityId, roleName);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to assign role: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Remove role from identity
   */
  static async removeRole(identityId: string, roleName: string): Promise<void> {
    try {
      for (const [roleId, role] of this.roles.entries()) {
        if (role.identityId === identityId && role.roleName === roleName) {
          role.isActive = false;
          this.roles.set(roleId, role);
          return;
        }
      }

      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Role not found',
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to remove role: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRoles: number;
    totalPermissions: number;
    activeRoles: number;
    grantedPermissions: number;
  } {
    let activeRoles = 0;
    let grantedPermissions = 0;

    for (const role of this.roles.values()) {
      if (role.isActive) activeRoles++;
    }

    for (const permission of this.permissions.values()) {
      if (permission.isGranted) grantedPermissions++;
    }

    return {
      totalRoles: this.roles.size,
      totalPermissions: this.permissions.size,
      activeRoles,
      grantedPermissions,
    };
  }
}

/**
 * Export singleton instance
 */
export const rolePermissionService = RolePermissionService;
