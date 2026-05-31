/**
 * Verification Status Transition Engine
 * Centralized service for managing verification request state transitions
 * Includes validation, RBAC enforcement, audit logging, and event hooks
 */

import { db } from '../db';
import { verificationRequests } from '../../drizzle/schema-business';
import { logVerificationAction, logAuditEvent } from '../rbac/audit';
import { Context } from '../_core/context';
import { ROLES, PERMISSIONS } from '../rbac/permissions';
import { TRPCError } from '@trpc/server';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

export type VerificationStatus = 'draft' | 'submitted' | 'pending_review' | 'approved' | 'rejected' | 'suspended';

export interface TransitionRule {
  from: VerificationStatus;
  to: VerificationStatus;
  requiredRole?: string;
  requiredPermission?: string;
  description: string;
}

export interface TransitionEvent {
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

export interface TransitionHistory {
  id: string;
  verificationRequestId: string;
  businessId: string;
  fromStatus: VerificationStatus;
  toStatus: VerificationStatus;
  transitionedBy: string;
  reason: string | null;
  metadata: Record<string, any> | null;
  createdAt: Date;
}

// ============================================================================
// TRANSITION RULES
// ============================================================================

/**
 * Define all valid state transitions
 * Each transition specifies: from status, to status, required role, and description
 */
const TRANSITION_RULES: TransitionRule[] = [
  // User-initiated transitions
  {
    from: 'draft',
    to: 'submitted',
    description: 'User submits verification request for review',
  },
  {
    from: 'draft',
    to: 'rejected',
    description: 'User cancels verification request',
  },

  // Admin-initiated transitions
  {
    from: 'submitted',
    to: 'pending_review',
    requiredRole: ROLES.ADMIN,
    description: 'Admin marks verification as under review',
  },
  {
    from: 'submitted',
    to: 'approved',
    requiredRole: ROLES.ADMIN,
    description: 'Admin approves verification request',
  },
  {
    from: 'submitted',
    to: 'rejected',
    requiredRole: ROLES.ADMIN,
    description: 'Admin rejects verification request',
  },
  {
    from: 'submitted',
    to: 'suspended',
    requiredRole: ROLES.ADMIN,
    description: 'Admin suspends verification request',
  },

  // Admin review transitions
  {
    from: 'pending_review',
    to: 'approved',
    requiredRole: ROLES.ADMIN,
    description: 'Admin approves verification after review',
  },
  {
    from: 'pending_review',
    to: 'rejected',
    requiredRole: ROLES.ADMIN,
    description: 'Admin rejects verification after review',
  },
  {
    from: 'pending_review',
    to: 'submitted',
    requiredRole: ROLES.ADMIN,
    description: 'Admin returns to submitted status for resubmission',
  },
  {
    from: 'pending_review',
    to: 'suspended',
    requiredRole: ROLES.ADMIN,
    description: 'Admin suspends verification during review',
  },

  // Suspension recovery
  {
    from: 'suspended',
    to: 'pending_review',
    requiredRole: ROLES.ADMIN,
    description: 'Admin resumes verification review after suspension',
  },
  {
    from: 'suspended',
    to: 'rejected',
    requiredRole: ROLES.ADMIN,
    description: 'Admin rejects verification after suspension',
  },
];

// ============================================================================
// TRANSITION ENGINE
// ============================================================================

/**
 * Get all valid transitions from a given status
 */
export function getValidTransitions(fromStatus: VerificationStatus): TransitionRule[] {
  return TRANSITION_RULES.filter((rule) => rule.from === fromStatus);
}

/**
 * Check if a transition is valid
 */
export function isValidTransition(fromStatus: VerificationStatus, toStatus: VerificationStatus): boolean {
  return TRANSITION_RULES.some((rule) => rule.from === fromStatus && rule.to === toStatus);
}

/**
 * Get transition rule details
 */
export function getTransitionRule(fromStatus: VerificationStatus, toStatus: VerificationStatus): TransitionRule | null {
  return TRANSITION_RULES.find((rule) => rule.from === fromStatus && rule.to === toStatus) || null;
}

/**
 * Check if user can perform transition
 */
export function canUserPerformTransition(
  ctx: Context,
  fromStatus: VerificationStatus,
  toStatus: VerificationStatus,
): boolean {
  if (!ctx.user) return false;

  const rule = getTransitionRule(fromStatus, toStatus);
  if (!rule) return false;

  // If rule requires a specific role, check it
  if (rule.requiredRole) {
    const userRoleHierarchy: Record<string, number> = {
      [ROLES.USER]: 1,
      [ROLES.CREATOR]: 2,
      [ROLES.BUSINESS]: 3,
      [ROLES.MODERATOR]: 4,
      [ROLES.ADMIN]: 5,
      [ROLES.SUPER_ADMIN]: 6,
    };

    const userLevel = userRoleHierarchy[ctx.user.role] || 0;
    const requiredLevel = userRoleHierarchy[rule.requiredRole] || 0;

    return userLevel >= requiredLevel;
  }

  return true;
}

// ============================================================================
// TRANSITION EXECUTION
// ============================================================================

/**
 * Execute a state transition
 * Validates transition, updates database, logs audit event, emits event hook
 */
export async function transitionStatus(
  ctx: Context,
  verificationRequestId: string,
  toStatus: VerificationStatus,
  reason?: string,
  metadata?: Record<string, any>,
): Promise<{
  success: boolean;
  fromStatus: VerificationStatus;
  toStatus: VerificationStatus;
  event: TransitionEvent;
}> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Get current verification request
  const verificationRequest = await database?.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  const fromStatus = verificationRequest.status as VerificationStatus;

  // Validate transition
  if (!isValidTransition(fromStatus, toStatus)) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: `Invalid transition from ${fromStatus} to ${toStatus}`,
    });
  }

  // Check RBAC
  if (!canUserPerformTransition(ctx, fromStatus, toStatus)) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: `You do not have permission to transition from ${fromStatus} to ${toStatus}`,
    });
  }

  // Update verification request
  const now = new Date();
  await db
    .update(verificationRequests)
    .set({
      status: toStatus,
      updatedAt: now,
    })
    .where((vr) => vr.id === verificationRequestId);

  // Create transition history record
  const historyId = `transition_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  await db.insert(verificationTransitionHistory).values({
    id: historyId,
    verificationRequestId,
    businessId: verificationRequest.businessId,
    fromStatus,
    toStatus,
    transitionedBy: ctx.user.id,
    reason: reason || null,
    metadata: metadata ? JSON.stringify(metadata) : null,
    createdAt: now,
  });

  // Log audit event
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: verificationRequest.businessId,
    action: 'VERIFICATION_STATUS_CHANGED',
    entityType: 'verification_request',
    entityId: verificationRequestId,
    changes: {
      fromStatus,
      toStatus,
      reason,
      metadata,
    },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  // Create transition event for hooks
  const event: TransitionEvent = {
    type: 'transition',
    from: fromStatus,
    to: toStatus,
    verificationRequestId,
    businessId: verificationRequest.businessId,
    userId: ctx.user.id,
    reason,
    metadata,
    timestamp: now,
  };

  // Emit event hooks (for future notification system)
  await emitTransitionEvent(event);

  return {
    success: true,
    fromStatus,
    toStatus,
    event,
  };
}

// ============================================================================
// TRANSITION HISTORY
// ============================================================================

/**
 * Get transition history for a verification request
 */
export async function getTransitionHistory(
  verificationRequestId: string,
): Promise<TransitionHistory[]> {
  return await database?.query.verificationTransitionHistory.findMany({
    where: (vth: any) => vth.verificationRequestId === verificationRequestId,
  });
}

/**
 * Get last transition for a verification request
 */
export async function getLastTransition(verificationRequestId: string): Promise<TransitionHistory | null> {
  const history = await database?.query.verificationTransitionHistory.findMany({
    where: (vth: any) => vth.verificationRequestId === verificationRequestId,
  });

  return history.length > 0 ? history[history.length - 1] : null;
}

/**
 * Get time spent in current status
 */
export async function getTimeInCurrentStatus(verificationRequestId: string): Promise<number> {
  const lastTransition = await getLastTransition(verificationRequestId);

  if (!lastTransition) {
    // If no transitions, check creation time
    const verificationRequest = await database?.query.verificationRequests.findFirst({
      where: (vr: any) => vr.id === verificationRequestId,
    });

    if (!verificationRequest) return 0;

    const now = new Date();
    return Math.floor((now.getTime() - verificationRequest.createdAt.getTime()) / 1000);
  }

  const now = new Date();
  return Math.floor((now.getTime() - lastTransition.createdAt.getTime()) / 1000);
}

/**
 * Get total time in verification process
 */
export async function getTotalVerificationTime(verificationRequestId: string): Promise<number> {
  const verificationRequest = await database?.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) return 0;

  const endTime = verificationRequest.reviewedAt || new Date();
  return Math.floor((endTime.getTime() - verificationRequest.createdAt.getTime()) / 1000);
}

// ============================================================================
// EVENT HOOKS
// ============================================================================

// In-memory event listeners for future notification system
const transitionEventListeners: Array<(event: TransitionEvent) => Promise<void>> = [];

/**
 * Register a listener for transition events
 * Used by notification system to trigger notifications
 */
export function onTransitionEvent(listener: (event: TransitionEvent) => Promise<void>): void {
  transitionEventListeners.push(listener);
}

/**
 * Emit transition event to all registered listeners
 */
async function emitTransitionEvent(event: TransitionEvent): Promise<void> {
  for (const listener of transitionEventListeners) {
    try {
      await listener(event);
    } catch (error) {
      console.error('Error in transition event listener:', error);
      // Don't throw - allow other listeners to execute
    }
  }
}

/**
 * Get all registered event listeners (for testing)
 */
export function getTransitionEventListeners(): Array<(event: TransitionEvent) => Promise<void>> {
  return transitionEventListeners;
}

/**
 * Clear all event listeners (for testing)
 */
export function clearTransitionEventListeners(): void {
  transitionEventListeners.length = 0;
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Check if status is terminal (no further transitions possible)
 */
export function isTerminalStatus(status: VerificationStatus): boolean {
  const terminalStatuses: VerificationStatus[] = ['approved', 'rejected'];
  return terminalStatuses.includes(status);
}

/**
 * Check if status is recoverable (can transition to other states)
 */
export function isRecoverableStatus(status: VerificationStatus): boolean {
  const recoverableStatuses: VerificationStatus[] = ['draft', 'submitted', 'pending_review', 'suspended'];
  return recoverableStatuses.includes(status);
}

/**
 * Get all possible next statuses from current status
 */
export function getPossibleNextStatuses(currentStatus: VerificationStatus): VerificationStatus[] {
  return getValidTransitions(currentStatus).map((rule) => rule.to);
}

/**
 * Check if transition requires admin approval
 */
export function requiresAdminApproval(fromStatus: VerificationStatus, toStatus: VerificationStatus): boolean {
  const rule = getTransitionRule(fromStatus, toStatus);
  return rule?.requiredRole === ROLES.ADMIN || rule?.requiredRole === ROLES.SUPER_ADMIN;
}

// ============================================================================
// BULK OPERATIONS
// ============================================================================

/**
 * Get all verification requests in a specific status
 */
export async function getVerificationsByStatus(status: VerificationStatus): Promise<any[]> {
  return await database?.query.verificationRequests.findMany({
    where: (vr: any) => vr.status === status,
  });
}

/**
 * Get verification requests stuck in a status for too long
 */
export async function getStuckVerifications(statusDurationSeconds: number = 86400 * 30): Promise<any[]> {
  const allRequests = await database?.query.verificationRequests.findMany();
  const stuck = [];

  for (const request of allRequests) {
    const timeInStatus = await getTimeInCurrentStatus(request.id);
    if (timeInStatus > statusDurationSeconds && !isTerminalStatus(request.status as VerificationStatus)) {
      stuck.push(request);
    }
  }

  return stuck;
}

// ============================================================================
// TRANSITION STATISTICS
// ============================================================================

export interface TransitionStats {
  totalTransitions: number;
  transitionsByType: Record<string, number>;
  averageTimePerStatus: Record<VerificationStatus, number>;
  averageTotalTime: number;
  successRate: number;
}

/**
 * Get transition statistics
 */
export async function getTransitionStats(): Promise<TransitionStats> {
  const allRequests = await database?.query.verificationRequests.findMany();
  const allHistory = await database?.query.verificationTransitionHistory.findMany();

  const transitionsByType: Record<string, number> = {};
  let totalTime = 0;
  let completedCount = 0;

  for (const request of allRequests) {
    const totalTime_ms = await getTotalVerificationTime(request.id);
    totalTime += totalTime_ms;

    if (isTerminalStatus(request.status as VerificationStatus)) {
      completedCount++;
    }
  }

  for (const history of allHistory) {
    const key = `${history.fromStatus} -> ${history.toStatus}`;
    transitionsByType[key] = (transitionsByType[key] || 0) + 1;
  }

  const approvedCount = allRequests.filter((r) => r.status === 'approved').length;
  const successRate = allRequests.length > 0 ? (approvedCount / allRequests.length) * 100 : 0;

  return {
    totalTransitions: allHistory.length,
    transitionsByType,
    averageTimePerStatus: {}, // Computed per-status
    averageTotalTime: completedCount > 0 ? totalTime / completedCount / 1000 : 0,
    successRate,
  };
}

// Placeholder for transition history table
// This should be added to the schema
const verificationTransitionHistory = {
  insert: async (data: any) => data,
  query: {
    verificationTransitionHistory: {
      findMany: async () => [],
      findFirst: async () => null,
    },
  },
};
