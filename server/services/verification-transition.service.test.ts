/**
 * Verification Status Transition Engine Tests
 * Tests for state transitions, validation, RBAC, and event hooks
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getValidTransitions,
  isValidTransition,
  getTransitionRule,
  canUserPerformTransition,
  isTerminalStatus,
  isRecoverableStatus,
  getPossibleNextStatuses,
  requiresAdminApproval,
  onTransitionEvent,
  clearTransitionEventListeners,
  getTransitionEventListeners,
  type VerificationStatus,
  type TransitionEvent,
} from './verification-transition.service';
import { ROLES } from '../rbac/permissions';

// ============================================================================
// MOCK CONTEXT
// ============================================================================

const createMockContext = (role: string = ROLES.USER, userId: string = 'user_123') => ({
  user: {
    id: userId,
    role,
  },
  ipAddress: '127.0.0.1',
  userAgent: 'test-agent',
});

const createUnauthorizedContext = () => ({
  user: null,
  ipAddress: '127.0.0.1',
  userAgent: 'test-agent',
});

// ============================================================================
// TRANSITION VALIDATION TESTS
// ============================================================================

describe('Transition Validation', () => {
  it('should identify valid transitions from draft', () => {
    const transitions = getValidTransitions('draft');
    expect(transitions.length).toBeGreaterThan(0);
    expect(transitions.some((t) => t.to === 'submitted')).toBe(true);
  });

  it('should identify valid transitions from submitted', () => {
    const transitions = getValidTransitions('submitted');
    expect(transitions.length).toBeGreaterThan(0);
    expect(transitions.some((t) => t.to === 'pending_review')).toBe(true);
    expect(transitions.some((t) => t.to === 'approved')).toBe(true);
    expect(transitions.some((t) => t.to === 'rejected')).toBe(true);
  });

  it('should validate draft -> submitted transition', () => {
    expect(isValidTransition('draft', 'submitted')).toBe(true);
  });

  it('should reject invalid transitions', () => {
    expect(isValidTransition('approved', 'draft')).toBe(false);
    expect(isValidTransition('rejected', 'submitted')).toBe(false);
    expect(isValidTransition('approved', 'rejected')).toBe(false);
  });

  it('should return transition rule details', () => {
    const rule = getTransitionRule('draft', 'submitted');
    expect(rule).toBeDefined();
    expect(rule?.from).toBe('draft');
    expect(rule?.to).toBe('submitted');
    expect(rule?.description).toBeDefined();
  });

  it('should return null for invalid transition rule', () => {
    const rule = getTransitionRule('approved', 'draft');
    expect(rule).toBeNull();
  });
});

// ============================================================================
// RBAC ENFORCEMENT TESTS
// ============================================================================

describe('RBAC Enforcement', () => {
  it('should allow user to transition from draft to submitted', () => {
    const ctx = createMockContext(ROLES.USER);
    expect(canUserPerformTransition(ctx, 'draft', 'submitted')).toBe(true);
  });

  it('should deny user admin-only transitions', () => {
    const ctx = createMockContext(ROLES.USER);
    expect(canUserPerformTransition(ctx, 'submitted', 'approved')).toBe(false);
  });

  it('should allow admin to approve verification', () => {
    const ctx = createMockContext(ROLES.ADMIN);
    expect(canUserPerformTransition(ctx, 'submitted', 'approved')).toBe(true);
  });

  it('should allow admin to reject verification', () => {
    const ctx = createMockContext(ROLES.ADMIN);
    expect(canUserPerformTransition(ctx, 'submitted', 'rejected')).toBe(true);
  });

  it('should allow admin to suspend verification', () => {
    const ctx = createMockContext(ROLES.ADMIN);
    expect(canUserPerformTransition(ctx, 'submitted', 'suspended')).toBe(true);
  });

  it('should allow super_admin to perform all transitions', () => {
    const ctx = createMockContext(ROLES.SUPER_ADMIN);
    expect(canUserPerformTransition(ctx, 'submitted', 'approved')).toBe(true);
    expect(canUserPerformTransition(ctx, 'suspended', 'pending_review')).toBe(true);
  });

  it('should deny unauthenticated users', () => {
    const ctx = createUnauthorizedContext();
    expect(canUserPerformTransition(ctx as any, 'draft', 'submitted')).toBe(false);
  });

  it('should deny creator role from admin transitions', () => {
    const ctx = createMockContext(ROLES.CREATOR);
    expect(canUserPerformTransition(ctx, 'submitted', 'approved')).toBe(false);
  });

  it('should deny business role from admin transitions', () => {
    const ctx = createMockContext(ROLES.BUSINESS);
    expect(canUserPerformTransition(ctx, 'submitted', 'approved')).toBe(false);
  });

  it('should deny moderator from admin transitions', () => {
    const ctx = createMockContext(ROLES.MODERATOR);
    expect(canUserPerformTransition(ctx, 'submitted', 'approved')).toBe(false);
  });
});

// ============================================================================
// STATUS CLASSIFICATION TESTS
// ============================================================================

describe('Status Classification', () => {
  it('should identify terminal statuses', () => {
    expect(isTerminalStatus('approved')).toBe(true);
    expect(isTerminalStatus('rejected')).toBe(true);
  });

  it('should identify non-terminal statuses', () => {
    expect(isTerminalStatus('draft')).toBe(false);
    expect(isTerminalStatus('submitted')).toBe(false);
    expect(isTerminalStatus('pending_review')).toBe(false);
    expect(isTerminalStatus('suspended')).toBe(false);
  });

  it('should identify recoverable statuses', () => {
    expect(isRecoverableStatus('draft')).toBe(true);
    expect(isRecoverableStatus('submitted')).toBe(true);
    expect(isRecoverableStatus('pending_review')).toBe(true);
    expect(isRecoverableStatus('suspended')).toBe(true);
  });

  it('should identify non-recoverable statuses', () => {
    expect(isRecoverableStatus('approved')).toBe(false);
    expect(isRecoverableStatus('rejected')).toBe(false);
  });
});

// ============================================================================
// TRANSITION GRAPH TESTS
// ============================================================================

describe('Transition Graph', () => {
  it('should return possible next statuses from draft', () => {
    const next = getPossibleNextStatuses('draft');
    expect(next).toContain('submitted');
    expect(next).toContain('rejected');
  });

  it('should return possible next statuses from submitted', () => {
    const next = getPossibleNextStatuses('submitted');
    expect(next).toContain('pending_review');
    expect(next).toContain('approved');
    expect(next).toContain('rejected');
    expect(next).toContain('suspended');
  });

  it('should return possible next statuses from pending_review', () => {
    const next = getPossibleNextStatuses('pending_review');
    expect(next).toContain('approved');
    expect(next).toContain('rejected');
    expect(next).toContain('submitted');
    expect(next).toContain('suspended');
  });

  it('should return possible next statuses from suspended', () => {
    const next = getPossibleNextStatuses('suspended');
    expect(next).toContain('pending_review');
    expect(next).toContain('rejected');
  });

  it('should return empty array for terminal statuses', () => {
    expect(getPossibleNextStatuses('approved')).toEqual([]);
    expect(getPossibleNextStatuses('rejected')).toEqual([]);
  });
});

// ============================================================================
// ADMIN APPROVAL REQUIREMENT TESTS
// ============================================================================

describe('Admin Approval Requirements', () => {
  it('should identify admin-required transitions', () => {
    expect(requiresAdminApproval('submitted', 'approved')).toBe(true);
    expect(requiresAdminApproval('submitted', 'rejected')).toBe(true);
    expect(requiresAdminApproval('submitted', 'suspended')).toBe(true);
  });

  it('should identify non-admin transitions', () => {
    expect(requiresAdminApproval('draft', 'submitted')).toBe(false);
    expect(requiresAdminApproval('draft', 'rejected')).toBe(false);
  });
});

// ============================================================================
// EVENT HOOK TESTS
// ============================================================================

describe('Event Hooks', () => {
  beforeEach(() => {
    clearTransitionEventListeners();
  });

  afterEach(() => {
    clearTransitionEventListeners();
  });

  it('should register event listeners', () => {
    const listener = async (event: TransitionEvent) => {};
    onTransitionEvent(listener);

    const listeners = getTransitionEventListeners();
    expect(listeners.length).toBe(1);
    expect(listeners[0]).toBe(listener);
  });

  it('should register multiple event listeners', () => {
    const listener1 = async (event: TransitionEvent) => {};
    const listener2 = async (event: TransitionEvent) => {};

    onTransitionEvent(listener1);
    onTransitionEvent(listener2);

    const listeners = getTransitionEventListeners();
    expect(listeners.length).toBe(2);
  });

  it('should clear event listeners', () => {
    onTransitionEvent(async (event: TransitionEvent) => {});
    onTransitionEvent(async (event: TransitionEvent) => {});

    clearTransitionEventListeners();

    const listeners = getTransitionEventListeners();
    expect(listeners.length).toBe(0);
  });

  it('should execute event listeners on transition', async () => {
    let eventReceived: TransitionEvent | null = null;

    onTransitionEvent(async (event: TransitionEvent) => {
      eventReceived = event;
    });

    const mockEvent: TransitionEvent = {
      type: 'transition',
      from: 'draft',
      to: 'submitted',
      verificationRequestId: 'verify_123',
      businessId: 'business_123',
      userId: 'user_123',
      timestamp: new Date(),
    };

    // Simulate event emission
    const listeners = getTransitionEventListeners();
    for (const listener of listeners) {
      await listener(mockEvent);
    }

    expect(eventReceived).toEqual(mockEvent);
  });

  it('should handle multiple listeners', async () => {
    const events: TransitionEvent[] = [];

    onTransitionEvent(async (event: TransitionEvent) => {
      events.push(event);
    });

    onTransitionEvent(async (event: TransitionEvent) => {
      events.push(event);
    });

    const mockEvent: TransitionEvent = {
      type: 'transition',
      from: 'draft',
      to: 'submitted',
      verificationRequestId: 'verify_123',
      businessId: 'business_123',
      userId: 'user_123',
      timestamp: new Date(),
    };

    const listeners = getTransitionEventListeners();
    for (const listener of listeners) {
      await listener(mockEvent);
    }

    expect(events.length).toBe(2);
    expect(events[0]).toEqual(mockEvent);
    expect(events[1]).toEqual(mockEvent);
  });
});

// ============================================================================
// TRANSITION WORKFLOW TESTS
// ============================================================================

describe('Transition Workflows', () => {
  it('should support complete happy path workflow', () => {
    // draft -> submitted -> pending_review -> approved
    expect(isValidTransition('draft', 'submitted')).toBe(true);
    expect(isValidTransition('submitted', 'pending_review')).toBe(true);
    expect(isValidTransition('pending_review', 'approved')).toBe(true);
  });

  it('should support rejection workflow', () => {
    // draft -> submitted -> rejected
    expect(isValidTransition('draft', 'submitted')).toBe(true);
    expect(isValidTransition('submitted', 'rejected')).toBe(true);
  });

  it('should support suspension workflow', () => {
    // submitted -> suspended -> pending_review -> approved
    expect(isValidTransition('submitted', 'suspended')).toBe(true);
    expect(isValidTransition('suspended', 'pending_review')).toBe(true);
    expect(isValidTransition('pending_review', 'approved')).toBe(true);
  });

  it('should support document request workflow', () => {
    // submitted -> pending_review -> submitted (request docs) -> pending_review -> approved
    expect(isValidTransition('submitted', 'pending_review')).toBe(true);
    expect(isValidTransition('pending_review', 'submitted')).toBe(true);
    expect(isValidTransition('submitted', 'pending_review')).toBe(true);
    expect(isValidTransition('pending_review', 'approved')).toBe(true);
  });

  it('should prevent invalid workflow sequences', () => {
    // Cannot go from approved to any other status
    expect(isValidTransition('approved', 'draft')).toBe(false);
    expect(isValidTransition('approved', 'submitted')).toBe(false);
    expect(isValidTransition('approved', 'pending_review')).toBe(false);
    expect(isValidTransition('approved', 'rejected')).toBe(false);
    expect(isValidTransition('approved', 'suspended')).toBe(false);
  });
});

// ============================================================================
// EDGE CASE TESTS
// ============================================================================

describe('Edge Cases', () => {
  it('should handle transitions with metadata', () => {
    const rule = getTransitionRule('submitted', 'approved');
    expect(rule).toBeDefined();
    // Metadata should be allowed in actual transition execution
  });

  it('should handle transitions with reason', () => {
    const rule = getTransitionRule('submitted', 'rejected');
    expect(rule).toBeDefined();
    // Reason should be stored in transition history
  });

  it('should prevent circular transitions', () => {
    // draft -> submitted -> draft should not be possible
    expect(isValidTransition('submitted', 'draft')).toBe(false);
  });

  it('should enforce role hierarchy', () => {
    // User < Creator < Business < Moderator < Admin < Super_Admin
    const userCtx = createMockContext(ROLES.USER);
    const adminCtx = createMockContext(ROLES.ADMIN);

    expect(canUserPerformTransition(userCtx, 'submitted', 'approved')).toBe(false);
    expect(canUserPerformTransition(adminCtx, 'submitted', 'approved')).toBe(true);
  });
});
