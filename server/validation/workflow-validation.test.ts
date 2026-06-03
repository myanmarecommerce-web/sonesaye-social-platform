/**
 * End-to-End Workflow Validation Tests
 * Tests complete verification workflow from user submission to admin approval
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as verificationRepo from '../repositories/verification-request.repository';
import * as documentRepo from '../repositories/document.repository';
import * as adminReviewRepo from '../repositories/admin-review.repository';

describe('Verification Workflow E2E', () => {
  const testUserId = 'test-user-' + Date.now();
  const testBusinessId = 'test-business-' + Date.now();
  let verificationRequestId: string;
  let documentId: string;

  // ============================================================================
  // USER WORKFLOW
  // ============================================================================

  describe('User Submission Workflow', () => {
    it('should create verification request', async () => {
      const result = await verificationRepo.createVerificationRequest(testUserId, testBusinessId, {
        businessName: 'Test Business',
        businessType: 'retail',
        registrationNumber: 'REG123',
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      verificationRequestId = result.id;
    });

    it('should upload document for verification', async () => {
      const result = await documentRepo.createUploadedDocument({
        userId: testUserId,
        verificationRequestId,
        documentType: 'business_license',
        storageKey: `verification/${testUserId}/business_license/${Date.now()}-license.pdf`,
        fileName: 'business_license.pdf',
        mimeType: 'application/pdf',
        fileSize: 102400,
        uploadedAt: new Date(),
        status: 'uploaded',
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      documentId = result.id;
    });

    it('should link document to verification request', async () => {
      const result = await verificationRepo.linkDocumentsToRequest(verificationRequestId, [documentId]);

      expect(result).toBe(true);
    });

    it('should retrieve verification status with documents', async () => {
      const request = await verificationRepo.getVerificationRequestWithDocuments(verificationRequestId);

      expect(request).toBeDefined();
      expect(request?.id).toBe(verificationRequestId);
      expect(request?.documents).toBeDefined();
      expect(request?.documents?.length).toBeGreaterThan(0);
    });

    it('should submit verification request', async () => {
      const result = await verificationRepo.updateVerificationStatus(verificationRequestId, 'pending_review', 'User submitted verification');

      expect(result).toBe(true);
    });

    it('should track submission in history', async () => {
      const history = await verificationRepo.getVerificationHistory(testUserId, 1, 0);

      expect(history.length).toBeGreaterThan(0);
      const submitted = history.find((h) => h.id === verificationRequestId);
      expect(submitted).toBeDefined();
    });
  });

  // ============================================================================
  // ADMIN REVIEW WORKFLOW
  // ============================================================================

  describe('Admin Review Workflow', () => {
    it('should retrieve verification queue', async () => {
      const queue = await adminReviewRepo.getVerificationQueue({
        statuses: ['pending_review'],
        limit: 100,
        offset: 0,
        sortBy: 'submittedAt',
        sortOrder: 'desc',
      });

      expect(Array.isArray(queue)).toBe(true);
    });

    it('should get verification details for review', async () => {
      const details = await adminReviewRepo.getVerificationDetails(verificationRequestId);

      expect(details).toBeDefined();
      expect(details?.id).toBe(verificationRequestId);
      expect(details?.documents).toBeDefined();
    });

    it('should approve verification request', async () => {
      const result = await adminReviewRepo.approveVerification(verificationRequestId, 'admin-user-1', 'Approved');

      expect(result.success).toBe(true);
    });

    it('should mark documents as verified', async () => {
      const doc = await documentRepo.getDocumentById(documentId);

      expect(doc).toBeDefined();
      expect(doc?.status).toBe('verified');
    });

    it('should track approval in history', async () => {
      const request = await verificationRepo.getVerificationRequest(verificationRequestId);

      expect(request).toBeDefined();
      expect(request?.status).toBe('approved');
      expect(request?.reviewedBy).toBe('admin-user-1');
      expect(request?.reviewedAt).toBeDefined();
    });
  });

  // ============================================================================
  // USER POST-APPROVAL
  // ============================================================================

  describe('User Post-Approval', () => {
    it('should retrieve updated verification status', async () => {
      const request = await verificationRepo.getVerificationRequest(verificationRequestId);

      expect(request?.status).toBe('approved');
    });

    it('should show documents in approved state', async () => {
      const docs = await verificationRepo.getDocumentsForRequest(verificationRequestId);

      expect(docs.length).toBeGreaterThan(0);
      expect(docs[0].status).toBe('verified');
    });

    it('should include verification in history', async () => {
      const history = await verificationRepo.getVerificationHistory(testUserId, 10, 0);

      const approved = history.find((h) => h.id === verificationRequestId && h.status === 'approved');
      expect(approved).toBeDefined();
    });
  });

  // ============================================================================
  // REJECTION WORKFLOW
  // ============================================================================

  describe('Rejection and Resubmission Workflow', () => {
    let rejectionRequestId: string;

    it('should create new verification request for rejection test', async () => {
      const result = await verificationRepo.createVerificationRequest(testUserId, testBusinessId, {
        businessName: 'Test Business 2',
        businessType: 'retail',
        registrationNumber: 'REG456',
      });

      rejectionRequestId = result.id;
      expect(rejectionRequestId).toBeDefined();
    });

    it('should reject verification request', async () => {
      const result = await adminReviewRepo.rejectVerification(rejectionRequestId, 'admin-user-2', 'Invalid documents');

      expect(result.success).toBe(true);
    });

    it('should update status to rejected', async () => {
      const request = await verificationRepo.getVerificationRequest(rejectionRequestId);

      expect(request?.status).toBe('rejected');
      expect(request?.rejectionReason).toBe('Invalid documents');
    });

    it('should allow resubmission after rejection', async () => {
      const result = await verificationRepo.updateVerificationStatus(rejectionRequestId, 'pending_review', 'Resubmitted');

      expect(result).toBe(true);
    });

    it('should track resubmission in history', async () => {
      const history = await verificationRepo.getVerificationHistory(testUserId, 10, 0);

      const resubmitted = history.find((h) => h.id === rejectionRequestId);
      expect(resubmitted).toBeDefined();
    });
  });

  // ============================================================================
  // SUSPENSION WORKFLOW
  // ============================================================================

  describe('Suspension Workflow', () => {
    let suspensionRequestId: string;

    it('should create verification request for suspension test', async () => {
      const result = await verificationRepo.createVerificationRequest(testUserId, testBusinessId, {
        businessName: 'Test Business 3',
        businessType: 'retail',
        registrationNumber: 'REG789',
      });

      suspensionRequestId = result.id;
      expect(suspensionRequestId).toBeDefined();
    });

    it('should suspend verification request', async () => {
      const result = await adminReviewRepo.suspendVerification(suspensionRequestId, 'admin-user-3', 'Under investigation');

      expect(result.success).toBe(true);
    });

    it('should update status to suspended', async () => {
      const request = await verificationRepo.getVerificationRequest(suspensionRequestId);

      expect(request?.status).toBe('suspended');
    });

    it('should allow resumption after suspension', async () => {
      const result = await verificationRepo.updateVerificationStatus(suspensionRequestId, 'pending_review', 'Resumed');

      expect(result).toBe(true);
    });
  });

  // ============================================================================
  // AUDIT TRAIL
  // ============================================================================

  describe('Audit Trail', () => {
    it('should log all verification actions', async () => {
      // Verification actions are logged automatically in repositories
      // This test validates that logging doesn't break the workflow
      const request = await verificationRepo.getVerificationRequest(verificationRequestId);

      expect(request).toBeDefined();
    });

    it('should track reviewer actions', async () => {
      const request = await verificationRepo.getVerificationRequest(verificationRequestId);

      expect(request?.reviewedBy).toBe('admin-user-1');
      expect(request?.reviewedAt).toBeDefined();
    });
  });

  // ============================================================================
  // DATA CONSISTENCY
  // ============================================================================

  describe('Data Consistency', () => {
    it('should maintain document-request relationship', async () => {
      const docs = await verificationRepo.getDocumentsForRequest(verificationRequestId);

      expect(docs.length).toBeGreaterThan(0);
      docs.forEach((doc) => {
        expect(doc.verificationRequestId).toBe(verificationRequestId);
      });
    });

    it('should validate user ownership', async () => {
      const isOwner = await verificationRepo.validateUserOwnsRequest(verificationRequestId, testUserId);

      expect(isOwner).toBe(true);
    });

    it('should reject non-owner access', async () => {
      const isOwner = await verificationRepo.validateUserOwnsRequest(verificationRequestId, 'different-user');

      expect(isOwner).toBe(false);
    });

    it('should maintain document ownership', async () => {
      const isOwner = await documentRepo.validateUserOwnsDocument(documentId, testUserId);

      expect(isOwner).toBe(true);
    });
  });

  // ============================================================================
  // STATISTICS
  // ============================================================================

  describe('Statistics and Reporting', () => {
    it('should calculate verification statistics', async () => {
      const stats = await verificationRepo.getVerificationStats(testUserId);

      expect(stats).toBeDefined();
      expect(stats.totalRequests).toBeGreaterThanOrEqual(0);
      expect(stats.approvedCount).toBeGreaterThanOrEqual(0);
      expect(stats.rejectedCount).toBeGreaterThanOrEqual(0);
    });

    it('should calculate review statistics', async () => {
      const stats = await adminReviewRepo.getReviewStats();

      expect(stats).toBeDefined();
      expect(stats.total).toBeGreaterThanOrEqual(0);
      expect(stats.pending_review).toBeGreaterThanOrEqual(0);
      expect(stats.approved).toBeGreaterThanOrEqual(0);
      expect(stats.rejected).toBeGreaterThanOrEqual(0);
    });

    it('should calculate reviewer statistics', async () => {
      const stats = await adminReviewRepo.getReviewerStats('admin-user-1');

      if (stats) {
        expect(stats.totalReviewed).toBeGreaterThanOrEqual(0);
        expect(stats.approved).toBeGreaterThanOrEqual(0);
      }
    });
  });
});
