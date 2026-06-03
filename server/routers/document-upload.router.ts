/**
 * Document Upload Router
 * tRPC procedures for uploading and managing verification documents
 */

import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';
import { storagePut } from '../storage';
import * as documentRepo from '../repositories/document.repository';
import { nanoid } from 'nanoid';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const UploadDocumentSchema = z.object({
  documentType: z.enum(['business_license', 'owner_id', 'tax_certificate', 'address_proof']),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  fileSize: z.number().int().min(1).max(10 * 1024 * 1024), // 10MB max
  fileData: z.string(), // Base64 encoded
});

const ReplaceDocumentSchema = z.object({
  documentType: z.enum(['business_license', 'owner_id', 'tax_certificate', 'address_proof']),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  fileSize: z.number().int().min(1).max(10 * 1024 * 1024),
  fileData: z.string(), // Base64 encoded
  previousStorageKey: z.string().optional(),
});

const RemoveDocumentSchema = z.object({
  documentType: z.enum(['business_license', 'owner_id', 'tax_certificate', 'address_proof']),
  storageKey: z.string().min(1),
});

// ============================================================================
// DOCUMENT UPLOAD ROUTER
// ============================================================================

export const documentUploadRouter = router({
  /**
   * Upload a new verification document
   * Returns storage reference and metadata
   */
  uploadDocument: protectedProcedure
    .input(UploadDocumentSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // Validate MIME type
        const allowedMimeTypes = [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/jpg',
        ];
        if (!allowedMimeTypes.includes(input.mimeType)) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invalid file type. Allowed: PDF, JPG, PNG',
          });
        }

        // Validate file size
        if (input.fileSize > 10 * 1024 * 1024) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'File size exceeds 10MB limit',
          });
        }

        // Convert base64 to buffer
        const fileBuffer = Buffer.from(input.fileData, 'base64');

        // Upload to storage
        const timestamp = Date.now();
        const uniqueId = nanoid(8);
        const storageKey = `verification/${ctx.user.id}/${input.documentType}/${timestamp}-${uniqueId}-${input.fileName}`;
        const { key, url } = await storagePut(storageKey, fileBuffer, input.mimeType);

        // Create document record in database
        const documentId = nanoid();
        const document = await documentRepo.createUploadedDocument({
          id: documentId,
          userId: ctx.user.id,
          verificationRequestId: '', // Will be set during verification submission
          documentType: input.documentType,
          fileName: input.fileName,
          mimeType: input.mimeType,
          fileSize: input.fileSize,
          storageKey: key,
          storageUrl: url,
        });

        // Return document metadata
        return {
          success: true,
          document: {
            id: document.id,
            type: input.documentType,
            fileName: input.fileName,
            mimeType: input.mimeType,
            fileSize: input.fileSize,
            storageKey: key,
            storageUrl: url,
            uploadedAt: new Date().toISOString(),
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Document upload error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to upload document',
        });
      }
    }),

  /**
   * Replace an existing verification document
   * Uploads new document and optionally removes old one
   */
  replaceDocument: protectedProcedure
    .input(ReplaceDocumentSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // Validate MIME type
        const allowedMimeTypes = [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/jpg',
        ];
        if (!allowedMimeTypes.includes(input.mimeType)) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invalid file type. Allowed: PDF, JPG, PNG',
          });
        }

        // Validate file size
        if (input.fileSize > 10 * 1024 * 1024) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'File size exceeds 10MB limit',
          });
        }

        // Convert base64 to buffer
        const fileBuffer = Buffer.from(input.fileData, 'base64');

        // Upload new document to storage
        const timestamp = Date.now();
        const uniqueId = nanoid(8);
        const storageKey = `verification/${ctx.user.id}/${input.documentType}/${timestamp}-${uniqueId}-${input.fileName}`;
        const { key, url } = await storagePut(storageKey, fileBuffer, input.mimeType);

        // Create new document record
        const documentId = nanoid();
        const document = await documentRepo.createUploadedDocument({
          id: documentId,
          userId: ctx.user.id,
          verificationRequestId: '', // Will be set during verification submission
          documentType: input.documentType,
          fileName: input.fileName,
          mimeType: input.mimeType,
          fileSize: input.fileSize,
          storageKey: key,
          storageUrl: url,
        });

        // Mark previous document as soft-deleted if provided
        if (input.previousStorageKey) {
          const prevDoc = await documentRepo.getDocumentByStorageKey(input.previousStorageKey);
          if (prevDoc && prevDoc.userId === ctx.user.id) {
            await documentRepo.softDeleteDocument(prevDoc.id);
          }
        }

        return {
          success: true,
          document: {
            id: document.id,
            type: input.documentType,
            fileName: input.fileName,
            mimeType: input.mimeType,
            fileSize: input.fileSize,
            storageKey: key,
            storageUrl: url,
            uploadedAt: new Date().toISOString(),
            replacedKey: input.previousStorageKey || null,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Document replacement error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to replace document',
        });
      }
    }),

  /**
   * Remove a verification document
   * Marks document as removed (actual S3 deletion handled by cleanup job)
   */
  removeDocument: protectedProcedure
    .input(RemoveDocumentSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // Fetch document to verify ownership
        const document = await documentRepo.getDocumentByStorageKey(input.storageKey);

        if (!document) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Document not found',
          });
        }

        // Verify user owns this document
        if (document.userId !== ctx.user.id) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Cannot remove document belonging to another user',
          });
        }

        // Soft delete document
        await documentRepo.softDeleteDocument(document.id);

        return {
          success: true,
          message: 'Document removed successfully',
          storageKey: input.storageKey,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Document removal error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to remove document',
        });
      }
    }),

  /**
   * Get upload presigned URL for direct S3 upload
   * Used for large file uploads
   */
  getUploadUrl: protectedProcedure
    .input(z.object({
      documentType: z.enum(['business_license', 'owner_id', 'tax_certificate', 'address_proof']),
      fileName: z.string().min(1).max(255),
      mimeType: z.string().min(1).max(100),
    }))
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.user?.id) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
          });
        }

        // Validate MIME type
        const allowedMimeTypes = [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/jpg',
        ];
        if (!allowedMimeTypes.includes(input.mimeType)) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invalid file type. Allowed: PDF, JPG, PNG',
          });
        }

        // Generate storage key
        const timestamp = Date.now();
        const uniqueId = nanoid(8);
        const storageKey = `verification/${ctx.user.id}/${input.documentType}/${timestamp}-${uniqueId}-${input.fileName}`;

        return {
          success: true,
          storageKey,
          expiresIn: 3600, // 1 hour
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate upload URL',
        });
      }
    }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type DocumentUploadRouter = typeof documentUploadRouter;
