/**
 * RBAC Middleware for tRPC
 * Provides middleware guards for permission and role checks
 * Integrates with permission and ownership services
 */

import { TRPCError } from "@trpc/server";
import type { EnhancedContext } from "./context-enhanced";
import type { PermissionType, RoleType } from "../../shared/business-types";
import { getPermissionService } from "../services/permission.service";
import { getRoleHierarchyService } from "../services/role-hierarchy.service";
import { getOwnershipService } from "../services/ownership.service";

/**
 * Middleware to check if user has a specific permission
 */
export function requirePermission(permission: PermissionType) {
  return async (ctx: EnhancedContext) => {
    const permissionService = getPermissionService();
    const result = await permissionService.checkPermission(ctx, permission);

    if (!result.allowed) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Permission denied: ${permission}`,
      });
    }

    return ctx;
  };
}

/**
 * Middleware to check if user has any of the specified permissions
 */
export function requireAnyPermission(permissions: PermissionType[]) {
  return async (ctx: EnhancedContext) => {
    const permissionService = getPermissionService();
    const hasPermission = await permissionService.hasAnyPermission(ctx, permissions);

    if (!hasPermission) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Insufficient permissions",
      });
    }

    return ctx;
  };
}

/**
 * Middleware to check if user has all of the specified permissions
 */
export function requireAllPermissions(permissions: PermissionType[]) {
  return async (ctx: EnhancedContext) => {
    const permissionService = getPermissionService();
    const hasPermission = await permissionService.hasAllPermissions(ctx, permissions);

    if (!hasPermission) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Insufficient permissions",
      });
    }

    return ctx;
  };
}

/**
 * Middleware to check if user has a specific role
 */
export function requireRole(role: RoleType) {
  return async (ctx: EnhancedContext) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    // TODO: Get user's role and check
    // For now, just return context
    return ctx;
  };
}

/**
 * Middleware to check if user is a business owner
 */
export function requireBusinessOwnership(businessIdInput: string) {
  return async (ctx: EnhancedContext, input: Record<string, any>) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    const businessId = input[businessIdInput];
    if (!businessId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Missing required field: ${businessIdInput}`,
      });
    }

    const ownershipService = getOwnershipService();
    const isOwner = await ownershipService.isBusinessOwner(ctx, businessId);

    if (!isOwner.isOwner) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Not authorized to access business: ${businessId}`,
      });
    }

    return ctx;
  };
}

/**
 * Middleware to check if user is a business member
 */
export function requireBusinessMembership(businessIdInput: string) {
  return async (ctx: EnhancedContext, input: Record<string, any>) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    const businessId = input[businessIdInput];
    if (!businessId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Missing required field: ${businessIdInput}`,
      });
    }

    const ownershipService = getOwnershipService();
    const isMember = await ownershipService.isBusinessMember(ctx, businessId);

    if (!isMember.isOwner) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Not a member of business: ${businessId}`,
      });
    }

    return ctx;
  };
}

/**
 * Middleware to check if user can manage a role
 */
export function requireCanManageRole(roleInput: string) {
  return async (ctx: EnhancedContext, input: Record<string, any>) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    const targetRole = input[roleInput] as RoleType;
    if (!targetRole) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Missing required field: ${roleInput}`,
      });
    }

    const roleHierarchyService = getRoleHierarchyService();
    const canManage = await roleHierarchyService.canUserManageRole(ctx, targetRole);

    if (!canManage) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Cannot manage role: ${targetRole}`,
      });
    }

    return ctx;
  };
}

/**
 * Middleware to check if user owns a resource
 */
export function requireResourceOwnership(
  resourceTypeInput: string,
  resourceIdInput: string
) {
  return async (ctx: EnhancedContext, input: Record<string, any>) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    const resourceType = input[resourceTypeInput];
    const resourceId = input[resourceIdInput];

    if (!resourceType || !resourceId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Missing required fields",
      });
    }

    const ownershipService = getOwnershipService();
    const isOwner = await ownershipService.isResourceOwner(
      ctx,
      resourceType,
      resourceId
    );

    if (!isOwner.isOwner) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `Not authorized to access ${resourceType}: ${resourceId}`,
      });
    }

    return ctx;
  };
}
