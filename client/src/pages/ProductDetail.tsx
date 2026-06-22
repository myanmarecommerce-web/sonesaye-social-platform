import { useState } from 'react';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { Avatar } from '@/components/Avatar';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, Share2, ShoppingCart, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';

export default function ProductDetail({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Fetch product details
  const { data: productDetail, isLoading } = trpc.marketplace.getProductDetail.useQuery(
    { productId: params.id },
    { enabled: !!params.id }
  );
  const product = productDetail?.product as any;

  // Fetch reviews
  const { data: reviews } = trpc.marketplace.getSellerReviews.useQuery(
    { sellerId: params.id, limit: 5, offset: 0 },
    { enabled: !!params.id }
  );

  // Fetch related products
  const { data: relatedProducts } = trpc.marketplace.getFeaturedProducts.useQuery(
    { limit: 4 },
    { enabled: !!params.id }
  );

  // Like product mutation
  const likeMutation = trpc.marketplace.likeProduct.useMutation({
    onSuccess: () => {
      toast.success('Added to favorites');
      trpc.useUtils().marketplace.getProductDetail.invalidate();
    },
  });

  // Add to cart mutation
  const addToCartMutation = { mutate: (_args: any) => toast.success('Added to cart - coming soon'), isPending: false };

  if (isLoading) {
    return (
      <SonesayeLayout headerTitle="Product">
        <div className="container mx-auto max-w-6xl px-4 py-6">
          <Skeleton className="h-96 mb-6" />
          <Skeleton className="h-48" />
        </div>
      </SonesayeLayout>
    );
  }

  if (!product) {
    return (
      <SonesayeLayout headerTitle="Product">
        <div className="container mx-auto max-w-6xl px-4 py-6 text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">Product not found</h2>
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

  const images = product.images || [product.image];
  const currentImage = images[selectedImage];

  return (
    <SonesayeLayout headerTitle={product.name}>
      <div className="container mx-auto max-w-6xl px-4 py-6">
        {/* Back Button */}
        <button
          onClick={() => navigate('/marketplace')}
          className="flex items-center gap-2 text-primary hover:text-primary/80 mb-6"
        >
          <ChevronLeft size={20} />
          Back to Marketplace
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Images */}
          <div>
            {/* Main Image */}
            <div className="bg-muted rounded-lg overflow-hidden mb-4 h-96 flex items-center justify-center relative group">
              {currentImage ? (
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-5xl text-muted-foreground">📷</div>
              )}

              {/* Navigation */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImage((prev) => (prev - 1 + images.length) % images.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-background/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    onClick={() => setSelectedImage((prev) => (prev + 1) % images.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-background/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img: any, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-colors ${
                      selectedImage === idx ? 'border-primary' : 'border-border'
                    }`}
                  >
                    <img src={img} alt={`${product.name} ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            {/* Title & Rating */}
            <h1 className="text-3xl font-bold text-foreground mb-2">{product.name}</h1>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    className={i < Math.floor(product.rating) ? 'fill-accent text-accent' : 'text-muted-foreground'}
                  />
                ))}
              </div>
              <span className="text-sm text-muted-foreground">
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
            </div>

            {/* Price */}
            <div className="mb-6">
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-4xl font-bold text-accent">${product.price.toFixed(2)}</span>
                {product.originalPrice && (
                  <span className="text-lg text-muted-foreground line-through">
                    ${product.originalPrice.toFixed(2)}
                  </span>
                )}
              </div>
              {product.discount && (
                <span className="text-sm font-semibold text-secondary">
                  Save {product.discount}% ({product.savings})
                </span>
              )}
            </div>

            {/* Stock Status */}
            <div className="mb-6">
              <p className={`text-sm font-medium ${product.stock > 0 ? 'text-secondary' : 'text-destructive'}`}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </p>
              <p className="text-xs text-muted-foreground">{product.sales} sold</p>
            </div>

            {/* Seller Info */}
            <div className="bg-card border border-border rounded-lg p-4 mb-6">
              <p className="text-xs font-medium text-muted-foreground mb-3">Sold by</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={product.sellerName} src={product.sellerAvatar} size="md" />
                  <div>
                    <p className="font-semibold text-foreground">{product.sellerName}</p>
                    <p className="text-sm text-muted-foreground">⭐ {product.sellerRating.toFixed(1)}</p>
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/seller/${product.sellerId}`)}
                  className="px-4 py-2 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors"
                >
                  Visit Store
                </button>
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-foreground">Quantity:</label>
                  <div className="flex items-center border border-border rounded-lg">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-3 py-2 text-muted-foreground hover:bg-muted"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-12 text-center bg-transparent text-foreground outline-none"
                      min="1"
                      max={product.stock}
                    />
                    <button
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      className="px-3 py-2 text-muted-foreground hover:bg-muted"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => addToCartMutation.mutate({ productId: product.id, quantity })}
                  disabled={product.stock === 0 || addToCartMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-accent text-accent-foreground rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50 font-semibold"
                >
                  <ShoppingCart size={20} />
                  Add to Cart
                </button>
                <button
                  onClick={() => likeMutation.mutate({ productId: product.id })}
                  className="px-6 py-3 border border-border rounded-lg hover:bg-muted transition-colors"
                >
                  <Heart
                    size={20}
                    className={product.isLiked ? 'fill-destructive text-destructive' : 'text-muted-foreground'}
                  />
                </button>
                <button className="px-6 py-3 border border-border rounded-lg hover:bg-muted transition-colors">
                  <Share2 size={20} className="text-muted-foreground" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="bg-card border border-border rounded-lg p-6 mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-4">Description</h2>
          <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
        </div>

        {/* Reviews */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-6">Customer Reviews</h2>
          {reviews && reviews.length > 0 ? (
            <div className="space-y-4">
              {reviews.map((review: any) => (
                <div key={review.id} className="bg-card border border-border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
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
            <p className="text-center text-muted-foreground py-8">No reviews yet</p>
          )}
        </div>

        {/* Related Products */}
        {relatedProducts && relatedProducts.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-6">Related Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedProducts.map((relatedProduct: any) => (
                <div
                  key={relatedProduct.id}
                  onClick={() => navigate(`/marketplace/product/${relatedProduct.id}`)}
                  className="bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                >
                  <div className="w-full h-40 bg-muted flex items-center justify-center">
                    {relatedProduct.image ? (
                      <img src={relatedProduct.image} alt={relatedProduct.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-3xl">📷</span>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-foreground line-clamp-2 mb-2">{relatedProduct.name}</h3>
                    <p className="text-lg font-bold text-accent">${relatedProduct.price.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </SonesayeLayout>
  );
}
