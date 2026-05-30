# Admin Review API Documentation

## Overview

The Admin Review API provides tRPC procedures for managing business verification requests. All procedures are admin-only and include comprehensive RBAC protection, input validation, and audit logging.

## Authentication & Authorization

All procedures require admin or super_admin role. Attempting to access procedures with insufficient permissions will result in a `FORBIDDEN` error.

```typescript
// Only accessible by admin and super_admin roles
const ctx = {
  user: {
    id: 'admin_123',
    role: 'admin', // or 'super_admin'
  },
};
```

## Procedures

### 1. getReviewQueue

Retrieves a paginated list of pending verification requests for review.

**Access:** Admin-only

**Input:**
```typescript
{
  limit?: number;      // 1-100, default: 20
  offset?: number;     // default: 0
  status?: 'submitted' | 'pending_review';
  businessCategory?: string;
  sortBy?: 'newest' | 'oldest' | 'urgent';
}
```

**Response:**
```typescript
{
  success: boolean;
  data: ReviewQueueItem[];
  count: number;
}
```

**Example:**
```typescript
const queue = await trpc.adminReview.getReviewQueue.query({
  limit: 20,
  offset: 0,
  sortBy: 'urgent',
});
```

### 2. getVerificationDetails

Retrieves complete details for a specific verification request, including business profile, documents, review history, and audit logs.

**Access:** Admin-only

**Input:**
```typescript
{
  verificationRequestId: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  data: {
    verificationRequest: VerificationRequest;
    business: BusinessProfile;
    documents: KYCDocument[];
    reviews: VerificationReview[];
    auditLogs: AuditLog[];
  };
}
```

**Example:**
```typescript
const details = await trpc.adminReview.getVerificationDetails.query({
  verificationRequestId: 'verify_123',
});
```

### 3. approveVerification

Approves a verification request. All documents must be verified before approval.

**Access:** Admin-only

**Input:**
```typescript
{
  verificationRequestId: string;
  notes: string; // 1-1000 characters
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  data: VerificationReview;
}
```

**Side Effects:**
- Updates verification request status to `approved`
- Updates business profile `isVerified` flag to `true`
- Creates review record
- Logs audit event

**Example:**
```typescript
const result = await trpc.adminReview.approveVerification.mutate({
  verificationRequestId: 'verify_123',
  notes: 'All documents verified and approved',
});
```

### 4. rejectVerification

Rejects a verification request with reason and notes.

**Access:** Admin-only

**Input:**
```typescript
{
  verificationRequestId: string;
  rejectionReason: string;    // 1-500 characters
  notes: string;              // 1-1000 characters
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  data: VerificationReview;
}
```

**Side Effects:**
- Updates verification request status to `rejected`
- Creates review record with rejection reason
- Logs audit event

**Example:**
```typescript
const result = await trpc.adminReview.rejectVerification.mutate({
  verificationRequestId: 'verify_123',
  rejectionReason: 'Incomplete documentation',
  notes: 'Missing tax ID certificate and business license',
});
```

### 5. requestAdditionalDocuments

Requests additional documents from the business. Verification status remains `pending_review`.

**Access:** Admin-only

**Input:**
```typescript
{
  verificationRequestId: string;
  requestedDocuments: string[];  // Array of document types
  notes: string;                 // 1-1000 characters
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  data: VerificationReview;
}
```

**Document Types:**
- `business_registration`
- `tax_id`
- `business_license`
- `bank_statement`
- `utility_bill`
- `government_id`
- `incorporation_certificate`
- `other`

**Side Effects:**
- Updates verification request status to `pending_review`
- Creates review record with requested documents
- Logs audit event

**Example:**
```typescript
const result = await trpc.adminReview.requestAdditionalDocuments.mutate({
  verificationRequestId: 'verify_123',
  requestedDocuments: ['tax_id', 'business_license'],
  notes: 'Please provide updated documents within 7 days',
});
```

### 6. suspendVerification

Suspends a verification request temporarily. Useful for flagging suspicious activity.

**Access:** Admin-only

**Input:**
```typescript
{
  verificationRequestId: string;
  suspensionReason: string;  // 1-500 characters
  notes: string;             // 1-1000 characters
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  data: VerificationReview;
}
```

**Side Effects:**
- Updates verification request status to `suspended`
- Creates review record with suspension reason
- Logs audit event

**Example:**
```typescript
const result = await trpc.adminReview.suspendVerification.mutate({
  verificationRequestId: 'verify_123',
  suspensionReason: 'Suspicious activity detected',
  notes: 'Flagged for fraud review - duplicate business registration',
});
```

### 7. getReviewHistory

Retrieves complete review history for a verification request.

**Access:** Admin-only

**Input:**
```typescript
{
  verificationRequestId: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  data: VerificationReview[];
  count: number;
}
```

**Example:**
```typescript
const history = await trpc.adminReview.getReviewHistory.query({
  verificationRequestId: 'verify_123',
});
```

### 8. getVerificationStats

Retrieves verification statistics for the admin dashboard.

**Access:** Admin-only

**Input:** None

**Response:**
```typescript
{
  success: boolean;
  data: {
    totalPending: number;
    totalApproved: number;
    totalRejected: number;
    averageReviewTime: number; // in hours
    pendingByCategory: Record<string, number>;
  };
}
```

**Example:**
```typescript
const stats = await trpc.adminReview.getVerificationStats.query();
```

## Error Handling

All procedures return standard tRPC errors with appropriate HTTP status codes.

### Common Errors

| Code | Status | Description |
|------|--------|-------------|
| `UNAUTHORIZED` | 401 | User not authenticated |
| `FORBIDDEN` | 403 | User lacks required admin role |
| `NOT_FOUND` | 404 | Verification request or business not found |
| `CONFLICT` | 409 | Invalid state transition (e.g., cannot approve already approved request) |
| `BAD_REQUEST` | 400 | Invalid input validation |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

### Error Response

```typescript
{
  code: 'FORBIDDEN',
  message: 'Only administrators can access the review queue',
}
```

## Input Validation

All procedures use Zod for input validation. Invalid inputs will result in `BAD_REQUEST` errors.

### Validation Rules

**ReviewQueueFilters:**
- `limit`: 1-100 (default: 20)
- `offset`: >= 0 (default: 0)
- `sortBy`: 'newest' | 'oldest' | 'urgent'

**ApproveVerification:**
- `verificationRequestId`: non-empty string
- `notes`: 1-1000 characters

**RejectVerification:**
- `verificationRequestId`: non-empty string
- `rejectionReason`: 1-500 characters
- `notes`: 1-1000 characters

**RequestDocuments:**
- `verificationRequestId`: non-empty string
- `requestedDocuments`: non-empty array of strings
- `notes`: 1-1000 characters

**SuspendVerification:**
- `verificationRequestId`: non-empty string
- `suspensionReason`: 1-500 characters
- `notes`: 1-1000 characters

## Audit Logging

All admin actions are logged to the `business_audit_logs` table with:
- Admin user ID
- Action type
- Business ID
- Verification request ID
- Changes made
- IP address
- User agent
- Timestamp

## Verification Statuses

| Status | Description | Transitions |
|--------|-------------|-------------|
| `draft` | Initial state, user can edit | → submitted |
| `submitted` | Awaiting admin review | → pending_review, approved, rejected, suspended |
| `pending_review` | Under review or awaiting documents | → approved, rejected, suspended |
| `approved` | Verified and approved | (terminal) |
| `rejected` | Not approved | (terminal) |
| `suspended` | Temporarily blocked | → pending_review, rejected |

## Frontend Integration

### Using the Admin Review Router

```typescript
import { trpc } from '@/lib/trpc';

// Get review queue
const { data: queue } = await trpc.adminReview.getReviewQueue.useQuery({
  limit: 20,
  offset: 0,
  sortBy: 'urgent',
});

// Approve verification
const approveMutation = trpc.adminReview.approveVerification.useMutation({
  onSuccess: () => {
    // Refresh queue
    utils.adminReview.getReviewQueue.invalidate();
  },
});

await approveMutation.mutateAsync({
  verificationRequestId: 'verify_123',
  notes: 'Approved',
});
```

### Type Safety

All input and response types are exported for frontend use:

```typescript
import { AdminReviewInputs } from '@/server/routers/admin-review.router';

// Validate input before sending
const input = AdminReviewInputs.ApproveVerification.parse({
  verificationRequestId: 'verify_123',
  notes: 'Approved',
});
```

## Rate Limiting

Consider implementing rate limiting for admin review procedures to prevent abuse:

```typescript
// Recommended limits:
// - getReviewQueue: 100 requests/minute per admin
// - Mutations: 50 requests/minute per admin
```

## Best Practices

1. **Always validate input** before sending to procedures
2. **Handle errors gracefully** with appropriate user feedback
3. **Log all admin actions** for compliance
4. **Use pagination** when fetching large datasets
5. **Refresh cache** after mutations to keep UI in sync
6. **Confirm destructive actions** (reject, suspend) with user
7. **Add loading states** during mutations
8. **Display audit trail** for transparency

## Testing

Run integration tests:

```bash
pnpm test server/routers/admin-review.router.test.ts
```

Test coverage includes:
- Input validation
- Authorization checks
- Procedure execution
- Error handling
- Response format consistency
