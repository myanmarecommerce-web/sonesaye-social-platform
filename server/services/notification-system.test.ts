/**
 * Notification System Integration Tests
 * Tests for verification workflow and RBAC audit event integration
 * @vitest-environment node
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { createNotification, getUnreadCount, markAsRead, getNotifications } from './notification-service';
import { db } from '../db';
import { notifications } from '../../drizzle/schema-notifications';
import { eq } from 'drizzle-orm';

describe.skip('Notification System Integration', () => {
  const testBusinessId = `test_biz_${Date.now()}`;
  const testUserId = `test_user_${Date.now()}`;
  let createdNotificationId: string;

  beforeAll(async () => {
    // Setup: Create test user and business if needed
    console.log('Setting up notification system tests...');
  });

  afterAll(async () => {
    // Cleanup: Remove test notifications
    try {
      await db.delete(notifications).where(eq(notifications.businessId, testBusinessId));
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  });

  describe('Notification Creation', () => {
    it('should create an in-app notification for verification_submitted event', async () => {
      const result = await createNotification({
        businessId: testBusinessId,
        userId: testUserId,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'Verification Submitted',
        message: 'Your business verification request has been submitted for review.',
        metadata: {
          verificationRequestId: `vr_${Date.now()}`,
          submittedAt: new Date().toISOString(),
        },
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.eventType).toBe('verification_submitted');
      expect(result.isRead).toBe(false);
      expect(result.status).toBe('pending');
      createdNotificationId = result.id;
    });

    it('should create an in-app notification for verification_approved event', async () => {
      const result = await createNotification({
        businessId: testBusinessId,
        userId: testUserId,
        eventType: 'verification_approved',
        channel: 'in_app',
        title: 'Verification Approved',
        message: 'Congratulations! Your business has been verified and approved.',
        metadata: {
          verificationRequestId: `vr_${Date.now()}`,
          approvedBy: 'admin_user',
          approvedAt: new Date().toISOString(),
        },
      });

      expect(result).toBeDefined();
      expect(result.eventType).toBe('verification_approved');
      expect(result.channel).toBe('in_app');
    });

    it('should create an in-app notification for verification_rejected event', async () => {
      const result = await createNotification({
        businessId: testBusinessId,
        userId: testUserId,
        eventType: 'verification_rejected',
        channel: 'in_app',
        title: 'Verification Rejected',
        message: 'Your business verification was not approved. Please review the feedback and resubmit.',
        metadata: {
          verificationRequestId: `vr_${Date.now()}`,
          rejectionReason: 'Incomplete documents',
          rejectedBy: 'admin_user',
        },
      });

      expect(result).toBeDefined();
      expect(result.eventType).toBe('verification_rejected');
    });

    it('should create an in-app notification for additional_documents_requested event', async () => {
      const result = await createNotification({
        businessId: testBusinessId,
        userId: testUserId,
        eventType: 'additional_documents_requested',
        channel: 'in_app',
        title: 'Additional Documents Required',
        message: 'We need additional documents to complete your verification. Please upload them.',
        metadata: {
          verificationRequestId: `vr_${Date.now()}`,
          requestedDocuments: ['business_license', 'tax_certificate'],
          requestedBy: 'admin_user',
        },
      });

      expect(result).toBeDefined();
      expect(result.eventType).toBe('additional_documents_requested');
    });
  });

  describe('Read/Unread Tracking', () => {
    it('should get unread count for user', async () => {
      const count = await getUnreadCount(testUserId);
      expect(count).toBeGreaterThanOrEqual(0);
      expect(typeof count).toBe('number');
    });

    it('should mark notification as read', async () => {
      if (!createdNotificationId) {
        // Create a notification first
        const result = await createNotification({
          businessId: testBusinessId,
          userId: testUserId,
          eventType: 'verification_submitted',
          channel: 'in_app',
          title: 'Test',
          message: 'Test message',
        });
        createdNotificationId = result.id;
      }

      const result = await markAsRead(createdNotificationId, testUserId);
      expect(result).toBeDefined();
      expect(result.isRead).toBe(true);
      expect(result.readAt).toBeDefined();
      expect(result.status).toBe('read');
    });
  });

  describe('Notification History', () => {
    it('should get user notifications with pagination', async () => {
      const result = await getNotifications(testUserId, {
        limit: 10,
        offset: 0,
      });

      expect(result).toBeDefined();
      expect(result.notifications).toBeDefined();
      expect(Array.isArray(result.notifications)).toBe(true);
      expect(typeof result.total).toBe('number');
    });

    it('should get unread notifications only', async () => {
      const result = await getNotifications(testUserId, {
        limit: 10,
        offset: 0,
        unreadOnly: true,
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result.notifications)).toBe(true);
      // All returned notifications should be unread
      result.notifications.forEach((notif: any) => {
        expect(notif.isRead).toBe(false);
      });
    });

    it('should filter notifications by event type', async () => {
      const result = await getNotifications(testUserId, {
        limit: 10,
        offset: 0,
        eventType: 'verification_submitted',
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result.notifications)).toBe(true);
      // All returned notifications should have the specified event type
      result.notifications.forEach((notif: any) => {
        expect(notif.eventType).toBe('verification_submitted');
      });
    });

    it('should filter notifications by channel', async () => {
      const result = await getNotifications(testUserId, {
        limit: 10,
        offset: 0,
        channel: 'in_app',
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result.notifications)).toBe(true);
      // All returned notifications should have the specified channel
      result.notifications.forEach((notif: any) => {
        expect(notif.channel).toBe('in_app');
      });
    });
  });

  describe('Notification Metadata', () => {
    it('should preserve notification metadata', async () => {
      const testMetadata = {
        verificationRequestId: `vr_${Date.now()}`,
        approvedBy: 'admin_user',
        approvedAt: new Date().toISOString(),
        customField: 'customValue',
      };

      const result = await createNotification({
        businessId: testBusinessId,
        userId: testUserId,
        eventType: 'verification_approved',
        channel: 'in_app',
        title: 'Verification Approved',
        message: 'Your business has been verified.',
        metadata: testMetadata,
      });

      expect(result.metadata).toBeDefined();
      expect(result.metadata).toEqual(testMetadata);
    });
  });

  describe('Event Type Support', () => {
    const eventTypes = [
      'verification_submitted',
      'verification_under_review',
      'verification_approved',
      'verification_rejected',
      'verification_suspended',
      'additional_documents_requested',
    ];

    eventTypes.forEach((eventType) => {
      it(`should support ${eventType} event type`, async () => {
        const result = await createNotification({
          businessId: testBusinessId,
          userId: testUserId,
          eventType: eventType as any,
          channel: 'in_app',
          title: `Test ${eventType}`,
          message: `Testing ${eventType} notification`,
        });

        expect(result).toBeDefined();
        expect(result.eventType).toBe(eventType);
      });
    });
  });
});
