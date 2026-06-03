/**
 * Admin Review Repository
 * Handles verification request review queue, details retrieval, and review actions
 */

import { eq, and, or, desc, asc, gte, lte, inArray } from 'drizzle-orm';
import { verificationRequests } from '../../drizzle/schema-business';
import { uploadedDocuments } from '../../drizzle/schema-verification-documents';
import { getDb } from '../db';

// ============================================================================
// TYPES
// ============================================================================

export type VerificationStatus = 'pending_review' | 'approved' | 'rejected' | 'suspended' | 'resubmit_required';

export interface VerificationQueueItem {
  id: string;
  businessId: string;
  userId: string;
  status: VerificationStatus;
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  documentCount: number;
  businessName?: string;
}

export interface VerificationDetails {
  id: string;
  businessId: string;
  userId: string;
  status: VerificationStatus;
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  rejectionReason?: string;
  metadata: Record<string, any>;
  documents: Array<{
    id: string;
    type: string;
    fileName: string;
    status: string;
    uploadedAt: Date;
  }>;
  history: Array<{
    id: string;
    action: string;
    timestamp: Date;
    userId: string;
  }>;
}

export interface ReviewStats {
  total: number;
  pending_review: number;
  approved: number;
  rejected: number;
  suspended: number;
  resubmit_required: number;
  averageReviewTime: number; // in milliseconds
}

export interface ReviewerStats {
  reviewerId: string;
  totalReviewed: number;
  approved: number;
  rejected: number;
  suspended: number;
  averageReviewTime: number;
}

// ============================================================================
// QUEUE OPERATIONS
// ============================================================================

/**
 * Get verification queue with filtering, sorting, and pagination
 */
export async function getVerificationQueue(options: {
  statuses?: VerificationStatus[];
  limit?: number;
  offset?: number;
  sortBy?: 'submittedAt' | 'reviewedAt';
  sortOrder?: 'asc' | 'desc';
}): Promise<VerificationQueueItem[]> {
  const { statuses = ['pending_review'], limit = 20, offset = 0, sortBy = 'submittedAt', sortOrder = 'desc' } = options;

  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');

    // Build query
    let query: any = database.select().from(verificationRequests);

    if (statuses.length > 0) {
      query = query.where(inArray(verificationRequests.status, statuses as any));
    }

    // Sort
    const sortColumn = sortBy === 'submittedAt' ? verificationRequests.submittedAt : verificationRequests.reviewedAt;
    const sortFn = sortOrder === 'desc' ? desc : asc;

    // Pagination
    const items = await query.orderBy(sortFn(sortColumn)).limit(limit).offset(offset);

    // Fetch document counts
    return Promise.all(
      items.map(async (item: any) => {
        const docs = await database.select().from(uploadedDocuments).where(eq(uploadedDocuments.verificationRequestId, item.id));

        return {
          id: item.id,
          businessId: item.businessId,
          userId: item.submittedBy || '',
          status: (item.status || 'pending') as VerificationStatus,
          submittedAt: item.submittedAt || new Date(),
          reviewedAt: item.reviewedAt || undefined,
          reviewedBy: item.reviewedBy || undefined,
          documentCount: docs.length,
          businessName: item.metadata?.businessName,
        };
      }),
    );
  } catch (error) {
    console.error('Error fetching verification queue:', error);
    return [];
  }
}

/**
 * Get total count of verification requests by status
 */
export async function getVerificationQueueCount(statuses?: VerificationStatus[]): Promise<number> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');

    let query: any = database.select().from(verificationRequests);

    if (statuses && statuses.length > 0) {
      query = query.where(inArray(verificationRequests.status, statuses as any));
    }

    const result = await query;
    return result.length;
  } catch (error) {
    console.error('Error counting verification queue:', error);
    return 0;
  }
}

// ============================================================================
// DETAILS OPERATIONS
// ============================================================================

/**
 * Get full verification request details with documents and history
 */
export async function getVerificationDetails(requestId: string): Promise<VerificationDetails | null> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');

    const requests = await database.select().from(verificationRequests).where(eq(verificationRequests.id, requestId));
    const request = requests[0];

    if (!request) {
      return null;
    }

    // Fetch documents
    const docs = await database.select().from(uploadedDocuments).where(eq(uploadedDocuments.verificationRequestId, requestId));
    const documents = docs.map((doc: any) => ({
      id: doc.id,
      type: doc.documentType,
      fileName: doc.fileName,
      status: doc.status,
      uploadedAt: doc.uploadedAt,
    }));

    // Fetch history (audit logs) - would be from audit table in production
    const history: any[] = [];

    return {
      id: request.id,
      businessId: request.businessId,
      userId: request.submittedBy || '',
      status: (request.status || 'pending') as VerificationStatus,
      submittedAt: request.submittedAt || new Date(),
      reviewedAt: request.reviewedAt || undefined,
      reviewedBy: request.reviewedBy || undefined,
      rejectionReason: request.rejectionReason || undefined,
      metadata: request.metadata || {},
      documents,
      history,
    };
  } catch (error) {
    console.error('Error fetching verification details:', error);
    return null;
  }
}

// ============================================================================
// REVIEW ACTIONS
// ============================================================================

/**
 * Approve verification request
 */
export async function approveVerification(
  requestId: string,
  reviewerId: string,
  notes?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');

    // Validate status transition
    const requests = await database.select().from(verificationRequests).where(eq(verificationRequests.id, requestId));
    const request = requests[0];

    if (!request) {
      return { success: false, error: 'Request not found' };
    }

    if (!['pending_review', 'resubmit_required'].includes(request.status || '')) {
      return { success: false, error: `Cannot approve from status: ${request.status}` };
    }

    // Update request status
    await database
      .update(verificationRequests)
      .set({
        status: 'approved' as any,
        reviewedAt: new Date(),
        reviewedBy: reviewerId || undefined,
      })
      .where(eq(verificationRequests.id, requestId));

    // Mark documents as verified
    const docs = await database.select().from(uploadedDocuments).where(eq(uploadedDocuments.verificationRequestId, requestId));

    await Promise.all(
      docs.map((doc: any) =>
        database
          .update(uploadedDocuments)
          .set({
            status: 'verified',
            verifiedAt: new Date(),
          })
          .where(eq(uploadedDocuments.id, doc.id)),
      ),
    );

    // Log action
    await logReviewAction({
      verificationRequestId: requestId,
      reviewerId,
      action: 'verification_approved',
      previousStatus: (request.status || 'pending') as string,
      newStatus: 'approved',
      notes,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Reject verification request
 */
export async function rejectVerification(
  requestId: string,
  reviewerId: string,
  reason: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');

    const requests = await database.select().from(verificationRequests).where(eq(verificationRequests.id, requestId));
    const request = requests[0];

    if (!request) {
      return { success: false, error: 'Request not found' };
    }

    if (!['pending_review', 'resubmit_required'].includes(request.status || '')) {
      return { success: false, error: `Cannot reject from status: ${request.status}` };
    }

    // Update request status
    await database
      .update(verificationRequests)
      .set({
        status: 'rejected' as any,
        rejectionReason: reason,
        reviewedAt: new Date(),
        reviewedBy: reviewerId || undefined,
      })
      .where(eq(verificationRequests.id, requestId));

    // Mark documents as rejected
    const docs = await database.select().from(uploadedDocuments).where(eq(uploadedDocuments.verificationRequestId, requestId));

    await Promise.all(
      docs.map((doc: any) =>
        database
          .update(uploadedDocuments)
          .set({
            status: 'rejected',
            rejectionReason: reason,
          })
          .where(eq(uploadedDocuments.id, doc.id)),
      ),
    );

    // Log action
    await logReviewAction({
      verificationRequestId: requestId,
      reviewerId,
      action: 'verification_rejected',
      previousStatus: (request.status || 'pending') as string,
      newStatus: 'rejected',
      notes: reason,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Request additional documents
 */
export async function requestAdditionalDocuments(
  requestId: string,
  reviewerId: string,
  documentTypes: string[],
  reason: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');

    const requests = await database.select().from(verificationRequests).where(eq(verificationRequests.id, requestId));
    const request = requests[0];

    if (!request) {
      return { success: false, error: 'Request not found' };
    }

    // Update request status
    if (!database) throw new Error('Database not initialized');
    const metadata = {
      ...(request.metadata || {}),
      requiredDocumentTypes: documentTypes,
      requestReason: reason,
      requestedAt: new Date().toISOString(),
    };
    await database
      .update(verificationRequests)
      .set({
        status: 'resubmit_required' as any,
        metadata: metadata as any,
        reviewedAt: new Date(),
        reviewedBy: reviewerId || undefined,
      })
      .where(eq(verificationRequests.id, requestId));

    // Log action
    await logReviewAction({
      verificationRequestId: requestId,
      reviewerId,
      action: 'additional_documents_requested',
      previousStatus: (request.status || 'pending') as string,
      newStatus: 'resubmit_required',
      notes: `Requested: ${documentTypes.join(', ')} - ${reason}`,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Suspend verification request
 */
export async function suspendVerification(
  requestId: string,
  reviewerId: string,
  reason: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');

    const requests = await database.select().from(verificationRequests).where(eq(verificationRequests.id, requestId));
    const request = requests[0];

    if (!request) {
      return { success: false, error: 'Request not found' };
    }

    // Update request status
    if (!database) throw new Error('Database not initialized');
    const suspensionMetadata = {
      ...(request.metadata || {}),
      suspensionReason: reason,
      suspendedAt: new Date().toISOString(),
    };
    await database
      .update(verificationRequests)
      .set({
        status: 'suspended' as any,
        metadata: suspensionMetadata as any,
        reviewedAt: new Date(),
        reviewedBy: reviewerId || undefined,
      })
      .where(eq(verificationRequests.id, requestId));

    // Log action
    await logReviewAction({
      verificationRequestId: requestId,
      reviewerId,
      action: 'verification_suspended',
      previousStatus: (request.status || 'pending') as string,
      newStatus: 'suspended',
      notes: reason,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// STATISTICS
// ============================================================================

/**
 * Get verification review statistics
 */
export async function getReviewStats(): Promise<ReviewStats> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');
    const requests = await database.select().from(verificationRequests);

    const counts: Record<VerificationStatus, number> = {
      pending_review: 0,
      approved: 0,
      rejected: 0,
      suspended: 0,
      resubmit_required: 0,
    };

    requests.forEach((req: any) => {
      const status = req.status as VerificationStatus;
      if (status && counts.hasOwnProperty(status)) {
        counts[status]++;
      }
    });

    // Calculate average review time
    const reviewedRequests = requests.filter((r: any) => r.reviewedAt && r.submittedAt);
    const avgReviewTime =
      reviewedRequests.length > 0
        ? reviewedRequests.reduce((sum: number, r: any) => {
            const reviewTime = r.reviewedAt?.getTime() || 0;
            const submitTime = r.submittedAt?.getTime() || 0;
            return sum + (reviewTime - submitTime);
          }, 0) / reviewedRequests.length
        : 0;

    return {
      total: requests.length,
      pending_review: counts.pending_review,
      approved: counts.approved,
      rejected: counts.rejected,
      suspended: counts.suspended,
      resubmit_required: counts.resubmit_required,
      averageReviewTime: avgReviewTime,
    };
  } catch (error) {
    console.error('Error fetching review stats:', error);
    return {
      total: 0,
      pending_review: 0,
      approved: 0,
      rejected: 0,
      suspended: 0,
      resubmit_required: 0,
      averageReviewTime: 0,
    };
  }
}

/**
 * Get reviewer statistics
 */
export async function getReviewerStats(reviewerId: string): Promise<ReviewerStats | null> {
  try {
    const database = await getDb();
    if (!database) throw new Error('Database not initialized');
    const requests = await database.select().from(verificationRequests).where(eq(verificationRequests.reviewedBy, reviewerId));

    if (requests.length === 0) {
      return null;
    }

    const stats = {
      approved: 0,
      rejected: 0,
      suspended: 0,
    };

    requests.forEach((req: any) => {
      if (req.status === 'approved') stats.approved++;
      if (req.status === 'rejected') stats.rejected++;
      if (req.status === 'suspended') stats.suspended++;
    });

    const avgReviewTime =
      requests.length > 0
        ? requests.reduce((sum: number, r: any) => {
            const reviewTime = r.reviewedAt?.getTime() || 0;
            const submitTime = r.submittedAt?.getTime() || 0;
            return sum + (reviewTime - submitTime);
          }, 0) / requests.length
        : 0;

    return {
      reviewerId,
      totalReviewed: requests.length,
      approved: stats.approved,
      rejected: stats.rejected,
      suspended: stats.suspended,
      averageReviewTime: avgReviewTime,
    };
  } catch (error) {
    console.error('Error fetching reviewer stats:', error);
    return null;
  }
}

// ============================================================================
// AUDIT LOGGING
// ============================================================================

/**
 * Log review action
 */
export async function logReviewAction(data: {
  verificationRequestId: string;
  reviewerId: string;
  action: string;
  previousStatus?: string;
  newStatus?: string;
  notes?: string;
}): Promise<void> {
  // Store in audit log (would be in database in production)
  console.log('[AUDIT] Review Action:', {
    timestamp: new Date().toISOString(),
    ...data,
  });
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validate admin permission
 */
export function validateAdminPermission(userRole?: string): boolean {
  return userRole === 'admin' || userRole === 'super_admin';
}

/**
 * Validate status transition
 */
export function validateStatusTransition(fromStatus: string, toStatus: string): boolean {
  const validTransitions: Record<string, string[]> = {
    pending_review: ['approved', 'rejected', 'suspended', 'resubmit_required'],
    resubmit_required: ['approved', 'rejected', 'suspended'],
    approved: [], // Final state
    rejected: ['resubmit_required'], // Allow resubmission after rejection
    suspended: ['pending_review', 'rejected'], // Can resume or reject
  };

  return (validTransitions[fromStatus] || []).includes(toStatus);
}
