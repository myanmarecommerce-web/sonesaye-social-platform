# RBAC Implementation Guide

## Overview

This document provides a comprehensive guide to the Role-Based Access Control (RBAC) system implemented in the Myanmarecommerce Social platform. The RBAC system provides enterprise-grade authorization with granular permissions, role hierarchy, and immutable audit logging.

## Architecture

### Core Components

The RBAC system consists of four main components:

1. **Permission Registry** (`server/rbac/permissions.ts`)
   - Defines all granular permissions in the system
   - Defines role hierarchy and role-permission mappings
   - Provides permission checking utilities

2. **Middleware Layer** (`server/rbac/middleware.ts`)
   - Provides authorization checks and guards
   - Implements deny-by-default principle
   - Supports conditional authorization checks

3. **Audit Logging** (`server/rbac/audit.ts`)
   - Immutable audit trail for all authorization events
   - Tracks permission changes, role assignments, and admin actions
   - Supports compliance and security investigations

4. **Protected Procedures** (`server/rbac/procedures.ts`)
   - Example tRPC procedures with RBAC integration
   - Demonstrates best practices for authorization

## Role Hierarchy

The system defines six roles with a clear hierarchy:

| Role | Level | Description |
|------|-------|-------------|
| user | 1 | Regular user with basic permissions |
| creator | 2 | Content creator with extended permissions |
| business | 3 | Business owner with full business operations |
| moderator | 4 | Content moderator and user manager |
| admin | 5 | Administrator with system management |
| super_admin | 6 | Super administrator with full system access |

Higher-level roles inherit permissions from lower-level roles. For example, a business user has all permissions of a creator and user.

## Permission System

### Permission Categories

The system organizes permissions into logical groups:

- **User Management**: manage_users, view_users, delete_users, suspend_users, assign_roles
- **Business Management**: manage_business_profile, edit_business_profile, manage_business_settings
- **Verification**: submit_verification, approve_verifications, reject_verifications, upload_verification_documents
- **Product Management**: manage_products, create_products, edit_products, publish_products
- **Inventory Management**: manage_inventory, view_inventory, update_stock, manage_variants
- **Order Management**: manage_orders, approve_orders, manage_shipments, generate_invoices
- **Marketplace Management**: manage_marketplace, manage_categories, manage_featured_products
- **Advertising**: manage_ads, create_ads, approve_ads, view_ad_analytics
- **ERP System**: access_erp, manage_erp_accounts, view_erp_reports, manage_erp_settings
- **Content Moderation**: moderate_content, approve_content, reject_content, delete_content
- **Group Management**: manage_groups, create_groups, manage_group_members, moderate_group_content
- **Team Management**: manage_team, invite_team_members, assign_team_roles
- **Analytics**: view_analytics, view_sales_analytics, export_reports, view_audit_logs
- **System Administration**: manage_system_settings, manage_feature_flags, manage_api_keys
- **Payment & Billing**: manage_payments, view_billing, manage_refunds, manage_payment_methods
- **Notifications**: manage_notifications, send_notifications, view_notification_logs

### Permission Checking

The system provides multiple ways to check permissions:

```typescript
import { hasPermission, hasAnyPermission, hasAllPermissions, PERMISSIONS, ROLES } from '@/server/rbac';

// Check single permission
if (hasPermission(ROLES.BUSINESS, PERMISSIONS.MANAGE_PRODUCTS)) {
  // User can manage products
}

// Check any permission
if (hasAnyPermission(ROLES.BUSINESS, [
  PERMISSIONS.MANAGE_PRODUCTS,
  PERMISSIONS.MANAGE_INVENTORY
])) {
  // User has at least one permission
}

// Check all permissions
if (hasAllPermissions(ROLES.BUSINESS, [
  PERMISSIONS.MANAGE_PRODUCTS,
  PERMISSIONS.MANAGE_INVENTORY
])) {
  // User has all permissions
}
```

## Middleware Usage

### Authentication

All protected endpoints require authentication:

```typescript
import { requireAuth } from '@/server/rbac';

export const protectedProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requireAuth(ctx); // Throws if not authenticated
  return opts.next({ ctx });
});
```

### Permission Checks

Check for specific permissions:

```typescript
import { requirePermission, PERMISSIONS } from '@/server/rbac';

export const createProductProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requirePermission(ctx, PERMISSIONS.CREATE_PRODUCTS);
  return opts.next({ ctx });
});
```

### Role Checks

Check for specific roles:

```typescript
import { requireRole, ROLES } from '@/server/rbac';

export const adminProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;
  requireRole(ctx, ROLES.ADMIN);
  return opts.next({ ctx });
});
```

### Ownership Checks

Verify user ownership of resources:

```typescript
import { requireOwnership } from '@/server/rbac';

export const updateBusinessProcedure = t.procedure.input(z.object({
  businessId: z.string(),
})).mutation(async (opts) => {
  const { ctx, input } = opts;
  requireOwnership(ctx, input.businessId, 'business_profile');
  // User owns this business
});
```

## Conditional Authorization

For non-throwing authorization checks:

```typescript
import { canPerform, canPerformAny, hasRole } from '@/server/rbac';

// Check permission (returns boolean)
if (canPerform(ctx, PERMISSIONS.MANAGE_PRODUCTS)) {
  // Show manage products button
}

// Check any permission
if (canPerformAny(ctx, [PERMISSIONS.MANAGE_PRODUCTS, PERMISSIONS.MANAGE_INVENTORY])) {
  // Show business dashboard
}

// Check role
if (hasRole(ctx, ROLES.ADMIN)) {
  // Show admin panel
}
```

## Protected Procedures

The system provides pre-built protected procedures:

```typescript
import {
  publicProcedure,
  authenticatedProcedure,
  permissionProcedure,
  roleProcedure,
  adminProcedure,
  businessProcedure,
  moderatorProcedure,
} from '@/server/rbac/procedures';

// Public procedure
export const getProducts = publicProcedure.query(async () => {
  // No authentication required
});

// Authenticated procedure
export const getMyProfile = authenticatedProcedure.query(async (opts) => {
  const { ctx } = opts;
  // ctx.user is guaranteed to be non-null
});

// Permission-based procedure
export const createProduct = permissionProcedure(PERMISSIONS.CREATE_PRODUCTS)
  .input(z.object({ name: z.string() }))
  .mutation(async (opts) => {
    // User has CREATE_PRODUCTS permission
  });

// Role-based procedure
export const deleteUser = roleProcedure(ROLES.ADMIN)
  .input(z.object({ userId: z.string() }))
  .mutation(async (opts) => {
    // User is admin or higher
  });

// Admin-only procedure
export const manageSystem = adminProcedure.mutation(async (opts) => {
  // User is admin or super_admin
});
```

## Audit Logging

All authorization events are logged to the `business_audit_logs` table:

```typescript
import { logAuditEvent, logPermissionChange, logVerificationAction } from '@/server/rbac';

// Log custom event
await logAuditEvent({
  userId: ctx.user.id,
  businessId: businessId,
  action: 'VERIFICATION_SUBMITTED',
  entityType: 'verification_request',
  entityId: verificationRequestId,
  changes: { status: 'pending' },
  ipAddress: ctx.ipAddress,
  userAgent: ctx.userAgent,
});

// Log permission change
await logPermissionChange(
  userId,
  'PERMISSION_GRANTED',
  PERMISSIONS.MANAGE_PRODUCTS,
  targetUserId,
  ipAddress,
  userAgent
);

// Log verification action
await logVerificationAction(
  userId,
  'VERIFICATION_APPROVED',
  businessId,
  verificationRequestId,
  'All documents verified',
  ipAddress,
  userAgent
);
```

## Security Principles

### Deny by Default

The RBAC system follows the principle of deny-by-default. Users only have permissions explicitly granted to their role. Any attempt to access a resource without proper permission is denied.

### Least Privilege

Each role is granted only the minimum permissions necessary to perform its function. For example, a creator cannot manage users or approve verifications.

### Role Hierarchy

Roles follow a strict hierarchy. Higher-level roles inherit permissions from lower-level roles, but cannot exceed their defined permissions.

### Immutable Audit Logs

All authorization events are logged to an immutable audit trail. These logs cannot be modified or deleted, ensuring compliance and security.

### Ownership Validation

Users can only modify resources they own (unless they have admin permissions). The system validates ownership before allowing modifications.

## Integration with tRPC

### Example: Create Product

```typescript
export const createProduct = permissionProcedure(PERMISSIONS.CREATE_PRODUCTS)
  .input(z.object({
    name: z.string(),
    description: z.string(),
    price: z.number(),
  }))
  .mutation(async (opts) => {
    const { ctx, input } = opts;

    // Log the action
    await logProductAction(
      ctx.user.id,
      'PRODUCT_CREATED',
      productId,
      input,
      ctx.ipAddress,
      ctx.userAgent
    );

    // Create product
    const product = await db.insert(products).values({
      id: productId,
      userId: ctx.user.id,
      ...input,
    });

    return product;
  });
```

### Example: Approve Verification

```typescript
export const approveVerification = permissionProcedure(PERMISSIONS.APPROVE_VERIFICATIONS)
  .input(z.object({
    verificationRequestId: z.string(),
    notes: z.string().optional(),
  }))
  .mutation(async (opts) => {
    const { ctx, input } = opts;

    // Log the action
    await logVerificationAction(
      ctx.user.id,
      'VERIFICATION_APPROVED',
      businessId,
      input.verificationRequestId,
      input.notes,
      ctx.ipAddress,
      ctx.userAgent
    );

    // Update verification status
    const verification = await db
      .update(verificationRequests)
      .set({ status: 'approved' })
      .where(eq(verificationRequests.id, input.verificationRequestId));

    return verification;
  });
```

## Testing

The RBAC system includes a comprehensive test suite (`server/rbac/rbac.test.ts`) covering:

- Permission checks
- Role hierarchy
- Permission groups
- Middleware authorization
- Conditional authorization
- Edge cases
- Security principles

Run tests with:

```bash
pnpm test server/rbac/rbac.test.ts
```

## Best Practices

1. **Always check permissions before performing actions**: Use `requirePermission` or `requireRole` at the start of procedures.

2. **Use permission procedures**: Prefer using `permissionProcedure` or `roleProcedure` over manual checks.

3. **Log all sensitive actions**: Use audit logging for all authorization-sensitive operations.

4. **Validate ownership**: Always validate that users own resources before allowing modifications.

5. **Use conditional checks for UI**: Use `canPerform` and `hasRole` for conditional UI rendering.

6. **Never trust client-side authorization**: Always validate permissions on the server.

7. **Review audit logs regularly**: Monitor audit logs for suspicious activity.

8. **Keep role definitions updated**: Update role permissions when business requirements change.

## Future Enhancements

- Dynamic permission assignment per user
- Time-limited permissions
- Delegation of permissions
- Permission request workflows
- Advanced audit log querying and reporting
- Real-time permission updates
- Permission caching for performance

## Troubleshooting

### User gets "Insufficient permissions" error

1. Check that the user's role has the required permission
2. Verify the permission is spelled correctly
3. Check the role hierarchy (higher roles inherit lower permissions)
4. Review audit logs for permission denial events

### Permission not working as expected

1. Verify the permission is defined in `PERMISSIONS`
2. Check that the role has the permission in `ROLE_PERMISSIONS`
3. Ensure the procedure uses the correct permission check
4. Review test cases for similar scenarios

### Audit logs not being recorded

1. Check that `logAuditEvent` is being called
2. Verify the database connection is working
3. Check for errors in the application logs
4. Ensure the `business_audit_logs` table exists

## References

- [RBAC Permissions](./server/rbac/permissions.ts)
- [RBAC Middleware](./server/rbac/middleware.ts)
- [Audit Logging](./server/rbac/audit.ts)
- [Protected Procedures](./server/rbac/procedures.ts)
- [RBAC Tests](./server/rbac/rbac.test.ts)
