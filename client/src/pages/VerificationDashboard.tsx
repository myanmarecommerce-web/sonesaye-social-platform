/**
 * Verification Dashboard
 * Displays current verification status, eligibility requirements, and progress
 */

import { useEffect, useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { AlertCircle, CheckCircle2, Clock, FileText, Upload } from 'lucide-react';
import { Link } from 'wouter';

type VerificationStatus = 'pending' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'suspended';

interface VerificationStatusInfo {
  status: VerificationStatus;
  submittedAt?: Date;
  approvedAt?: Date;
  rejectionReason?: string;
  additionalDocumentsNeeded?: string[];
}

export function VerificationDashboard() {
  const { user } = useAuth();
  const [statusInfo, setStatusInfo] = useState<VerificationStatusInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch verification status
  const { data: verificationData, isLoading: isVerificationLoading } = trpc.auth.me.useQuery() as any;

  useEffect(() => {
    if (verificationData) {
      // Extract verification status from user data
      const userData = verificationData as any;
      const status = userData.verificationStatus || 'pending';
      setStatusInfo({
        status: status as VerificationStatus,
        submittedAt: userData.verificationSubmittedAt,
        approvedAt: userData.verificationApprovedAt,
        rejectionReason: userData.verificationRejectionReason,
        additionalDocumentsNeeded: userData.additionalDocumentsNeeded,
      });
      setIsLoading(false);
    }
  }, [verificationData]);

  const getStatusColor = (status: VerificationStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-gray-100 text-gray-800';
      case 'submitted':
        return 'bg-blue-100 text-blue-800';
      case 'under_review':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'suspended':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: VerificationStatus) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="w-5 h-5" />;
      case 'rejected':
      case 'suspended':
        return <AlertCircle className="w-5 h-5" />;
      case 'under_review':
        return <Clock className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  const getStatusLabel = (status: VerificationStatus) => {
    switch (status) {
      case 'pending':
        return 'Not Started';
      case 'submitted':
        return 'Submitted';
      case 'under_review':
        return 'Under Review';
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      case 'suspended':
        return 'Suspended';
      default:
        return 'Unknown';
    }
  };

  const getProgressPercentage = (status: VerificationStatus) => {
    switch (status) {
      case 'pending':
        return 0;
      case 'submitted':
        return 25;
      case 'under_review':
        return 50;
      case 'approved':
        return 100;
      case 'rejected':
      case 'suspended':
        return 0;
      default:
        return 0;
    }
  };

  if (isLoading || isVerificationLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner className="w-8 h-8" />
      </div>
    );
  }

  if (!statusInfo) {
    return (
      <div className="container mx-auto py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Failed to load verification status. Please try again later.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Business Verification</h1>
        <p className="text-gray-600">Complete your verification to unlock all features and build trust with customers</p>
      </div>

      {/* Status Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <CardTitle>Current Status</CardTitle>
              <CardDescription>Your verification progress</CardDescription>
            </div>
            <Badge className={`${getStatusColor(statusInfo.status)} flex items-center gap-2`}>
              {getStatusIcon(statusInfo.status)}
              {getStatusLabel(statusInfo.status)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Progress</span>
              <span className="text-gray-600">{getProgressPercentage(statusInfo.status)}%</span>
            </div>
            <Progress value={getProgressPercentage(statusInfo.status)} className="h-2" />
          </div>

          {/* Status Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {statusInfo.submittedAt && (
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-gray-600">Submitted</p>
                <p className="text-sm text-gray-900">{new Date(statusInfo.submittedAt).toLocaleDateString()}</p>
              </div>
            )}
            {statusInfo.approvedAt && (
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-green-600">Approved</p>
                <p className="text-sm text-green-900">{new Date(statusInfo.approvedAt).toLocaleDateString()}</p>
              </div>
            )}
          </div>

          {/* Rejection Reason */}
          {statusInfo.rejectionReason && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium mb-1">Rejection Reason</p>
                <p>{statusInfo.rejectionReason}</p>
              </AlertDescription>
            </Alert>
          )}

          {/* Additional Documents Needed */}
          {statusInfo.additionalDocumentsNeeded && statusInfo.additionalDocumentsNeeded.length > 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium mb-2">Additional Documents Needed</p>
                <ul className="list-disc list-inside space-y-1">
                  {statusInfo.additionalDocumentsNeeded.map((doc, idx) => (
                    <li key={idx} className="text-sm">
                      {doc}
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Eligibility Requirements */}
      <Card>
        <CardHeader>
          <CardTitle>Eligibility Requirements</CardTitle>
          <CardDescription>What you need to get verified</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Business Registration</p>
                <p className="text-sm text-gray-600">Valid business license or registration certificate</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Owner Identity</p>
                <p className="text-sm text-gray-600">Government-issued ID (passport, national ID, etc.)</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Business Address</p>
                <p className="text-sm text-gray-600">Proof of business location (utility bill, lease agreement)</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Tax Information</p>
                <p className="text-sm text-gray-600">Tax registration or business tax certificate</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-3">
        {statusInfo.status === 'pending' && (
          <Link href="/verification/start">
            <Button size="lg" className="gap-2">
              <Upload className="w-4 h-4" />
              Start Verification
            </Button>
          </Link>
        )}
        {(statusInfo.status === 'rejected' || statusInfo.status === 'suspended') && (
          <Link href="/verification/resubmit">
            <Button size="lg" className="gap-2">
              <Upload className="w-4 h-4" />
              Resubmit Application
            </Button>
          </Link>
        )}
        {statusInfo.status === 'submitted' && (
          <Button size="lg" disabled>
            <Clock className="w-4 h-4 mr-2" />
            Pending Review
          </Button>
        )}
        {statusInfo.status === 'under_review' && (
          <Button size="lg" disabled>
            <Clock className="w-4 h-4 mr-2" />
            Under Review
          </Button>
        )}
        {statusInfo.status === 'approved' && (
          <Button size="lg" disabled variant="outline">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Verified
          </Button>
        )}
      </div>

      {/* Help Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Need Help?</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-3">
            If you have questions about the verification process or need assistance, please contact our support team.
          </p>
          <Button variant="outline" className="w-full">
            Contact Support
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
