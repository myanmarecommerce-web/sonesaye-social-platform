/**
 * VerificationStatusCard Component
 * Displays current verification status with actions
 */

import React, { useState } from 'react';
import { AlertCircle, CheckCircle, Clock, XCircle, RefreshCw, FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

interface VerificationStatusCardProps {
  status: 'pending' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'suspended';
  submittedAt?: Date;
  approvedAt?: Date;
  rejectionReason?: string;
  additionalDocumentsNeeded?: string[];
  onResubmit?: () => void;
  onViewDetails?: () => void;
  isLoading?: boolean;
}

export function VerificationStatusCard({
  status,
  submittedAt,
  approvedAt,
  rejectionReason,
  additionalDocumentsNeeded,
  onResubmit,
  onViewDetails,
  isLoading = false,
}: VerificationStatusCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusConfig = (s: string) => {
    switch (s) {
      case 'pending':
        return {
          icon: FileText,
          label: 'Not Started',
          description: 'Complete your business verification to unlock premium features',
          color: 'bg-gray-50 border-gray-200',
          badgeColor: 'bg-gray-100 text-gray-800',
          actionLabel: 'Start Verification',
        };
      case 'submitted':
        return {
          icon: FileText,
          label: 'Submitted',
          description: 'Your verification documents have been submitted',
          color: 'bg-blue-50 border-blue-200',
          badgeColor: 'bg-blue-100 text-blue-800',
          actionLabel: 'View Details',
        };
      case 'under_review':
        return {
          icon: Clock,
          label: 'Under Review',
          description: 'Our team is reviewing your verification documents',
          color: 'bg-yellow-50 border-yellow-200',
          badgeColor: 'bg-yellow-100 text-yellow-800',
          actionLabel: 'View Details',
        };
      case 'approved':
        return {
          icon: CheckCircle,
          label: 'Approved',
          description: 'Your business verification has been approved',
          color: 'bg-green-50 border-green-200',
          badgeColor: 'bg-green-100 text-green-800',
          actionLabel: 'View Certificate',
        };
      case 'rejected':
        return {
          icon: XCircle,
          label: 'Rejected',
          description: 'Your verification was not approved. Please review the reason and resubmit.',
          color: 'bg-red-50 border-red-200',
          badgeColor: 'bg-red-100 text-red-800',
          actionLabel: 'Resubmit',
        };
      case 'suspended':
        return {
          icon: AlertCircle,
          label: 'Suspended',
          description: 'Your verification has been suspended. Please contact support.',
          color: 'bg-red-50 border-red-200',
          badgeColor: 'bg-red-100 text-red-800',
          actionLabel: 'Contact Support',
        };
      default:
        return {
          icon: AlertCircle,
          label: 'Unknown',
          description: 'Unable to determine verification status',
          color: 'bg-gray-50 border-gray-200',
          badgeColor: 'bg-gray-100 text-gray-800',
          actionLabel: 'View Details',
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <Card className={cn('border-2', config.color)}>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className={cn('p-3 rounded-lg', config.badgeColor)}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{config.label}</h3>
              <p className="text-sm text-gray-600">{config.description}</p>
            </div>
          </div>
          <Badge className={config.badgeColor}>{config.label}</Badge>
        </div>

        {/* Timeline Info */}
        {(submittedAt || approvedAt) && (
          <div className="mb-4 text-sm text-gray-600 space-y-1">
            {submittedAt && (
              <div>
                Submitted: <span className="font-medium">{new Date(submittedAt).toLocaleDateString()}</span>
              </div>
            )}
            {approvedAt && (
              <div>
                Approved: <span className="font-medium">{new Date(approvedAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        )}

        {/* Rejection Reason */}
        {rejectionReason && (
          <Alert className="mb-4 border-red-300 bg-red-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="font-semibold mb-1">Reason for Rejection</div>
              <div className="text-sm">{rejectionReason}</div>
            </AlertDescription>
          </Alert>
        )}

        {/* Additional Documents Needed */}
        {additionalDocumentsNeeded && additionalDocumentsNeeded.length > 0 && (
          <Alert className="mb-4 border-orange-300 bg-orange-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="font-semibold mb-2">Additional Documents Needed</div>
              <ul className="text-sm space-y-1 list-disc list-inside">
                {additionalDocumentsNeeded.map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Expandable Details */}
        {isExpanded && (
          <div className="mb-4 p-4 bg-gray-50 rounded-lg text-sm text-gray-700">
            <div className="space-y-2">
              <div>
                <strong>Status:</strong> {config.label}
              </div>
              <div>
                <strong>Last Updated:</strong> {new Date().toLocaleDateString()}
              </div>
              <div>
                <strong>Next Steps:</strong>
                {status === 'pending' && 'Start the verification process to get verified.'}
                {status === 'submitted' && 'Wait for our team to review your documents.'}
                {status === 'under_review' && 'Our team is actively reviewing your submission.'}
                {status === 'approved' && 'You are now verified! Enjoy premium features.'}
                {status === 'rejected' && 'Please review the rejection reason and resubmit.'}
                {status === 'suspended' && 'Please contact our support team for assistance.'}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {(status === 'rejected' || status === 'suspended') && onResubmit && (
            <Button
              onClick={onResubmit}
              disabled={isLoading}
              className="gap-2"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  {config.actionLabel}
                </>
              )}
            </Button>
          )}

          {status !== 'pending' && onViewDetails && (
            <Button
              variant="outline"
              onClick={onViewDetails}
              disabled={isLoading}
            >
              View Details
            </Button>
          )}

          {status === 'pending' && onViewDetails && (
            <Button
              onClick={onViewDetails}
              disabled={isLoading}
              className="gap-2"
            >
              <FileText className="h-4 w-4" />
              {config.actionLabel}
            </Button>
          )}

          <Button
            variant="ghost"
            onClick={() => setIsExpanded(!isExpanded)}
            className="ml-auto"
          >
            {isExpanded ? 'Hide' : 'Show'} Details
          </Button>
        </div>
      </div>
    </Card>
  );
}
