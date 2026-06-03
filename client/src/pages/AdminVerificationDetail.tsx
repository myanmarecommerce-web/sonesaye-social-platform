/**
 * Admin Verification Detail Page
 * View and review detailed verification request information
 */

import { useState } from 'react';
import { useLocation } from 'wouter';

import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, ChevronLeft, Download } from 'lucide-react';
import { useParams as useWouterParams } from 'wouter';

interface ReviewAction {
  type: 'approve' | 'reject' | 'request_documents' | 'suspend';
  reason?: string;
  documentsRequested?: string[];
}

export function AdminVerificationDetail() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const params = useWouterParams() as any;
  const verificationId = params?.id as string;

  // Redirect non-admin users
  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="p-8 max-w-md">
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">You do not have permission to access this page.</p>
          <Button onClick={() => setLocation('/admin/verifications')}>Back to Queue</Button>
        </Card>
      </div>
    );
  }

  // State
  const [action, setAction] = useState<ReviewAction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch verification details
  const { data: verification, isLoading, error } = trpc.adminReview.getDetails.useQuery({
    requestId: verificationId,
  });

  // Mutations
  const approveMutation = trpc.adminReview.approve.useMutation();
  const rejectMutation = trpc.adminReview.reject.useMutation();
  const requestDocsMutation = trpc.adminReview.requestDocuments.useMutation();
  const suspendMutation = trpc.adminReview.suspend.useMutation();

  // Handle review action
  const handleReviewAction = async (reviewAction: ReviewAction) => {
    if (!verificationId) return;

    setIsSubmitting(true);
    try {
      switch (reviewAction.type) {
        case 'approve':
          await approveMutation.mutateAsync({ requestId: verificationId });
          break;
        case 'reject':
          await rejectMutation.mutateAsync({
            requestId: verificationId,
            reason: reviewAction.reason || 'Rejected by admin',
          });
          break;
        case 'request_documents':
          await requestDocsMutation.mutateAsync({
            requestId: verificationId,
            reason: reviewAction.reason || 'Additional documents requested',
            documentTypes: (reviewAction.documentsRequested || []) as any,
          });
          break;
        case 'suspend':
          await suspendMutation.mutateAsync({
            requestId: verificationId,
            reason: reviewAction.reason || 'Suspended for investigation',
          });
          break;
      }
      setAction(null);
      setLocation('/admin/verifications');
    } catch (err) {
      console.error('Error performing review action:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_review':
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (error || !verification) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => setLocation('/admin/verifications')}
            className="mb-6"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Queue
          </Button>

          <Card className="p-6 bg-destructive/10 border-destructive/20">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-destructive">Error loading verification</h3>
                <p className="text-sm text-destructive/80">{error?.message || 'Unknown error'}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => setLocation('/admin/verifications')}
            className="mb-4"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Queue
          </Button>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">{(verification as any).businessName}</h1>
              <p className="text-muted-foreground">ID: {(verification as any).businessId}</p>
            </div>
            <Badge className={getStatusColor((verification as any).status)}>
              {(verification as any).status.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>
        </div>

        {/* Business Information */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Business Information</h2>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <span className="text-sm text-muted-foreground">Business Name</span>
              <p className="font-medium">{(verification as any).businessName}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Business Type</span>
              <p className="font-medium">{(verification as any).businessType}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Business ID</span>
              <p className="font-medium">{(verification as any).businessId}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Registration Number</span>
              <p className="font-medium">{(verification as any).registrationNumber || 'N/A'}</p>
            </div>
          </div>
        </Card>

        {/* Owner Information */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Owner Information</h2>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <span className="text-sm text-muted-foreground">Owner Name</span>
              <p className="font-medium">{(verification as any).ownerName || 'N/A'}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Owner Email</span>
              <p className="font-medium">{(verification as any).ownerEmail || 'N/A'}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Owner Phone</span>
              <p className="font-medium">{(verification as any).ownerPhone || 'N/A'}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">Owner Address</span>
              <p className="font-medium">{(verification as any).ownerAddress || 'N/A'}</p>
            </div>
          </div>
        </Card>

        {/* Documents */}
        {(verification as any).documents && (verification as any).documents.length > 0 && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Uploaded Documents</h2>
            <div className="space-y-3">
              {(verification as any).documents.map((doc: any) => (
                <div key={doc.id} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-medium">{doc.documentType.replace('_', ' ').toUpperCase()}</p>
                    <p className="text-sm text-muted-foreground">
                      {doc.fileName} ({(doc.fileSize / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  </div>
                  {doc.storageUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(doc.storageUrl, '_blank')}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      View
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Verification History */}
        {(verification as any).history && (verification as any).history.length > 0 && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Verification History</h2>
            <div className="space-y-3">
              {(verification as any).history.map((entry: any, idx: number) => (
                <div key={idx} className="border-l-2 border-muted pl-4 py-2">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium">{entry.status.replace('_', ' ').toUpperCase()}</p>
                    <span className="text-sm text-muted-foreground">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {entry.reason && <p className="text-sm text-muted-foreground">{entry.reason}</p>}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Review Actions */}
        {(verification as any).status === 'pending_review' && (
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Review Actions</h2>

            {action ? (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Reason</label>
                  <Textarea
                    placeholder="Enter reason for this action..."
                    value={action.reason || ''}
                    onChange={(e) => setAction({ ...action, reason: e.target.value })}
                    rows={4}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() => handleReviewAction(action)}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? <Spinner className="h-4 w-4 mr-2" /> : null}
                    Confirm {action.type.replace('_', ' ').toUpperCase()}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setAction(null)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => setAction({ type: 'approve' })}
                  className="bg-green-600 hover:bg-green-700"
                >
                  Approve
                </Button>
                <Button
                  onClick={() => setAction({ type: 'reject' })}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Reject
                </Button>
                <Button
                  onClick={() => setAction({ type: 'request_documents' })}
                  variant="outline"
                >
                  Request Documents
                </Button>
                <Button
                  onClick={() => setAction({ type: 'suspend' })}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  Suspend
                </Button>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
