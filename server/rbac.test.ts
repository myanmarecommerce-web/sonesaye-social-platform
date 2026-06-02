/**
 * RBAC System Tests
 * Tests for permission resolution, role hierarchy, and ownership checks
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import type { EnhancedContext } from "./_core/context-enhanced";
import type { User } from "../drizzle/schema";
import { ROLES, PERMISSIONS } from "../shared/business-types";
import { RBACRepository } from "./repositories/rbac.repository.impl";
import { PermissionService } from "./services/permission.service";
import { RoleHierarchyService } from "./services/role-hierarchy.service";
import { OwnershipService } from "./services/ownership.service";
import { AuditService } from "./services/audit.service";

/**
 * Mock context for testing
 */
function createMockContext(userId: string, role?: string): EnhancedContext {
  const user: User = {
    id: userId,
    openId: `openid_${userId}`,
    name: "Test User",
    email: `user_${userId}@test.com`,
    avatar: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return {
    req: {} as any,
    res: {} as any,
    user,
    metadata: {
      ipAddress: "127.0.0.1",
      userAgent: "Test Agent",
      method: "POST",
      path: "/api/test",
      origin: "http://localhost:3000",
      referer: undefined,
      timestamp: new Date(),
    },
  };
}

describe("RBAC System", () => {
  describe("Permission Service", () => {
    let permissionService: PermissionService;

    beforeEach(() => {
      permissionService = new PermissionService();
    });

    it("should check permission for authenticated user", async () => {
      const ctx = createMockContext("user1");
      const result = await permissionService.checkPermission(
        ctx,
        PERMISSIONS.CREATE_BUSINESS
      );

      expect(result).toBeDefined();
      expect(result.userId).toBe("user1");
      expect(result.permission).toBe(PERMISSIONS.CREATE_BUSINESS);
    });

    it("should deny permission for unauthenticated user", async () => {
      const ctx = createMockContext("user1");
      ctx.user = null;

      const result = await permissionService.checkPermission(
        ctx,
        PERMISSIONS.CREATE_BUSINESS
      );

      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("User not authenticated");
    });

    it("should throw error when asserting permission fails", async () => {
      const ctx = createMockContext("user1");
      ctx.user = null;

      await expect(
        permissionService.assertPermission(ctx, PERMISSIONS.MANAGE_USERS)
      ).rejects.toThrow();
    });

    it("should check multiple permissions with hasAnyPermission", async () => {
      const ctx = createMockContext("user1");
      const permissions = [
        PERMISSIONS.CREATE_BUSINESS,
        PERMISSIONS.MANAGE_USERS,
      ];

      const result = await permissionService.hasAnyPermission(ctx, permissions);
      expect(typeof result).toBe("boolean");
    });

    it("should check multiple permissions with hasAllPermissions", async () => {
      const ctx = createMockContext("user1");
      const permissions = [
        PERMISSIONS.CREATE_BUSINESS,
        PERMISSIONS.MANAGE_USERS,
      ];

      const result = await permissionService.hasAllPermissions(ctx, permissions);
      expect(typeof result).toBe("boolean");
    });
  });

  describe("Role Hierarchy Service", () => {
    let roleHierarchyService: RoleHierarchyService;

    beforeEach(() => {
      roleHierarchyService = new RoleHierarchyService();
    });

    it("should check if manager role can manage target role", () => {
      const canManage = roleHierarchyService.canManageRole(
        ROLES.ADMIN,
        ROLES.USER
      );
      expect(canManage).toBe(true);
    });

    it("should prevent user role from managing admin role", () => {
      const canManage = roleHierarchyService.canManageRole(
        ROLES.USER,
        ROLES.ADMIN
      );
      expect(canManage).toBe(false);
    });

    it("should get role hierarchy level", () => {
      const userLevel = roleHierarchyService.getRoleLevel(ROLES.USER);
      const adminLevel = roleHierarchyService.getRoleLevel(ROLES.ADMIN);
      const superAdminLevel = roleHierarchyService.getRoleLevel(ROLES.SUPER_ADMIN);

      expect(userLevel).toBeLessThan(adminLevel);
      expect(adminLevel).toBeLessThan(superAdminLevel);
    });

    it("should check if role is senior to another", () => {
      const isSenior = roleHierarchyService.isRoleSenior(ROLES.ADMIN, ROLES.USER);
      expect(isSenior).toBe(true);
    });

    it("should check if role is at least as high as another", () => {
      const isHigher = roleHierarchyService.isRoleAtLeastAsHigh(
        ROLES.ADMIN,
        ROLES.USER
      );
      expect(isHigher).toBe(true);

      const isEqual = roleHierarchyService.isRoleAtLeastAsHigh(
        ROLES.ADMIN,
        ROLES.ADMIN
      );
      expect(isEqual).toBe(true);

      const isLower = roleHierarchyService.isRoleAtLeastAsHigh(
        ROLES.USER,
        ROLES.ADMIN
      );
      expect(isLower).toBe(false);
    });
  });

  describe("Ownership Service", () => {
    let ownershipService: OwnershipService;

    beforeEach(() => {
      ownershipService = new OwnershipService();
    });

    it("should check business ownership", async () => {
      const ctx = createMockContext("user1");
      const result = await ownershipService.isBusinessOwner(ctx, "business1");

      expect(result).toBeDefined();
      expect(result.isOwner).toBe(false);
    });

    it("should check business membership", async () => {
      const ctx = createMockContext("user1");
      const result = await ownershipService.isBusinessMember(ctx, "business1");

      expect(result).toBeDefined();
      expect(result.isOwner).toBe(false);
    });

    it("should check resource ownership", async () => {
      const ctx = createMockContext("user1");
      const result = await ownershipService.isResourceOwner(
        ctx,
        "product",
        "product1"
      );

      expect(result).toBeDefined();
      expect(result.isOwner).toBe(false);
    });

    it("should throw error when asserting business ownership fails", async () => {
      const ctx = createMockContext("user1");

      await expect(
        ownershipService.assertBusinessOwner(ctx, "business1")
      ).rejects.toThrow();
    });

    it("should get user businesses", async () => {
      const ctx = createMockContext("user1");
      const businesses = await ownershipService.getUserBusinesses(ctx);

      expect(Array.isArray(businesses)).toBe(true);
    });
  });

  describe("Audit Service", () => {
    let auditService: AuditService;

    beforeEach(() => {
      auditService = new AuditService();
    });

    it("should log an event", async () => {
      const ctx = createMockContext("user1");
      const entry = await auditService.logEvent(
        ctx,
        "permission_denied",
        "permission",
        "create_business"
      );

      expect(entry).toBeDefined();
      expect(entry.userId).toBe("user1");
      expect(entry.action).toBe("permission_denied");
      expect(entry.entityType).toBe("permission");
      expect(entry.entityId).toBe("create_business");
    });

    it("should log permission denied", async () => {
      const ctx = createMockContext("user1");
      const entry = await auditService.logPermissionDenied(ctx, {
        userId: "user1",
        permission: PERMISSIONS.MANAGE_USERS,
        userRole: ROLES.USER,
      });

      expect(entry.action).toBe("permission_denied");
    });

    it("should log role assignment", async () => {
      const ctx = createMockContext("admin1");
      const entry = await auditService.logRoleAssigned(ctx, {
        userId: "user1",
        role: ROLES.BUSINESS_OWNER,
        assignedBy: "admin1",
      });

      expect(entry.action).toBe("role_assigned");
    });

    it("should log role revocation", async () => {
      const ctx = createMockContext("admin1");
      const entry = await auditService.logRoleRevoked(ctx, {
        userId: "user1",
        role: ROLES.BUSINESS_OWNER,
        revokedBy: "admin1",
      });

      expect(entry.action).toBe("role_revoked");
    });

    it("should log business creation", async () => {
      const ctx = createMockContext("user1");
      const entry = await auditService.logBusinessCreated(ctx, "business1", {
        name: "Test Business",
      });

      expect(entry.action).toBe("business_created");
      expect(entry.entityId).toBe("business1");
    });

    it("should log verification submission", async () => {
      const ctx = createMockContext("user1");
      const entry = await auditService.logVerificationSubmitted(
        ctx,
        "verification1",
        "business1"
      );

      expect(entry.action).toBe("verification_submitted");
    });

    it("should log security event", async () => {
      const ctx = createMockContext("user1");
      const entry = await auditService.logSecurityEvent(
        ctx,
        "unauthorized_access",
        { resource: "sensitive_data" }
      );

      expect(entry.action).toBe("security_event");
    });

    it("should include metadata in audit entry", async () => {
      const ctx = createMockContext("user1");
      const entry = await auditService.logEvent(
        ctx,
        "permission_denied",
        "permission",
        "create_business"
      );

      expect(entry.ipAddress).toBe("127.0.0.1");
      expect(entry.userAgent).toBe("Test Agent");
      expect(entry.metadata).toBeDefined();
      expect(entry.metadata?.method).toBe("POST");
      expect(entry.metadata?.path).toBe("/api/test");
    });
  });

  describe("RBAC Repository", () => {
    let rbacRepository: RBACRepository;

    beforeEach(() => {
      rbacRepository = new RBACRepository();
    });

    it("should assign a role", async () => {
      const assignment = await rbacRepository.assignRole(
        "user1",
        ROLES.BUSINESS_OWNER,
        "business1",
        "admin1"
      );

      expect(assignment).toBeDefined();
      expect(assignment.userId).toBe("user1");
      expect(assignment.role).toBe(ROLES.BUSINESS_OWNER);
      expect(assignment.businessId).toBe("business1");
    });

    it("should grant a permission", async () => {
      const assignment = await rbacRepository.grantPermission(
        ROLES.ADMIN,
        PERMISSIONS.MANAGE_USERS
      );

      expect(assignment).toBeDefined();
      expect(assignment.role).toBe(ROLES.ADMIN);
      expect(assignment.permission).toBe(PERMISSIONS.MANAGE_USERS);
    });

    it("should get role permissions", async () => {
      const permissions = await rbacRepository.getRolePermissions(ROLES.ADMIN);

      expect(Array.isArray(permissions)).toBe(true);
      expect(permissions.length).toBeGreaterThan(0);
    });
  });

  describe("Integration Tests", () => {
    it("should complete a full permission check flow", async () => {
      const ctx = createMockContext("user1");
      const permissionService = new PermissionService();

      const result = await permissionService.checkPermission(
        ctx,
        PERMISSIONS.CREATE_BUSINESS
      );

      expect(result).toBeDefined();
      expect(result.userId).toBe("user1");
      expect(result.permission).toBe(PERMISSIONS.CREATE_BUSINESS);
    });

    it("should complete a full role hierarchy check", async () => {
      const roleHierarchyService = new RoleHierarchyService();

      const canManage = roleHierarchyService.canManageRole(
        ROLES.ADMIN,
        ROLES.USER
      );
      expect(canManage).toBe(true);

      const level = roleHierarchyService.getRoleLevel(ROLES.ADMIN);
      expect(level).toBeGreaterThan(0);
    });
  });
});
