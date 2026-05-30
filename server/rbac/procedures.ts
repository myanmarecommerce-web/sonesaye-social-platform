/**
 * Protected tRPC Procedures
 * Examples of how to use RBAC middleware in tRPC procedures
 * Demonstrates best practices for authorization
 */

import { initTRPC } from '@trpc/server';
import { Context } from '../_core/context';
import {
  requireAuth,
  requirePermission,
  requireAnyPermission,
  requireAllPermissions,
  requireRole,
  requireOwnership,
  canPerform,
  logAuthorizationSuccess,
  logAuthorizationFailure,
} from './middleware';
import { PERMISSIONS, ROLES } from './permissions';
import { logAuditEvent } from './audit';

const t = initTRPC.context<Context>().create();

// ============================================================================
// PROTECTED PROCEDURES
// ============================================================================

/**
 * Public procedure - No authentication required
 */
export const publicProcedure = t.procedure;

/**
 * Authenticated procedure - User must be logged in
 */
export const authenticatedProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requireAuth(ctx);
  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user!, // Now guaranteed to be non-null
    },
  });
});

/**
 * Permission-based procedure
 * User must have specific permission
 */
export function permissionProcedure(permission: string) {
  return t.procedure.use(async (opts) => {
    const { ctx } = opts;
    requireAuth(ctx);

    try {
      requirePermission(ctx, permission as any);
      logAuthorizationSuccess(ctx, 'PERMISSION_CHECK', 'permission', permission);
    } catch (error) {
      logAuthorizationFailure(ctx, 'PERMISSION_CHECK', 'permission', permission, error instanceof Error ? error.message : 'Unknown error');
      throw error;
    }

    return opts.next({
      ctx: {
        ...ctx,
        user: ctx.user!,
      },
    });
  });
}

/**
 * Role-based procedure
 * User must have specific role or higher
 */
export function roleProcedure(role: string) {
  return t.procedure.use(async (opts) => {
    const { ctx } = opts;
    requireAuth(ctx);

    try {
      requireRole(ctx, role as any);
      logAuthorizationSuccess(ctx, 'ROLE_CHECK', 'role', role);
    } catch (error) {
      logAuthorizationFailure(ctx, 'ROLE_CHECK', 'role', role, error instanceof Error ? error.message : 'Unknown error');
      throw error;
    }

    return opts.next({
      ctx: {
        ...ctx,
        user: ctx.user!,
      },
    });
  });
}

/**
 * Admin procedure
 * User must be admin or super_admin
 */
export const adminProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requireAuth(ctx);

  try {
    requireRole(ctx, ROLES.ADMIN);
    logAuthorizationSuccess(ctx, 'ADMIN_CHECK', 'role', ROLES.ADMIN);
  } catch (error) {
    logAuthorizationFailure(ctx, 'ADMIN_CHECK', 'role', ROLES.ADMIN, error instanceof Error ? error.message : 'Unknown error');
    throw error;
  }

  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user!,
    },
  });
});

/**
 * Super admin procedure
 * User must be super_admin
 */
export const superAdminProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requireAuth(ctx);

  try {
    requireRole(ctx, ROLES.SUPER_ADMIN);
    logAuthorizationSuccess(ctx, 'SUPER_ADMIN_CHECK', 'role', ROLES.SUPER_ADMIN);
  } catch (error) {
    logAuthorizationFailure(ctx, 'SUPER_ADMIN_CHECK', 'role', ROLES.SUPER_ADMIN, error instanceof Error ? error.message : 'Unknown error');
    throw error;
  }

  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user!,
    },
  });
});

/**
 * Business procedure
 * User must be business owner or team member
 */
export const businessProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requireAuth(ctx);

  try {
    requireRole(ctx, ROLES.BUSINESS);
    logAuthorizationSuccess(ctx, 'BUSINESS_CHECK', 'role', ROLES.BUSINESS);
  } catch (error) {
    logAuthorizationFailure(ctx, 'BUSINESS_CHECK', 'role', ROLES.BUSINESS, error instanceof Error ? error.message : 'Unknown error');
    throw error;
  }

  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user!,
    },
  });
});

/**
 * Moderator procedure
 * User must be moderator or admin
 */
export const moderatorProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requireAuth(ctx);

  try {
    requireRole(ctx, ROLES.MODERATOR);
    logAuthorizationSuccess(ctx, 'MODERATOR_CHECK', 'role', ROLES.MODERATOR);
  } catch (error) {
    logAuthorizationFailure(ctx, 'MODERATOR_CHECK', 'role', ROLES.MODERATOR, error instanceof Error ? error.message : 'Unknown error');
    throw error;
  }

  return opts.next({
    ctx: {
      ...ctx,
      user: ctx.user!,
    },
  });
});

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/**
 * Example: Create product (requires permission)
 */
export const createProductExample = permissionProcedure(PERMISSIONS.CREATE_PRODUCTS).input((input: any) => input).mutation(async (opts) => {
  const { ctx, input } = opts;

  // Log the action
  await logAuditEvent({
    userId: ctx.user!.id,
    action: 'PRODUCT_CREATED',
    entityType: 'product',
    entityId: 'new_product_id',
    changes: { ...input },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return { success: true, message: 'Product created' };
});

/**
 * Example: Approve verification (requires permission)
 */
export const approveVerificationExample = permissionProcedure(PERMISSIONS.APPROVE_VERIFICATIONS)
  .input((input: any) => input)
  .mutation(async (opts) => {
    const { ctx, input } = opts;

    // Log the action
    await logAuditEvent({
      userId: ctx.user!.id,
      action: 'VERIFICATION_APPROVED',
      entityType: 'verification_request',
      entityId: input.verificationRequestId,
      changes: { approved: true },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return { success: true, message: 'Verification approved' };
  });

/**
 * Example: Delete user (requires admin role)
 */
export const deleteUserExample = adminProcedure.input((input: any) => input).mutation(async (opts) => {
  const { ctx, input } = opts;

  // Log the action
  await logAuditEvent({
    userId: ctx.user!.id,
    action: 'ADMIN_ACTION',
    entityType: 'user',
    entityId: input.userId,
    changes: { action: 'delete' },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return { success: true, message: 'User deleted' };
});

/**
 * Example: Conditional authorization
 */
export const conditionalAuthExample = authenticatedProcedure.input((input: any) => input).query(async (opts) => {
  const { ctx, input } = opts;

  // Check if user can perform action (returns boolean)
  if (canPerform(ctx, PERMISSIONS.MANAGE_PRODUCTS)) {
    // User can manage products
    return { canManageProducts: true };
  } else {
    // User cannot manage products
    return { canManageProducts: false };
  }
});

/**
 * Example: Ownership check
 */
export const ownershipCheckExample = authenticatedProcedure.input((input: any) => input).query(async (opts) => {
  const { ctx, input } = opts;

  // Check if user owns the resource
  try {
    requireOwnership(ctx, input.ownerId, 'business_profile');
    return { success: true, message: 'You own this resource' };
  } catch (error) {
    return { success: false, message: 'You do not own this resource' };
  }
});
