import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, Trash2, Loader2 } from 'lucide-react';

interface ProductSnapshot {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  primaryImage: string;
  availableStock: number;
  category: string;
}

interface LiveShoppingProductCardProps {
  product: {
    id: string;
    productId: string;
    sessionId: string;
    hostId: string;
    pinnedAt: Date;
    unpinnedAt?: Date;
    isActive: boolean;
    displayOrder: number;
    isPrimary: boolean;
    productSnapshot?: ProductSnapshot;
    impressions: number;
    clicks: number;
    purchases: number;
    totalRevenue: string;
    createdAt: Date;
    updatedAt: Date;
  };
  isHost?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onUnpin?: () => void;
  onPurchase?: (quantity: number) => void;
  isLoading?: boolean;
}

/**
 * Product Card Component for Live Shopping Overlay
 * Displays product information with purchase or unpin actions
 */
const LiveShoppingProductCard: React.FC<LiveShoppingProductCardProps> = ({
  product,
  isHost = false,
  isSelected = false,
  onSelect,
  onUnpin,
  onPurchase,
  isLoading = false,
}) => {
  const [quantity, setQuantity] = useState(1);
  const snapshot = product.productSnapshot;

  if (!snapshot) {
    return null;
  }

  const hasStock = snapshot.availableStock > 0;
  const isPrimary = product.isPrimary;

  return (
    <div
      onClick={onSelect}
      className={`
        p-3 rounded-lg border-2 cursor-pointer transition-all
        ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'}
        ${isPrimary ? 'ring-2 ring-yellow-400' : ''}
      `}
    >
      {/* Product Header */}
      <div className="flex gap-3">
        {/* Product Image */}
        <div className="flex-shrink-0">
          <img
            src={snapshot.primaryImage}
            alt={snapshot.name}
            className="w-16 h-16 object-cover rounded-md"
          />
        </div>

        {/* Product Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <h4 className="font-semibold text-sm text-gray-900 truncate">
                {snapshot.name}
              </h4>
              <p className="text-xs text-gray-600 line-clamp-2 mt-1">
                {snapshot.description}
              </p>
            </div>
            {isPrimary && (
              <Badge variant="secondary" className="flex-shrink-0 bg-yellow-100 text-yellow-800">
                Featured
              </Badge>
            )}
          </div>

          {/* Price and Stock */}
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-baseline gap-1">
              <span className="font-bold text-blue-600 text-sm">
                ₹{snapshot.basePrice.toLocaleString()}
              </span>
              <span className={`text-xs ${hasStock ? 'text-green-600' : 'text-red-600'}`}>
                {snapshot.availableStock > 0 ? `${snapshot.availableStock} left` : 'Out of stock'}
              </span>
            </div>
            <span className="text-xs text-gray-500">
              {product.purchases} sold
            </span>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="flex gap-2 mt-2 text-xs text-gray-600 px-1">
        <span>👁 {product.impressions}</span>
        <span>🖱 {product.clicks}</span>
        <span>💰 ₹{Number(product.totalRevenue).toLocaleString()}</span>
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-2">
        {isHost ? (
          <Button
            variant="destructive"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onUnpin?.();
            }}
            disabled={isLoading}
            className="flex-1 h-8 text-xs"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                Unpinning...
              </>
            ) : (
              <>
                <Trash2 className="w-3 h-3 mr-1" />
                Unpin
              </>
            )}
          </Button>
        ) : (
          <>
            <div className="flex items-center gap-1 flex-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setQuantity(Math.max(1, quantity - 1));
                }}
                disabled={quantity <= 1 || isLoading}
                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-xs disabled:opacity-50"
              >
                −
              </button>
              <input
                type="number"
                min="1"
                max={snapshot.availableStock}
                value={quantity}
                onChange={(e) => setQuantity(Math.min(snapshot.availableStock, Math.max(1, parseInt(e.target.value) || 1)))}
                onClick={(e) => e.stopPropagation()}
                className="w-10 text-center text-xs border border-gray-200 rounded py-1"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setQuantity(Math.min(snapshot.availableStock, quantity + 1));
                }}
                disabled={quantity >= snapshot.availableStock || isLoading}
                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-xs disabled:opacity-50"
              >
                +
              </button>
            </div>
            <Button
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onPurchase?.(quantity);
              }}
              disabled={!hasStock || isLoading}
              className="flex-1 h-8 text-xs bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  Buying...
                </>
              ) : hasStock ? (
                <>
                  <ShoppingCart className="w-3 h-3 mr-1" />
                  Buy
                </>
              ) : (
                'Out of Stock'
              )}
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default LiveShoppingProductCard;
