/**
 * Notification Service Tests
 * Comprehensive test suite for notification service
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import {
  createNotification,
  getNotifications,
  getNotification,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
  getNotificationPreferences,
  updateNotificationPreferences,
  markAsDelivered,
  markDeliveryFailed,
  getFailedNotifications,
  createAdminAlert,
  acknowledgeAdminAlert,
  getNotificationStats,
} from './notification-service';

// ============================================================================
// TEST SETUP
// ============================================================================

const TEST_USER_ID = 'test-user-123';
const TEST_BUSINESS_ID = 'test-business-123';
const TEST_ADMIN_ID = 'test-admin-123';

describe('Notification Service', () => {
  // ========================================================================
  // CREATE NOTIFICATION TESTS
  // ========================================================================

  describe('createNotification', () => {
    it('should create a notification with all required fields', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'Test Notification',
        message: 'This is a test notification',
        metadata: { test: true },
      });

      expect(notification).toBeDefined();
      expect(notification.id).toBeDefined();
      expect(notification.businessId).toBe(TEST_BUSINESS_ID);
      expect(notification.userId).toBe(TEST_USER_ID);
      expect(notification.eventType).toBe('verification_submitted');
      expect(notification.channel).toBe('in_app');
      expect(notification.isRead).toBe(false);
      expect(notification.status).toBe('pending');
    });

    it('should create notification with optional metadata', async () => {
      const metadata = {
        action: 'view_status',
        link: '/verification/status/123',
      };

      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_approved',
        channel: 'in_app',
        title: 'Verification Approved',
        message: 'Your verification has been approved',
        metadata,
      });

      expect(notification.metadata).toEqual(metadata);
    });
  });

  // ========================================================================
  // RETRIEVE NOTIFICATION TESTS
  // ========================================================================

  describe('getNotifications', () => {
    it('should retrieve user notifications with pagination', async () => {
      // Create multiple notifications
      for (let i = 0; i < 5; i++) {
        await createNotification({
          businessId: TEST_BUSINESS_ID,
          userId: TEST_USER_ID,
          eventType: 'verification_submitted',
          channel: 'in_app',
          title: `Notification ${i}`,
          message: `Test message ${i}`,
        });
      }

      const result = await getNotifications(TEST_USER_ID, {
        limit: 3,
        offset: 0,
      });

      expect(result.notifications.length).toBeLessThanOrEqual(3);
      expect(result.total).toBeGreaterThanOrEqual(5);
    });

    it('should filter unread notifications only', async () => {
      // Create notifications
      const notif1 = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'Unread Notification',
        message: 'This should be unread',
      });

      const notif2 = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_approved',
        channel: 'in_app',
        title: 'Another Notification',
        message: 'This will be marked as read',
      });

      // Mark one as read
      await markAsRead(notif2.id, TEST_USER_ID);

      // Get unread only
      const result = await getNotifications(TEST_USER_ID, {
        unreadOnly: true,
      });

      expect(result.notifications.some((n) => n.id === notif1.id)).toBe(true);
      expect(result.notifications.some((n) => n.id === notif2.id)).toBe(false);
    });

    it('should filter by event type', async () => {
      const result = await getNotifications(TEST_USER_ID, {
        eventType: 'verification_submitted',
      });

      expect(result.notifications.every((n) => n.eventType === 'verification_submitted')).toBe(true);
    });

    it('should filter by channel', async () => {
      const result = await getNotifications(TEST_USER_ID, {
        channel: 'in_app',
      });

      expect(result.notifications.every((n) => n.channel === 'in_app')).toBe(true);
    });
  });

  describe('getNotification', () => {
    it('should retrieve a single notification by ID', async () => {
      const created = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'Single Notification',
        message: 'Test message',
      });

      const retrieved = await getNotification(created.id);

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(created.id);
      expect(retrieved?.title).toBe('Single Notification');
    });

    it('should return null for non-existent notification', async () => {
      const retrieved = await getNotification('non-existent-id');

      expect(retrieved).toBeNull();
    });
  });

  // ========================================================================
  // UNREAD COUNT TESTS
  // ========================================================================

  describe('getUnreadCount', () => {
    it('should return correct unread count', async () => {
      const initialCount = await getUnreadCount(TEST_USER_ID);

      // Create new notification
      await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'New Unread',
        message: 'Test',
      });

      const newCount = await getUnreadCount(TEST_USER_ID);

      expect(newCount).toBeGreaterThan(initialCount);
    });
  });

  // ========================================================================
  // MARK AS READ TESTS
  // ========================================================================

  describe('markAsRead', () => {
    it('should mark notification as read', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'To Read',
        message: 'Test',
      });

      expect(notification.isRead).toBe(false);

      const updated = await markAsRead(notification.id, TEST_USER_ID);

      expect(updated.isRead).toBe(true);
      expect(updated.readAt).toBeDefined();
      expect(updated.status).toBe('read');
    });

    it('should throw error if notification not found', async () => {
      await expect(markAsRead('non-existent-id', TEST_USER_ID)).rejects.toThrow();
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all notifications as read', async () => {
      // Create multiple unread notifications
      for (let i = 0; i < 3; i++) {
        await createNotification({
          businessId: TEST_BUSINESS_ID,
          userId: TEST_USER_ID,
          eventType: 'verification_submitted',
          channel: 'in_app',
          title: `Notification ${i}`,
          message: 'Test',
        });
      }

      const count = await markAllAsRead(TEST_USER_ID);

      expect(count).toBeGreaterThanOrEqual(3);

      const unreadCount = await getUnreadCount(TEST_USER_ID);

      expect(unreadCount).toBe(0);
    });
  });

  // ========================================================================
  // DELETE NOTIFICATION TESTS
  // ========================================================================

  describe('deleteNotification', () => {
    it('should delete a notification', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'To Delete',
        message: 'Test',
      });

      await deleteNotification(notification.id, TEST_USER_ID);

      const retrieved = await getNotification(notification.id);

      expect(retrieved?.status).toBe('deleted');
    });

    it('should throw error if notification not found', async () => {
      await expect(deleteNotification('non-existent-id', TEST_USER_ID)).rejects.toThrow();
    });
  });

  describe('deleteAllNotifications', () => {
    it('should delete all user notifications', async () => {
      // Create multiple notifications
      for (let i = 0; i < 3; i++) {
        await createNotification({
          businessId: TEST_BUSINESS_ID,
          userId: TEST_USER_ID,
          eventType: 'verification_submitted',
          channel: 'in_app',
          title: `To Delete ${i}`,
          message: 'Test',
        });
      }

      const count = await deleteAllNotifications(TEST_USER_ID);

      expect(count).toBeGreaterThanOrEqual(3);
    });
  });

  // ========================================================================
  // PREFERENCES TESTS
  // ========================================================================

  describe('getNotificationPreferences', () => {
    it('should get or create default preferences', async () => {
      const preferences = await getNotificationPreferences(TEST_USER_ID);

      expect(preferences).toBeDefined();
      expect(preferences.userId).toBe(TEST_USER_ID);
      expect(preferences.verificationUpdates).toBe(true);
      expect(preferences.emailNotifications).toBe(true);
      expect(preferences.adminAlerts).toBe(false);
      expect(preferences.digestFrequency).toBe('immediate');
    });
  });

  describe('updateNotificationPreferences', () => {
    it('should update notification preferences', async () => {
      const updated = await updateNotificationPreferences(TEST_USER_ID, {
        emailNotifications: false,
        digestFrequency: 'daily',
      });

      expect(updated.emailNotifications).toBe(false);
      expect(updated.digestFrequency).toBe('daily');
    });
  });

  // ========================================================================
  // DELIVERY TESTS
  // ========================================================================

  describe('markAsDelivered', () => {
    it('should mark notification as delivered', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'To Deliver',
        message: 'Test',
      });

      const deliveryLog = await markAsDelivered(notification.id, 'in_app');

      expect(deliveryLog.status).toBe('delivered');
      expect(deliveryLog.deliveredAt).toBeDefined();
    });
  });

  describe('markDeliveryFailed', () => {
    it('should mark delivery as failed with retry', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'Delivery Failed',
        message: 'Test',
      });

      const deliveryLog = await markDeliveryFailed(
        notification.id,
        'in_app',
        'Connection timeout',
        0,
      );

      expect(deliveryLog.status).toBe('pending');
      expect(deliveryLog.failureReason).toBe('Connection timeout');
      expect(deliveryLog.retryCount).toBe(0);
      expect(deliveryLog.nextRetryAt).toBeDefined();
    });

    it('should mark delivery as failed after max retries', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'Max Retries',
        message: 'Test',
      });

      const deliveryLog = await markDeliveryFailed(
        notification.id,
        'in_app',
        'Max retries exceeded',
        3,
      );

      expect(deliveryLog.status).toBe('failed');
      expect(deliveryLog.nextRetryAt).toBeNull();
    });
  });

  // ========================================================================
  // ADMIN ALERT TESTS
  // ========================================================================

  describe('createAdminAlert', () => {
    it('should create an admin alert', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_suspended',
        channel: 'admin_alert',
        title: 'Verification Suspended',
        message: 'Business verification suspended',
      });

      const alert = await createAdminAlert(
        notification.id,
        'critical',
        [TEST_ADMIN_ID],
        'Verification Suspended',
        'Business verification has been suspended',
        '/admin/verification/123',
      );

      expect(alert).toBeDefined();
      expect(alert.severity).toBe('critical');
      expect(alert.targetAdminIds).toContain(TEST_ADMIN_ID);
      expect(alert.isAcknowledged).toBe(false);
    });
  });

  describe('acknowledgeAdminAlert', () => {
    it('should acknowledge an admin alert', async () => {
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_suspended',
        channel: 'admin_alert',
        title: 'Alert',
        message: 'Test alert',
      });

      const alert = await createAdminAlert(
        notification.id,
        'info',
        [TEST_ADMIN_ID],
        'Test Alert',
        'Test message',
      );

      const acknowledged = await acknowledgeAdminAlert(alert.id, TEST_ADMIN_ID);

      expect(acknowledged.isAcknowledged).toBe(true);
      expect(acknowledged.acknowledgedBy).toBe(TEST_ADMIN_ID);
      expect(acknowledged.acknowledgedAt).toBeDefined();
    });
  });

  // ========================================================================
  // STATISTICS TESTS
  // ========================================================================

  describe('getNotificationStats', () => {
    it('should retrieve notification statistics', async () => {
      const stats = await getNotificationStats();

      expect(stats).toBeDefined();
      expect(stats.totalNotifications).toBeGreaterThanOrEqual(0);
      expect(stats.unreadCount).toBeGreaterThanOrEqual(0);
      expect(stats.byEventType).toBeDefined();
      expect(stats.byChannel).toBeDefined();
      expect(stats.deliveryRate).toBeGreaterThanOrEqual(0);
      expect(stats.deliveryRate).toBeLessThanOrEqual(100);
      expect(stats.failureRate).toBeGreaterThanOrEqual(0);
      expect(stats.failureRate).toBeLessThanOrEqual(100);
    });
  });

  // ========================================================================
  // INTEGRATION TESTS
  // ========================================================================

  describe('Notification Lifecycle', () => {
    it('should handle complete notification lifecycle', async () => {
      // Create
      const notification = await createNotification({
        businessId: TEST_BUSINESS_ID,
        userId: TEST_USER_ID,
        eventType: 'verification_submitted',
        channel: 'in_app',
        title: 'Lifecycle Test',
        message: 'Testing complete lifecycle',
      });

      expect(notification.isRead).toBe(false);

      // Retrieve
      const retrieved = await getNotification(notification.id);

      expect(retrieved?.id).toBe(notification.id);

      // Mark as read
      const updated = await markAsRead(notification.id, TEST_USER_ID);

      expect(updated.isRead).toBe(true);

      // Delete
      await deleteNotification(notification.id, TEST_USER_ID);

      const deleted = await getNotification(notification.id);

      expect(deleted?.status).toBe('deleted');
    });

    it('should handle preferences workflow', async () => {
      // Get default preferences
      let preferences = await getNotificationPreferences(TEST_USER_ID);

      expect(preferences.emailNotifications).toBe(true);

      // Update preferences
      preferences = await updateNotificationPreferences(TEST_USER_ID, {
        emailNotifications: false,
        digestFrequency: 'weekly',
      });

      expect(preferences.emailNotifications).toBe(false);
      expect(preferences.digestFrequency).toBe('weekly');

      // Verify persistence
      const retrieved = await getNotificationPreferences(TEST_USER_ID);

      expect(retrieved.emailNotifications).toBe(false);
      expect(retrieved.digestFrequency).toBe('weekly');
    });
  });
});
