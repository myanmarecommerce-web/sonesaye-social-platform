import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ShoppingBag, TrendingUp, Package } from 'lucide-react';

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

interface SalesActivityFeedProps {
  activities: SalesActivity[];
  isLoading?: boolean;
  maxHeight?: string;
}

/**
 * Sales Activity Feed Component
 * Displays real-time sales activities during live shopping
 */
const SalesActivityFeed: React.FC<SalesActivityFeedProps> = ({
  activities,
  isLoading = false,
  maxHeight = 'h-80',
}) => {
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'purchase':
        return <ShoppingBag className="w-4 h-4 text-green-600" />;
      case 'product_pinned':
        return <TrendingUp className="w-4 h-4 text-blue-600" />;
      case 'product_unpinned':
        return <Package className="w-4 h-4 text-gray-600" />;
      case 'stock_updated':
        return <Package className="w-4 h-4 text-orange-600" />;
      default:
        return null;
    }
  };

  const getActivityLabel = (activity: SalesActivity) => {
    switch (activity.activityType) {
      case 'purchase':
        return `${activity.displayName} bought ${activity.quantity} item${activity.quantity !== 1 ? 's' : ''} for ₹${activity.amount}`;
      case 'product_pinned':
        return `${activity.displayName} pinned a product`;
      case 'product_unpinned':
        return `${activity.displayName} unpinned a product`;
      case 'stock_updated':
        return `Stock updated for ${activity.displayName}`;
      default:
        return 'Activity';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'purchase':
        return 'bg-green-50 border-green-200';
      case 'product_pinned':
        return 'bg-blue-50 border-blue-200';
      case 'product_unpinned':
        return 'bg-gray-50 border-gray-200';
      case 'stock_updated':
        return 'bg-orange-50 border-orange-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <Card className="bg-white shadow-lg border-0 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-4 py-3">
        <h3 className="text-white font-semibold text-sm flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          Live Activity
        </h3>
      </div>

      {/* Activity List */}
      <div className={`${maxHeight} overflow-y-auto`}>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          </div>
        ) : activities.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <p className="text-gray-500 text-sm">No activity yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className={`p-3 border-l-4 ${getActivityColor(activity.activityType)} transition-colors hover:bg-opacity-75`}
              >
                <div className="flex gap-3">
                  {/* Avatar */}
                  {activity.displayImage ? (
                    <img
                      src={activity.displayImage}
                      alt={activity.displayName}
                      className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-semibold text-gray-600">
                        {activity.displayName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}

                  {/* Activity Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-xs font-medium text-gray-900 line-clamp-2">
                          {getActivityLabel(activity)}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatTime(new Date(activity.createdAt))}
                        </p>
                      </div>
                      {getActivityIcon(activity.activityType)}
                    </div>

                    {/* Activity Badge */}
                    {activity.activityType === 'purchase' && (
                      <Badge variant="secondary" className="mt-2 text-xs bg-green-100 text-green-800">
                        ✓ Sale Completed
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};

/**
 * Format time to relative format (e.g., "2 minutes ago")
 */
function formatTime(date: Date): string {
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default SalesActivityFeed;
