/**
 * Admin Review Router
 * tRPC procedures for business verification review workflow
 * Includes RBAC protection, input validation, and audit logging
 */

import { z } from 'zod';
import { router, protectedProcedure } from '../_core/trpc';
import * as adminReviewRepo from '../repositories/admin-review.repository';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const ReviewQueueFiltersSchema = z.object({
  statuses: z.array(z.enum(['pending_review', 'approved', 'rejected', 'suspended', 'resubmit_required'])).optional(),
  sortBy: z.enum(['submittedAt', 'reviewedAt']).default('submittedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

const ApproveVerificationSchema = z.object({
  requestId: z.string().min(1),
  notes: z.string().optional(),
});

const RejectVerificationSchema = z.object({
  requestId: z.string().min(1),
  reason: z.string().min(1).max(500),
});

const RequestDocumentsSchema = z.object({
  requestId: z.string().min(1),
  documentTypes: z.array(z.enum(['business_license', 'owner_id', 'tax_certificate', 'address_proof'])).min(1),
  reason: z.string().min(1).max(500),
});

const SuspendVerificationSchema = z.object({
  requestId: z.string().min(1),
  reason: z.string().min(1).max(500),
});

// ============================================================================
// ADMIN REVIEW ROUTER
// ============================================================================

export const adminReviewRouter = router({
  /**
   * Get verification review queue
   * Admin-only access
   * Returns paginated list of pending verification requests
   */
  getQueue: protectedProcedure
    .input(ReviewQueueFiltersSchema)
    .query(async ({ ctx, input }) => {
      // Validate admin permission
      if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
        throw new Error('Unauthorized: Admin access required');
      }

      const queue = await adminReviewRepo.getVerificationQueue({
        statuses: input.statuses as any,
        limit: input.limit,
        offset: input.offset,
        sortBy: input.sortBy,
        sortOrder: input.sortOrder,
      });

      const count = await adminReviewRepo.getVerificationQueueCount(input.statuses as any);

      return {
        items: queue,
        total: count,
        limit: input.limit,
        offset: input.offset,
      };
    }),

  /**
   * Get verification request details for review
   * Admin-only access
   * Returns business info, documents, history, and audit logs
   */
  getDetails: protectedProcedure
    .input(z.object({ requestId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      // Validate admin permission
      if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
        throw new Error('Unauthorized: Admin access required');
      }

      const details = await adminReviewRepo.getVerificationDetails(input.requestId);

      if (!details) {
        throw new Error('Verification request not found');
      }

      return details;
    }),

  /**
   * Approve verification request
   * Admin-only access
   * Updates business profile and creates review record
   */
  approve: protectedProcedure
    .input(ApproveVerificationSchema)
    .mutation(async ({ ctx, input }) => {
      // Validate admin permission
      if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
        throw new Error('Unauthorized: Admin access required');
      }

      const result = await adminReviewRepo.approveVerification(input.requestId, ctx.user?.id || '', input.notes);

      if (!result.success) {
        throw new Error(result.error || 'Failed to approve verification');
      }

      return { success: true, message: 'Verification approved' };
    }),

  /**
   * Reject verification request
   * Admin-only access
   * Creates review record with rejection reason
   */
  reject: protectedProcedure
    .input(RejectVerificationSchema)
    .mutation(async ({ ctx, input }) => {
      // Validate admin permission
      if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
        throw new Error('Unauthorized: Admin access required');
      }

      const result = await adminReviewRepo.rejectVerification(input.requestId, ctx.user?.id || '', input.reason);

      if (!result.success) {
        throw new Error(result.error || 'Failed to reject verification');
      }

      return { success: true, message: 'Verification rejected' };
    }),

  /**
   * Request additional documents
   * Admin-only access
   * Updates verification status to pending_review
   */
  requestDocuments: protectedProcedure
    .input(RequestDocumentsSchema)
    .mutation(async ({ ctx, input }) => {
      // Validate admin permission
      if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
        throw new Error('Unauthorized: Admin access required');
      }

      const result = await adminReviewRepo.requestAdditionalDocuments(
        input.requestId,
        ctx.user?.id || '',
        input.documentTypes,
        input.reason,
      );

      if (!result.success) {
        throw new Error(result.error || 'Failed to request documents');
      }

      return { success: true, message: 'Additional documents requested' };
    }),

  /**
   * Suspend verification request
   * Admin-only access
   * Temporarily blocks verification process
   */
  suspend: protectedProcedure
    .input(SuspendVerificationSchema)
    .mutation(async ({ ctx, input }) => {
      // Validate admin permission
      if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
        throw new Error('Unauthorized: Admin access required');
      }

      const result = await adminReviewRepo.suspendVerification(input.requestId, ctx.user?.id || '', input.reason);

      if (!result.success) {
        throw new Error(result.error || 'Failed to suspend verification');
      }

      return { success: true, message: 'Verification suspended' };
    }),

  /**
   * Get review statistics
   * Admin-only access
   * Returns dashboard statistics and metrics
   */
  getStats: protectedProcedure.query(async ({ ctx }) => {
    // Validate admin permission
    if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
      throw new Error('Unauthorized: Admin access required');
    }

    const stats = await adminReviewRepo.getReviewStats();
    return stats;
  }),

  /**
   * Get reviewer statistics
   * Admin-only access
   * Returns reviewer performance metrics
   */
  getReviewerStats: protectedProcedure.query(async ({ ctx }) => {
    // Validate admin permission
    if (!adminReviewRepo.validateAdminPermission(ctx.user?.role || undefined)) {
      throw new Error('Unauthorized: Admin access required');
    }

    const stats = await adminReviewRepo.getReviewerStats(ctx.user?.id || '');
    return stats;
  }),
});

// ============================================================================
// TYPE EXPORTS FOR FRONTEND
// ============================================================================

export type AdminReviewRouter = typeof adminReviewRouter;
