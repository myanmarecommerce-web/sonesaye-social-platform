/**
 * Document Repository
 * Handles all database operations for uploaded documents
 */

import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db';
import { uploadedDocuments } from '../../drizzle/schema-verification-documents';
import { verificationRequests } from '../../drizzle/schema-business';

// ============================================================================
// DOCUMENT CREATION
// ============================================================================

export async function createUploadedDocument(data: {
  id: string;
  userId: string;
  verificationRequestId: string;
  documentType: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageKey: string;
  storageUrl: string;
  documentHash?: string;
}) {
  try {
    const result = await db
      .insert(uploadedDocuments)
      .values({
        id: data.id,
        userId: data.userId,
        verificationRequestId: data.verificationRequestId,
        documentType: data.documentType as any,
        fileName: data.fileName,
        mimeType: data.mimeType,
        fileSize: data.fileSize,
        storageKey: data.storageKey,
        storageUrl: data.storageUrl,
        documentHash: data.documentHash,
        status: 'uploaded' as any,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error creating uploaded document:', error);
    throw error;
  }
}

// ============================================================================
// DOCUMENT RETRIEVAL
// ============================================================================

export async function getDocumentsByVerificationRequest(verificationRequestId: string) {
  try {
    const documents = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.verificationRequestId, verificationRequestId))
      .orderBy(desc(uploadedDocuments.uploadedAt));

    return documents;
  } catch (error) {
    console.error('Error fetching documents by verification request:', error);
    throw error;
  }
}

export async function getDocumentsByUser(userId: string) {
  try {
    const documents = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.userId, userId))
      .orderBy(desc(uploadedDocuments.uploadedAt));

    return documents;
  } catch (error) {
    console.error('Error fetching documents by user:', error);
    throw error;
  }
}

export async function getDocumentByStorageKey(storageKey: string) {
  try {
    const result = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.storageKey, storageKey))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    console.error('Error fetching document by storage key:', error);
    throw error;
  }
}

export async function getDocumentById(documentId: string) {
  try {
    const result = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.id, documentId))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    console.error('Error fetching document by ID:', error);
    throw error;
  }
}

export async function getDocumentsByType(
  verificationRequestId: string,
  documentType: string,
) {
  try {
    const documents = await db
      .select()
      .from(uploadedDocuments)
      .where(
        and(
          eq(uploadedDocuments.verificationRequestId, verificationRequestId),
          eq(uploadedDocuments.documentType, documentType as any),
        ),
      )
      .orderBy(desc(uploadedDocuments.uploadedAt));

    return documents;
  } catch (error) {
    console.error('Error fetching documents by type:', error);
    throw error;
  }
}

// ============================================================================
// DOCUMENT UPDATES
// ============================================================================

export async function updateDocumentStatus(
  documentId: string,
  status: string,
  notes?: string,
) {
  try {
    const result = await db
      .update(uploadedDocuments)
      .set({
        status: status as any,
        verificationNotes: notes,
        updatedAt: new Date(),
      })
      .where(eq(uploadedDocuments.id, documentId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error updating document status:', error);
    throw error;
  }
}

export async function updateDocumentVerification(
  documentId: string,
  isVerified: boolean,
  notes?: string,
) {
  try {
    const result = await db
      .update(uploadedDocuments)
      .set({
        status: isVerified ? ('verified' as any) : ('rejected' as any),
        verificationNotes: notes,
        verifiedAt: isVerified ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(uploadedDocuments.id, documentId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error updating document verification:', error);
    throw error;
  }
}

export async function updateDocumentRejection(
  documentId: string,
  rejectionReason: string,
) {
  try {
    const result = await db
      .update(uploadedDocuments)
      .set({
        status: 'rejected' as any,
        rejectionReason,
        updatedAt: new Date(),
      })
      .where(eq(uploadedDocuments.id, documentId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error updating document rejection:', error);
    throw error;
  }
}

// ============================================================================
// DOCUMENT DELETION
// ============================================================================

export async function softDeleteDocument(documentId: string) {
  try {
    const result = await db
      .update(uploadedDocuments)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(uploadedDocuments.id, documentId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error soft deleting document:', error);
    throw error;
  }
}

export async function hardDeleteDocument(documentId: string) {
  try {
    const result = await db
      .delete(uploadedDocuments)
      .where(eq(uploadedDocuments.id, documentId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error hard deleting document:', error);
    throw error;
  }
}

// ============================================================================
// DOCUMENT VALIDATION
// ============================================================================

export async function validateUserOwnsDocument(userId: string, documentId: string) {
  try {
    const document = await db
      .select()
      .from(uploadedDocuments)
      .where(
        and(
          eq(uploadedDocuments.id, documentId),
          eq(uploadedDocuments.userId, userId),
        ),
      )
      .limit(1);

    return document.length > 0;
  } catch (error) {
    console.error('Error validating document ownership:', error);
    throw error;
  }
}

export async function validateStorageKeyUnique(storageKey: string) {
  try {
    const document = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.storageKey, storageKey))
      .limit(1);

    return document.length === 0;
  } catch (error) {
    console.error('Error validating storage key uniqueness:', error);
    throw error;
  }
}

// ============================================================================
// DOCUMENT STATISTICS
// ============================================================================

export async function getDocumentCountByVerificationRequest(
  verificationRequestId: string,
) {
  try {
    const result = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.verificationRequestId, verificationRequestId));

    return result.length;
  } catch (error) {
    console.error('Error counting documents:', error);
    throw error;
  }
}

export async function getDocumentCountByType(
  verificationRequestId: string,
  documentType: string,
) {
  try {
    const result = await db
      .select()
      .from(uploadedDocuments)
      .where(
        and(
          eq(uploadedDocuments.verificationRequestId, verificationRequestId),
          eq(uploadedDocuments.documentType, documentType as any),
        ),
      );

    return result.length;
  } catch (error) {
    console.error('Error counting documents by type:', error);
    throw error;
  }
}

export async function getDocumentCountByStatus(
  verificationRequestId: string,
  status: string,
) {
  try {
    const result = await db
      .select()
      .from(uploadedDocuments)
      .where(
        and(
          eq(uploadedDocuments.verificationRequestId, verificationRequestId),
          eq(uploadedDocuments.status, status as any),
        ),
      );

    return result.length;
  } catch (error) {
    console.error('Error counting documents by status:', error);
    throw error;
  }
}
