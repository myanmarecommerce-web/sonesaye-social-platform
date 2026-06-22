import { useState } from 'react';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, MessageCircle, Trash2, Check, X } from 'lucide-react';
import { toast } from 'sonner';

export default function ReviewsManagement() {
  const { user } = useAuth();
  const [filterType, setFilterType] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'helpful' | 'rating'>('newest');
  const [selectedReview, setSelectedReview] = useState<string | null>(null);
  const [response, setResponse] = useState('');

  // Fetch reviews
  const { data: reviews, isLoading } = trpc.marketplace.getSellerReviewsForManagement.useQuery(
    { userId: user?.id || '', status: filterType },
    { enabled: !!user?.id }
  );

  // Fetch review analytics
  const { data: analytics } = trpc.marketplace.getReviewAnalytics.useQuery(
    { userId: user?.id || '' },
    { enabled: !!user?.id }
  );

  // Approve review mutation
  const approveMutation = trpc.marketplace.approveReview.useMutation({
    onSuccess: () => {
      toast.success('Review approved');
      trpc.useUtils().marketplace.getSellerReviewsForManagement.invalidate();
      trpc.useUtils().marketplace.getReviewAnalytics.invalidate();
    },
  });

  // Reject review mutation
  const rejectMutation = trpc.marketplace.rejectReview.useMutation({
    onSuccess: () => {
      toast.success('Review rejected');
      trpc.useUtils().marketplace.getSellerReviewsForManagement.invalidate();
      trpc.useUtils().marketplace.getReviewAnalytics.invalidate();
    },
  });

  // Respond to review mutation
  const respondMutation = trpc.marketplace.respondToReview.useMutation({
    onSuccess: () => {
      toast.success('Response posted');
      trpc.useUtils().marketplace.getSellerReviewsForManagement.invalidate();
      setSelectedReview(null);
      setResponse('');
    },
  });

  if (isLoading) {
    return (
      <SonesayeLayout headerTitle="Reviews Management">
        <div className="container mx-auto max-w-6xl px-4 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </SonesayeLayout>
    );
  }

  const sortedReviews = reviews ? [...reviews.reviews].sort((a: any, b: any) => {
    if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortBy === 'helpful') return (b.helpfulCount || 0) - (a.helpfulCount || 0);
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0;
  }) : [];

  return (
    <SonesayeLayout headerTitle="Reviews Management">
      <div className="container mx-auto max-w-6xl px-4 py-6">
        {/* Analytics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Average Rating</p>
            <div className="flex items-center gap-2">
              <p className="text-3xl font-bold text-foreground">{analytics?.averageRating.toFixed(1) || '0'}</p>
              <Star size={20} className="fill-accent text-accent" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Total Reviews</p>
            <p className="text-3xl font-bold text-foreground">{analytics?.totalReviews || 0}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Pending Approval</p>
            <p className="text-3xl font-bold text-accent">{analytics?.pendingCount || 0}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Response Rate</p>
            <p className="text-3xl font-bold text-secondary">{analytics?.responseRate || 0}%</p>
          </div>
        </div>

        {/* Rating Distribution */}
        {analytics && (
          <div className="bg-card border border-border rounded-lg p-6 mb-8">
            <h3 className="text-lg font-bold text-foreground mb-4">Rating Distribution</h3>
            <div className="space-y-3">
              {[5, 4, 3, 2, 1].map(rating => (
                <div key={rating} className="flex items-center gap-3">
                  <span className="w-12 text-sm font-medium text-foreground">{rating} ⭐</span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all"
                      style={{
                        width: `${analytics.ratingDistribution[rating] || 0}%`,
                      }}
                    />
                  </div>
                  <span className="w-12 text-right text-sm text-muted-foreground">
                    {analytics.ratingDistribution[rating] || 0}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="px-4 py-2 bg-muted text-foreground rounded-lg outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Reviews</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-4 py-2 bg-muted text-foreground rounded-lg outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="newest">Newest First</option>
            <option value="helpful">Most Helpful</option>
            <option value="rating">Highest Rating</option>
          </select>
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {sortedReviews.length > 0 ? (
            sortedReviews.map((review: any) => (
              <div key={review.id} className="bg-card border border-border rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                        {review.authorAvatar ? (
                          <img src={review.authorAvatar} alt={review.authorName} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          <span className="text-lg">👤</span>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{review.authorName}</p>
                        <p className="text-xs text-muted-foreground">{review.createdAt}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={16}
                          className={i < review.rating ? 'fill-accent text-accent' : 'text-muted-foreground'}
                        />
                      ))}
                      <span className="text-sm font-semibold text-foreground ml-2">{review.title}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {review.status === 'pending' && (
                      <>
                        <button
                          onClick={() => approveMutation.mutate({ reviewId: review.id })}
                          className="p-2 bg-secondary/10 text-secondary rounded-lg hover:bg-secondary/20 transition-colors"
                        >
                          <Check size={18} />
                        </button>
                        <button
                          onClick={() => rejectMutation.mutate({ reviewId: review.id })}
                          className="p-2 bg-destructive/10 text-destructive rounded-lg hover:bg-destructive/20 transition-colors"
                        >
                          <X size={18} />
                        </button>
                      </>
                    )}
                    <button className="p-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <p className="text-muted-foreground mb-4">{review.comment}</p>

                {/* Seller Response */}
                {review.sellerResponse ? (
                  <div className="bg-muted/50 rounded-lg p-4 mb-4">
                    <p className="text-xs font-semibold text-foreground mb-2">Your Response</p>
                    <p className="text-sm text-muted-foreground">{review.sellerResponse}</p>
                  </div>
                ) : (
                  <button
                    onClick={() => setSelectedReview(review.id)}
                    className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors mb-4"
                  >
                    <MessageCircle size={16} />
                    Respond to Review
                  </button>
                )}

                {/* Response Form */}
                {selectedReview === review.id && (
                  <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                    <textarea
                      value={response}
                      onChange={(e) => setResponse(e.target.value)}
                      placeholder="Write your response..."
                      rows={3}
                      className="w-full bg-background text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary resize-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedReview(null);
                          setResponse('');
                        }}
                        className="flex-1 px-4 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition-colors font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => respondMutation.mutate({ reviewId: review.id, response })}
                        disabled={!response.trim() || respondMutation.isPending}
                        className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium disabled:opacity-50"
                      >
                        {respondMutation.isPending ? 'Posting...' : 'Post Response'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Helpful Count */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-4 border-t border-border">
                  <span>{review.helpfulCount || 0} found this helpful</span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No reviews found</p>
            </div>
          )}
        </div>
      </div>
    </SonesayeLayout>
  );
}
