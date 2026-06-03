/**
 * Verification Request Service
 * Handles business verification workflow and KYC processes
 * Integrates with RBAC and audit logging
 */

import { db } from '../db';
import { businessProfiles, verificationRequests, verificationDocuments } from '../../drizzle/schema-business';
import { PERMISSIONS, ROLES } from '../rbac/permissions';
import { logVerificationAction, logAuditEvent } from '../rbac/audit';
import { Context } from '../_core/context';
import { TRPCError } from '@trpc/server';
import { createNotification } from './notification-service';

// ============================================================================
// VERIFICATION STATUS TYPES
// ============================================================================

export type VerificationStatus = 'draft' | 'submitted' | 'pending_review' | 'approved' | 'rejected' | 'suspended';

export interface VerificationRequest {
  id: string;
  businessId: string;
  status: VerificationStatus;
  requestType: string;
  submittedAt: Date | null;
  submittedBy: string | null;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  reviewNotes: string | null;
  rejectionReason: string | null;
  expiresAt: Date | null;
  metadata: Record<string, any> | null;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// VERIFICATION REQUEST CREATION
// ============================================================================

/**
 * Create a new verification request in draft status
 */
export async function createVerificationRequest(
  ctx: Context,
  businessId: string,
  requestType: string = 'standard',
): Promise<VerificationRequest> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Verify user owns the business
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === businessId,
  });

  if (!business) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Business not found',
    });
  }

  if (business.userId !== ctx.user.id && ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not own this business',
    });
  }

  // Check if there's already an active verification request
  const existingRequest = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.businessId === businessId && vr.status !== 'approved' && vr.status !== 'rejected',
  });

  if (existingRequest) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'An active verification request already exists for this business',
    });
  }

  const verificationId = `verify_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const newRequest = await db.insert(verificationRequests).values({
    id: verificationId,
    businessId,
    status: 'draft',
    requestType,
    submittedAt: null,
    submittedBy: null,
    reviewedAt: null,
    reviewedBy: null,
    reviewNotes: null,
    rejectionReason: null,
    expiresAt: null,
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_request',
    entityId: verificationId,
    changes: { status: 'draft', requestType },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return newRequest;
}

// ============================================================================
// VERIFICATION REQUEST UPDATES
// ============================================================================

/**
 * Update verification request metadata before submission
 */
export async function updateVerificationRequest(
  ctx: Context,
  verificationRequestId: string,
  metadata: Record<string, any>,
): Promise<VerificationRequest> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const request = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!request) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Only allow updates in draft status
  if (request.status !== 'draft') {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'Can only update verification requests in draft status',
    });
  }

  // Verify ownership
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === request.businessId,
  });

  if (!business || (business.userId !== ctx.user.id && ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN)) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not own this business',
    });
  }

  const updatedRequest = await db
    .update(verificationRequests)
    .set({
      metadata: JSON.stringify(metadata),
      updatedAt: new Date(),
    })
    .where((vr: any) => vr.id === verificationRequestId);

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: request.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_request',
    entityId: verificationRequestId,
    changes: { metadata },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return updatedRequest;
}

// ============================================================================
// VERIFICATION REQUEST SUBMISSION
// ============================================================================

/**
 * Submit verification request for review
 */
export async function submitVerificationRequest(
  ctx: Context,
  verificationRequestId: string,
): Promise<VerificationRequest> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const request = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!request) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Only allow submission from draft status
  if (request.status !== 'draft') {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'Can only submit verification requests in draft status',
    });
  }

  // Verify ownership
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === request.businessId,
  });

  if (!business || (business.userId !== ctx.user.id && ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN)) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not own this business',
    });
  }

  // Check that at least one document has been uploaded
  const documents = await db.query.verificationDocuments.findMany({
    where: (vd: any) => vd.verificationRequestId === verificationRequestId,
  });

  if (documents.length === 0) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'At least one verification document is required',
    });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days

  const submittedRequest = await db
    .update(verificationRequests)
    .set({
      status: 'submitted',
      submittedAt: now,
      submittedBy: ctx.user.id,
      expiresAt,
      updatedAt: now,
    })
    .where((vr: any) => vr.id === verificationRequestId);

  // Log the action
  await logVerificationAction(
    ctx.user.id,
    'VERIFICATION_SUBMITTED',
    request.businessId,
    verificationRequestId,
    undefined,
    ctx.ipAddress,
    ctx.userAgent,
  );

  // Send notification to business owner
  try {
    await createNotification({
      businessId: request.businessId,
      userId: ctx.user.id,
      eventType: 'verification_submitted',
      channel: 'in_app',
      title: 'Verification Submitted',
      message: 'Your business verification request has been submitted for review.',
      metadata: {
        verificationRequestId,
        submittedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Failed to send submission notification:', error);
  }

  return submittedRequest;
}

// ============================================================================
// VERIFICATION REQUEST CANCELLATION
// ============================================================================

/**
 * Cancel a verification request
 */
export async function cancelVerificationRequest(
  ctx: Context,
  verificationRequestId: string,
  reason: string,
): Promise<void> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const request = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!request) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Verify ownership
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === request.businessId,
  });

  if (!business || (business.userId !== ctx.user.id && ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN)) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not own this business',
    });
  }

  // Can only cancel draft or submitted requests
  if (request.status !== 'draft' && request.status !== 'submitted') {
    throw new TRPCError({
      code: 'CONFLICT',
      message: `Cannot cancel verification request in ${request.status} status`,
    });
  }

  await db
    .update(verificationRequests)
    .set({
      status: 'rejected',
      rejectionReason: reason,
      updatedAt: new Date(),
    })
    .where((vr: any) => vr.id === verificationRequestId);

  // Log the action
  await logAuditEvent({
    userId: ctx.user.id,
    businessId: request.businessId,
    action: 'VERIFICATION_SUBMITTED',
    entityType: 'verification_request',
    entityId: verificationRequestId,
    changes: { status: 'rejected', reason },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });
}

// ============================================================================
// VERIFICATION REQUEST RETRIEVAL
// ============================================================================

/**
 * Get verification request by ID
 */
export async function getVerificationRequest(
  ctx: Context,
  verificationRequestId: string,
): Promise<VerificationRequest> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const request = await db.query.verificationRequests.findFirst({
    where: (vr: any) => vr.id === verificationRequestId,
  });

  if (!request) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Verification request not found',
    });
  }

  // Check access: owner, admin, or reviewer
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === request.businessId,
  });

  const isOwner = business && business.userId === ctx.user.id;
  const isAdmin = ctx.user.role === ROLES.ADMIN || ctx.user.role === ROLES.SUPER_ADMIN;
  const isReviewer = request.reviewedBy === ctx.user.id;

  if (!isOwner && !isAdmin && !isReviewer) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not have access to this verification request',
    });
  }

  return request;
}

/**
 * Get verification requests for a business
 */
export async function getBusinessVerificationRequests(
  ctx: Context,
  businessId: string,
  limit: number = 10,
  offset: number = 0,
): Promise<VerificationRequest[]> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Verify ownership
  const business = await db.query.businessProfiles.findFirst({
    where: (bp: any) => bp.id === businessId,
  });

  if (!business || (business.userId !== ctx.user.id && ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN)) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You do not own this business',
    });
  }

  return await db.query.verificationRequests.findMany({
    where: (vr: any) => vr.businessId === businessId,
    limit,
    offset,
    orderBy: (vr: any) => vr.createdAt,
  });
}

/**
 * Get pending verification requests (for admin review)
 */
export async function getPendingVerificationRequests(
  ctx: Context,
  limit: number = 20,
  offset: number = 0,
): Promise<VerificationRequest[]> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Only admins can view pending requests
  if (ctx.user.role !== ROLES.ADMIN && ctx.user.role !== ROLES.SUPER_ADMIN) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Only administrators can view pending verification requests',
    });
  }

  return await db.query.verificationRequests.findMany({
    where: (vr: any) => vr.status === 'submitted' || vr.status === 'pending_review',
    limit,
    offset,
    orderBy: (vr: any) => vr.submittedAt,
  });
}

// ============================================================================
// VERIFICATION STATUS HELPERS
// ============================================================================

/**
 * Check if verification request is in a specific status
 */
export function isVerificationStatus(request: VerificationRequest, status: VerificationStatus): boolean {
  return request.status === status;
}

/**
 * Check if verification request can be updated
 */
export function canUpdateVerification(request: VerificationRequest): boolean {
  return request.status === 'draft';
}

/**
 * Check if verification request can be submitted
 */
export function canSubmitVerification(request: VerificationRequest): boolean {
  return request.status === 'draft';
}

/**
 * Check if verification request can be cancelled
 */
export function canCancelVerification(request: VerificationRequest): boolean {
  return request.status === 'draft' || request.status === 'submitted';
}

/**
 * Check if verification request is expired
 */
export function isVerificationExpired(request: VerificationRequest): boolean {
  if (!request.expiresAt) return false;
  return new Date() > request.expiresAt;
}

/**
 * Get time remaining for verification (in days)
 */
export function getVerificationTimeRemaining(request: VerificationRequest): number | null {
  if (!request.expiresAt) return null;
  const now = new Date();
  const diff = request.expiresAt.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
