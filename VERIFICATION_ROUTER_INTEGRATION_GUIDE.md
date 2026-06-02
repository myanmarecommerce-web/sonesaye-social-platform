# Verification Router Integration Guide

## Overview

Phase 3 Verification Workflow services are complete and ready for integration. This guide documents the integration pattern for future development.

## Current Status

**Phase 3 Services Implemented:**
- ✅ VerificationRequestService - Create, retrieve, and manage verification requests
- ✅ KYCDocumentService - Handle KYC document uploads and validation
- ✅ VerificationStatusService - Manage status transitions and workflow
- ✅ VerificationEligibilityService - Validate eligibility for verification
- ✅ Comprehensive test suite (40+ tests)

**Current Routers:**
- `admin-review.router.ts` - Uses legacy admin-review.service.ts (working)
- `verified-badge.router.ts` - Uses verified-badge.service.ts (read-only, public)
- `auth.router.ts` - Basic user registration (no verification integration yet)
- `marketplace.router.ts` - No verification integration yet

## Integration Pattern

### 1. Create New Verification Router

```typescript
// server/routers/verification.router.ts
import { protectedProcedure, router } from '../_core/trpc';
import { getVerificationRequestService } from '../services/verification-request.service';
import { getAuditService } from '../services/audit.service';

export const verificationRouter = router({
  createRequest: protectedProcedure
    .input(CreateVerificationRequestSchema)
    .mutation(async ({ ctx, input }) => {
      const verificationService = getVerificationRequestService();
      const request = await verificationService.createRequest({
        userId: ctx.user.id,
        businessId: input.businessId,
        // ... other fields
      });

      // Log action with audit service
      const auditService = getAuditService();
      await auditService.logEvent({
        userId: ctx.user.id,
        action: 'VERIFICATION_REQUEST_CREATED',
        entityType: 'verification',
        entityId: request.id,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
        details: { businessId: input.businessId },
      });

      return { success: true, data: request };
    }),
});
```

### 2. Register Router in Main Router

```typescript
// server/routers.ts
import { verificationRouter } from './routers/verification.router';

export const appRouter = t.router({
  // ... existing routers
  verification: verificationRouter,
});
```

### 3. Use EnhancedContext for Metadata

```typescript
// Ensure procedures receive EnhancedContext
// which provides: ipAddress, userAgent, metadata extraction
```

### 4. Integrate RBAC Permission Checks

```typescript
import { getPermissionService } from '../services/permission.service';

// In your procedure:
const permissionService = getPermissionService();
const hasPermission = await permissionService.checkPermission(
  ctx,
  'CREATE_VERIFICATION_REQUEST'
);

if (!hasPermission.allowed) {
  throw new TRPCError({
    code: 'FORBIDDEN',
    message: 'Permission denied',
  });
}
```

### 5. Integrate Ownership Validation

```typescript
import { getOwnershipService } from '../services/ownership.service';

// In your procedure:
const ownershipService = getOwnershipService();
const isOwner = await ownershipService.isBusinessOwner(
  ctx.user.id,
  input.businessId
);

if (!isOwner) {
  throw new TRPCError({
    code: 'FORBIDDEN',
    message: 'Not authorized to manage this business',
  });
}
```

## Service Method Signatures

### VerificationRequestService

```typescript
class VerificationRequestService {
  // Create new verification request
  async createRequest(data: {
    userId: string;
    businessId: string;
    businessCategory: string;
    businessName: string;
    businessDescription?: string;
  }): Promise<VerificationRequest>;

  // Get request by ID
  async getRequestById(id: string): Promise<VerificationRequest | null>;

  // Get user's requests
  async getUserRequests(userId: string, limit?: number, offset?: number): Promise<VerificationRequest[]>;

  // Get pending requests (admin)
  async getPendingRequests(limit?: number, offset?: number): Promise<VerificationRequest[]>;

  // Get statistics
  async getStatistics(): Promise<VerificationStats>;
}
```

### VerificationStatusService

```typescript
class VerificationStatusService {
  // Transition status with validation
  async transitionStatus(
    requestId: string,
    newStatus: VerificationStatus,
    metadata?: Record<string, any>
  ): Promise<void>;

  // Check if transition is valid
  async isValidTransition(
    currentStatus: VerificationStatus,
    newStatus: VerificationStatus
  ): Promise<boolean>;

  // Get status history
  async getStatusHistory(requestId: string): Promise<StatusTransition[]>;
}
```

### KYCDocumentService

```typescript
class KYCDocumentService {
  // Upload document
  async uploadDocument(data: {
    verificationRequestId: string;
    documentType: string;
    documentUrl: string;
    documentName: string;
    uploadedBy: string;
  }): Promise<KYCDocument>;

  // Get documents for request
  async getDocuments(requestId: string): Promise<KYCDocument[]>;

  // Validate document
  async validateDocument(documentId: string): Promise<ValidationResult>;
}
```

### VerificationEligibilityService

```typescript
class VerificationEligibilityService {
  // Check if business is eligible
  async isEligible(businessId: string): Promise<EligibilityResult>;

  // Get eligibility reasons
  async getEligibilityReasons(businessId: string): Promise<string[]>;

  // Get required documents
  async getRequiredDocuments(businessCategory: string): Promise<string[]>;
}
```

## Verification Status Flow

```
draft
  ↓
submitted → pending_review
  ↓           ↓
  ├─→ approved
  ├─→ rejected
  └─→ suspended
```

## Audit Logging

All verification actions are automatically logged:

```typescript
// Available actions:
- VERIFICATION_REQUEST_CREATED
- VERIFICATION_SUBMITTED
- VERIFICATION_APPROVED
- VERIFICATION_REJECTED
- VERIFICATION_SUSPENDED
- DOCUMENT_UPLOADED
- DOCUMENT_VALIDATED
- VERIFICATION_STATUS_ACCESSED
```

## Permission Matrix

Verification-related permissions:

```typescript
- CREATE_VERIFICATION_REQUEST (user)
- SUBMIT_VERIFICATION (user)
- REVIEW_VERIFICATION (admin)
- APPROVE_VERIFICATION (admin)
- REJECT_VERIFICATION (admin)
- REQUEST_DOCUMENTS (admin)
- SUSPEND_VERIFICATION (admin)
```

## Integration Checklist

- [ ] Create verification.router.ts
- [ ] Register router in appRouter
- [ ] Add permission checks for each procedure
- [ ] Add ownership validation for business operations
- [ ] Add audit logging for all actions
- [ ] Add input validation schemas
- [ ] Add error handling
- [ ] Add tests for new procedures
- [ ] Update client to call new procedures
- [ ] Test end-to-end workflow

## Next Steps

1. **Phase 4:** Implement Notification System integration
2. **Phase 5:** Wire verification into marketplace workflows
3. **Phase 6:** Add real-time status updates
4. **Phase 7:** Implement verification expiry and renewal

## Notes

- All services use EnhancedContext for metadata extraction
- All services use getDb() async pattern
- All services integrate with Phase 2 RBAC
- All services have comprehensive audit logging
- Services are fully type-safe with TypeScript
