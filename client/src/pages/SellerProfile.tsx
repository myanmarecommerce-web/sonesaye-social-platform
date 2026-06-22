import { useState } from 'react';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { Avatar } from '@/components/Avatar';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, MessageCircle, Star, MapPin, Clock, Shield } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';

export default function SellerProfile({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'products' | 'reviews' | 'about'>('products');
  const [offset, setOffset] = useState(0);

  // Fetch seller profile
  const { data: seller, isLoading } = trpc.marketplace.getSellerProfile.useQuery(
    { sellerId: params.id },
    { enabled: !!params.id }
  );

  // Fetch seller products
  const { data: productsData } = trpc.marketplace.getSellerProducts.useQuery(
    { sellerId: params.id, limit: 12, offset },
    { enabled: !!params.id }
  );

  // Fetch seller reviews
  const { data: reviews } = trpc.marketplace.getSellerReviews.useQuery(
    { sellerId: params.id, limit: 10, offset: 0 },
    { enabled: !!params.id }
  );

  // Follow seller mutation
  const followMutation = trpc.marketplace.followSeller.useMutation({
    onSuccess: () => {
      toast.success(seller?.isFollowed ? 'Unfollowed seller' : 'Following seller');
      trpc.useUtils().marketplace.getSellerProfile.invalidate();
    },
  });

  if (isLoading) {
    return (
      <SonesayeLayout headerTitle="Seller Profile">
        <div className="container mx-auto max-w-6xl px-4 py-6">
          <Skeleton className="h-48 mb-6" />
          <Skeleton className="h-96" />
        </div>
      </SonesayeLayout>
    );
  }

  if (!seller) {
    return (
      <SonesayeLayout headerTitle="Seller Profile">
        <div className="container mx-auto max-w-6xl px-4 py-6 text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">Seller not found</h2>
          <button
            onClick={() => navigate('/marketplace')}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            Back to Marketplace
          </button>
        </div>
      </SonesayeLayout>
    );
  }

  return (
    <SonesayeLayout headerTitle={seller.name}>
      <div className="container mx-auto max-w-6xl px-4 py-6">
        {/* Seller Header */}
        <div className="bg-card border border-border rounded-lg p-6 mb-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
            <div className="flex gap-4 items-start">
              <Avatar name={seller.name} src={seller.avatar} size="lg" />
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-foreground">{seller.name}</h1>
                <p className="text-muted-foreground mb-3">{seller.description}</p>

                {/* Stats */}
                <div className="flex flex-wrap gap-6 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Rating</p>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={16}
                          className={i < Math.floor(seller.rating) ? 'fill-accent text-accent' : 'text-muted-foreground'}
                        />
                      ))}
                      <span className="text-sm font-semibold text-foreground ml-1">
                        {seller.rating.toFixed(1)} ({seller.reviewCount})
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Products</p>
                    <p className="text-lg font-semibold text-foreground">{seller.productCount}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Followers</p>
                    <p className="text-lg font-semibold text-foreground">{seller.followerCount}</p>
                  </div>
                </div>

                {/* Info */}
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  {seller.location && (
                    <div className="flex items-center gap-1">
                      <MapPin size={16} />
                      {seller.location}
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Clock size={16} />
                    Joined {seller.joinedAt}
                  </div>
                  {seller.verified && (
                    <div className="flex items-center gap-1 text-secondary">
                      <Shield size={16} />
                      Verified Seller
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                onClick={() => followMutation.mutate({ sellerId: seller.id })}
                className={`flex-1 sm:flex-none px-6 py-2 rounded-lg font-semibold transition-colors ${
                  seller.isFollowed
                    ? 'bg-muted text-foreground hover:bg-muted/80'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                }`}
              >
                {seller.isFollowed ? 'Following' : 'Follow'}
              </button>
              <button className="flex-1 sm:flex-none px-6 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition-colors font-semibold">
                <MessageCircle size={18} className="mx-auto" />
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-border">
          {(['products', 'reviews', 'about'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 font-semibold transition-colors border-b-2 ${
                activeTab === tab
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Content */}
        {activeTab === 'products' && (
          <div>
            {productsData && (productsData as any).length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {(productsData as any).map((product: any) => (
                    <div
                      key={product.id}
                      onClick={() => navigate(`/marketplace/product/${product.id}`)}
                      className="bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                    >
                      <div className="w-full h-40 bg-muted flex items-center justify-center">
                        {product.image ? (
                          <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-3xl">📷</span>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-foreground line-clamp-2 mb-2">{product.name}</h3>
                        <p className="text-lg font-bold text-accent mb-2">${product.price.toFixed(2)}</p>
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-1">
                            <Star size={14} className="fill-accent text-accent" />
                            <span className="text-muted-foreground">{product.rating.toFixed(1)}</span>
                          </div>
                          <span className="text-muted-foreground">{product.sales} sold</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {(productsData as any).length >= 12 && (
                  <div className="text-center">
                    <button
                      onClick={() => setOffset(prev => prev + 12)}
                      className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-semibold"
                    >
                      Load More Products
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No products yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div>
            {reviews && reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map((review: any) => (
                  <div key={review.id} className="bg-card border border-border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={review.authorName} src={review.authorAvatar} size="sm" />
                        <div>
                          <p className="font-semibold text-foreground">{review.authorName}</p>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                size={14}
                                className={i < review.rating ? 'fill-accent text-accent' : 'text-muted-foreground'}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">{review.createdAt}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{review.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No reviews yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'about' && (
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">About This Seller</h3>
            <p className="text-muted-foreground whitespace-pre-wrap mb-6">{seller.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-foreground mb-2">Response Rate</h4>
                <p className="text-2xl font-bold text-accent">{seller.responseRate}%</p>
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-2">Response Time</h4>
                <p className="text-2xl font-bold text-accent">{seller.responseTime}</p>
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-2">Positive Feedback</h4>
                <p className="text-2xl font-bold text-accent">{seller.positiveFeedback}%</p>
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-2">Total Sales</h4>
                <p className="text-2xl font-bold text-accent">{seller.totalSales}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </SonesayeLayout>
  );
}
