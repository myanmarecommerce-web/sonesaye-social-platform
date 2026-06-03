/**
 * Admin Verification Queue Page
 * Lists pending verification requests for admin review
 */

import { useState, useMemo } from 'react';
import { useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { AlertCircle, ChevronLeft } from 'lucide-react';

interface QueueFilters {
  statuses: string[];
  search: string;
  sortBy: 'submittedAt' | 'reviewedAt';
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}

export function AdminVerificationQueue() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();

  // Redirect non-admin users
  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="p-8 max-w-md">
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">You do not have permission to access this page.</p>
          <Button onClick={() => setLocation('/')}>Go Home</Button>
        </Card>
      </div>
    );
  }

  // State
  const [filters, setFilters] = useState<QueueFilters>({
    statuses: ['pending_review'],
    search: '',
    sortBy: 'submittedAt',
    sortOrder: 'desc',
    page: 0,
    limit: 20,
  });

  // Fetch queue
  const { data: queue, isLoading, error } = trpc.adminReview.getQueue.useQuery({
    statuses: filters.statuses as any,
    limit: filters.limit,
    offset: filters.page * filters.limit,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
  });

  // Fetch stats
  const { data: stats } = trpc.adminReview.getStats.useQuery();

  // Handle status filter change
  const handleStatusChange = (status: string) => {
    setFilters((prev) => {
      const newStatuses = prev.statuses.includes(status)
        ? prev.statuses.filter((s) => s !== status)
        : [...prev.statuses, status];

      return { ...prev, statuses: newStatuses, page: 0 };
    });
  };

  // Handle search
  const handleSearch = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value, page: 0 }));
  };

  // Filter queue by search
  const filteredQueue = useMemo(() => {
    if (!queue || !filters.search) return queue?.items || [];

    return (queue?.items || []).filter(
      (item: any) =>
        item.businessName?.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.businessId?.toLowerCase().includes(filters.search.toLowerCase()),
    );
  }, [queue, filters.search]);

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

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Verification Review Queue</h1>
          <p className="text-muted-foreground">Review and manage business verification requests</p>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
            <Card className="p-4">
              <div className="text-sm text-muted-foreground">Pending</div>
              <div className="text-2xl font-bold">{stats.pending_review || 0}</div>
            </Card>
            <Card className="p-4">
              <div className="text-sm text-muted-foreground">Approved</div>
              <div className="text-2xl font-bold text-green-600">{stats.approved || 0}</div>
            </Card>
            <Card className="p-4">
              <div className="text-sm text-muted-foreground">Rejected</div>
              <div className="text-2xl font-bold text-red-600">{stats.rejected || 0}</div>
            </Card>
            <Card className="p-4">
              <div className="text-sm text-muted-foreground">Suspended</div>
              <div className="text-2xl font-bold text-orange-600">{stats.suspended || 0}</div>
            </Card>
            <Card className="p-4">
              <div className="text-sm text-muted-foreground">Total</div>
              <div className="text-2xl font-bold">{stats.total || 0}</div>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card className="p-6 mb-6">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Search</label>
              <Input
                placeholder="Search by business name or ID..."
                value={filters.search}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Status Filter</label>
              <div className="flex flex-wrap gap-2">
                {['pending_review', 'approved', 'rejected', 'suspended'].map((status) => (
                  <Button
                    key={status}
                    variant={filters.statuses.includes(status) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleStatusChange(status)}
                  >
                    {status.replace('_', ' ').toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Sort By</label>
                <Select
                  value={filters.sortBy}
                  onValueChange={(value) =>
                    setFilters((prev) => ({ ...prev, sortBy: value as any, page: 0 }))
                  }
                >
                  <option value="submittedAt">Submitted Date</option>
                  <option value="reviewedAt">Reviewed Date</option>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Order</label>
                <Select
                  value={filters.sortOrder}
                  onValueChange={(value) =>
                    setFilters((prev) => ({ ...prev, sortOrder: value as any, page: 0 }))
                  }
                >
                  <option value="desc">Newest First</option>
                  <option value="asc">Oldest First</option>
                </Select>
              </div>
            </div>
          </div>
        </Card>

        {/* Queue List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : error ? (
            <Card className="p-6 bg-destructive/10 border-destructive/20">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-destructive">Error loading queue</h3>
                  <p className="text-sm text-destructive/80">{error.message}</p>
                </div>
              </div>
            </Card>
              ) : filteredQueue && (queue?.items || []).length > 0 ? (
            <>
              {filteredQueue.map((request: any) => (
                <Card key={request.id} className="p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{request.businessName}</h3>
                        <Badge className={getStatusColor(request.status)}>
                          {request.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground mb-4">
                        <div>
                          <span className="font-medium">Business ID:</span> {request.businessId}
                        </div>
                        <div>
                          <span className="font-medium">Type:</span> {request.businessType}
                        </div>
                        <div>
                          <span className="font-medium">Submitted:</span>{' '}
                          {new Date(request.submittedAt).toLocaleDateString()}
                        </div>
                        <div>
                          <span className="font-medium">Documents:</span>{' '}
                          {request.documentCount || 0} uploaded
                        </div>
                      </div>

                      {request.rejectionReason && (
                        <div className="bg-red-50 border border-red-200 rounded p-3 text-sm mb-4">
                          <span className="font-medium text-red-900">Rejection Reason:</span>
                          <p className="text-red-800">{request.rejectionReason}</p>
                        </div>
                      )}
                    </div>

                    <Button
                      onClick={() => setLocation(`/admin/verifications/${request.id}`)}
                      className="flex-shrink-0"
                    >
                      Review
                    </Button>
                  </div>
                </Card>
              ))}

              {/* Pagination */}
              <div className="flex justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  disabled={filters.page === 0}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </Button>

                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    Page {filters.page + 1}
                  </span>
                </div>

                <Button
                  variant="outline"
                  disabled={!filteredQueue || filteredQueue.length < filters.limit}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            </>
                        ) : (
                <Card className="p-12 text-center">
                  <p className="text-muted-foreground">
                    {filters.search ? 'No matching verification requests found' : 'No verification requests found'}
                  </p>
                </Card>
              )}
        </div>
      </div>
    </div>
  );
}
