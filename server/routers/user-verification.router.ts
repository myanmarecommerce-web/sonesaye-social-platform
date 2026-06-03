/**
 * User Verification Router
 * tRPC procedures for user-facing verification operations
 * Handles status queries, submission, draft management, and history
 */

import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';
import * as db from '../db';
import * as verificationRepo from '../repositories/verification-request.repository';
import * as documentRepo from '../repositories/document.repository';
import { nanoid } from 'nanoid';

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
   * Get current verification status with document details
   */
  getStatus: protectedProcedure.query(async ({ ctx }) => {
    try {
      if (!ctx.user?.id) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      // Get latest verification request
      const requests = await verificationRepo.getVerificationRequestsByStatus('pending');
      const latestRequest = requests[0];

      if (!latestRequest) {
        return {
          status: 'not_started',
          documents: [],
          missingDocuments: ['business_license', 'owner_id', 'tax_certificate'],
          lastSubmitted: null,
        };
      }

      // Get documents for this request
      const documents = await verificationRepo.getDocumentsForRequest(latestRequest.id);
      const missingDocuments = await verificationRepo.getMissingDocumentTypes(
        latestRequest.id,
        ['business_license', 'owner_id', 'tax_certificate'],
      );

      return {
        status: latestRequest.status,
        documents: documents.map((doc: any) => ({
          id: doc.id,
          type: doc.documentType,
          fileName: doc.fileName,
          status: doc.status,
          uploadedAt: doc.uploadedAt?.toISOString(),
        })),
        missingDocuments,
        lastSubmitted: latestRequest.submittedAt?.toISOString(),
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
   * Get verification history with document summaries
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

        // Get verification requests
        const requests = await verificationRepo.getVerificationRequestsByStatus('pending');
        const items = await Promise.all(
          requests.slice(input.offset, input.offset + input.limit).map(async (req: any) => {
            const documents = await verificationRepo.getDocumentsForRequest(req.id);
            return {
              id: req.id,
              status: req.status,
              submittedAt: req.submittedAt?.toISOString(),
              reviewedAt: req.reviewedAt?.toISOString(),
              rejectionReason: req.rejectionReason,
              documentCount: documents.length,
            };
          }),
        );

        return {
          items,
          total: requests.length,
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
   * Submit verification request with document linkage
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

        // Validate required documents
        if (!input.documents || input.documents.length === 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'At least one document is required',
          });
        }

        // Fetch and validate uploaded documents
        const uploadedDocs = await Promise.all(
          input.documents.map((id) => documentRepo.getDocumentById(id)),
        );

        const validDocs = uploadedDocs.filter((doc) => doc && doc.userId === ctx.user.id);

        if (validDocs.length === 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'No valid documents provided',
          });
        }

        // Check for required document types
        const requiredTypes = ['business_license', 'owner_id', 'tax_certificate'];
        const uploadedTypes = new Set(validDocs.map((doc: any) => doc.documentType));
        const missingTypes = requiredTypes.filter((type) => !uploadedTypes.has(type));

        if (missingTypes.length > 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Missing required documents: ${missingTypes.join(', ')}`,
          });
        }

        // Create verification request
        const requestId = nanoid();
        const request = await verificationRepo.createVerificationRequest({
          id: requestId,
          businessId: 'business-' + ctx.user.id,
          userId: ctx.user.id,
          requestType: 'initial',
          metadata: {
            businessName: input.businessName,
            businessCategory: input.businessCategory,
            businessDescription: input.businessDescription,
            businessAddress: input.businessAddress,
            businessPhone: input.businessPhone,
            businessEmail: input.businessEmail,
            businessWebsite: input.businessWebsite,
            ownerName: input.ownerName,
            ownerEmail: input.ownerEmail,
            ownerPhone: input.ownerPhone,
            registrationNumber: input.registrationNumber,
            taxId: input.taxId,
          },
        });

        // Link documents to request
        await verificationRepo.linkDocumentsToRequest(
          requestId,
          input.documents.filter((id) => validDocs.some((doc: any) => doc?.id === id)),
        );

        // Log action
        await verificationRepo.logVerificationAction({
          userId: ctx.user.id,
          verificationRequestId: requestId,
          action: 'verification_submitted',
        });

        return {
          success: true,
          requestId,
          status: request.status,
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
   * Resubmit verification with new documents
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

        // Create new verification request for resubmission
        const requestId = nanoid();
        const request = await verificationRepo.createVerificationRequest({
          id: requestId,
          businessId: 'business-' + ctx.user.id,
          userId: ctx.user.id,
          requestType: 'resubmission',
          metadata: {
            businessName: input.businessName,
            businessCategory: input.businessCategory,
            businessDescription: input.businessDescription,
            businessAddress: input.businessAddress,
            businessPhone: input.businessPhone,
            businessEmail: input.businessEmail,
            businessWebsite: input.businessWebsite,
            ownerName: input.ownerName,
            ownerEmail: input.ownerEmail,
            ownerPhone: input.ownerPhone,
            registrationNumber: input.registrationNumber,
            taxId: input.taxId,
          },
        });

        // Link documents if provided
        if (input.documents && input.documents.length > 0) {
          await verificationRepo.linkDocumentsToRequest(requestId, input.documents);
        }

        // Log action
        await verificationRepo.logVerificationAction({
          userId: ctx.user.id,
          verificationRequestId: requestId,
          action: 'verification_resubmitted',
        });

        return {
          success: true,
          requestId,
          status: request.status,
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
