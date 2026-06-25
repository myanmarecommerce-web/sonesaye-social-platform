/**
 * Notifications Page
 * Full-page notification center with filtering and history
 */

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, Filter, Trash2, CheckCheck, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/_core/hooks/useAuth';

interface Notification {
  id: string;
  userId: string;
  businessId?: string;
  eventType: string;
  channel: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt?: Date | null;
  status: string;
  metadata?: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export function NotificationsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [offset, setOffset] = useState(0);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterChannel, setFilterChannel] = useState<string>('all');
  const [hasMore, setHasMore] = useState(false);

  // Fetch notifications
  const { data: notificationsData, isLoading } = trpc.notifications.getNotifications.useQuery(
    {
      limit: 20,
      offset,
      unreadOnly: filterType === 'unread',
      eventType: filterType !== 'all' && filterType !== 'unread' ? filterType : undefined,
      channel: filterChannel !== 'all' ? (filterChannel as any) : undefined,
    },
    {
      enabled: !!user,
    },
  );

  // Fetch unread count
  const { data: unreadData } = trpc.notifications.getUnreadCount.useQuery(undefined, {
    refetchInterval: 30000,
  });

  // Mutations
  const markAsReadMutation = trpc.notifications.markAsRead.useMutation({
    onSuccess: () => {
      void trpc.useUtils().notifications.getUnreadCount.invalidate();
      void trpc.useUtils().notifications.getNotifications.invalidate();
    },
  });

  const markAllAsReadMutation = trpc.notifications.markAllAsRead.useMutation({
    onSuccess: () => {
      void trpc.useUtils().notifications.getUnreadCount.invalidate();
      void trpc.useUtils().notifications.getNotifications.invalidate();
    },
  });

  const deleteNotificationMutation = trpc.notifications.deleteNotification.useMutation({
    onSuccess: () => {
      void trpc.useUtils().notifications.getNotifications.invalidate();
    },
  });

  const deleteAllNotificationsMutation = trpc.notifications.deleteAllNotifications.useMutation({
    onSuccess: () => {
      void trpc.useUtils().notifications.getNotifications.invalidate();
    },
  });

  // Update notifications
  useEffect(() => {
    if (notificationsData?.data) {
      if (offset === 0) {
        setNotifications(notificationsData.data.notifications);
      } else {
        setNotifications((prev) => [...prev, ...notificationsData.data.notifications]);
      }
      setHasMore(notificationsData.data.hasMore);
    }
  }, [notificationsData, offset]);

  const handleMarkAsRead = async (notificationId: string) => {
    await markAsReadMutation.mutateAsync({ notificationId });
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsReadMutation.mutateAsync();
  };

  const handleDelete = async (notificationId: string) => {
    await deleteNotificationMutation.mutateAsync({ notificationId });
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  };

  const handleDeleteAll = async () => {
    if (confirm(t('notifications.confirmDeleteAll'))) {
      await deleteAllNotificationsMutation.mutateAsync();
      setNotifications([]);
    }
  };

  const handleLoadMore = () => {
    setOffset((prev) => prev + 20);
  };

  const handleFilterChange = () => {
    setOffset(0);
  };

  const getNotificationIcon = (eventType: string) => {
    switch (eventType) {
      case 'verification_submitted':
      case 'verification_under_review':
      case 'verification_approved':
      case 'verification_rejected':
      case 'additional_documents_requested':
      case 'verification_suspended':
        return '📋';
      default:
        return '🔔';
    }
  };

  const getNotificationBadge = (eventType: string) => {
    switch (eventType) {
      case 'verification_approved':
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case 'verification_rejected':
      case 'verification_suspended':
        return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
      case 'verification_submitted':
        return <Badge className="bg-blue-100 text-blue-800">Submitted</Badge>;
      case 'verification_under_review':
        return <Badge className="bg-yellow-100 text-yellow-800">Under Review</Badge>;
      case 'additional_documents_requested':
        return <Badge className="bg-orange-100 text-orange-800">Action Required</Badge>;
      default:
        return <Badge variant="outline">Notification</Badge>;
    }
  };

  const unreadCount = unreadData?.data?.unreadCount || 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="h-6 w-6 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{t('common.notifications')}</h1>
                <p className="text-sm text-gray-500">
                  {unreadCount > 0 ? `${unreadCount} ${t('notifications.unread')}` : t('notifications.allCaughtUp')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMarkAllAsRead}
                  disabled={markAllAsReadMutation.isPending}
                >
                  {markAllAsReadMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCheck className="h-4 w-4 mr-2" />
                  )}
                  {t('notifications.markAllAsRead')}
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDeleteAll}
                  disabled={deleteAllNotificationsMutation.isPending}
                  className="text-red-600 hover:text-red-700"
                >
                  {deleteAllNotificationsMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Trash2 className="h-4 w-4 mr-2" />
                  )}
                  {t('notifications.clearAll')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Filter className="h-4 w-4 text-gray-400" />
            <Select
              value={filterType}
              onValueChange={(value) => {
                setFilterType(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder={t('notifications.filterByType')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('notifications.allNotifications')}</SelectItem>
                <SelectItem value="unread">{t('notifications.unread')}</SelectItem>
                <SelectItem value="verification_submitted">{t('notifications.submitted')}</SelectItem>
                <SelectItem value="verification_under_review">{t('notifications.underReview')}</SelectItem>
                <SelectItem value="verification_approved">{t('notifications.approved')}</SelectItem>
                <SelectItem value="verification_rejected">{t('notifications.rejected')}</SelectItem>
                <SelectItem value="additional_documents_requested">{t('notifications.documentsNeeded')}</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filterChannel}
              onValueChange={(value) => {
                setFilterChannel(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder={t('notifications.filterByChannel')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('notifications.allChannels')}</SelectItem>
                <SelectItem value="in_app">{t('notifications.inApp')}</SelectItem>
                <SelectItem value="email">{t('common.email')}</SelectItem>
                <SelectItem value="admin_alert">{t('notifications.adminAlerts')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading && notifications.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        ) : notifications.length === 0 ? (
          <Card className="p-12 text-center">
            <Bell className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('notifications.noNotifications')}</h3>
            <p className="text-gray-500">{t('notifications.allCaughtUpCheckLater')}</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <Card
                key={notification.id}
                className={cn(
                  'p-4 hover:shadow-md transition-shadow border-l-4',
                  notification.isRead ? 'border-l-gray-200 bg-gray-50' : 'border-l-blue-500 bg-white',
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-2xl">{getNotificationIcon(notification.eventType)}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-gray-900">{notification.title}</h3>
                          {getNotificationBadge(notification.eventType)}
                          {!notification.isRead && (
                            <div className="h-2 w-2 rounded-full bg-blue-500 flex-shrink-0" />
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-600 mb-2">{notification.message}</p>
                    <p className="text-xs text-gray-400">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!notification.isRead && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleMarkAsRead(notification.id)}
                        disabled={markAsReadMutation.isPending}
                        title={t('notifications.markAsRead')}
                      >
                        {markAsReadMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCheck className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(notification.id)}
                      disabled={deleteNotificationMutation.isPending}
                      className="text-red-600 hover:text-red-700"
                      title={t('notifications.deleteNotification')}
                    >
                      {deleteNotificationMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

            {/* Load More */}
            {hasMore && (
              <div className="pt-4 text-center">
                <Button
                  variant="outline"
                  onClick={handleLoadMore}
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Loading...
                    </>
                  ) : (
                    t('notifications.loadMoreNotifications')
                  )
                }
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
