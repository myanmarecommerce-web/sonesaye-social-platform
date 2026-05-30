/**
 * RBAC Test Suite
 * Comprehensive tests for Role-Based Access Control
 * Covers permissions, roles, middleware, and authorization
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  ROLE_HIERARCHY,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  getRolePermissions,
  isRoleHigherOrEqual,
  isRoleHigher,
  getRoleLevel,
  isPermissionInGroup,
  getRolePermissionGroups,
} from './permissions';
import {
  requireAuth,
  requirePermission,
  requireAnyPermission,
  requireAllPermissions,
  requireRole,
  requireOwnership,
  canPerform,
  canPerformAny,
  canPerformAll,
  hasRole,
  ownsResource,
  AuthorizationError,
  InsufficientPermissionError,
  RoleHierarchyError,
  OwnershipError,
} from './middleware';

// ============================================================================
// PERMISSION TESTS
// ============================================================================

describe('Permissions', () => {
  it('should have all required permissions defined', () => {
    expect(PERMISSIONS.MANAGE_USERS).toBe('manage_users');
    expect(PERMISSIONS.MANAGE_BUSINESS_PROFILE).toBe('manage_business_profile');
    expect(PERMISSIONS.APPROVE_VERIFICATIONS).toBe('approve_verifications');
    expect(PERMISSIONS.ACCESS_ERP).toBe('access_erp');
  });

  it('should have all required roles defined', () => {
    expect(ROLES.USER).toBe('user');
    expect(ROLES.CREATOR).toBe('creator');
    expect(ROLES.BUSINESS).toBe('business');
    expect(ROLES.MODERATOR).toBe('moderator');
    expect(ROLES.ADMIN).toBe('admin');
    expect(ROLES.SUPER_ADMIN).toBe('super_admin');
  });

  it('should define role permissions correctly', () => {
    // User should have basic permissions
    expect(ROLE_PERMISSIONS.user).toContain(PERMISSIONS.VIEW_BUSINESS_PROFILE);
    expect(ROLE_PERMISSIONS.user).not.toContain(PERMISSIONS.MANAGE_USERS);

    // Creator should inherit user permissions
    expect(ROLE_PERMISSIONS.creator).toContain(...ROLE_PERMISSIONS.user);

    // Business should have more permissions than creator
    expect(ROLE_PERMISSIONS.business.length).toBeGreaterThan(ROLE_PERMISSIONS.creator.length);

    // Admin should have more permissions than business
    expect(ROLE_PERMISSIONS.admin.length).toBeGreaterThan(ROLE_PERMISSIONS.business.length);

    // Super admin should have all permissions
    expect(ROLE_PERMISSIONS.super_admin).toContain(PERMISSIONS.MANAGE_USERS);
    expect(ROLE_PERMISSIONS.super_admin).toContain(PERMISSIONS.APPROVE_VERIFICATIONS);
    expect(ROLE_PERMISSIONS.super_admin).toContain(PERMISSIONS.ACCESS_ERP);
  });

  it('should define role hierarchy correctly', () => {
    expect(ROLE_HIERARCHY.user).toBe(1);
    expect(ROLE_HIERARCHY.creator).toBe(2);
    expect(ROLE_HIERARCHY.business).toBe(3);
    expect(ROLE_HIERARCHY.moderator).toBe(4);
    expect(ROLE_HIERARCHY.admin).toBe(5);
    expect(ROLE_HIERARCHY.super_admin).toBe(6);
  });
});

// ============================================================================
// PERMISSION CHECK TESTS
// ============================================================================

describe('Permission Checks', () => {
  it('hasPermission should return true for valid permissions', () => {
    expect(hasPermission(ROLES.USER, PERMISSIONS.VIEW_BUSINESS_PROFILE)).toBe(true);
    expect(hasPermission(ROLES.BUSINESS, PERMISSIONS.MANAGE_PRODUCTS)).toBe(true);
    expect(hasPermission(ROLES.ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(true);
    expect(hasPermission(ROLES.SUPER_ADMIN, PERMISSIONS.MANAGE_USERS)).toBe(true);
  });

  it('hasPermission should return false for invalid permissions', () => {
    expect(hasPermission(ROLES.USER, PERMISSIONS.MANAGE_USERS)).toBe(false);
    expect(hasPermission(ROLES.CREATOR, PERMISSIONS.APPROVE_VERIFICATIONS)).toBe(false);
    expect(hasPermission(ROLES.BUSINESS, PERMISSIONS.MANAGE_SYSTEM_SETTINGS)).toBe(false);
  });

  it('hasAnyPermission should return true if user has any permission', () => {
    const permissions = [PERMISSIONS.MANAGE_USERS, PERMISSIONS.VIEW_BUSINESS_PROFILE];
    expect(hasAnyPermission(ROLES.USER, permissions)).toBe(true);
    expect(hasAnyPermission(ROLES.ADMIN, permissions)).toBe(true);
  });

  it('hasAnyPermission should return false if user has no permissions', () => {
    const permissions = [PERMISSIONS.MANAGE_USERS, PERMISSIONS.MANAGE_SYSTEM_SETTINGS];
    expect(hasAnyPermission(ROLES.USER, permissions)).toBe(false);
  });

  it('hasAllPermissions should return true if user has all permissions', () => {
    const permissions = [PERMISSIONS.VIEW_BUSINESS_PROFILE, PERMISSIONS.VIEW_PRODUCTS];
    expect(hasAllPermissions(ROLES.USER, permissions)).toBe(true);
  });

  it('hasAllPermissions should return false if user lacks any permission', () => {
    const permissions = [PERMISSIONS.VIEW_BUSINESS_PROFILE, PERMISSIONS.MANAGE_USERS];
    expect(hasAllPermissions(ROLES.USER, permissions)).toBe(false);
  });
});

// ============================================================================
// ROLE HIERARCHY TESTS
// ============================================================================

describe('Role Hierarchy', () => {
  it('isRoleHigherOrEqual should work correctly', () => {
    expect(isRoleHigherOrEqual(ROLES.SUPER_ADMIN, ROLES.ADMIN)).toBe(true);
    expect(isRoleHigherOrEqual(ROLES.ADMIN, ROLES.ADMIN)).toBe(true);
    expect(isRoleHigherOrEqual(ROLES.ADMIN, ROLES.SUPER_ADMIN)).toBe(false);
    expect(isRoleHigherOrEqual(ROLES.USER, ROLES.BUSINESS)).toBe(false);
  });

  it('isRoleHigher should work correctly', () => {
    expect(isRoleHigher(ROLES.SUPER_ADMIN, ROLES.ADMIN)).toBe(true);
    expect(isRoleHigher(ROLES.ADMIN, ROLES.ADMIN)).toBe(false);
    expect(isRoleHigher(ROLES.ADMIN, ROLES.SUPER_ADMIN)).toBe(false);
  });

  it('getRoleLevel should return correct hierarchy levels', () => {
    expect(getRoleLevel(ROLES.USER)).toBe(1);
    expect(getRoleLevel(ROLES.SUPER_ADMIN)).toBe(6);
    expect(getRoleLevel(ROLES.ADMIN)).toBe(5);
  });
});

// ============================================================================
// PERMISSION GROUP TESTS
// ============================================================================

describe('Permission Groups', () => {
  it('isPermissionInGroup should identify permissions correctly', () => {
    expect(isPermissionInGroup(PERMISSIONS.MANAGE_USERS, 'USER_MANAGEMENT')).toBe(true);
    expect(isPermissionInGroup(PERMISSIONS.MANAGE_PRODUCTS, 'PRODUCT_MANAGEMENT')).toBe(true);
    expect(isPermissionInGroup(PERMISSIONS.MANAGE_USERS, 'PRODUCT_MANAGEMENT')).toBe(false);
  });

  it('getRolePermissionGroups should return all applicable groups', () => {
    const adminGroups = getRolePermissionGroups(ROLES.ADMIN);
    expect(adminGroups).toContain('USER_MANAGEMENT');
    expect(adminGroups).toContain('VERIFICATION');
    expect(adminGroups).toContain('CONTENT_MODERATION');
  });
});

// ============================================================================
// MIDDLEWARE TESTS
// ============================================================================

describe('Middleware', () => {
  let mockContext: any;

  beforeEach(() => {
    mockContext = {
      user: {
        id: 'user_123',
        role: ROLES.USER,
      },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };
  });

  describe('requireAuth', () => {
    it('should not throw for authenticated user', () => {
      expect(() => requireAuth(mockContext)).not.toThrow();
    });

    it('should throw for unauthenticated user', () => {
      mockContext.user = null;
      expect(() => requireAuth(mockContext)).toThrow();
    });
  });

  describe('requirePermission', () => {
    it('should not throw for user with permission', () => {
      mockContext.user.role = ROLES.BUSINESS;
      expect(() => requirePermission(mockContext, PERMISSIONS.MANAGE_PRODUCTS)).not.toThrow();
    });

    it('should throw for user without permission', () => {
      mockContext.user.role = ROLES.USER;
      expect(() => requirePermission(mockContext, PERMISSIONS.MANAGE_USERS)).toThrow(InsufficientPermissionError);
    });
  });

  describe('requireAnyPermission', () => {
    it('should not throw if user has any permission', () => {
      mockContext.user.role = ROLES.BUSINESS;
      const permissions = [PERMISSIONS.MANAGE_USERS, PERMISSIONS.MANAGE_PRODUCTS];
      expect(() => requireAnyPermission(mockContext, permissions)).not.toThrow();
    });

    it('should throw if user has no permissions', () => {
      mockContext.user.role = ROLES.USER;
      const permissions = [PERMISSIONS.MANAGE_USERS, PERMISSIONS.MANAGE_SYSTEM_SETTINGS];
      expect(() => requireAnyPermission(mockContext, permissions)).toThrow(InsufficientPermissionError);
    });
  });

  describe('requireAllPermissions', () => {
    it('should not throw if user has all permissions', () => {
      mockContext.user.role = ROLES.ADMIN;
      const permissions = [PERMISSIONS.MANAGE_USERS, PERMISSIONS.MANAGE_SYSTEM_SETTINGS];
      expect(() => requireAllPermissions(mockContext, permissions)).not.toThrow();
    });

    it('should throw if user lacks any permission', () => {
      mockContext.user.role = ROLES.USER;
      const permissions = [PERMISSIONS.VIEW_BUSINESS_PROFILE, PERMISSIONS.MANAGE_USERS];
      expect(() => requireAllPermissions(mockContext, permissions)).toThrow(InsufficientPermissionError);
    });
  });

  describe('requireRole', () => {
    it('should not throw for user with required role or higher', () => {
      mockContext.user.role = ROLES.ADMIN;
      expect(() => requireRole(mockContext, ROLES.MODERATOR)).not.toThrow();
    });

    it('should throw for user with lower role', () => {
      mockContext.user.role = ROLES.USER;
      expect(() => requireRole(mockContext, ROLES.ADMIN)).toThrow(RoleHierarchyError);
    });
  });

  describe('requireOwnership', () => {
    it('should not throw if user owns resource', () => {
      expect(() => requireOwnership(mockContext, 'user_123', 'business')).not.toThrow();
    });

    it('should throw if user does not own resource', () => {
      expect(() => requireOwnership(mockContext, 'user_456', 'business')).toThrow(OwnershipError);
    });
  });
});

// ============================================================================
// CONDITIONAL AUTHORIZATION TESTS
// ============================================================================

describe('Conditional Authorization', () => {
  let mockContext: any;

  beforeEach(() => {
    mockContext = {
      user: {
        id: 'user_123',
        role: ROLES.BUSINESS,
      },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };
  });

  it('canPerform should return true for valid permission', () => {
    expect(canPerform(mockContext, PERMISSIONS.MANAGE_PRODUCTS)).toBe(true);
  });

  it('canPerform should return false for invalid permission', () => {
    expect(canPerform(mockContext, PERMISSIONS.MANAGE_USERS)).toBe(false);
  });

  it('canPerformAny should return true if user has any permission', () => {
    const permissions = [PERMISSIONS.MANAGE_USERS, PERMISSIONS.MANAGE_PRODUCTS];
    expect(canPerformAny(mockContext, permissions)).toBe(true);
  });

  it('canPerformAll should return true if user has all permissions', () => {
    const permissions = [PERMISSIONS.MANAGE_PRODUCTS, PERMISSIONS.CREATE_PRODUCTS];
    expect(canPerformAll(mockContext, permissions)).toBe(true);
  });

  it('hasRole should return true for user with role or higher', () => {
    expect(hasRole(mockContext, ROLES.CREATOR)).toBe(true);
    expect(hasRole(mockContext, ROLES.BUSINESS)).toBe(true);
  });

  it('hasRole should return false for user with lower role', () => {
    expect(hasRole(mockContext, ROLES.ADMIN)).toBe(false);
  });

  it('ownsResource should return true if user owns resource', () => {
    expect(ownsResource(mockContext, 'user_123')).toBe(true);
  });

  it('ownsResource should return false if user does not own resource', () => {
    expect(ownsResource(mockContext, 'user_456')).toBe(false);
  });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe('Edge Cases', () => {
  it('should handle null user context', () => {
    const nullContext = {
      user: null,
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };

    expect(canPerform(nullContext, PERMISSIONS.MANAGE_USERS)).toBe(false);
    expect(canPerformAny(nullContext, [PERMISSIONS.MANAGE_USERS])).toBe(false);
    expect(hasRole(nullContext, ROLES.ADMIN)).toBe(false);
    expect(ownsResource(nullContext, 'user_123')).toBe(false);
  });

  it('should handle empty permission arrays', () => {
    const mockContext = {
      user: { id: 'user_123', role: ROLES.ADMIN },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };

    expect(canPerformAny(mockContext, [])).toBe(false);
    expect(canPerformAll(mockContext, [])).toBe(true);
  });

  it('should maintain role hierarchy consistency', () => {
    // Each role should have more or equal permissions than lower roles
    const userPerms = ROLE_PERMISSIONS.user.length;
    const creatorPerms = ROLE_PERMISSIONS.creator.length;
    const businessPerms = ROLE_PERMISSIONS.business.length;
    const moderatorPerms = ROLE_PERMISSIONS.moderator.length;
    const adminPerms = ROLE_PERMISSIONS.admin.length;
    const superAdminPerms = ROLE_PERMISSIONS.super_admin.length;

    expect(creatorPerms).toBeGreaterThanOrEqual(userPerms);
    expect(businessPerms).toBeGreaterThanOrEqual(creatorPerms);
    expect(adminPerms).toBeGreaterThanOrEqual(moderatorPerms);
    expect(superAdminPerms).toBeGreaterThanOrEqual(adminPerms);
  });

  it('should have no duplicate permissions in role definitions', () => {
    Object.entries(ROLE_PERMISSIONS).forEach(([role, permissions]) => {
      const uniquePerms = new Set(permissions);
      expect(uniquePerms.size).toBe(permissions.length);
    });
  });
});

// ============================================================================
// SECURITY TESTS
// ============================================================================

describe('Security', () => {
  it('should deny by default', () => {
    const mockContext = {
      user: { id: 'user_123', role: ROLES.USER },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };

    // User should not have permissions they are not explicitly granted
    expect(canPerform(mockContext, PERMISSIONS.MANAGE_USERS)).toBe(false);
    expect(canPerform(mockContext, PERMISSIONS.APPROVE_VERIFICATIONS)).toBe(false);
    expect(canPerform(mockContext, PERMISSIONS.MANAGE_SYSTEM_SETTINGS)).toBe(false);
  });

  it('should follow least privilege principle', () => {
    // Each role should only have permissions it needs
    const creatorPerms = ROLE_PERMISSIONS.creator;
    expect(creatorPerms).not.toContain(PERMISSIONS.MANAGE_USERS);
    expect(creatorPerms).not.toContain(PERMISSIONS.APPROVE_VERIFICATIONS);
    expect(creatorPerms).not.toContain(PERMISSIONS.MANAGE_SYSTEM_SETTINGS);
  });

  it('should prevent privilege escalation', () => {
    const mockContext = {
      user: { id: 'user_123', role: ROLES.USER },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };

    // User cannot grant themselves higher permissions
    expect(() => requireRole(mockContext, ROLES.ADMIN)).toThrow(RoleHierarchyError);
    expect(() => requirePermission(mockContext, PERMISSIONS.MANAGE_USERS)).toThrow(InsufficientPermissionError);
  });
});
