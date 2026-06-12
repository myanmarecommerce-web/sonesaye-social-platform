/**
 * Live Purchase Notifications Component
 * Real-time purchase feed for live shopping
 */

import React, { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { ShoppingBag, TrendingUp } from 'lucide-react';

export interface LivePurchaseNotificationsProps {
  sessionId: string;
  maxNotifications?: number;
  autoHideDuration?: number;
}

interface PurchaseNotification {
  id: string;
  type: string;
  buyerName?: string;
  productName: string;
  quantity: number;
  totalPrice: number;
  timestamp: Date;
  displayImage?: string;
}

export default function LivePurchaseNotifications({
  sessionId,
  maxNotifications = 5,
  autoHideDuration = 5000,
}: LivePurchaseNotificationsProps) {
  const [notifications, setNotifications] = useState<PurchaseNotification[]>([]);
  const [visibleNotifications, setVisibleNotifications] = useState<string[]>([]);

  // Fetch activity feed
  const { data: activities, isLoading, refetch } = trpc.liveShoppingOverlay.getActivityFeed.useQuery(
    { sessionId, limit: 50 },
    { refetchInterval: 2000 } // Refetch every 2 seconds
  );

  // Process activities into notifications
  useEffect(() => {
    if (activities) {
      const newNotifications = activities
        .filter((activity: any) => activity.type === 'purchase')
        .map((activity: any) => ({
          id: activity.id,
          type: activity.type,
          buyerName: activity.displayName?.split(' ')[0], // First name only
          productName: activity.displayName?.split(' - ')[1] || 'Product',
          quantity: activity.quantity || 1,
          totalPrice: parseFloat(activity.amount || '0'),
          timestamp: new Date(activity.timestamp),
          displayImage: activity.displayImage,
        }));

      // Add new notifications
      newNotifications.forEach((notification: any) => {
        if (!notifications.find((n) => n.id === notification.id)) {
          setNotifications((prev) => [notification, ...prev].slice(0, maxNotifications));
          setVisibleNotifications((prev) => [...prev, notification.id]);

          // Auto-hide after duration
          setTimeout(() => {
            setVisibleNotifications((prev) => prev.filter((id) => id !== notification.id));
          }, autoHideDuration);
        }
      });
    }
  }, [activities]);

  if (isLoading && notifications.length === 0) {
    return (
      <div className="flex items-center justify-center p-4">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {notifications.length === 0 ? (
        <div className="text-center p-4 text-muted-foreground text-sm">
          <p>Waiting for purchases...</p>
        </div>
      ) : (
        notifications.map((notification) => (
          <div
            key={notification.id}
            className={`transition-all duration-300 ${
              visibleNotifications.includes(notification.id)
                ? 'opacity-100 translate-x-0'
                : 'opacity-0 translate-x-full'
            }`}
          >
            <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
              <CardContent className="p-3 flex items-center gap-3">
                {/* Icon */}
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-10 w-10 rounded-full bg-green-100">
                    <ShoppingBag className="h-5 w-5 text-green-600" />
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    {notification.buyerName || 'Someone'} bought{' '}
                    <span className="text-green-600">{notification.productName}</span>
                  </p>
                  <p className="text-xs text-gray-600">
                    {notification.quantity}x • ₭{notification.totalPrice.toLocaleString()}
                  </p>
                </div>

                {/* Badge */}
                <Badge className="flex-shrink-0 bg-green-100 text-green-800 hover:bg-green-100">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Sale
                </Badge>
              </CardContent>
            </Card>
          </div>
        ))
      )}
    </div>
  );
}
