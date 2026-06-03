/**
 * Verification Request Repository
 * Handles verification request operations with document linkage
 */

import { eq, and, desc, inArray } from 'drizzle-orm';
import { db } from '../db';
import { verificationRequests, businessProfiles } from '../../drizzle/schema-business';
import { uploadedDocuments } from '../../drizzle/schema-verification-documents';
import { users } from '../../drizzle/schema';

// ============================================================================
// VERIFICATION REQUEST CREATION & RETRIEVAL
// ============================================================================

export async function createVerificationRequest(data: {
  id: string;
  businessId: string;
  userId: string;
  requestType: string;
  metadata?: Record<string, any>;
}) {
  try {
    const result = await db
      .insert(verificationRequests)
      .values({
        id: data.id,
        businessId: data.businessId,
        status: 'pending' as any,
        requestType: data.requestType,
        submittedBy: data.userId,
        submittedAt: new Date(),
        metadata: data.metadata,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error creating verification request:', error);
    throw error;
  }
}

export async function getVerificationRequest(requestId: string) {
  try {
    const result = await db
      .select()
      .from(verificationRequests)
      .where(eq(verificationRequests.id, requestId))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    console.error('Error fetching verification request:', error);
    throw error;
  }
}

export async function getVerificationRequestByBusinessId(businessId: string) {
  try {
    const result = await db
      .select()
      .from(verificationRequests)
      .where(eq(verificationRequests.businessId, businessId))
      .orderBy(desc(verificationRequests.createdAt));

    return result;
  } catch (error) {
    console.error('Error fetching verification requests by business:', error);
    throw error;
  }
}

export async function getLatestVerificationRequest(businessId: string) {
  try {
    const result = await db
      .select()
      .from(verificationRequests)
      .where(eq(verificationRequests.businessId, businessId))
      .orderBy(desc(verificationRequests.createdAt))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    console.error('Error fetching latest verification request:', error);
    throw error;
  }
}

// ============================================================================
// VERIFICATION REQUEST WITH DOCUMENTS
// ============================================================================

export async function getVerificationRequestWithDocuments(requestId: string) {
  try {
    const request = await getVerificationRequest(requestId);
    if (!request) return null;

    const documents = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.verificationRequestId, requestId));

    return {
      ...request,
      documents,
    };
  } catch (error) {
    console.error('Error fetching verification request with documents:', error);
    throw error;
  }
}

export async function getVerificationRequestsByStatus(status: string) {
  try {
    const result = await db
      .select()
      .from(verificationRequests)
      .where(eq(verificationRequests.status, status as any))
      .orderBy(desc(verificationRequests.createdAt));

    return result;
  } catch (error) {
    console.error('Error fetching verification requests by status:', error);
    throw error;
  }
}

// ============================================================================
// DOCUMENT LINKAGE
// ============================================================================

export async function linkDocumentsToRequest(
  verificationRequestId: string,
  documentIds: string[],
) {
  try {
    if (documentIds.length === 0) {
      return [];
    }

    const result = await db
      .update(uploadedDocuments)
      .set({
        verificationRequestId,
        updatedAt: new Date(),
      })
      .where(inArray(uploadedDocuments.id, documentIds))
      .returning();

    return result;
  } catch (error) {
    console.error('Error linking documents to request:', error);
    throw error;
  }
}

export async function getDocumentsForRequest(verificationRequestId: string) {
  try {
    const documents = await db
      .select()
      .from(uploadedDocuments)
      .where(eq(uploadedDocuments.verificationRequestId, verificationRequestId))
      .orderBy(desc(uploadedDocuments.uploadedAt));

    return documents;
  } catch (error) {
    console.error('Error fetching documents for request:', error);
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

export async function getMissingDocumentTypes(
  verificationRequestId: string,
  requiredTypes: string[],
) {
  try {
    const uploadedDocs = await getDocumentsForRequest(verificationRequestId);
    const uploadedTypes = new Set(
      uploadedDocs
        .filter((doc: any) => doc.status === 'uploaded' || doc.status === 'verified')
        .map((doc: any) => doc.documentType),
    );

    const missing = requiredTypes.filter((type) => !uploadedTypes.has(type));
    return missing;
  } catch (error) {
    console.error('Error checking missing document types:', error);
    throw error;
  }
}

// ============================================================================
// VERIFICATION REQUEST STATUS UPDATES
// ============================================================================

export async function updateVerificationStatus(
  requestId: string,
  status: string,
  notes?: string,
) {
  try {
    const result = await db
      .update(verificationRequests)
      .set({
        status: status as any,
        reviewNotes: notes,
        updatedAt: new Date(),
      })
      .where(eq(verificationRequests.id, requestId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error updating verification status:', error);
    throw error;
  }
}

export async function approveVerification(
  requestId: string,
  reviewedBy: string,
  notes?: string,
) {
  try {
    const result = await db
      .update(verificationRequests)
      .set({
        status: 'approved' as any,
        reviewedAt: new Date(),
        reviewedBy,
        reviewNotes: notes,
        updatedAt: new Date(),
      })
      .where(eq(verificationRequests.id, requestId))
      .returning();

    // Mark all documents as verified
    if (result[0]) {
      await db
        .update(uploadedDocuments)
        .set({
          status: 'verified' as any,
          verifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(uploadedDocuments.verificationRequestId, requestId));
    }

    return result[0];
  } catch (error) {
    console.error('Error approving verification:', error);
    throw error;
  }
}

export async function rejectVerification(
  requestId: string,
  reviewedBy: string,
  rejectionReason: string,
) {
  try {
    const result = await db
      .update(verificationRequests)
      .set({
        status: 'rejected' as any,
        reviewedAt: new Date(),
        reviewedBy,
        rejectionReason,
        updatedAt: new Date(),
      })
      .where(eq(verificationRequests.id, requestId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error rejecting verification:', error);
    throw error;
  }
}

export async function requestAdditionalDocuments(
  requestId: string,
  requiredDocumentTypes: string[],
  reason: string,
) {
  try {
    const result = await db
      .update(verificationRequests)
      .set({
        status: 'resubmit_required' as any,
        reviewNotes: reason,
        metadata: {
          requiredDocumentTypes,
          requestedAt: new Date().toISOString(),
        },
        updatedAt: new Date(),
      })
      .where(eq(verificationRequests.id, requestId))
      .returning();

    return result[0];
  } catch (error) {
    console.error('Error requesting additional documents:', error);
    throw error;
  }
}

// ============================================================================
// VERIFICATION HISTORY & STATISTICS
// ============================================================================

export async function getVerificationHistory(businessId: string, limit: number = 10) {
  try {
    const requests = await db
      .select()
      .from(verificationRequests)
      .where(eq(verificationRequests.businessId, businessId))
      .orderBy(desc(verificationRequests.createdAt))
      .limit(limit);

    // Fetch documents for each request
    const history = await Promise.all(
      requests.map(async (req: any) => {
        const documents = await getDocumentsForRequest(req.id);
        return {
          ...req,
          documents,
        };
      }),
    );

    return history;
  } catch (error) {
    console.error('Error fetching verification history:', error);
    throw error;
  }
}

export async function getVerificationStats(businessId: string) {
  try {
    const requests = await getVerificationRequestByBusinessId(businessId);

    const stats = {
      total: requests.length,
      pending: requests.filter((r: any) => r.status === 'pending').length,
      underReview: requests.filter((r: any) => r.status === 'under_review').length,
      approved: requests.filter((r: any) => r.status === 'approved').length,
      rejected: requests.filter((r: any) => r.status === 'rejected').length,
      resubmitRequired: requests.filter((r: any) => r.status === 'resubmit_required').length,
      lastSubmitted: requests[0]?.submittedAt || null,
      lastReviewed: requests.find((r: any) => r.reviewedAt)?.reviewedAt || null,
    };

    return stats;
  } catch (error) {
    console.error('Error fetching verification stats:', error);
    throw error;
  }
}

// ============================================================================
// VALIDATION & SECURITY
// ============================================================================

export async function validateUserOwnsRequest(userId: string, requestId: string) {
  try {
    const request = await getVerificationRequest(requestId);
    if (!request) return false;

    // Check if user is the submitter or owner of the business
    const business = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.id, request.businessId))
      .limit(1);

    if (!business[0]) return false;

    return business[0].userId === userId || request.submittedBy === userId;
  } catch (error) {
    console.error('Error validating request ownership:', error);
    throw error;
  }
}

export async function validateBusinessOwnership(userId: string, businessId: string) {
  try {
    const business = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.id, businessId))
      .limit(1);

    return business.length > 0 && business[0].userId === userId;
  } catch (error) {
    console.error('Error validating business ownership:', error);
    throw error;
  }
}

// ============================================================================
// AUDIT LOGGING
// ============================================================================

export async function logVerificationAction(data: {
  userId: string;
  verificationRequestId: string;
  action: string;
  documentId?: string;
  changes?: Record<string, any>;
}) {
  try {
    // Log to console for now, can be extended to database
    console.log('Verification Action:', {
      timestamp: new Date().toISOString(),
      ...data,
    });

    return true;
  } catch (error) {
    console.error('Error logging verification action:', error);
    throw error;
  }
}
