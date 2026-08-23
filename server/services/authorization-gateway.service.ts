/**
 * Authorization Gateway Service
 * Centralized authorization for all platform requests
 */

import { TRPCError } from '@trpc/server';

/**
 * Authorization Decision
 */
export interface AuthorizationDecision {
  allowed: boolean;
  reason?: string;
  trustLevel?: number;
}

/**
 * Authorization Gateway Service
 */
export class AuthorizationGatewayService {
  private static rolePermissions = new Map<string, Set<string>>();
  private static userRoles = new Map<string, Set<string>>();
  private static organizationAccess = new Map<string, Set<string>>();

  /**
   * Check permission
   */
  static async checkPermission(
    userId: string,
    resource: string,
    action: string
  ): Promise<AuthorizationDecision> {
    try {
      // Get user roles
      const roles = this.userRoles.get(userId) || new Set();

      // Check if user has permission through any role
      for (const role of roles) {
        const permissions = this.rolePermissions.get(role) || new Set();
        const permissionKey = `${resource}:${action}`;

        if (permissions.has(permissionKey) || permissions.has(`${resource}:*`) || permissions.has('*:*')) {
          return { allowed: true };
        }
      }

      return { allowed: false, reason: 'Permission denied' };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Permission check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check scope
   */
  static async checkScope(userId: string, requiredScopes: string[]): Promise<AuthorizationDecision> {
    try {
      // Get user roles
      const roles = this.userRoles.get(userId) || new Set();

      // In production, check against user's actual scopes
      if (roles.size === 0) {
        return { allowed: false, reason: 'No roles assigned' };
      }

      return { allowed: true };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Scope check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check organization access
   */
  static async checkOrganizationAccess(userId: string, organizationId: string): Promise<AuthorizationDecision> {
    try {
      const key = `${userId}:${organizationId}`;
      const access = this.organizationAccess.get(key);

      if (!access) {
        return { allowed: false, reason: 'No access to organization' };
      }

      return { allowed: true };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Organization access check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Check business access
   */
  static async checkBusinessAccess(userId: string, businessId: string): Promise<AuthorizationDecision> {
    try {
      const key = `${userId}:${businessId}`;
      const access = this.organizationAccess.get(key);

      if (!access) {
        return { allowed: false, reason: 'No access to business' };
      }

      return { allowed: true };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Business access check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Assign role to user
   */
  static async assignRoleToUser(userId: string, role: string): Promise<void> {
    try {
      if (!this.userRoles.has(userId)) {
        this.userRoles.set(userId, new Set());
      }

      this.userRoles.get(userId)!.add(role);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to assign role: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Grant permission to role
   */
  static async grantPermissionToRole(role: string, resource: string, action: string): Promise<void> {
    try {
      if (!this.rolePermissions.has(role)) {
        this.rolePermissions.set(role, new Set());
      }

      const permissionKey = `${resource}:${action}`;
      this.rolePermissions.get(role)!.add(permissionKey);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to grant permission: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRoles: number;
    totalPermissions: number;
    usersWithRoles: number;
    organizationAccesses: number;
  } {
    let totalPermissions = 0;
    for (const permissions of this.rolePermissions.values()) {
      totalPermissions += permissions.size;
    }

    return {
      totalRoles: this.rolePermissions.size,
      totalPermissions,
      usersWithRoles: this.userRoles.size,
      organizationAccesses: this.organizationAccess.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const authorizationGatewayService = AuthorizationGatewayService;
