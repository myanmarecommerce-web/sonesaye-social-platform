import React, { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ShoppingCart, X } from 'lucide-react';
import ProductCard from './LiveShoppingProductCard';
import SalesActivityFeed from './SalesActivityFeed';

interface LiveShoppingOverlayProps {
  sessionId: string;
  isHost?: boolean;
  enabled?: boolean;
}

interface PinnedProduct {
  id: string;
  productId: string;
  sessionId: string;
  hostId: string;
  pinnedAt: Date;
  unpinnedAt?: Date;
  isActive: boolean;
  displayOrder: number;
  isPrimary: boolean;
  productSnapshot?: {
    id: string;
    name: string;
    description: string;
    basePrice: number;
    primaryImage: string;
    availableStock: number;
    category: string;
  };
  impressions: number;
  clicks: number;
  purchases: number;
  totalRevenue: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SalesActivity {
  id: string;
  sessionId: string;
  activityType: 'product_pinned' | 'product_unpinned' | 'purchase' | 'stock_updated';
  productId?: string;
  pinnedProductId?: string;
  buyerId?: string;
  quantity?: number;
  amount?: string;
  displayName: string;
  displayImage?: string;
  isPublic: boolean;
  isNotifiable: boolean;
  metadata?: Record<string, any>;
  createdAt: Date;
}

/**
 * Live Shopping Overlay Layer
 * Displays pinned products and sales activity during live streams
 * Can be enabled/disabled independently without affecting video player or chat
 */
const LiveShoppingOverlay: React.FC<LiveShoppingOverlayProps> = ({
  sessionId,
  isHost = false,
  enabled = true,
}) => {
  const { user } = useAuth();
  const [pinnedProducts, setPinnedProducts] = useState<PinnedProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<PinnedProduct | null>(null);
  const [showActivityFeed, setShowActivityFeed] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // tRPC queries
  const { data: productsData, isLoading: productsLoading, refetch: refetchProducts } =
    trpc.liveShopping.getPinnedProducts.useQuery(
      { sessionId, limit: 5, offset: 0 },
      { enabled: enabled && !!sessionId }
    );

  const { data: activityData, isLoading: activityLoading, refetch: refetchActivity } =
    trpc.liveShopping.getSalesActivity.useQuery(
      { sessionId, limit: 20, offset: 0 },
      { enabled: enabled && !!sessionId }
    );

  // tRPC mutations
  const pinProductMutation = trpc.liveShopping.pinProduct.useMutation();
  const unpinProductMutation = trpc.liveShopping.unpinProduct.useMutation();
  const purchaseProductMutation = trpc.liveShopping.purchaseProduct.useMutation();

  // Update pinned products when data changes
  useEffect(() => {
    if (productsData) {
      setPinnedProducts(productsData);
    }
  }, [productsData]);

  // Handle product pinning (Host only)
  const handlePinProduct = useCallback(
    async (productId: string, isPrimary: boolean = false) => {
      if (!isHost || !user) return;

      setIsLoading(true);
      try {
        await pinProductMutation.mutateAsync({
          sessionId,
          productId,
          isPrimary,
        });
        refetchProducts();
      } catch (error) {
        console.error('Failed to pin product:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [isHost, user, sessionId, pinProductMutation, refetchProducts]
  );

  // Handle product unpinning (Host only)
  const handleUnpinProduct = useCallback(
    async (pinnedProductId: string) => {
      if (!isHost || !user) return;

      setIsLoading(true);
      try {
        await unpinProductMutation.mutateAsync({
          pinnedProductId,
          reason: 'manual',
        });
        refetchProducts();
        setSelectedProduct(null);
      } catch (error) {
        console.error('Failed to unpin product:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [isHost, user, unpinProductMutation, refetchProducts]
  );

  // Handle product purchase
  const handlePurchaseProduct = useCallback(
    async (pinnedProductId: string, quantity: number) => {
      if (!user) return;

      setIsLoading(true);
      try {
        await purchaseProductMutation.mutateAsync({
          pinnedProductId,
          quantity,
        });
        refetchProducts();
        refetchActivity();
        setSelectedProduct(null);
      } catch (error) {
        console.error('Failed to purchase product:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [user, purchaseProductMutation, refetchProducts, refetchActivity]
  );

  if (!enabled) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-sm">
      {/* Main Overlay Container */}
      <div className="space-y-4">
        {/* Pinned Products Section */}
        {pinnedProducts.length > 0 && (
          <Card className="bg-white shadow-lg border-0 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-white" />
                <h3 className="text-white font-semibold">Live Shopping</h3>
                <Badge variant="secondary" className="ml-2">
                  {pinnedProducts.length}
                </Badge>
              </div>
              <button
                onClick={() => setShowActivityFeed(!showActivityFeed)}
                className="text-white hover:bg-white/20 p-1 rounded transition-colors"
              >
                {showActivityFeed ? '✓' : '○'}
              </button>
            </div>

            {/* Products Grid */}
            <div className="p-3 space-y-2 max-h-96 overflow-y-auto">
              {productsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                </div>
              ) : (
                pinnedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isHost={isHost}
                    isSelected={selectedProduct?.id === product.id}
                    onSelect={() => setSelectedProduct(product)}
                    onUnpin={() => handleUnpinProduct(product.id)}
                    onPurchase={(quantity) => handlePurchaseProduct(product.id, quantity)}
                    isLoading={isLoading}
                  />
                ))
              )}
            </div>
          </Card>
        )}

        {/* Sales Activity Feed */}
        {showActivityFeed && activityData && activityData.length > 0 && (
          <SalesActivityFeed
            activities={activityData}
            isLoading={activityLoading}
            maxHeight="h-64"
          />
        )}

        {/* Empty State */}
        {!productsLoading && pinnedProducts.length === 0 && (
          <Card className="bg-white shadow-lg border-0 p-4 text-center">
            <p className="text-gray-500 text-sm">No products pinned yet</p>
            {isHost && (
              <p className="text-gray-400 text-xs mt-2">Pin products to start selling</p>
            )}
          </Card>
        )}
      </div>

      {/* Selected Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="bg-white shadow-2xl border-0 w-full max-w-md mx-4">
            <div className="relative">
              {/* Close Button */}
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute top-3 right-3 bg-gray-100 hover:bg-gray-200 p-2 rounded-full transition-colors z-10"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Product Image */}
              {selectedProduct.productSnapshot?.primaryImage && (
                <img
                  src={selectedProduct.productSnapshot.primaryImage}
                  alt={selectedProduct.productSnapshot.name}
                  className="w-full h-64 object-cover"
                />
              )}

              {/* Product Details */}
              <div className="p-4 space-y-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {selectedProduct.productSnapshot?.name}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {selectedProduct.productSnapshot?.description}
                  </p>
                </div>

                {/* Price and Stock */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-blue-600">
                      ₹{selectedProduct.productSnapshot?.basePrice}
                    </p>
                    <p className="text-xs text-gray-500">
                      Stock: {selectedProduct.productSnapshot?.availableStock}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-600">
                      {selectedProduct.purchases} sold
                    </p>
                    <p className="text-xs text-gray-600">
                      ₹{selectedProduct.totalRevenue} revenue
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  {isHost ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleUnpinProduct(selectedProduct.id)}
                      disabled={isLoading}
                      className="flex-1"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Unpinning...
                        </>
                      ) : (
                        'Unpin Product'
                      )}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handlePurchaseProduct(selectedProduct.id, 1)}
                      disabled={
                        isLoading ||
                        !selectedProduct.productSnapshot?.availableStock ||
                        selectedProduct.productSnapshot.availableStock <= 0
                      }
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Purchasing...
                        </>
                      ) : selectedProduct.productSnapshot?.availableStock && selectedProduct.productSnapshot.availableStock > 0 ? (
                        <>
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          Buy Now
                        </>
                      ) : (
                        'Out of Stock'
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default LiveShoppingOverlay;
