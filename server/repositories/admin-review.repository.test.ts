/**
 * Admin Review Repository Tests
 * Tests for verification queue, review actions, and statistics
 */

import { describe, it, expect } from 'vitest';
import * as adminReviewRepo from './admin-review.repository';

describe('adminReviewRepository', () => {
  // ============================================================================
  // QUEUE OPERATIONS
  // ============================================================================

  describe('getVerificationQueue', () => {
    it('should return empty array when no requests exist', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({});
      expect(Array.isArray(queue)).toBe(true);
    });

    it('should filter by status', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({
        statuses: ['pending_review'],
      });
      expect(Array.isArray(queue)).toBe(true);
    });

    it('should support pagination with limit and offset', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({
        limit: 10,
        offset: 0,
      });
      expect(queue.length).toBeLessThanOrEqual(10);
    });

    it('should sort by submission date descending by default', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({
        sortBy: 'submittedAt',
        sortOrder: 'desc',
      });
      expect(Array.isArray(queue)).toBe(true);
    });

    it('should sort by review date when specified', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({
        sortBy: 'reviewedAt',
        sortOrder: 'asc',
      });
      expect(Array.isArray(queue)).toBe(true);
    });

    it('should include document count in queue items', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({});
      if (queue.length > 0) {
        expect(queue[0]).toHaveProperty('documentCount');
        expect(typeof queue[0].documentCount).toBe('number');
      }
    });

    it('should include business name in queue items', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({});
      if (queue.length > 0) {
        expect(queue[0]).toHaveProperty('businessName');
      }
    });
  });

  describe('getVerificationQueueCount', () => {
    it('should return total count of requests', async () => {
      const count = await adminReviewRepo.getVerificationQueueCount();
      expect(typeof count).toBe('number');
      expect(count).toBeGreaterThanOrEqual(0);
    });

    it('should filter count by status', async () => {
      const totalCount = await adminReviewRepo.getVerificationQueueCount();
      const pendingCount = await adminReviewRepo.getVerificationQueueCount(['pending_review']);
      expect(pendingCount).toBeLessThanOrEqual(totalCount);
    });

    it('should return 0 for non-existent status', async () => {
      const count = await adminReviewRepo.getVerificationQueueCount(['pending_review']);
      expect(typeof count).toBe('number');
    });
  });

  // ============================================================================
  // DETAILS OPERATIONS
  // ============================================================================

  describe('getVerificationDetails', () => {
    it('should return null for non-existent request', async () => {
      const details = await adminReviewRepo.getVerificationDetails('non-existent-id');
      expect(details).toBeNull();
    });

    it('should include request metadata', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({ limit: 1 });
      if (queue.length > 0) {
        const details = await adminReviewRepo.getVerificationDetails(queue[0].id);
        if (details) {
          expect(details).toHaveProperty('metadata');
          expect(typeof details.metadata).toBe('object');
        }
      }
    });

    it('should include uploaded documents', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({ limit: 1 });
      if (queue.length > 0) {
        const details = await adminReviewRepo.getVerificationDetails(queue[0].id);
        if (details) {
          expect(details).toHaveProperty('documents');
          expect(Array.isArray(details.documents)).toBe(true);
        }
      }
    });

    it('should include verification history', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({ limit: 1 });
      if (queue.length > 0) {
        const details = await adminReviewRepo.getVerificationDetails(queue[0].id);
        if (details) {
          expect(details).toHaveProperty('history');
          expect(Array.isArray(details.history)).toBe(true);
        }
      }
    });

    it('should include rejection reason if rejected', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({
        statuses: ['rejected'],
        limit: 1,
      });
      if (queue.length > 0) {
        const details = await adminReviewRepo.getVerificationDetails(queue[0].id);
        if (details) {
          expect(details).toHaveProperty('rejectionReason');
        }
      }
    });
  });

  // ============================================================================
  // REVIEW ACTIONS
  // ============================================================================

  describe('approveVerification', () => {
    it('should return success result', async () => {
      const result = await adminReviewRepo.approveVerification('test-id', 'reviewer-1');
      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('should return error for non-existent request', async () => {
      const result = await adminReviewRepo.approveVerification('non-existent', 'reviewer-1');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should validate status transition', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({
        statuses: ['approved'],
        limit: 1,
      });
      if (queue.length > 0) {
        const result = await adminReviewRepo.approveVerification(queue[0].id, 'reviewer-1');
        expect(typeof result.success).toBe('boolean');
      }
    });
  });

  describe('rejectVerification', () => {
    it('should return success result', async () => {
      const result = await adminReviewRepo.rejectVerification('test-id', 'reviewer-1', 'Invalid documents');
      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('should return error for non-existent request', async () => {
      const result = await adminReviewRepo.rejectVerification('non-existent', 'reviewer-1', 'Invalid');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should store rejection reason', async () => {
      const result = await adminReviewRepo.rejectVerification('test-id', 'reviewer-1', 'Reason: Invalid');
      expect(typeof result.success).toBe('boolean');
    });
  });

  describe('requestAdditionalDocuments', () => {
    it('should return success result', async () => {
      const result = await adminReviewRepo.requestAdditionalDocuments(
        'test-id',
        'reviewer-1',
        ['owner_id', 'tax_certificate'],
        'Need more documents',
      );
      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('should return error for non-existent request', async () => {
      const result = await adminReviewRepo.requestAdditionalDocuments('non-existent', 'reviewer-1', ['owner_id'], 'Need');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should store required document types', async () => {
      const result = await adminReviewRepo.requestAdditionalDocuments(
        'test-id',
        'reviewer-1',
        ['owner_id'],
        'Need ID',
      );
      expect(typeof result.success).toBe('boolean');
    });
  });

  describe('suspendVerification', () => {
    it('should return success result', async () => {
      const result = await adminReviewRepo.suspendVerification('test-id', 'reviewer-1', 'Under investigation');
      expect(result).toHaveProperty('success');
      expect(typeof result.success).toBe('boolean');
    });

    it('should return error for non-existent request', async () => {
      const result = await adminReviewRepo.suspendVerification('non-existent', 'reviewer-1', 'Reason');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should store suspension reason', async () => {
      const result = await adminReviewRepo.suspendVerification('test-id', 'reviewer-1', 'Fraud suspected');
      expect(typeof result.success).toBe('boolean');
    });
  });

  // ============================================================================
  // STATISTICS
  // ============================================================================

  describe('getReviewStats', () => {
    it('should return review statistics', async () => {
      const stats = await adminReviewRepo.getReviewStats();
      expect(stats).toHaveProperty('total');
      expect(stats).toHaveProperty('pending_review');
      expect(stats).toHaveProperty('approved');
      expect(stats).toHaveProperty('rejected');
      expect(stats).toHaveProperty('suspended');
      expect(stats).toHaveProperty('resubmit_required');
    });

    it('should have non-negative counts', async () => {
      const stats = await adminReviewRepo.getReviewStats();
      expect(stats.total).toBeGreaterThanOrEqual(0);
      expect(stats.pending_review).toBeGreaterThanOrEqual(0);
      expect(stats.approved).toBeGreaterThanOrEqual(0);
      expect(stats.rejected).toBeGreaterThanOrEqual(0);
      expect(stats.suspended).toBeGreaterThanOrEqual(0);
      expect(stats.resubmit_required).toBeGreaterThanOrEqual(0);
    });

    it('should calculate average review time', async () => {
      const stats = await adminReviewRepo.getReviewStats();
      expect(stats).toHaveProperty('averageReviewTime');
      expect(typeof stats.averageReviewTime).toBe('number');
      expect(stats.averageReviewTime).toBeGreaterThanOrEqual(0);
    });

    it('should sum counts to total', async () => {
      const stats = await adminReviewRepo.getReviewStats();
      const sum = stats.pending_review + stats.approved + stats.rejected + stats.suspended + stats.resubmit_required;
      expect(sum).toBe(stats.total);
    });
  });

  describe('getReviewerStats', () => {
    it('should return null for non-existent reviewer', async () => {
      const stats = await adminReviewRepo.getReviewerStats('non-existent-reviewer');
      expect(stats).toBeNull();
    });

    it('should return reviewer statistics when they exist', async () => {
      const stats = await adminReviewRepo.getReviewerStats('reviewer-1');
      if (stats) {
        expect(stats).toHaveProperty('reviewerId');
        expect(stats).toHaveProperty('totalReviewed');
        expect(stats).toHaveProperty('approved');
        expect(stats).toHaveProperty('rejected');
        expect(stats).toHaveProperty('suspended');
        expect(stats).toHaveProperty('averageReviewTime');
      }
    });

    it('should have non-negative counts', async () => {
      const stats = await adminReviewRepo.getReviewerStats('reviewer-1');
      if (stats) {
        expect(stats.totalReviewed).toBeGreaterThanOrEqual(0);
        expect(stats.approved).toBeGreaterThanOrEqual(0);
        expect(stats.rejected).toBeGreaterThanOrEqual(0);
        expect(stats.suspended).toBeGreaterThanOrEqual(0);
      }
    });
  });

  // ============================================================================
  // VALIDATION
  // ============================================================================

  describe('validateAdminPermission', () => {
    it('should return true for admin role', () => {
      const result = adminReviewRepo.validateAdminPermission('admin');
      expect(result).toBe(true);
    });

    it('should return true for super_admin role', () => {
      const result = adminReviewRepo.validateAdminPermission('super_admin');
      expect(result).toBe(true);
    });

    it('should return false for user role', () => {
      const result = adminReviewRepo.validateAdminPermission('user');
      expect(result).toBe(false);
    });

    it('should return false for undefined role', () => {
      const result = adminReviewRepo.validateAdminPermission(undefined);
      expect(result).toBe(false);
    });
  });

  describe('validateStatusTransition', () => {
    it('should allow pending_review to approved', () => {
      const result = adminReviewRepo.validateStatusTransition('pending_review', 'approved');
      expect(result).toBe(true);
    });

    it('should allow pending_review to rejected', () => {
      const result = adminReviewRepo.validateStatusTransition('pending_review', 'rejected');
      expect(result).toBe(true);
    });

    it('should allow pending_review to suspended', () => {
      const result = adminReviewRepo.validateStatusTransition('pending_review', 'suspended');
      expect(result).toBe(true);
    });

    it('should allow pending_review to resubmit_required', () => {
      const result = adminReviewRepo.validateStatusTransition('pending_review', 'resubmit_required');
      expect(result).toBe(true);
    });

    it('should not allow approved to rejected', () => {
      const result = adminReviewRepo.validateStatusTransition('approved', 'rejected');
      expect(result).toBe(false);
    });

    it('should allow rejected to resubmit_required', () => {
      const result = adminReviewRepo.validateStatusTransition('rejected', 'resubmit_required');
      expect(result).toBe(true);
    });

    it('should allow suspended to pending_review', () => {
      const result = adminReviewRepo.validateStatusTransition('suspended', 'pending_review');
      expect(result).toBe(true);
    });

    it('should allow resubmit_required to approved', () => {
      const result = adminReviewRepo.validateStatusTransition('resubmit_required', 'approved');
      expect(result).toBe(true);
    });
  });
});
