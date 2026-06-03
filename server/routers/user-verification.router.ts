/**
 * User Verification Router
 * tRPC procedures for user-facing verification operations
 * Handles status queries, submission, draft management, and history
 */

import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';
import * as db from '../db';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const VerificationRequestSchema = z.object({
  businessName: z.string().min(2).max(255),
  businessCategory: z.string().min(1),
  businessDescription: z.string().min(10).max(1000),
  businessAddress: z.string().min(5).max(500),
  businessPhone: z.string().min(7),
  businessEmail: z.string().email(),
  businessWebsite: z.string().url().optional().or(z.literal('')),
  ownerName: z.string().min(2).max(255),
  ownerEmail: z.string().email(),
  ownerPhone: z.string().min(7),
  registrationNumber: z.string().min(1).max(100),
  taxId: z.string().min(1).max(100),
  documents: z.array(z.string()).optional(),
});

const VerificationDraftSchema = z.object({
  businessName: z.string().optional(),
  businessCategory: z.string().optional(),
  businessDescription: z.string().optional(),
  businessAddress: z.string().optional(),
  businessPhone: z.string().optional(),
  businessEmail: z.string().optional(),
  businessWebsite: z.string().optional(),
  ownerName: z.string().optional(),
  ownerEmail: z.string().optional(),
  ownerPhone: z.string().optional(),
  registrationNumber: z.string().optional(),
  taxId: z.string().optional(),
});

const ResubmitWithDocumentsSchema = z.object({
  businessName: z.string().min(2).max(255),
  businessCategory: z.string().min(1),
  businessDescription: z.string().min(10).max(1000),
  businessAddress: z.string().min(5).max(500),
  businessPhone: z.string().min(7),
  businessEmail: z.string().email(),
  businessWebsite: z.string().url().optional().or(z.literal('')),
  ownerName: z.string().min(2).max(255),
  ownerEmail: z.string().email(),
  ownerPhone: z.string().min(7),
  registrationNumber: z.string().min(1).max(100),
  taxId: z.string().min(1).max(100),
  documents: z.array(z.string()).optional(),
});

// ============================================================================
// USER VERIFICATION ROUTER
// ============================================================================

export const userVerificationRouter = router({
  /**
   * Get current verification status for authenticated user
   * Returns: status, submission dates, rejection reasons, additional documents needed
   */
  getStatus: protectedProcedure.query(async ({ ctx }) => {
    try {
      if (!ctx.user?.id) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      // For MVP: Return status from user object
      // In production: Query verification_requests table
      const user = await db.getUserById(ctx.user.id);
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      return {
        status: (user as any).verificationStatus || 'pending',
        submittedAt: (user as any).verificationSubmittedAt || null,
        approvedAt: (user as any).verificationApprovedAt || null,
        rejectionReason: (user as any).verificationRejectionReason || null,
        additionalDocumentsNeeded: (user as any).additionalDocumentsNeeded || [],
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch verification status',
      });
    }
  }),

  /**
   * Get verification request history for authenticated user
   * Returns: list of past verification submissions with status and dates
   */
  getHistory: protectedProcedure
    .input(z.object({
      limit: z.number().default(10),
      offset: z.number().default(0),
    }))
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // For MVP: Return empty array
        // In production: Query verification_requests table with pagination
        return {
          items: [],
          total: 0,
          limit: input.limit,
          offset: input.offset,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch verification history',
        });
      }
    }),

  /**
   * Submit a new verification request
   * Validates all required fields and creates verification request
   */
  submitRequest: protectedProcedure
    .input(VerificationRequestSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // For MVP: Log submission and return success
        // In production: 
        // 1. Create verification_requests record
        // 2. Upload documents to S3
        // 3. Emit verification.submitted event
        // 4. Send notification to user and admins
        console.log('Verification request submitted:', {
          userId: ctx.user.id,
          businessName: input.businessName,
          timestamp: new Date(),
        });

        return {
          success: true,
          requestId: `vr-${Date.now()}`,
          status: 'submitted',
          message: 'Verification request submitted successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to submit verification request',
        });
      }
    }),

  /**
   * Update verification request draft
   * Saves partial form data without submitting
   */
  updateDraft: protectedProcedure
    .input(VerificationDraftSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // For MVP: Save to localStorage on client-side only
        // In production:
        // 1. Query existing draft or create new
        // 2. Update with provided fields
        // 3. Save to verification_drafts table
        console.log('Verification draft updated:', {
          userId: ctx.user.id,
          fields: Object.keys(input).filter(k => input[k as keyof typeof input] !== undefined),
          timestamp: new Date(),
        });

        return {
          success: true,
          message: 'Draft saved successfully',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to save draft',
        });
      }
    }),

  /**
   * Resubmit verification request after rejection
   * Used when user needs to resubmit after rejection or additional documents request
   */
  resubmitWithDocuments: protectedProcedure
    .input(ResubmitWithDocumentsSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // For MVP: Log resubmission and return success
        // In production:
        // 1. Verify previous rejection exists
        // 2. Create new verification_requests record
        // 3. Upload new documents to S3
        // 4. Emit verification.resubmitted event
        // 5. Send notification to admins
        console.log('Verification request resubmitted:', {
          userId: ctx.user.id,
          businessName: input.businessName,
          timestamp: new Date(),
        });

        return {
          success: true,
          requestId: `vr-${Date.now()}`,
          status: 'submitted',
          message: 'Resubmission successful. Your request is now under review.',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to resubmit verification request',
        });
      }
    }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type UserVerificationRouter = typeof userVerificationRouter;
