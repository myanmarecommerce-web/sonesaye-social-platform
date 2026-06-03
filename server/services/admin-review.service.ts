/**
 * Admin Review Service
 * Handles verification review queue, approval/rejection, and decision tracking
 * Integrates with RBAC and audit logging
 */

import { db } from '../db';
import {
  verificationRequests,
  verificationDocuments,
  businessProfiles,
  businessAuditLogs,
} from '../../drizzle/schema-business';
import { logVerificationAction, logAuditEvent } from '../rbac/audit';
import { Context } from '../_core/context';
import { TRPCError } from '@trpc/server';
import { ROLES } from '../rbac/permissions';
import { createNotification } from './notification-service';

// ============================================================================
// REVIEW TYPES
// ============================================================================

export interface ReviewQueueItem {
  verificationRequestId: string;
  businessId: string;
  businessName: string;
  businessCategory: string;
  submittedAt: Date;
  submittedBy: string;
  documentCount: number;
  status: string;
  daysInQueue: number;
}

export interface VerificationReview {
  id: string;
  verificationRequestId: string;
  businessId: string;
  reviewedBy: string;
  action: 'approved' | 'rejected' | 'request_documents' | 'suspended';
  notes: string;
  requestedDocuments: string[] | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface VerificationDetail {
  verificationRequest: any;
  business: any;
  documents: any[];
  reviews: VerificationReview[];
  auditLogs: any[];
}

// ============================================================================
// REVIEW QUEUE
// ============================================================================

/**
 * Get pending verification review queue
 */
export async function getReviewQueue(
  ctx: Context,
  limit: number = 20,
  offset: number = 0,
  filters?: {
    status?: string;
    businessCategory?: string;
    sortBy?: 'newest' | 'oldest' | 'urgent';
  },
): Promise<ReviewQueueItem[]> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Admin-only access
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can access the review queue',
    });
  }

  // Get pending verification requests
  const requests = await db.query.verificationRequests.findMany({
    where: (vr: any) => {
      const statuses = ['submitted', 'pending_review'];
      return statuses.includes(vr.status);
    },
    limit,
    offset,
  });

  // Enrich with business and document information
  const queueItems: ReviewQueueItem[] = [];

  for (const request of requests) {
    const business = await db.query.businessProfiles.findFirst({
      where: (bp: any) => bp.id === request.businessId,
    });

    const documents = await db.query.verificationDocuments.findMany({
      where: (vd: any) => vd.verificationRequestId === request.id,
    });

    const now = new Date();
    const daysInQueue = Math.floor((now.getTime() - (request.submittedAt?.getTime() || 0)) / (1000 * 60 * 60 * 24));

    queueItems.push({
      verificationRequestId: request.id,
      businessId: request.businessId,
      businessName: business?.businessName || 'Unknown',
      businessCategory: business?.category || 'Unknown',
      submittedAt: request.submittedAt || new Date(),
      submittedBy: request.submittedBy || 'Unknown',
      documentCount: documents.length,
      status: request.status,
      daysInQueue,
    });
  }

  // Apply sorting
  const sortBy = filters?.sortBy || 'oldest';
  if (sortBy === 'newest') {
    queueItems.sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());
  } else if (sortBy === 'urgent') {
    queueItems.sort((a, b) => b.daysInQueue - a.daysInQueue);
  } else {
    queueItems.sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime());
  }

  return queueItems;
}

/**
 * Get verification detail for review
 */
export async function getVerificationDetail(
  ctx: Context,
  verificationRequestId: string,
): Promise<VerificationDetail> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Admin-only access
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can access verification details',
    });
  }

  // Get verification request
  const verificationRequest = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Get business profile
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === verificationRequest.businessId,
  });

  if (!business) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Business profile not found',
    });
  }

  // Get documents
  const documents = await db.query.verificationDocuments.findMany({
    where: (vd: any) => vd.verificationRequestId === verificationRequestId,
  });

  // Get reviews
  const reviews = await db.query.verificationReviews.findMany({
    where: (vr: any) => vr.verificationRequestId === verificationRequestId,
  });

  // Get audit logs
  const auditLogs = await db.query.businessAuditLogs.findMany({
    where: (al: any) => al.entityId === verificationRequestId,
  });

  return {
    verificationRequest,
    business,
    documents,
    reviews,
    auditLogs,
  };
}

// ============================================================================
// VERIFICATION APPROVAL
// ============================================================================

/**
 * Approve verification request
 */
export async function approveVerification(
  ctx: Context,
  verificationRequestId: string,
  notes: string,
): Promise<VerificationReview> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Admin-only access
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can approve verifications',
    });
  }

  // Get verification request
  const verificationRequest = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Can only approve submitted or pending_review requests
  if (verificationRequest.status !== 'submitted' && verificationRequest.status !== 'pending_review') {
    throw new TRPCError({
      code: 'CONFLICT',
      message: `Cannot approve verification request in ${verificationRequest.status} status`,
    });
  }

  // Check all documents are verified
  const documents = await db.query.verificationDocuments.findMany({
    where: (vd: any) => vd.verificationRequestId === verificationRequestId,
  });

  const allVerified = documents.length > 0 && documents.every((d: any) => d.isVerified);
  if (!allVerified) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'All documents must be verified before approval',
    });
  }

  // Update verification request
  await db
    .update(verificationRequests)
    .set({
      status: 'approved',
      reviewedAt: new Date(),
      reviewedBy: ctx.user.id,
      reviewNotes: notes,
      updatedAt: new Date(),
    })
    .where((vr: any) => vr.id === verificationRequestId);

  // Update business profile
  await db
    .update(businessProfiles)
    .set({
      isVerified: true,
      verifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where((bp: any) => bp.id === verificationRequest.businessId);

  // Create review record
  const reviewId = `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const review = await db.insert(businessAuditLogs).values({
    id: reviewId,
    verificationRequestId,
    businessId: verificationRequest.businessId,
    reviewedBy: ctx.user.id,
    action: 'approved',
    notes,
    requestedDocuments: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Log the action
  await logVerificationAction(
    ctx.user.id,
    'VERIFICATION_APPROVED',
    verificationRequest.businessId,
    verificationRequestId,
    notes ? { notes } : undefined,
    ctx.ipAddress,
    ctx.userAgent,
  );

  // Send notification to business owner
  try {
    const verificationUser = await db.query.users.findFirst({
      where: (u: any) => u.id === verificationRequest.userId,
    });

    if (verificationUser) {
      await createNotification({
        businessId: verificationRequest.businessId,
        userId: verificationRequest.userId,
        eventType: 'verification_approved',
        channel: 'in_app',
        title: 'Verification Approved',
        message: 'Congratulations! Your business has been verified and approved.',
        metadata: {
          verificationRequestId,
          approvedBy: ctx.user.id,
          approvedAt: new Date().toISOString(),
        },
      });
    }
  } catch (error) {
    console.error('Failed to send approval notification:', error);
    // Don't fail the approval if notification fails
  }

  return review as any;
}

// ============================================================================
// VERIFICATION REJECTION
// ============================================================================

/**
 * Reject verification request
 */
export async function rejectVerification(
  ctx: Context,
  verificationRequestId: string,
  rejectionReason: string,
  notes: string,
): Promise<VerificationReview> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Admin-only access
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can reject verifications',
    });
  }

  // Get verification request
  const verificationRequest = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Can only reject submitted or pending_review requests
  if (verificationRequest.status !== 'submitted' && verificationRequest.status !== 'pending_review') {
    throw new TRPCError({
      code: 'CONFLICT',
      message: `Cannot reject verification request in ${verificationRequest.status} status`,
    });
  }

  // Update verification request
  await db
    .update(verificationRequests)
    .set({
      status: 'rejected',
      reviewedAt: new Date(),
      reviewedBy: ctx.user.id,
      rejectionReason,
      reviewNotes: notes,
      updatedAt: new Date(),
    })
    .where((vr: any) => vr.id === verificationRequestId);

  // Create review record
  const reviewId = `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const review = await db.insert(businessAuditLogs).values({
    id: reviewId,
    verificationRequestId,
    businessId: verificationRequest.businessId,
    reviewedBy: ctx.user.id,
    action: 'rejected',
    notes: `${rejectionReason}: ${notes}`,
    requestedDocuments: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: verificationRequest.businessId,
    action: 'VERIFICATION_REJECTED',
    entityType: 'verification_request',
    entityId: verificationRequestId,
    changes: { status: 'rejected', reason: rejectionReason },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  // Send notification to business owner
  try {
    await createNotification({
      businessId: verificationRequest.businessId,
      userId: verificationRequest.userId,
      eventType: 'verification_rejected',
      channel: 'in_app',
      title: 'Verification Rejected',
      message: 'Your business verification was not approved. Please review the feedback and resubmit.',
      metadata: {
        verificationRequestId,
        rejectionReason,
        rejectedBy: ctx.user.id,
        rejectedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Failed to send rejection notification:', error);
  }

  return review as any;
}

// ============================================================================
// REQUEST ADDITIONAL DOCUMENTS
// ============================================================================

/**
 * Request additional documents
 */
export async function requestAdditionalDocuments(
  ctx: Context,
  verificationRequestId: string,
  requestedDocuments: string[],
  notes: string,
): Promise<VerificationReview> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Admin-only access
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can request documents',
    });
  }

  // Get verification request
  const verificationRequest = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Update verification request to pending_review
  await db
    .update(verificationRequests)
    .set({
      status: 'pending_review',
      updatedAt: new Date(),
    })
    .where((vr: any) => vr.id === verificationRequestId);

  // Create review record
  const reviewId = `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const review = await db.insert(businessAuditLogs).values({
    id: reviewId,
    verificationRequestId,
    businessId: verificationRequest.businessId,
    reviewedBy: ctx.user.id,
    action: 'request_documents',
    notes,
    requestedDocuments: JSON.stringify(requestedDocuments),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: verificationRequest.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_request',
    entityId: verificationRequestId,
    changes: { action: 'request_documents', documents: requestedDocuments },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  // Send notification to business owner
  try {
    await createNotification({
      businessId: verificationRequest.businessId,
      userId: verificationRequest.userId,
      eventType: 'additional_documents_requested',
      channel: 'in_app',
      title: 'Additional Documents Required',
      message: 'We need additional documents to complete your verification. Please upload them.',
      metadata: {
        verificationRequestId,
        requestedDocuments,
        requestedBy: ctx.user.id,
        requestedAt: new Date().toISOString(),
        notes,
      },
    });
  } catch (error) {
    console.error('Failed to send document request notification:', error);
  }

  return review as any;
}

// ============================================================================
// SUSPEND VERIFICATION
// ============================================================================

/**
 * Suspend verification request
 */
export async function suspendVerification(
  ctx: Context,
  verificationRequestId: string,
  suspensionReason: string,
  notes: string,
): Promise<VerificationReview> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Admin-only access
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can suspend verifications',
    });
  }

  // Get verification request
  const verificationRequest = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Update verification request
  await db
    .update(verificationRequests)
    .set({
      status: 'suspended',
      reviewedAt: new Date(),
      reviewedBy: ctx.user.id,
      reviewNotes: `Suspended: ${suspensionReason}. ${notes}`,
      updatedAt: new Date(),
    })
    .where((vr: any) => vr.id === verificationRequestId);

  // Create review record
  const reviewId = `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const review = await db.insert(businessAuditLogs).values({
    id: reviewId,
    verificationRequestId,
    businessId: verificationRequest.businessId,
    reviewedBy: ctx.user.id,
    action: 'suspended',
    notes: `${suspensionReason}: ${notes}`,
    requestedDocuments: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: verificationRequest.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_request',
    entityId: verificationRequestId,
    changes: { status: 'suspended', reason: suspensionReason },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return review as any;
}

// ============================================================================
// REVIEW HISTORY
// ============================================================================

/**
 * Get review history for verification request
 */
export async function getReviewHistory(
  ctx: Context,
  verificationRequestId: string,
): Promise<VerificationReview[]> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Get verification request
  const verificationRequest = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!verificationRequest) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Check access
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === verificationRequest.businessId,
  });

  const isOwner = business && business.userId === ctx.user.id;
  const isAdmin = ctx.user.role === ROLES.ADMIN || ctx.user.role === ROLES.SUPER_ADMIN;

  if (!isOwner && !isAdmin) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not have access to this verification request',
    });
  }

  return await db.query.verificationReviews.findMany({
    where: (vr: any) => vr.verificationRequestId === verificationRequestId,
  });
}

// ============================================================================
// ADMIN STATISTICS
// ============================================================================

/**
 * Get verification statistics for admin dashboard
 */
export async function getVerificationStats(ctx: Context): Promise<{
  totalPending: number;
  totalApproved: number;
  totalRejected: number;
  averageReviewTime: number;
  pendingByCategory: Record<string, number>;
}> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Admin-only access
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can access statistics',
    });
  }

  // Get all verification requests
  const allRequests = await db.query.verificationRequests.findMany();

  const pending = allRequests.filter((r: any) => r.status === 'submitted' || r.status === 'pending_review');
  const approved = allRequests.filter((r: any) => r.status === 'approved');
  const rejected = allRequests.filter((r: any) => r.status === 'rejected');

  // Calculate average review time
  const completedRequests = [...approved, ...rejected].filter((r) => r.reviewedAt);
  const averageReviewTime =
    completedRequests.length > 0
      ? completedRequests.reduce((sum, r) => {
          const submittedTime = r.submittedAt?.getTime() || 0;
          const reviewedTime = r.reviewedAt?.getTime() || 0;
          return sum + (reviewedTime - submittedTime);
        }, 0) / completedRequests.length
      : 0;

  // Get pending by category
  const pendingByCategory: Record<string, number> = {};
  for (const request of pending) {
    const business = await db.query.businessProfiles.findFirst({
      where: (bp: any) => bp.id === request.businessId,
    });
    const category = business?.category || 'Unknown';
    pendingByCategory[category] = (pendingByCategory[category] || 0) + 1;
  }

  return {
    totalPending: pending.length,
    totalApproved: approved.length,
    totalRejected: rejected.length,
    averageReviewTime: Math.floor(averageReviewTime / (1000 * 60 * 60)), // Convert to hours
    pendingByCategory,
  };
}
