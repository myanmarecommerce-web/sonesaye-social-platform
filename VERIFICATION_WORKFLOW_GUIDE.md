# Verification Workflow Implementation Guide

## Overview

The Verification Workflow is a modern, RBAC-enforced system for verifying businesses and managing Know-Your-Customer (KYC) documentation. Built using the current architecture with `getDb()` pattern and `EnhancedContext`.

## Architecture

### Components

1. **Verification Repository** (`verification.repository.impl.ts`)
   - Handles all database operations
   - Uses `getDb()` async pattern
   - Manages verification requests, documents, and history

2. **Verification Request Service** (`verification-request.service.ts`)
   - Orchestrates verification workflow
   - Enforces RBAC permissions
   - Manages status transitions

3. **KYC Document Service** (`kyc-document.service.ts`)
   - Manages document uploads
   - Validates document types
   - Tracks verification readiness

4. **Verification Status Service** (`verification-status.service.ts`)
   - Enforces valid status transitions
   - Provides status metadata
   - Manages status categories

5. **Verification Eligibility Service** (`verification-eligibility.service.ts`)
   - Checks business eligibility
   - Validates requirements
   - Calculates readiness score

### Verification Statuses

```
draft
  ↓
submitted
  ↓
pending_review
  ├→ approved
  ├→ rejected → submitted (resubmit)
  └→ suspended
```

## Security Model

### RBAC Enforcement

- **Business Owners**: Can create, submit, and view their own verifications
- **Admins**: Can review, approve, reject, and suspend verifications
- **Deny-by-Default**: All operations require explicit permission

### Required Permissions

- `SUBMIT_VERIFICATION`: Create and submit verification requests
- `APPROVE_VERIFICATION`: Review, approve, and reject verifications

### Audit Logging

All security-relevant events are logged:
- Verification creation
- Document uploads
- Status transitions
- Permission denials
- Admin actions

## Verification Workflow

### 1. Business Owner Creates Verification

```typescript
const service = getVerificationRequestService();
const verification = await service.createVerificationRequest(ctx, businessId, {
  businessName: "Acme Corp",
  businessType: "retail",
  registrationNumber: "REG123",
  taxId: "TAX123",
  businessAddress: "123 Main St",
});
```

**Requirements:**
- User must be authenticated
- User must be business owner
- User must have `SUBMIT_VERIFICATION` permission
- Business must not have active verification

**Result:** Verification created in `draft` status

### 2. Business Owner Uploads KYC Documents

```typescript
const kycService = getKYCDocumentService();
await kycService.uploadDocument(
  ctx,
  verificationId,
  "business_license",
  "https://storage.example.com/license.pdf",
  "license.pdf"
);
```

**Required Documents:**
- business_license
- tax_certificate
- business_registration
- owner_identification

**Validation:**
- Document type must be in required list
- Document URL must be valid
- User must be business owner

### 3. Business Owner Submits Verification

```typescript
const service = getVerificationRequestService();
const updated = await service.submitVerification(ctx, verificationId);
```

**Requirements:**
- All required documents must be uploaded
- Verification must be in `draft` status
- User must be business owner

**Result:** Status changes to `submitted`

### 4. Admin Reviews Verification

```typescript
const service = getVerificationRequestService();

// Get pending verifications
const pending = await service.getPendingVerifications(ctx, limit, offset);

// Review specific verification
const verification = await service.getVerification(ctx, verificationId);
```

**Requirements:**
- User must have `APPROVE_VERIFICATION` permission

### 5. Admin Approves or Rejects

```typescript
// Approve
const approved = await service.approveVerification(ctx, verificationId);

// Reject
const rejected = await service.rejectVerification(
  ctx,
  verificationId,
  "Documents do not meet requirements"
);
```

**Result:** Status changes to `approved` or `rejected`

### 6. Business Owner Can Resubmit After Rejection

```typescript
const eligibility = getVerificationEligibilityService();
const canResubmit = await eligibility.canResubmitAfterRejection(ctx, businessId);

if (canResubmit.canResubmit) {
  // Resubmit verification
  await service.submitVerification(ctx, verificationId);
}
```

## Status Transitions

### Valid Transitions

| From | To | Allowed | Actor |
|------|----|---------| ------|
| draft | submitted | ✅ | Owner |
| submitted | pending_review | ✅ | Admin |
| pending_review | approved | ✅ | Admin |
| pending_review | rejected | ✅ | Admin |
| pending_review | suspended | ✅ | Admin |
| rejected | submitted | ✅ | Owner |
| approved | suspended | ✅ | Admin |
| suspended | approved | ✅ | Admin |
| suspended | rejected | ✅ | Admin |

### Invalid Transitions

- Cannot skip statuses (e.g., draft → approved)
- Cannot go backwards (e.g., approved → submitted)
- Cannot transition from terminal states without admin action

## Eligibility Requirements

### Business Must Meet

1. **Ownership**: User must be the business owner
2. **No Active Verification**: Business cannot have pending/approved verification
3. **Complete Profile**: Business profile must be complete
4. **Account Standing**: Account must be in good standing
5. **Valid Documents**: All required KYC documents must be valid

### Readiness Score

Score calculation (0-100):
- Business ownership: 25 points
- No active verification: 25 points
- Profile completeness: 15 points (TODO)
- Account standing: 15 points (TODO)
- Document readiness: 20 points (TODO)

## KYC Documents

### Required Documents

1. **business_license**: Official business license
2. **tax_certificate**: Tax registration certificate
3. **business_registration**: Business registration document
4. **owner_identification**: Owner's ID or passport

### Document Verification

- Admins must verify each document
- Documents are marked as verified when reviewed
- Verification is complete when all documents are verified

### Verification Readiness

```typescript
const kycService = getKYCDocumentService();
const readiness = await kycService.getVerificationReadiness(verificationId);

// Returns:
// {
//   isReady: boolean,
//   totalDocuments: 4,
//   uploadedDocuments: 3,
//   verifiedDocuments: 2,
//   missingDocuments: ["tax_certificate"]
// }
```

## Audit Trail

All verification events are logged:

```typescript
// Automatically logged:
- verification_submitted
- verification_approved
- verification_rejected
- document_uploaded
- document_verified
- permission_denied
- security_event
```

Access audit logs:

```typescript
const auditService = getAuditService();
const entry = await auditService.logEvent(
  ctx,
  "verification_approved",
  "verification",
  verificationId,
  { businessId }
);
```

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| User not authenticated | No active session | Require login |
| Not authorized | Insufficient permissions | Check RBAC |
| Verification not found | Invalid ID | Verify ID |
| Invalid status transition | Wrong current status | Check workflow |
| Missing documents | Incomplete submission | Upload all docs |
| Business already verified | Active verification exists | Check eligibility |

## Integration with tRPC

### Protected Procedures

```typescript
// Create verification
export const createVerification = protectedProcedure
  .input(createVerificationInput)
  .mutation(async ({ ctx, input }) => {
    const service = getVerificationRequestService();
    return service.createVerificationRequest(ctx, input.businessId, input.data);
  });

// Submit verification
export const submitVerification = protectedProcedure
  .input(z.object({ verificationId: z.string() }))
  .mutation(async ({ ctx, input }) => {
    const service = getVerificationRequestService();
    return service.submitVerification(ctx, input.verificationId);
  });

// Approve verification (admin only)
export const approveVerification = protectedProcedure
  .input(z.object({ verificationId: z.string() }))
  .mutation(async ({ ctx, input }) => {
    const service = getVerificationRequestService();
    return service.approveVerification(ctx, input.verificationId);
  });
```

## Database Schema (TODO)

### verifications table

```sql
CREATE TABLE verifications (
  id VARCHAR(255) PRIMARY KEY,
  business_id VARCHAR(255) NOT NULL,
  business_owner_id VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  business_name VARCHAR(255),
  business_type VARCHAR(50),
  registration_number VARCHAR(255),
  tax_id VARCHAR(255),
  business_address TEXT,
  submitted_at TIMESTAMP,
  reviewed_at TIMESTAMP,
  reviewed_by VARCHAR(255),
  rejection_reason TEXT,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL,
  FOREIGN KEY (business_id) REFERENCES businesses(id),
  FOREIGN KEY (business_owner_id) REFERENCES users(id)
);
```

### verification_documents table

```sql
CREATE TABLE verification_documents (
  id VARCHAR(255) PRIMARY KEY,
  verification_id VARCHAR(255) NOT NULL,
  document_type VARCHAR(50) NOT NULL,
  document_url TEXT NOT NULL,
  file_name VARCHAR(255),
  uploaded_at TIMESTAMP NOT NULL,
  verified_at TIMESTAMP,
  verified_by VARCHAR(255),
  FOREIGN KEY (verification_id) REFERENCES verifications(id),
  FOREIGN KEY (verified_by) REFERENCES users(id)
);
```

### verification_history table

```sql
CREATE TABLE verification_history (
  id VARCHAR(255) PRIMARY KEY,
  verification_id VARCHAR(255) NOT NULL,
  from_status VARCHAR(50) NOT NULL,
  to_status VARCHAR(50) NOT NULL,
  changed_by VARCHAR(255) NOT NULL,
  reason TEXT,
  changed_at TIMESTAMP NOT NULL,
  FOREIGN KEY (verification_id) REFERENCES verifications(id),
  FOREIGN KEY (changed_by) REFERENCES users(id)
);
```

## Testing

Run verification tests:

```bash
pnpm test server/verification.test.ts
```

Test coverage:
- Verification repository operations
- Permission enforcement
- Status transitions
- Document management
- Eligibility checks
- Audit logging
- Integration workflows

## Next Steps

1. **Database Schema**: Create tables and migrations
2. **tRPC Procedures**: Wire into routers
3. **Frontend UI**: Build verification flow UI
4. **Notification Integration**: Add email/SMS notifications
5. **Admin Dashboard**: Build admin review interface

## Related Services

- **RBAC System**: Permission enforcement (Phase 2)
- **Audit Service**: Event logging
- **Ownership Service**: Business ownership validation
- **Permission Service**: Permission resolution

## Support

For questions or issues:
1. Check this guide
2. Review test cases
3. Check audit logs
4. Contact admin
