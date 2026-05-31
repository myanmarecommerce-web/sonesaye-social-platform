/**
 * KYC Document Management Service
 * Handles secure document upload, validation, and storage
 * Integrates with verification workflow
 */

import { db } from '../db';
import { verificationDocuments, verificationRequests } from '../../drizzle/schema-business';
import { storagePut, storageGet } from '../storage';
import { logAuditEvent } from '../rbac/audit';
import { Context } from '../_core/context';
import { TRPCError } from '@trpc/server';
import crypto from 'crypto';

// ============================================================================
// DOCUMENT TYPES
// ============================================================================

export type DocumentType =
  | 'business_registration'
  | 'tax_id'
  | 'business_license'
  | 'bank_statement'
  | 'utility_bill'
  | 'government_id'
  | 'incorporation_certificate'
  | 'other';

export interface KYCDocument {
  id: string;
  verificationRequestId: string;
  businessId: string;
  documentType: DocumentType;
  documentName: string;
  documentUrl: string;
  documentHash: string;
  isVerified: boolean;
  verificationNotes: string | null;
  expiresAt: Date | null;
  metadata: Record<string, any> | null;
  uploadedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// DOCUMENT VALIDATION RULES
// ============================================================================

const DOCUMENT_VALIDATION_RULES: Record<DocumentType, { maxSize: number; allowedMimeTypes: string[] }> = {
  business_registration: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  },
  tax_id: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  },
  business_license: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  },
  bank_statement: {
    maxSize: 15 * 1024 * 1024, // 15MB
    allowedMimeTypes: ['application/pdf'],
  },
  utility_bill: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  },
  government_id: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedMimeTypes: ['image/jpeg', 'image/png'],
  },
  incorporation_certificate: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  },
  other: {
    maxSize: 20 * 1024 * 1024, // 20MB
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
};

// ============================================================================
// DOCUMENT UPLOAD
// ============================================================================

/**
 * Upload a KYC document
 */
export async function uploadKYCDocument(
  ctx: Context,
  verificationRequestId: string,
  documentType: DocumentType,
  documentName: string,
  fileBuffer: Buffer,
  mimeType: string,
): Promise<KYCDocument> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Get verification request
  const verificationRequest = await database?.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Verify ownership
  const business = await database?.query.businessProfiles.findFirst({
    where: (bp) => bp.id === verificationRequest.businessId,
  });

  if (!business || business.userId !== ctx.user.id) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not own this business',
    });
  }

  // Validate document
  validateDocument(documentType, fileBuffer, mimeType);

  // Calculate document hash
  const documentHash = calculateDocumentHash(fileBuffer);

  // Check for duplicate documents
  const existingDocument = await database?.query.verificationDocuments.findFirst({
    where: (vd: any) => vd.documentHash === documentHash && vd.verificationRequestId === verificationRequestId,
  });

  if (existingDocument) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'This document has already been uploaded',
    });
  }

  // Upload to storage
  const storageKey = `kyc/${verificationRequest.businessId}/${documentType}/${Date.now()}_${documentName}`;
  const { url: documentUrl } = await storagePut(storageKey, fileBuffer, mimeType);

  // Create document record
  const documentId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const newDocument = await db.insert(verificationDocuments).values({
    id: documentId,
    verificationRequestId,
    businessId: verificationRequest.businessId,
    documentType,
    documentName,
    documentUrl,
    documentHash,
    isVerified: false,
    verificationNotes: null,
    expiresAt: null,
    metadata: null,
    uploadedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: verificationRequest.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_document',
    entityId: documentId,
    changes: {
      documentType,
      documentName,
      documentHash,
    },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return newDocument;
}

// ============================================================================
// DOCUMENT VALIDATION
// ============================================================================

/**
 * Validate document before upload
 */
function validateDocument(documentType: DocumentType, fileBuffer: Buffer, mimeType: string): void {
  const rules = DOCUMENT_VALIDATION_RULES[documentType];

  if (!rules) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Invalid document type: ${documentType}`,
    });
  }

  // Check file size
  if (fileBuffer.length > rules.maxSize) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `File size exceeds maximum of ${rules.maxSize / 1024 / 1024}MB`,
    });
  }

  // Check MIME type
  if (!rules.allowedMimeTypes.includes(mimeType)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Invalid file type. Allowed types: ${rules.allowedMimeTypes.join(', ')}`,
    });
  }
}

/**
 * Calculate SHA256 hash of document
 */
function calculateDocumentHash(fileBuffer: Buffer): string {
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
}

// ============================================================================
// DOCUMENT RETRIEVAL
// ============================================================================

/**
 * Get document by ID
 */
export async function getDocument(ctx: Context, documentId: string): Promise<KYCDocument> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const document = await database?.query.verificationDocuments.findFirst({
    where: (vd: any) => vd.id === documentId,
  });

  if (!document) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Document not found',
    });
  }

  // Verify access
  const business = await database?.query.businessProfiles.findFirst({
    where: (bp) => bp.id === document.businessId,
  });

  if (!business || (business.userId !== ctx.user.id && ctx.user.role !== 'admin' && ctx.user.role !== 'super_admin')) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not have access to this document',
    });
  }

  return document;
}

/**
 * Get documents for verification request
 */
export async function getVerificationDocuments(
  ctx: Context,
  verificationRequestId: string,
): Promise<KYCDocument[]> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const verificationRequest = await database?.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Verify access
  const business = await database?.query.businessProfiles.findFirst({
    where: (bp) => bp.id === verificationRequest.businessId,
  });

  if (!business || (business.userId !== ctx.user.id && ctx.user.role !== 'admin' && ctx.user.role !== 'super_admin')) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not have access to this verification request',
    });
  }

  return await database?.query.verificationDocuments.findMany({
    where: (vd: any) => vd.verificationRequestId === verificationRequestId,
  });
}

/**
 * Get document download URL
 */
export async function getDocumentDownloadUrl(
  ctx: Context,
  documentId: string,
  expiresIn: number = 3600, // 1 hour
): Promise<string> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const document = await getDocument(ctx, documentId);

  // Generate presigned URL
  const { url } = await storageGet(document.documentUrl, expiresIn);

  return url;
}

// ============================================================================
// DOCUMENT DELETION
// ============================================================================

/**
 * Delete a document
 */
export async function deleteDocument(ctx: Context, documentId: string): Promise<void> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const document = await database?.query.verificationDocuments.findFirst({
    where: (vd: any) => vd.id === documentId,
  });

  if (!document) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Document not found',
    });
  }

  // Verify ownership
  const business = await database?.query.businessProfiles.findFirst({
    where: (bp) => bp.id === document.businessId,
  });

  if (!business || business.userId !== ctx.user.id) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not own this business',
    });
  }

  // Can only delete documents in draft verification requests
  const verificationRequest = await database?.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === document.verificationRequestId,
  });

  if (verificationRequest && verificationRequest.status !== 'draft') {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'Cannot delete documents from submitted verification requests',
    });
  }

  // Delete from database
  await db.delete(verificationDocuments).where((vd) => vd.id === documentId);

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: document.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_document',
    entityId: documentId,
    changes: { action: 'delete' },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });
}

// ============================================================================
// DOCUMENT VERIFICATION (ADMIN)
// ============================================================================

/**
 * Mark document as verified (admin only)
 */
export async function verifyDocument(
  ctx: Context,
  documentId: string,
  verificationNotes: string,
): Promise<KYCDocument> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  if (ctx.user.role !== 'admin' && ctx.user.role !== 'super_admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can verify documents',
    });
  }

  const document = await database?.query.verificationDocuments.findFirst({
    where: (vd: any) => vd.id === documentId,
  });

  if (!document) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Document not found',
    });
  }

  const verifiedDocument = await db
    .update(verificationDocuments)
    .set({
      isVerified: true,
      verificationNotes,
      updatedAt: new Date(),
    })
    .where((vd) => vd.id === documentId);

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: document.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_document',
    entityId: documentId,
    changes: { isVerified: true, verificationNotes },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return verifiedDocument;
}

/**
 * Reject document (admin only)
 */
export async function rejectDocument(
  ctx: Context,
  documentId: string,
  rejectionReason: string,
): Promise<void> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  if (ctx.user.role !== 'admin' && ctx.user.role !== 'super_admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can reject documents',
    });
  }

  const document = await database?.query.verificationDocuments.findFirst({
    where: (vd: any) => vd.id === documentId,
  });

  if (!document) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Document not found',
    });
  }

  // Delete the document
  await db.delete(verificationDocuments).where((vd) => vd.id === documentId);

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: document.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_document',
    entityId: documentId,
    changes: { action: 'reject', reason: rejectionReason },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });
}

// ============================================================================
// DOCUMENT HELPERS
// ============================================================================

/**
 * Get required documents for verification type
 */
export function getRequiredDocuments(requestType: string): DocumentType[] {
  const requiredByType: Record<string, DocumentType[]> = {
    standard: ['business_registration', 'tax_id', 'business_license'],
    sole_proprietor: ['government_id', 'tax_id', 'business_license'],
    partnership: ['business_registration', 'tax_id', 'incorporation_certificate'],
    corporation: ['incorporation_certificate', 'tax_id', 'business_license'],
  };

  return requiredByType[requestType] || requiredByType.standard;
}

/**
 * Check if all required documents are uploaded
 */
export async function hasAllRequiredDocuments(
  verificationRequestId: string,
  requestType: string,
): Promise<boolean> {
  const requiredDocuments = getRequiredDocuments(requestType);
  const uploadedDocuments = await database?.query.verificationDocuments.findMany({
    where: (vd: any) => vd.verificationRequestId === verificationRequestId,
  });

  const uploadedTypes = uploadedDocuments.map((d) => d.documentType);

  return requiredDocuments.every((type) => uploadedTypes.includes(type));
}

/**
 * Check if all documents are verified
 */
export async function areAllDocumentsVerified(verificationRequestId: string): Promise<boolean> {
  const documents = await database?.query.verificationDocuments.findMany({
    where: (vd: any) => vd.verificationRequestId === verificationRequestId,
  });

  return documents.length > 0 && documents.every((d) => d.isVerified);
}
