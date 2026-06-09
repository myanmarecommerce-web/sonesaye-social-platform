/**
 * AI Permission Guard Service
 * Enforces permissions and validates authorization
 */

export interface PermissionCheckResult {
  allowed: boolean;
  reason?: string;
  requiredPermissions: string[];
  userPermissions: string[];
  missingPermissions: string[];
}

export interface PermissionStats {
  totalChecks: number;
  allowedChecks: number;
  deniedChecks: number;
  denialRate: number;
  byPermission: Record<string, number>;
}

export class AIPermissionGuardService {
  private userPermissions: Map<string, Set<string>> = new Map();
  private permissionStats: PermissionStats = {
    totalChecks: 0,
    allowedChecks: 0,
    deniedChecks: 0,
    denialRate: 0,
    byPermission: {},
  };

  constructor() {
    this.initializeDefaultPermissions();
  }

  /**
   * Initialize default permissions
   */
  private initializeDefaultPermissions(): void {
    // Default user permissions
    const defaultPermissions = new Set([
      'post:create',
      'post:save',
      'page:follow',
      'group:join',
      'marketplace:search',
      'marketplace:save',
      'chat:reminder',
      'chat:note',
      'profile:view',
      'profile:preferences',
    ]);

    // Admin permissions
    const adminPermissions = new Set([
      ...defaultPermissions,
      'post:delete',
      'post:publish',
      'group:leave',
      'page:unfollow',
      'marketplace:wishlist',
      'store:follow',
      'profile:edit',
      'profile:interests',
      'chat:organize',
      'admin:moderate',
      'admin:review',
    ]);

    // System permissions
    const systemPermissions = new Set([
      ...adminPermissions,
      'system:execute',
      'system:audit',
      'system:override',
    ]);

    // Set default permissions for regular users
    this.userPermissions.set('user-default', defaultPermissions);
    this.userPermissions.set('admin-default', adminPermissions);
    this.userPermissions.set('system-default', systemPermissions);
  }

  /**
   * Validate user permissions for an action
   */
  validatePermissions(
    userId: string,
    requiredPermissions: string[],
    userRole: 'user' | 'admin' | 'system' = 'user'
  ): PermissionCheckResult {
    const userPerms = this.getUserPermissions(userId, userRole);
    const missingPermissions = requiredPermissions.filter((p) => !userPerms.has(p));

    const allowed = missingPermissions.length === 0;

    // Update stats
    this.permissionStats.totalChecks++;
    if (allowed) {
      this.permissionStats.allowedChecks++;
    } else {
      this.permissionStats.deniedChecks++;
    }

    for (const perm of requiredPermissions) {
      if (!this.permissionStats.byPermission[perm]) {
        this.permissionStats.byPermission[perm] = 0;
      }
      this.permissionStats.byPermission[perm]++;
    }

    this.permissionStats.denialRate =
      this.permissionStats.totalChecks > 0
        ? (this.permissionStats.deniedChecks / this.permissionStats.totalChecks) * 100
        : 0;

    return {
      allowed,
      reason: allowed ? 'Permission granted' : 'Missing required permissions',
      requiredPermissions,
      userPermissions: Array.from(userPerms),
      missingPermissions,
    };
  }

  /**
   * Validate resource ownership
   */
  validateOwnership(userId: string, resourceOwnerId: string): { allowed: boolean; reason: string } {
    const allowed = userId === resourceOwnerId;

    return {
      allowed,
      reason: allowed ? 'User owns resource' : 'User does not own resource',
    };
  }

  /**
   * Verify user authorization
   */
  verifyAuthorization(
    userId: string,
    actionId: string,
    requiredPermissions: string[],
    userRole: 'user' | 'admin' | 'system' = 'user'
  ): { authorized: boolean; reason: string } {
    const permCheck = this.validatePermissions(userId, requiredPermissions, userRole);

    if (!permCheck.allowed) {
      return {
        authorized: false,
        reason: `Authorization failed: Missing permissions ${permCheck.missingPermissions.join(', ')}`,
      };
    }

    return {
      authorized: true,
      reason: 'User is authorized to perform this action',
    };
  }

  /**
   * Check resource access
   */
  checkResourceAccess(
    userId: string,
    resourceId: string,
    resourceOwnerId: string,
    accessType: 'read' | 'write' | 'delete'
  ): { allowed: boolean; reason: string } {
    // Check ownership for write/delete
    if (accessType === 'write' || accessType === 'delete') {
      const ownershipCheck = this.validateOwnership(userId, resourceOwnerId);
      if (!ownershipCheck.allowed) {
        return {
          allowed: false,
          reason: `Cannot ${accessType} resource: ${ownershipCheck.reason}`,
        };
      }
    }

    // Check read permission
    if (accessType === 'read') {
      const permCheck = this.validatePermissions(userId, ['resource:read']);
      if (!permCheck.allowed) {
        return {
          allowed: false,
          reason: 'No read permission for this resource',
        };
      }
    }

    return {
      allowed: true,
      reason: `${accessType} access granted`,
    };
  }

  /**
   * Enforce permissions
   */
  enforcePermissions(
    userId: string,
    requiredPermissions: string[],
    userRole: 'user' | 'admin' | 'system' = 'user'
  ): void {
    const check = this.validatePermissions(userId, requiredPermissions, userRole);
    if (!check.allowed) {
      throw new Error(`Permission denied: Missing ${check.missingPermissions.join(', ')}`);
    }
  }

  /**
   * Get user permission level
   */
  getPermissionLevel(userId: string, userRole: 'user' | 'admin' | 'system' = 'user'): number {
    const userPerms = this.getUserPermissions(userId, userRole);
    return userPerms.size;
  }

  /**
   * Validate action permissions
   */
  validateActionPermissions(
    userId: string,
    actionId: string,
    requiredPermissions: string[],
    userRole: 'user' | 'admin' | 'system' = 'user'
  ): PermissionCheckResult {
    return this.validatePermissions(userId, requiredPermissions, userRole);
  }

  /**
   * Get permission statistics
   */
  getPermissionStats(): PermissionStats {
    return { ...this.permissionStats };
  }

  /**
   * Get user permissions
   */
  private getUserPermissions(userId: string, userRole: 'user' | 'admin' | 'system' = 'user'): Set<string> {
    // Check if user has custom permissions
    if (this.userPermissions.has(userId)) {
      return this.userPermissions.get(userId)!;
    }

    // Return default permissions based on role
    const defaultKey = `${userRole}-default`;
    return this.userPermissions.get(defaultKey) || new Set();
  }

  /**
   * Grant permission to user
   */
  grantPermission(userId: string, permission: string): void {
    if (!this.userPermissions.has(userId)) {
      const defaultPerms = this.getUserPermissions(userId);
      this.userPermissions.set(userId, new Set(defaultPerms));
    }

    this.userPermissions.get(userId)!.add(permission);
  }

  /**
   * Revoke permission from user
   */
  revokePermission(userId: string, permission: string): void {
    if (this.userPermissions.has(userId)) {
      this.userPermissions.get(userId)!.delete(permission);
    }
  }

  /**
   * Check if action is safe
   */
  isActionSafe(actionId: string): boolean {
    // Actions that are never safe without explicit approval
    const unsafeActions = [
      'delete',
      'transfer',
      'change_credentials',
      'remove_access',
      'modify_permissions',
    ];

    return !unsafeActions.some((unsafe) => actionId.includes(unsafe));
  }

  /**
   * Check if action is reversible
   */
  isActionReversible(actionId: string): boolean {
    // Actions that are not reversible
    const irreversibleActions = ['delete', 'transfer', 'remove_account'];

    return !irreversibleActions.some((irreversible) => actionId.includes(irreversible));
  }

  /**
   * Get permission requirements for action
   */
  getActionPermissionRequirements(actionId: string): string[] {
    const requirements: Record<string, string[]> = {
      'social.create_draft_post': ['post:create'],
      'social.publish_post': ['post:create', 'post:publish'],
      'social.save_post': ['post:save'],
      'social.delete_post': ['post:delete'],
      'social.follow_page': ['page:follow'],
      'social.unfollow_page': ['page:unfollow'],
      'social.join_group': ['group:join'],
      'social.leave_group': ['group:leave'],
      'marketplace.search_products': ['marketplace:search'],
      'marketplace.save_product': ['marketplace:save'],
      'marketplace.add_wishlist': ['marketplace:wishlist'],
      'marketplace.follow_store': ['store:follow'],
      'profile.update_fields': ['profile:edit'],
      'profile.manage_preferences': ['profile:preferences'],
      'profile.manage_interests': ['profile:interests'],
      'chat.create_reminder': ['chat:reminder'],
      'chat.save_note': ['chat:note'],
      'chat.organize_conversations': ['chat:organize'],
    };

    return requirements[actionId] || [];
  }

  /**
   * Reset guard (for testing)
   */
  reset(): void {
    this.userPermissions.clear();
    this.permissionStats = {
      totalChecks: 0,
      allowedChecks: 0,
      deniedChecks: 0,
      denialRate: 0,
      byPermission: {},
    };
    this.initializeDefaultPermissions();
  }
}
