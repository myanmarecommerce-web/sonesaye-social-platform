# Verification Status Transition Engine

## Overview

The Verification Status Transition Engine is a centralized service for managing all state transitions in the business verification workflow. It provides a single source of truth for valid transitions, enforces RBAC rules, maintains audit logs, and emits events for future notification systems.

## Status Diagram

```
┌─────────┐
│  DRAFT  │ (Initial state - user can edit)
└────┬────┘
     │
     ├─────────────────────────────────────────┐
     │                                         │
     v                                         v
┌──────────────┐                         ┌──────────────┐
│  SUBMITTED   │ (Awaiting admin review) │  REJECTED    │ (Terminal)
└────┬────────┘                         └──────────────┘
     │
     ├─────────────────────────┬─────────────────────────┬──────────────┐
     │                         │                         │              │
     v                         v                         v              v
┌──────────────┐         ┌──────────────┐         ┌──────────────┐ ┌──────────────┐
│PENDING_REVIEW│         │  APPROVED    │         │  REJECTED    │ │ SUSPENDED    │
│ (Under review)│         │ (Terminal)   │         │ (Terminal)   │ │(Blocked)     │
└────┬────────┘         └──────────────┘         └──────────────┘ └────┬────────┘
     │                                                                   │
     ├─────────────────────────────────────────────────────────────────┤
     │                                                                   │
     └───────────────────────────────────────────────────────────────────┘
                              (Resume)
```

## Valid Transitions

### User-Initiated Transitions

| From | To | Description | RBAC |
|------|-----|-------------|------|
| `draft` | `submitted` | User submits verification request | User |
| `draft` | `rejected` | User cancels verification | User |

### Admin-Initiated Transitions

| From | To | Description | RBAC |
|------|-----|-------------|------|
| `submitted` | `pending_review` | Admin marks under review | Admin+ |
| `submitted` | `approved` | Admin approves | Admin+ |
| `submitted` | `rejected` | Admin rejects | Admin+ |
| `submitted` | `suspended` | Admin suspends | Admin+ |
| `pending_review` | `approved` | Admin approves after review | Admin+ |
| `pending_review` | `rejected` | Admin rejects after review | Admin+ |
| `pending_review` | `submitted` | Admin requests resubmission | Admin+ |
| `pending_review` | `suspended` | Admin suspends during review | Admin+ |
| `suspended` | `pending_review` | Admin resumes review | Admin+ |
| `suspended` | `rejected` | Admin rejects after suspension | Admin+ |

## Terminal Statuses

Once a verification reaches these statuses, no further transitions are possible:

- **`approved`** - Business is verified and approved
- **`rejected`** - Business verification was rejected

## Recoverable Statuses

These statuses allow further transitions:

- **`draft`** - Initial state, awaiting submission
- **`submitted`** - Awaiting initial admin review
- **`pending_review`** - Under active review or awaiting documents
- **`suspended`** - Temporarily blocked, can be resumed

## API Reference

### Transition Validation

#### `isValidTransition(fromStatus, toStatus): boolean`

Check if a transition is valid.

```typescript
import { isValidTransition } from '@/server/services/verification-transition.service';

const valid = isValidTransition('draft', 'submitted');
// Returns: true
```

#### `getValidTransitions(fromStatus): TransitionRule[]`

Get all valid transitions from a status.

```typescript
import { getValidTransitions } from '@/server/services/verification-transition.service';

const transitions = getValidTransitions('submitted');
// Returns: [
//   { from: 'submitted', to: 'pending_review', ... },
//   { from: 'submitted', to: 'approved', ... },
//   { from: 'submitted', to: 'rejected', ... },
//   { from: 'submitted', to: 'suspended', ... },
// ]
```

#### `getTransitionRule(fromStatus, toStatus): TransitionRule | null`

Get details about a specific transition.

```typescript
import { getTransitionRule } from '@/server/services/verification-transition.service';

const rule = getTransitionRule('submitted', 'approved');
// Returns: {
//   from: 'submitted',
//   to: 'approved',
//   requiredRole: 'admin',
//   description: 'Admin approves verification request',
// }
```

### RBAC Enforcement

#### `canUserPerformTransition(ctx, fromStatus, toStatus): boolean`

Check if user can perform a transition based on their role.

```typescript
import { canUserPerformTransition } from '@/server/services/verification-transition.service';

const ctx = {
  user: {
    id: 'user_123',
    role: 'admin',
  },
};

const canApprove = canUserPerformTransition(ctx, 'submitted', 'approved');
// Returns: true (admin can approve)
```

#### `requiresAdminApproval(fromStatus, toStatus): boolean`

Check if a transition requires admin role.

```typescript
import { requiresAdminApproval } from '@/server/services/verification-transition.service';

const requiresAdmin = requiresAdminApproval('submitted', 'approved');
// Returns: true
```

### Status Classification

#### `isTerminalStatus(status): boolean`

Check if a status is terminal (no further transitions).

```typescript
import { isTerminalStatus } from '@/server/services/verification-transition.service';

isTerminalStatus('approved');  // true
isTerminalStatus('rejected');  // true
isTerminalStatus('draft');     // false
```

#### `isRecoverableStatus(status): boolean`

Check if a status allows further transitions.

```typescript
import { isRecoverableStatus } from '@/server/services/verification-transition.service';

isRecoverableStatus('suspended');     // true
isRecoverableStatus('pending_review'); // true
isRecoverableStatus('approved');      // false
```

#### `getPossibleNextStatuses(currentStatus): VerificationStatus[]`

Get all possible next statuses from current status.

```typescript
import { getPossibleNextStatuses } from '@/server/services/verification-transition.service';

const next = getPossibleNextStatuses('pending_review');
// Returns: ['approved', 'rejected', 'submitted', 'suspended']
```

### Transition Execution

#### `transitionStatus(ctx, verificationRequestId, toStatus, reason?, metadata?): Promise`

Execute a state transition with validation, RBAC, and audit logging.

```typescript
import { transitionStatus } from '@/server/services/verification-transition.service';

const result = await transitionStatus(
  ctx,
  'verify_123',
  'approved',
  'All documents verified',
  { approvedBy: 'admin_123', timestamp: new Date() }
);

// Returns: {
//   success: true,
//   fromStatus: 'pending_review',
//   toStatus: 'approved',
//   event: { ... }
// }
```

### Transition History

#### `getTransitionHistory(verificationRequestId): Promise<TransitionHistory[]>`

Get all transitions for a verification request.

```typescript
import { getTransitionHistory } from '@/server/services/verification-transition.service';

const history = await getTransitionHistory('verify_123');
// Returns: [
//   {
//     id: 'transition_1',
//     verificationRequestId: 'verify_123',
//     fromStatus: 'draft',
//     toStatus: 'submitted',
//     transitionedBy: 'user_123',
//     reason: null,
//     createdAt: Date,
//   },
//   ...
// ]
```

#### `getLastTransition(verificationRequestId): Promise<TransitionHistory | null>`

Get the most recent transition.

```typescript
import { getLastTransition } from '@/server/services/verification-transition.service';

const lastTransition = await getLastTransition('verify_123');
```

#### `getTimeInCurrentStatus(verificationRequestId): Promise<number>`

Get time spent in current status (in seconds).

```typescript
import { getTimeInCurrentStatus } from '@/server/services/verification-transition.service';

const seconds = await getTimeInCurrentStatus('verify_123');
// Returns: 3600 (1 hour)
```

#### `getTotalVerificationTime(verificationRequestId): Promise<number>`

Get total time from creation to terminal status (in seconds).

```typescript
import { getTotalVerificationTime } from '@/server/services/verification-transition.service';

const totalSeconds = await getTotalVerificationTime('verify_123');
// Returns: 86400 (1 day)
```

### Event Hooks

#### `onTransitionEvent(listener): void`

Register a listener for transition events. Used by notification system.

```typescript
import { onTransitionEvent } from '@/server/services/verification-transition.service';

onTransitionEvent(async (event) => {
  console.log(`Verification ${event.verificationRequestId} transitioned from ${event.from} to ${event.to}`);
  // Send notification, update cache, etc.
});
```

#### `TransitionEvent` Type

```typescript
interface TransitionEvent {
  type: 'transition';
  from: VerificationStatus;
  to: VerificationStatus;
  verificationRequestId: string;
  businessId: string;
  userId: string;
  reason?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}
```

## Usage Examples

### Example 1: Submit Verification

```typescript
import { transitionStatus } from '@/server/services/verification-transition.service';

// User submits verification
const result = await transitionStatus(
  ctx,
  'verify_123',
  'submitted',
  'Submitting for review'
);

// Audit log created
// Event emitted to listeners
// Transition history recorded
```

### Example 2: Admin Approval

```typescript
import { transitionStatus } from '@/server/services/verification-transition.service';

// Admin approves verification
const result = await transitionStatus(
  ctx,
  'verify_123',
  'approved',
  'All documents verified and approved',
  {
    approvedBy: 'admin_123',
    reviewTime: 3600,
    documentsVerified: 5,
  }
);
```

### Example 3: Request Additional Documents

```typescript
import { transitionStatus } from '@/server/services/verification-transition.service';

// Admin requests documents
const result = await transitionStatus(
  ctx,
  'verify_123',
  'pending_review',
  'Requesting additional documents',
  {
    requestedDocuments: ['tax_id', 'business_license'],
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  }
);
```

### Example 4: Suspend Verification

```typescript
import { transitionStatus } from '@/server/services/verification-transition.service';

// Admin suspends verification
const result = await transitionStatus(
  ctx,
  'verify_123',
  'suspended',
  'Suspicious activity detected',
  {
    suspensionReason: 'Duplicate registration',
    reviewRequired: true,
  }
);
```

### Example 5: Resume After Suspension

```typescript
import { transitionStatus } from '@/server/services/verification-transition.service';

// Admin resumes verification
const result = await transitionStatus(
  ctx,
  'verify_123',
  'pending_review',
  'Resuming review after suspension',
  {
    suspensionCleared: true,
  }
);
```

## Audit Logging

All transitions are automatically logged with:

- **User ID** - Who performed the transition
- **Business ID** - Which business was affected
- **From/To Status** - State change
- **Reason** - Why the transition occurred
- **Metadata** - Additional context
- **IP Address** - Request origin
- **User Agent** - Client information
- **Timestamp** - When it happened

Example audit log entry:

```json
{
  "userId": "admin_123",
  "businessId": "business_456",
  "action": "VERIFICATION_STATUS_CHANGED",
  "entityType": "verification_request",
  "entityId": "verify_789",
  "changes": {
    "fromStatus": "pending_review",
    "toStatus": "approved",
    "reason": "All documents verified",
    "metadata": {
      "approvedBy": "admin_123",
      "timestamp": "2026-05-30T12:00:00Z"
    }
  },
  "ipAddress": "192.168.1.1",
  "userAgent": "Mozilla/5.0...",
  "createdAt": "2026-05-30T12:00:00Z"
}
```

## Event System

The transition engine emits events to registered listeners. This allows the notification system to react to state changes without coupling.

### Registering Listeners

```typescript
import { onTransitionEvent } from '@/server/services/verification-transition.service';

// Notification system
onTransitionEvent(async (event) => {
  if (event.to === 'approved') {
    await sendApprovalNotification(event.businessId);
  } else if (event.to === 'rejected') {
    await sendRejectionNotification(event.businessId);
  }
});

// Analytics system
onTransitionEvent(async (event) => {
  await trackVerificationMetric(event.from, event.to);
});

// Cache invalidation
onTransitionEvent(async (event) => {
  await invalidateVerificationCache(event.verificationRequestId);
});
```

## Error Handling

### Invalid Transition

```typescript
try {
  await transitionStatus(ctx, 'verify_123', 'draft');
} catch (error) {
  // TRPCError with code 'CONFLICT'
  // Message: "Invalid transition from approved to draft"
}
```

### Insufficient Permissions

```typescript
try {
  const userCtx = { user: { id: 'user_123', role: 'user' } };
  await transitionStatus(userCtx, 'verify_123', 'approved');
} catch (error) {
  // TRPCError with code 'FORBIDDEN'
  // Message: "You do not have permission to transition from submitted to approved"
}
```

### Not Found

```typescript
try {
  await transitionStatus(ctx, 'invalid_id', 'approved');
} catch (error) {
  // TRPCError with code 'NOT_FOUND'
  // Message: "Verification request not found"
}
```

## Testing

Run transition engine tests:

```bash
pnpm test server/services/verification-transition.service.test.ts
```

Test coverage includes:

- Transition validation
- RBAC enforcement
- Status classification
- Transition graph
- Admin approval requirements
- Event hooks
- Transition workflows
- Edge cases

## Best Practices

1. **Always use the transition engine** - Don't update status directly in database
2. **Include reason and metadata** - Helps with auditing and debugging
3. **Register event listeners early** - During application initialization
4. **Handle event listener errors** - Don't let one listener block others
5. **Validate transitions before UI** - Use `getValidTransitions()` to show available actions
6. **Check permissions** - Use `canUserPerformTransition()` before attempting
7. **Monitor stuck verifications** - Use `getStuckVerifications()` to find long-running cases

## Future Enhancements

- [ ] Automatic status transitions based on time
- [ ] Conditional transitions based on document verification
- [ ] Workflow templates for different business types
- [ ] Transition webhooks for external systems
- [ ] Status transition analytics and reporting
- [ ] Bulk status transitions for admin operations
