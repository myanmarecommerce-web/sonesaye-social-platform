/**
 * Verification Notification Integration
 * Triggers notifications from verification workflow events
 */

import { createNotification, createAdminAlert } from './notification-service';
import { getAdmins } from '../db';

// ============================================================================
// EVENT HANDLERS
// ============================================================================

/**
 * Handle verification submitted event
 */
export async function onVerificationSubmitted(businessId: string, userId: string): Promise<void> {
  try {
    // Create in-app notification for user
    await createNotification({
      businessId,
      userId,
      eventType: 'verification_submitted',
      channel: 'in_app',
      title: 'Verification Submitted',
      message: 'Your business verification has been submitted for review. We will review it shortly.',
      metadata: {
        action: 'view_status',
        link: `/verification/status/${businessId}`,
      },
    });

    // Create admin alert
    const admins = await getAdmins();
    if (admins.length > 0) {
      await createAdminAlert(
        '', // Will be set by notification creation
        'info',
        admins.map((a: any) => a.id),
        'New Verification Submission',
        `Business ${businessId} has submitted verification for review.`,
        `/admin/verification/${businessId}`,
      );
    }
  } catch (error) {
    console.error('Error handling verification_submitted event:', error);
  }
}

/**
 * Handle verification under review event
 */
export async function onVerificationUnderReview(businessId: string, userId: string): Promise<void> {
  try {
    // Create in-app notification for user
    await createNotification({
      businessId,
      userId,
      eventType: 'verification_under_review',
      channel: 'in_app',
      title: 'Verification Under Review',
      message: 'Your business verification is now under review by our team.',
      metadata: {
        action: 'view_status',
        link: `/verification/status/${businessId}`,
      },
    });
  } catch (error) {
    console.error('Error handling verification_under_review event:', error);
  }
}

/**
 * Handle verification approved event
 */
export async function onVerificationApproved(businessId: string, userId: string): Promise<void> {
  try {
    // Create in-app notification for user
    await createNotification({
      businessId,
      userId,
      eventType: 'verification_approved',
      channel: 'in_app',
      title: 'Verification Approved',
      message: 'Congratulations! Your business verification has been approved. You now have access to all verified business features.',
      metadata: {
        action: 'view_profile',
        link: `/business/${businessId}`,
      },
    });

    // Email notification (architecture ready)
    await createNotification({
      businessId,
      userId,
      eventType: 'verification_approved',
      channel: 'email',
      title: 'Verification Approved',
      message: 'Your business verification has been approved.',
      metadata: {
        templateId: 'verification_approved',
        recipientEmail: '', // Will be populated by email service
      },
    });
  } catch (error) {
    console.error('Error handling verification_approved event:', error);
  }
}

/**
 * Handle verification rejected event
 */
export async function onVerificationRejected(
  businessId: string,
  userId: string,
  reason: string,
): Promise<void> {
  try {
    // Create in-app notification for user
    await createNotification({
      businessId,
      userId,
      eventType: 'verification_rejected',
      channel: 'in_app',
      title: 'Verification Rejected',
      message: `Your business verification was rejected. Reason: ${reason}. Please resubmit with corrected information.`,
      metadata: {
        action: 'resubmit',
        link: `/verification/resubmit/${businessId}`,
        reason,
      },
    });
  } catch (error) {
    console.error('Error handling verification_rejected event:', error);
  }
}

/**
 * Handle verification suspended event
 */
export async function onVerificationSuspended(
  businessId: string,
  userId: string,
  reason: string,
): Promise<void> {
  try {
    // Create in-app notification for user
    await createNotification({
      businessId,
      userId,
      eventType: 'verification_suspended',
      channel: 'in_app',
      title: 'Verification Suspended',
      message: `Your business verification has been suspended. Reason: ${reason}. Please contact support for more information.`,
      metadata: {
        action: 'contact_support',
        link: '/support',
        reason,
      },
    });

    // Create admin alert for critical event
    const admins = await getAdmins();
    if (admins.length > 0) {
      await createAdminAlert(
        '', // Will be set by notification creation
        'critical',
        admins.map((a: any) => a.id),
        'Verification Suspended',
        `Business ${businessId} verification has been suspended. Reason: ${reason}`,
        `/admin/verification/${businessId}`,
      );
    }
  } catch (error) {
    console.error('Error handling verification_suspended event:', error);
  }
}

/**
 * Handle additional documents requested event
 */
export async function onAdditionalDocumentsRequested(
  businessId: string,
  userId: string,
  documents: string[],
): Promise<void> {
  try {
    // Create in-app notification for user
    await createNotification({
      businessId,
      userId,
      eventType: 'additional_documents_requested',
      channel: 'in_app',
      title: 'Additional Documents Required',
      message: `We need additional documents to complete your verification. Required documents: ${documents.join(', ')}`,
      metadata: {
        action: 'upload_documents',
        link: `/verification/upload/${businessId}`,
        requiredDocuments: documents,
      },
    });
  } catch (error) {
    console.error('Error handling additional_documents_requested event:', error);
  }
}

// ============================================================================
// EVENT EMITTER
// ============================================================================

export interface VerificationEvent {
  type:
    | 'verification_submitted'
    | 'verification_under_review'
    | 'verification_approved'
    | 'verification_rejected'
    | 'verification_suspended'
    | 'additional_documents_requested';
  businessId: string;
  userId: string;
  data?: Record<string, any>;
}

/**
 * Emit verification event and trigger notifications
 */
export async function emitVerificationEvent(event: VerificationEvent): Promise<void> {
  switch (event.type) {
    case 'verification_submitted':
      await onVerificationSubmitted(event.businessId, event.userId);
      break;

    case 'verification_under_review':
      await onVerificationUnderReview(event.businessId, event.userId);
      break;

    case 'verification_approved':
      await onVerificationApproved(event.businessId, event.userId);
      break;

    case 'verification_rejected':
      await onVerificationRejected(event.businessId, event.userId, event.data?.reason || 'Unknown');
      break;

    case 'verification_suspended':
      await onVerificationSuspended(event.businessId, event.userId, event.data?.reason || 'Unknown');
      break;

    case 'additional_documents_requested':
      await onAdditionalDocumentsRequested(
        event.businessId,
        event.userId,
        event.data?.documents || [],
      );
      break;

    default:
      console.warn('Unknown verification event type:', event.type);
  }
}
