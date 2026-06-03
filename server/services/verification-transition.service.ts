/**
 * Verification Transition Service
 * Manages state transitions and events for verification workflow
 */

export type VerificationStatus =
  | 'pending'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'additional_documents_requested';

export interface TransitionEvent {
  type: string;
  from: VerificationStatus;
  to: VerificationStatus;
  verificationRequestId: string;
  businessId: string;
  userId: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

type TransitionEventListener = (event: TransitionEvent) => void | Promise<void>;
const transitionEventListeners: TransitionEventListener[] = [];

/**
 * Register a listener for transition events
 */
export function onTransitionEvent(listener: TransitionEventListener): void {
  transitionEventListeners.push(listener);
}

/**
 * Get all registered transition event listeners
 */
export function getTransitionEventListeners(): TransitionEventListener[] {
  return [...transitionEventListeners];
}

/**
 * Clear all transition event listeners
 */
export function clearTransitionEventListeners(): void {
  transitionEventListeners.length = 0;
}

/**
 * Emit a transition event to all listeners
 */
export async function emitTransitionEvent(event: TransitionEvent): Promise<void> {
  for (const listener of transitionEventListeners) {
    try {
      await listener(event);
    } catch (error) {
      console.error('Error in transition event listener:', error);
    }
  }
}

/**
 * Check if a transition is valid
 */
export function isValidTransition(from: VerificationStatus, to: VerificationStatus): boolean {
  const validTransitions: Record<VerificationStatus, VerificationStatus[]> = {
    pending: ['submitted'],
    submitted: ['under_review', 'rejected'],
    under_review: ['approved', 'rejected', 'additional_documents_requested'],
    approved: ['suspended'],
    rejected: ['submitted'],
    suspended: ['submitted'],
    additional_documents_requested: ['submitted', 'under_review'],
  };

  return validTransitions[from]?.includes(to) ?? false;
}

/**
 * Get valid transitions for a status
 */
export function getValidTransitions(status: VerificationStatus): VerificationStatus[] {
  const validTransitions: Record<VerificationStatus, VerificationStatus[]> = {
    pending: ['submitted'],
    submitted: ['under_review', 'rejected'],
    under_review: ['approved', 'rejected', 'additional_documents_requested'],
    approved: ['suspended'],
    rejected: ['submitted'],
    suspended: ['submitted'],
    additional_documents_requested: ['submitted', 'under_review'],
  };

  return validTransitions[status] ?? [];
}

/**
 * Check if a status is terminal
 */
export function isTerminalStatus(status: VerificationStatus): boolean {
  return status === 'approved' || status === 'rejected' || status === 'suspended';
}

/**
 * Check if a status is recoverable
 */
export function isRecoverableStatus(status: VerificationStatus): boolean {
  return status === 'rejected' || status === 'suspended';
}

/**
 * Get possible next statuses
 */
export function getPossibleNextStatuses(status: VerificationStatus): VerificationStatus[] {
  return getValidTransitions(status);
}

/**
 * Check if a transition requires admin approval
 */
export function requiresAdminApproval(from: VerificationStatus, to: VerificationStatus): boolean {
  return to === 'approved' || to === 'rejected' || to === 'suspended';
}

/**
 * Get transition rule
 */
export function getTransitionRule(from: VerificationStatus, to: VerificationStatus): { valid: boolean; requiresApproval: boolean } {
  return {
    valid: isValidTransition(from, to),
    requiresApproval: requiresAdminApproval(from, to),
  };
}

/**
 * Can user perform transition
 */
export function canUserPerformTransition(from: VerificationStatus, to: VerificationStatus, userRole: 'user' | 'admin'): boolean {
  const rule = getTransitionRule(from, to);
  if (!rule.valid) return false;
  if (rule.requiresApproval && userRole !== 'admin') return false;
  return true;
}
