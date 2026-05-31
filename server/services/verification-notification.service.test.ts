/**
 * Verification Notification Service Tests
 * Tests for event-driven notification system
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  mapTransitionToNotificationEvent,
  emitNotificationEvent,
  getUserNotificationPreferences,
  getDefaultPreferences,
  type NotificationEvent,
  type TransitionEvent,
} from './verification-notification.service';

// ============================================================================
// MOCK DATA
// ============================================================================

const createMockTransitionEvent = (from: string, to: string): TransitionEvent => ({
  type: 'transition',
  from: from as any,
  to: to as any,
  verificationRequestId: 'verify_123',
  businessId: 'business_456',
  userId: 'user_789',
  timestamp: new Date(),
});

const createMockNotificationEvent = (): NotificationEvent => ({
  type: 'verification_submitted',
  verificationRequestId: 'verify_123',
  businessId: 'business_456',
  userId: 'user_789',
  timestamp: new Date(),
});

// ============================================================================
// TRANSITION TO NOTIFICATION MAPPING TESTS
// ============================================================================

describe('Transition to Notification Mapping', () => {
  it('should map draft -> submitted to verification_submitted', () => {
    const event = createMockTransitionEvent('draft', 'submitted');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_submitted');
  });

  it('should map submitted -> pending_review to verification_under_review', () => {
    const event = createMockTransitionEvent('submitted', 'pending_review');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_under_review');
  });

  it('should map submitted -> approved to verification_approved', () => {
    const event = createMockTransitionEvent('submitted', 'approved');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_approved');
  });

  it('should map pending_review -> approved to verification_approved', () => {
    const event = createMockTransitionEvent('pending_review', 'approved');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_approved');
  });

  it('should map submitted -> rejected to verification_rejected', () => {
    const event = createMockTransitionEvent('submitted', 'rejected');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_rejected');
  });

  it('should map pending_review -> rejected to verification_rejected', () => {
    const event = createMockTransitionEvent('pending_review', 'rejected');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_rejected');
  });

  it('should map submitted -> suspended to verification_suspended', () => {
    const event = createMockTransitionEvent('submitted', 'suspended');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_suspended');
  });

  it('should map pending_review -> suspended to verification_suspended', () => {
    const event = createMockTransitionEvent('pending_review', 'suspended');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_suspended');
  });

  it('should map suspended -> pending_review to verification_under_review', () => {
    const event = createMockTransitionEvent('suspended', 'pending_review');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeDefined();
    expect(notifEvent?.type).toBe('verification_under_review');
  });

  it('should return null for unmapped transitions', () => {
    const event = createMockTransitionEvent('approved', 'rejected');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeNull();
  });

  it('should preserve event metadata', () => {
    const transitionEvent = createMockTransitionEvent('draft', 'submitted');
    transitionEvent.metadata = { reason: 'test' };

    const notifEvent = mapTransitionToNotificationEvent(transitionEvent);

    expect(notifEvent?.metadata).toEqual({ reason: 'test' });
  });
});

// ============================================================================
// NOTIFICATION PREFERENCE TESTS
// ============================================================================

describe('Notification Preferences', () => {
  it('should return default preferences for user', () => {
    const prefs = getDefaultPreferences('user_123');

    expect(prefs.length).toBeGreaterThan(0);
    expect(prefs.every((p) => p.userId === 'user_123')).toBe(true);
  });

  it('should have in_app channel enabled by default', () => {
    const prefs = getDefaultPreferences('user_123');
    const inAppPrefs = prefs.filter((p) => p.channel === 'in_app');

    expect(inAppPrefs.length).toBeGreaterThan(0);
    expect(inAppPrefs.every((p) => p.enabled)).toBe(true);
  });

  it('should have email channel enabled by default', () => {
    const prefs = getDefaultPreferences('user_123');
    const emailPrefs = prefs.filter((p) => p.channel === 'email');

    expect(emailPrefs.length).toBeGreaterThan(0);
    expect(emailPrefs.every((p) => p.enabled)).toBe(true);
  });

  it('should have admin_alert channel disabled by default', () => {
    const prefs = getDefaultPreferences('user_123');
    const adminPrefs = prefs.filter((p) => p.channel === 'admin_alert');

    expect(adminPrefs.length).toBeGreaterThan(0);
    expect(adminPrefs.every((p) => !p.enabled)).toBe(true);
  });

  it('should have all event types in preferences', () => {
    const prefs = getDefaultPreferences('user_123');
    const eventTypes = new Set(prefs.map((p: any) => p.eventType));

    expect(eventTypes.has('verification_submitted')).toBe(true);
    expect(eventTypes.has('verification_under_review')).toBe(true);
    expect(eventTypes.has('verification_approved')).toBe(true);
    expect(eventTypes.has('verification_rejected')).toBe(true);
    expect(eventTypes.has('verification_suspended')).toBe(true);
    expect(eventTypes.has('additional_documents_requested')).toBe(true);
  });

  it('should have all channels in preferences', () => {
    const prefs = getDefaultPreferences('user_123');
    const channels = new Set(prefs.map((p: any) => p.channel));

    expect(channels.has('in_app')).toBe(true);
    expect(channels.has('email')).toBe(true);
    expect(channels.has('admin_alert')).toBe(true);
  });
});

// ============================================================================
// NOTIFICATION EVENT TESTS
// ============================================================================

describe('Notification Events', () => {
  it('should create notification event with correct structure', () => {
    const event = createMockNotificationEvent();

    expect(event.type).toBe('verification_submitted');
    expect(event.verificationRequestId).toBe('verify_123');
    expect(event.businessId).toBe('business_456');
    expect(event.userId).toBe('user_789');
    expect(event.timestamp).toBeInstanceOf(Date);
  });

  it('should preserve metadata in notification event', () => {
    const event = createMockNotificationEvent();
    event.metadata = { approvedBy: 'admin_123' };

    expect(event.metadata).toEqual({ approvedBy: 'admin_123' });
  });

  it('should handle optional metadata', () => {
    const event = createMockNotificationEvent();

    expect(event.metadata).toBeUndefined();
  });
});

// ============================================================================
// NOTIFICATION WORKFLOW TESTS
// ============================================================================

describe('Notification Workflows', () => {
  it('should support complete verification workflow notifications', () => {
    const workflows = [
      { from: 'draft', to: 'submitted', expectedType: 'verification_submitted' },
      { from: 'submitted', to: 'pending_review', expectedType: 'verification_under_review' },
      { from: 'pending_review', to: 'approved', expectedType: 'verification_approved' },
    ];

    for (const workflow of workflows) {
      const event = createMockTransitionEvent(workflow.from, workflow.to);
      const notifEvent = mapTransitionToNotificationEvent(event);

      expect(notifEvent?.type).toBe(workflow.expectedType);
    }
  });

  it('should support rejection workflow notifications', () => {
    const workflows = [
      { from: 'draft', to: 'submitted', expectedType: 'verification_submitted' },
      { from: 'submitted', to: 'rejected', expectedType: 'verification_rejected' },
    ];

    for (const workflow of workflows) {
      const event = createMockTransitionEvent(workflow.from, workflow.to);
      const notifEvent = mapTransitionToNotificationEvent(event);

      expect(notifEvent?.type).toBe(workflow.expectedType);
    }
  });

  it('should support suspension workflow notifications', () => {
    const workflows = [
      { from: 'submitted', to: 'suspended', expectedType: 'verification_suspended' },
      { from: 'suspended', to: 'pending_review', expectedType: 'verification_under_review' },
      { from: 'pending_review', to: 'approved', expectedType: 'verification_approved' },
    ];

    for (const workflow of workflows) {
      const event = createMockTransitionEvent(workflow.from, workflow.to);
      const notifEvent = mapTransitionToNotificationEvent(event);

      expect(notifEvent?.type).toBe(workflow.expectedType);
    }
  });
});

// ============================================================================
// EDGE CASE TESTS
// ============================================================================

describe('Edge Cases', () => {
  it('should handle unmapped transitions gracefully', () => {
    const event = createMockTransitionEvent('invalid', 'invalid');
    const notifEvent = mapTransitionToNotificationEvent(event);

    expect(notifEvent).toBeNull();
  });

  it('should preserve all event fields during mapping', () => {
    const transitionEvent = createMockTransitionEvent('draft', 'submitted');
    const notifEvent = mapTransitionToNotificationEvent(transitionEvent);

    expect(notifEvent?.verificationRequestId).toBe(transitionEvent.verificationRequestId);
    expect(notifEvent?.businessId).toBe(transitionEvent.businessId);
    expect(notifEvent?.userId).toBe(transitionEvent.userId);
  });

  it('should handle events with complex metadata', () => {
    const transitionEvent = createMockTransitionEvent('draft', 'submitted');
    transitionEvent.metadata = {
      documents: ['doc1', 'doc2'],
      nested: { key: 'value' },
      timestamp: new Date().toISOString(),
    };

    const notifEvent = mapTransitionToNotificationEvent(transitionEvent);

    expect(notifEvent?.metadata).toEqual(transitionEvent.metadata);
  });
});
