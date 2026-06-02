# RBAC Router Integration Guide

## Overview

This guide explains how to integrate the Phase 2 RBAC system into tRPC routers. The RBAC system provides:

- **Permission-based access control** - Fine-grained permission checks
- **Role hierarchy enforcement** - Senior roles can manage junior roles
- **Ownership validation** - Resource-level access control
- **Audit logging** - Complete security event tracking

## Architecture

### Current State

- **Phase 2 RBAC System**: ✅ Complete and functional
  - `server/repositories/rbac.repository.impl.ts` - RBAC data access
  - `server/services/permission.service.ts` - Permission resolution
  - `server/services/role-hierarchy.service.ts` - Role management
  - `server/services/ownership.service.ts` - Ownership checks
  - `server/services/audit.service.ts` - Audit logging
  - `server/_core/rbac.middleware.ts` - Middleware guards

- **Current Routers**: Use basic `adminProcedure` (role check only)
  - No permission matrix enforcement
  - No ownership validation
  - No audit logging

### Integration Pattern

To integrate RBAC into a router, follow this pattern:

```typescript
import { protectedProcedure } from '../_core/trpc';
import { getPermissionService } from '../services/permission.service';
import { getOwnershipService } from '../services/ownership.service';
import { getAuditService } from '../services/audit.service';

export const myRouter = t.router({
  // Example 1: Permission-based access
  sensitiveOperation: protectedProcedure
    .input(z.object({ businessId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check permission
      const permissionService = getPermissionService();
      const result = await permissionService.checkPermission(
        ctx,
        'VERIFY_BUSINESS'
      );

      if (!result.allowed) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Permission denied',
        });
      }

      // Log the action
      const auditService = getAuditService();
      await auditService.logEvent({
        userId: ctx.user?.id,
        action: 'SENSITIVE_OPERATION',
        entityType: 'business',
        entityId: input.businessId,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      // Perform operation
      return { success: true };
    }),

  // Example 2: Ownership-based access
  editResource: protectedProcedure
    .input(z.object({ resourceId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check ownership
      const ownershipService = getOwnershipService();
      const isOwner = await ownershipService.isResourceOwner(
        ctx,
        'post',
        input.resourceId
      );

      if (!isOwner) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not own this resource',
        });
      }

      // Log the action
      const auditService = getAuditService();
      await auditService.logEvent({
        userId: ctx.user?.id,
        action: 'EDIT_RESOURCE',
        entityType: 'post',
        entityId: input.resourceId,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      // Perform operation
      return { success: true };
    }),

  // Example 3: Business membership check
  businessOperation: protectedProcedure
    .input(z.object({ businessId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check business membership
      const ownershipService = getOwnershipService();
      const isMember = await ownershipService.isBusinessMember(
        ctx,
        input.businessId
      );

      if (!isMember) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are not a member of this business',
        });
      }

      // Log the action
      const auditService = getAuditService();
      await auditService.logEvent({
        userId: ctx.user?.id,
        action: 'BUSINESS_OPERATION',
        entityType: 'business',
        entityId: input.businessId,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      // Perform operation
      return { success: true };
    }),
});
```

## Available Services

### Permission Service

```typescript
import { getPermissionService } from '../services/permission.service';

const permissionService = getPermissionService();

// Check single permission
const result = await permissionService.checkPermission(ctx, 'VERIFY_BUSINESS');
// Returns: { allowed: boolean, reason?: string }

// Check any permission
const hasAny = await permissionService.hasAnyPermission(ctx, [
  'VERIFY_BUSINESS',
  'REVIEW_VERIFICATION',
]);

// Check all permissions
const hasAll = await permissionService.hasAllPermissions(ctx, [
  'VERIFY_BUSINESS',
  'AUDIT_LOG_ACCESS',
]);

// Get user permissions
const permissions = await permissionService.getUserPermissions(ctx);
// Returns: PermissionType[]
```

### Ownership Service

```typescript
import { getOwnershipService } from '../services/ownership.service';

const ownershipService = getOwnershipService();

// Check resource ownership
const isOwner = await ownershipService.isResourceOwner(
  ctx,
  'post', // 'business' | 'post' | 'reel' | 'group' | 'message'
  resourceId
);

// Check business membership
const isMember = await ownershipService.isBusinessMember(ctx, businessId);

// Check business ownership
const isBusinessOwner = await ownershipService.isBusinessOwner(
  ctx,
  businessId
);

// Get user businesses
const businesses = await ownershipService.getUserBusinesses(ctx);
```

### Audit Service

```typescript
import { getAuditService } from '../services/audit.service';

const auditService = getAuditService();

// Log event
await auditService.logEvent({
  userId: ctx.user?.id,
  action: 'OPERATION_NAME',
  entityType: 'business', // or 'post', 'reel', 'group', etc.
  entityId: resourceId,
  ipAddress: ctx.ipAddress,
  userAgent: ctx.userAgent,
  details: { /* optional details */ },
});

// Get audit log
const logs = await auditService.getAuditLog({
  userId: ctx.user?.id,
  limit: 100,
  offset: 0,
});
```

### Role Hierarchy Service

```typescript
import { getRoleHierarchyService } from '../services/role-hierarchy.service';

const roleHierarchyService = getRoleHierarchyService();

// Check if can manage role
const canManage = await roleHierarchyService.canManageRole(ctx, 'moderator');

// Get managed roles
const managedRoles = await roleHierarchyService.getManagedRoles(ctx);

// Get role hierarchy level
const level = await roleHierarchyService.getRoleLevel('admin');
```

## EnhancedContext

The RBAC system uses `EnhancedContext` which extends the basic context with:

```typescript
interface EnhancedContext {
  req: Request;
  res: Response;
  user?: User;
  ipAddress: string;        // Extracted from req.ip
  userAgent: string;        // Extracted from req.get('user-agent')
  timestamp: Date;          // Request timestamp
  requestId: string;        // Unique request identifier
}
```

Access these properties in your procedures:

```typescript
myProcedure.mutation(async ({ ctx }) => {
  console.log(ctx.ipAddress);    // User's IP address
  console.log(ctx.userAgent);    // User's browser/client
  console.log(ctx.timestamp);    // Request time
  console.log(ctx.requestId);    // Unique request ID
});
```

## Integration Checklist

When integrating RBAC into a router:

- [ ] Identify procedures that need access control
- [ ] Determine required permissions or ownership checks
- [ ] Add permission/ownership checks using appropriate service
- [ ] Add audit logging for security-sensitive operations
- [ ] Test permission denials
- [ ] Test successful operations
- [ ] Verify audit logs are recorded
- [ ] Update router documentation

## Security Best Practices

1. **Deny by Default**: Always check permissions before allowing operations
2. **Least Privilege**: Grant only necessary permissions
3. **Audit Everything**: Log all security-relevant operations
4. **Validate Ownership**: Check resource ownership before modifications
5. **Clear Error Messages**: Don't leak information in error messages
6. **Rate Limiting**: Consider rate limiting for sensitive operations

## Future Enhancements

- [ ] Implement permission caching for performance
- [ ] Add permission inheritance rules
- [ ] Implement role-based permission templates
- [ ] Add real-time audit log streaming
- [ ] Implement permission delegation
- [ ] Add time-based permissions (temporary access)

## Support

For questions or issues with RBAC integration, refer to:
- `server/rbac.test.ts` - Test examples
- `server/services/permission.service.ts` - Permission logic
- `server/services/audit.service.ts` - Audit logging
