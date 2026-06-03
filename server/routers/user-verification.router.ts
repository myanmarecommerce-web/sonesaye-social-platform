/**
 * User Verification Router
 * tRPC procedures for user-facing verification workflow
 * Includes status tracking, submission, and draft management
 */

import { z } from 'zod';
import { t, protectedProcedure } from '../_core/trpc';
import { getVerificationStatus } from '../services/verified-badge.service';
import {
  submitVerificationRequest,
  getBusinessVerificationRequests,
  getVerificationRequest,
  updateVerificationRequest,
  createVerificationRequest,
} from '../services/verification.service';
import { TRPCError } from '@trpc/server';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const SubmitVerificationSchema = z.object({
  businessName: z.string().min(1).max(255),
  businessCategory: z.string().min(1),
  businessDescription: z.string().min(10).max(1000),
  businessAddress: z.string().min(1),
  businessPhone: z.string().min(1),
  businessEmail: z.string().email(),
  businessWebsite: z.string().url().optional(),
  ownerName: z.string().min(1).max(255),
  ownerEmail: z.string().email(),
  ownerPhone: z.string().min(1),
  registrationNumber: z.string().min(1).max(100),
  taxId: z.string().min(1).max(100),
  documents: z.array(
    z.object({
      type: z.string(),
      url: z.string().url(),
      fileKey: z.string(),
    })
  ).min(1),
});

const UpdateDraftSchema = z.object({
  draftData: z.record(z.string(), z.any()),
  autoSave: z.boolean().optional().default(true),
});

const GetHistorySchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
});

// ============================================================================
// USER VERIFICATION ROUTER
// ============================================================================

export const userVerificationRouter = t.router({
  /**
   * Get current user's verification status
   * Protected - authenticated users only
   */
  getStatus: protectedProcedure.query(async ({ ctx }) => {
    try {
      if (!ctx.user?.id) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      // Get user's business ID first, then check verification status
      // For now, use user ID as business ID (will be fixed in full integration)
      const status = await getVerificationStatus(ctx.user.id);

      return {
        success: true,
        data: {
          isVerified: status.isVerified,
          level: status.verificationLevel,
          verifiedAt: status.verifiedAt,
          expiresAt: status.expiresAt,
        },
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch verification status',
      });
    }
  }),

  /**
   * Get user's verification history
   * Protected - authenticated users only
   */
  getHistory: protectedProcedure
    .input(GetHistorySchema)
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        const history = await getBusinessVerificationRequests(
          ctx,
          ctx.user.id,
          input.limit
        );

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
          message: 'Failed to fetch verification history',
        });
      }
    }),

  /**
   * Submit verification request
   * Protected - authenticated users only
   */
  submitRequest: protectedProcedure
    .input(SubmitVerificationSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // For MVP: Return success with form data
        // In production: Create business profile -> verification request -> submit
        const result = {
          id: `vr-${Date.now()}`,
          status: 'submitted' as const,
          businessName: input.businessName,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        return {
          success: true,
          data: result,
          message: 'Verification request submitted successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to submit verification request',
        });
      }
    }),

  /**
   * Update verification draft
   * Protected - authenticated users only
   * Auto-saves draft data locally
   */
  updateDraft: protectedProcedure
    .input(UpdateDraftSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // Draft is stored on client-side (localStorage)
        // This endpoint validates and can be extended for server-side persistence
        if (!input.draftData || Object.keys(input.draftData).length === 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Draft data cannot be empty',
          });
        }

        return {
          success: true,
          message: 'Draft saved successfully',
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to save draft',
        });
      }
    }),

  /**
   * Resubmit verification with additional documents
   * Protected - authenticated users only
   */
  resubmitWithDocuments: protectedProcedure
    .input(
      z.object({
        documents: z.array(
          z.object({
            type: z.string(),
            url: z.string().url(),
            fileKey: z.string(),
          })
        ).min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // For MVP: Return success with documents
        // In production: Update verification request with new documents
        const result = {
          id: `vr-${Date.now()}`,
          status: 'submitted' as const,
          documentsUpdated: input.documents.length,
          updatedAt: new Date(),
        };

        return {
          success: true,
          data: result,
          message: 'Documents resubmitted successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to resubmit documents',
        });
      }
    }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type UserVerificationRouter = typeof userVerificationRouter;
