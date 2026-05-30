/**
 * Admin Review Router
 * tRPC procedures for business verification review workflow
 * Includes RBAC protection, input validation, and audit logging
 */

import { z } from 'zod';
import { t, adminProcedure } from '../_core/trpc';
import {
  getReviewQueue,
  getVerificationDetail,
  approveVerification,
  rejectVerification,
  requestAdditionalDocuments,
  suspendVerification,
  getReviewHistory,
  getVerificationStats,
} from '../services/admin-review.service';
import { TRPCError } from '@trpc/server';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const ReviewQueueFiltersSchema = z.object({
  status: z.enum(['submitted', 'pending_review']).optional(),
  businessCategory: z.string().optional(),
  sortBy: z.enum(['newest', 'oldest', 'urgent']).optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

const ApproveVerificationSchema = z.object({
  verificationRequestId: z.string().min(1),
  notes: z.string().min(1).max(1000),
});

const RejectVerificationSchema = z.object({
  verificationRequestId: z.string().min(1),
  rejectionReason: z.string().min(1).max(500),
  notes: z.string().min(1).max(1000),
});

const RequestDocumentsSchema = z.object({
  verificationRequestId: z.string().min(1),
  requestedDocuments: z.array(z.string()).min(1),
  notes: z.string().min(1).max(1000),
});

const SuspendVerificationSchema = z.object({
  verificationRequestId: z.string().min(1),
  suspensionReason: z.string().min(1).max(500),
  notes: z.string().min(1).max(1000),
});

// ============================================================================
// ADMIN REVIEW ROUTER
// ============================================================================

export const adminReviewRouter = t.router({
  /**
   * Get verification review queue
   * Admin-only access
   * Returns paginated list of pending verification requests
   */
  getReviewQueue: adminProcedure
    .input(ReviewQueueFiltersSchema)
    .query(async ({ ctx, input }) => {
      try {
        const queue = await getReviewQueue(ctx, input.limit, input.offset, {
          status: input.status,
          businessCategory: input.businessCategory,
          sortBy: input.sortBy,
        });

        return {
          success: true,
          data: queue,
          count: queue.length,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch review queue',
        });
      }
    }),

  /**
   * Get verification request details for review
   * Admin-only access
   * Returns business info, documents, history, and audit logs
   */
  getVerificationDetails: adminProcedure
    .input(z.object({ verificationRequestId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      try {
        const detail = await getVerificationDetail(ctx, input.verificationRequestId);

        return {
          success: true,
          data: detail,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch verification details',
        });
      }
    }),

  /**
   * Approve verification request
   * Admin-only access
   * Updates business profile and creates review record
   */
  approveVerification: adminProcedure
    .input(ApproveVerificationSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const review = await approveVerification(ctx, input.verificationRequestId, input.notes);

        return {
          success: true,
          message: 'Verification approved successfully',
          data: review,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to approve verification',
        });
      }
    }),

  /**
   * Reject verification request
   * Admin-only access
   * Creates review record with rejection reason
   */
  rejectVerification: adminProcedure
    .input(RejectVerificationSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const review = await rejectVerification(
          ctx,
          input.verificationRequestId,
          input.rejectionReason,
          input.notes,
        );

        return {
          success: true,
          message: 'Verification rejected successfully',
          data: review,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to reject verification',
        });
      }
    }),

  /**
   * Request additional documents
   * Admin-only access
   * Updates verification status to pending_review
   */
  requestAdditionalDocuments: adminProcedure
    .input(RequestDocumentsSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const review = await requestAdditionalDocuments(
          ctx,
          input.verificationRequestId,
          input.requestedDocuments,
          input.notes,
        );

        return {
          success: true,
          message: 'Additional documents requested successfully',
          data: review,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to request documents',
        });
      }
    }),

  /**
   * Suspend verification request
   * Admin-only access
   * Temporarily blocks verification process
   */
  suspendVerification: adminProcedure
    .input(SuspendVerificationSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const review = await suspendVerification(
          ctx,
          input.verificationRequestId,
          input.suspensionReason,
          input.notes,
        );

        return {
          success: true,
          message: 'Verification suspended successfully',
          data: review,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to suspend verification',
        });
      }
    }),

  /**
   * Get review history for verification request
   * Admin-only access
   * Returns all review records and decisions
   */
  getReviewHistory: adminProcedure
    .input(z.object({ verificationRequestId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      try {
        const history = await getReviewHistory(ctx, input.verificationRequestId);

        return {
          success: true,
          data: history,
          count: history.length,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch review history',
        });
      }
    }),

  /**
   * Get verification statistics
   * Admin-only access
   * Returns dashboard statistics and metrics
   */
  getVerificationStats: adminProcedure.query(async ({ ctx }) => {
    try {
      const stats = await getVerificationStats(ctx);

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch verification statistics',
      });
    }
  }),
});

// ============================================================================
// TYPE EXPORTS FOR FRONTEND
// ============================================================================

export type AdminReviewRouter = typeof adminReviewRouter;

// Export input types for frontend validation
export const AdminReviewInputs = {
  ReviewQueueFilters: ReviewQueueFiltersSchema,
  ApproveVerification: ApproveVerificationSchema,
  RejectVerification: RejectVerificationSchema,
  RequestDocuments: RequestDocumentsSchema,
  SuspendVerification: SuspendVerificationSchema,
};
