/**
 * RBAC Middleware Layer
 * Provides authorization checks and guards for tRPC procedures
 * Follows deny-by-default principle with explicit permission grants
 */

import { TRPCError } from '@trpc/server';
import { Context } from '../_core/context';
import { hasPermission, hasAnyPermission, hasAllPermissions, isRoleHigherOrEqual, Permission, Role } from './permissions';
import { logAuditEvent } from './audit';

// ============================================================================
// AUTHORIZATION ERRORS
// ============================================================================

export class AuthorizationError extends TRPCError {
  constructor(message: string = 'Unauthorized') {
    super({
      code: 'FORBIDDEN',
      message,
    });
  }
}

export class InsufficientPermissionError extends TRPCError {
  constructor(permission: Permission | Permission[]) {
    const permList = Array.isArray(permission) ? permission.join(', ') : permission;
    super({
      code: 'FORBIDDEN',
      message: `Insufficient permissions. Required: ${permList}`,
    });
  }
}

export class RoleHierarchyError extends TRPCError {
  constructor(requiredRole: Role) {
    super({
      code: 'FORBIDDEN',
      message: `Insufficient role. Required: ${requiredRole}`,
    });
  }
}

export class OwnershipError extends TRPCError {
  constructor(resource: string = 'resource') {
    super({
      code: 'FORBIDDEN',
      message: `You do not own this ${resource}`,
    });
  }
}

// ============================================================================
// AUTHORIZATION CHECKS
// ============================================================================

/**
 * Verify user is authenticated
 */
export function requireAuth(ctx: Context): asserts ctx is Context & { user: NonNullable<Context['user']> } {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }
}

/**
 * Verify user has a specific permission
 */
export function requirePermission(ctx: Context, permission: Permission): void {
  requireAuth(ctx);

  if (!hasPermission(ctx.user.role, permission)) {
    logAuditEvent({
      userId: ctx.user.id,
      action: 'PERMISSION_DENIED',
      entityType: 'permission',
      entityId: permission,
      changes: { required: permission, userRole: ctx.user.role },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    throw new InsufficientPermissionError(permission);
  }
}

/**
 * Verify user has any of the specified permissions
 */
export function requireAnyPermission(ctx: Context, permissions: Permission[]): void {
  requireAuth(ctx);

  if (!hasAnyPermission(ctx.user.role, permissions)) {
    logAuditEvent({
      userId: ctx.user.id,
      action: 'PERMISSION_DENIED',
      entityType: 'permission',
      entityId: permissions.join(','),
      changes: { required: permissions, userRole: ctx.user.role },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    throw new InsufficientPermissionError(permissions);
  }
}

/**
 * Verify user has all of the specified permissions
 */
export function requireAllPermissions(ctx: Context, permissions: Permission[]): void {
  requireAuth(ctx);

  if (!hasAllPermissions(ctx.user.role, permissions)) {
    logAuditEvent({
      userId: ctx.user.id,
      action: 'PERMISSION_DENIED',
      entityType: 'permission',
      entityId: permissions.join(','),
      changes: { required: permissions, userRole: ctx.user.role },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    throw new InsufficientPermissionError(permissions);
  }
}

/**
 * Verify user has a specific role or higher
 */
export function requireRole(ctx: Context, role: Role): void {
  requireAuth(ctx);

  if (!isRoleHigherOrEqual(ctx.user.role, role)) {
    logAuditEvent({
      userId: ctx.user.id,
      action: 'ROLE_DENIED',
      entityType: 'role',
      entityId: role,
      changes: { required: role, userRole: ctx.user.role },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    throw new RoleHierarchyError(role);
  }
}

/**
 * Verify user owns a resource
 */
export function requireOwnership(
  ctx: Context,
  ownerId: string,
  resourceType: string = 'resource',
): void {
  requireAuth(ctx);

  if (ctx.user.id !== ownerId) {
    logAuditEvent({
      userId: ctx.user.id,
      action: 'OWNERSHIP_DENIED',
      entityType: resourceType,
      entityId: ownerId,
      changes: { resourceOwner: ownerId, userId: ctx.user.id },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    throw new OwnershipError(resourceType);
  }
}

/**
 * Verify user is a business owner or admin
 */
export function requireBusinessOwnerOrAdmin(ctx: Context, businessId: string): void {
  requireAuth(ctx);

  // TODO: Check if user is business owner or admin
  // This will be implemented after business profile queries are set up
}

/**
 * Verify user is a team member of a business
 */
export function requireBusinessTeamMember(ctx: Context, businessId: string): void {
  requireAuth(ctx);

  // TODO: Check if user is a team member of the business
  // This will be implemented after business team member queries are set up
}

// ============================================================================
// CONDITIONAL AUTHORIZATION
// ============================================================================

/**
 * Check if user can perform an action (returns boolean instead of throwing)
 */
export function canPerform(ctx: Context, permission: Permission): boolean {
  if (!ctx.user) return false;
  return hasPermission(ctx.user.role, permission);
}

/**
 * Check if user can perform any action
 */
export function canPerformAny(ctx: Context, permissions: Permission[]): boolean {
  if (!ctx.user) return false;
  return hasAnyPermission(ctx.user.role, permissions);
}

/**
 * Check if user can perform all actions
 */
export function canPerformAll(ctx: Context, permissions: Permission[]): boolean {
  if (!ctx.user) return false;
  return hasAllPermissions(ctx.user.role, permissions);
}

/**
 * Check if user has a specific role or higher
 */
export function hasRole(ctx: Context, role: Role): boolean {
  if (!ctx.user) return false;
  return isRoleHigherOrEqual(ctx.user.role, role);
}

/**
 * Check if user owns a resource
 */
export function ownsResource(ctx: Context, ownerId: string): boolean {
  if (!ctx.user) return false;
  return ctx.user.id === ownerId;
}

// ============================================================================
// AUDIT LOGGING HELPERS
// ============================================================================

/**
 * Log a successful authorization check
 */
export function logAuthorizationSuccess(
  ctx: Context,
  action: string,
  entityType: string,
  entityId: string,
): void {
  if (!ctx.user) return;

  logAuditEvent({
    userId: ctx.user.id,
    action: `${action}_AUTHORIZED`,
    entityType,
    entityId,
    changes: { authorized: true },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });
}

/**
 * Log a failed authorization check
 */
export function logAuthorizationFailure(
  ctx: Context,
  action: string,
  entityType: string,
  entityId: string,
  reason: string,
): void {
  if (!ctx.user) return;

  logAuditEvent({
    userId: ctx.user.id,
    action: `${action}_DENIED`,
    entityType,
    entityId,
    changes: { authorized: false, reason },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });
}

// ============================================================================
// CONTEXT ENRICHMENT
// ============================================================================

/**
 * Enrich context with authorization information
 */
export function enrichAuthContext(ctx: Context) {
  return {
    ...ctx,
    auth: {
      requireAuth: () => requireAuth(ctx),
      requirePermission: (permission: Permission) => requirePermission(ctx, permission),
      requireAnyPermission: (permissions: Permission[]) => requireAnyPermission(ctx, permissions),
      requireAllPermissions: (permissions: Permission[]) => requireAllPermissions(ctx, permissions),
      requireRole: (role: Role) => requireRole(ctx, role),
      requireOwnership: (ownerId: string, resourceType?: string) =>
        requireOwnership(ctx, ownerId, resourceType),
      canPerform: (permission: Permission) => canPerform(ctx, permission),
      canPerformAny: (permissions: Permission[]) => canPerformAny(ctx, permissions),
      canPerformAll: (permissions: Permission[]) => canPerformAll(ctx, permissions),
      hasRole: (role: Role) => hasRole(ctx, role),
      ownsResource: (ownerId: string) => ownsResource(ctx, ownerId),
    },
  };
}

export type AuthContext = ReturnType<typeof enrichAuthContext>;
