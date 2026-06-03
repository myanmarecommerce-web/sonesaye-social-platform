/**
 * AdminNotificationAlert Component
 * Displays admin-specific notifications and alerts
 */

import React from 'react';
import { AlertCircle, CheckCircle, Clock, Bell } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface AdminNotificationAlertProps {
  id: string;
  type: 'verification_submitted' | 'pending_review' | 'status_change' | 'system_alert';
  title: string;
  message: string;
  businessName?: string;
  businessId?: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  isRead: boolean;
  metadata?: {
    verificationId?: string;
    userId?: string;
    status?: string;
    reason?: string;
  };
  onMarkAsRead?: (id: string) => void;
  onNavigate?: (path: string) => void;
}

export function AdminNotificationAlert({
  id,
  type,
  title,
  message,
  businessName,
  businessId,
  priority,
  createdAt,
  isRead,
  metadata,
  onMarkAsRead,
  onNavigate,
}: AdminNotificationAlertProps) {
  const getTypeConfig = (t: string) => {
    switch (t) {
      case 'verification_submitted':
        return {
          icon: Bell,
          label: 'New Submission',
          color: 'bg-blue-50 border-blue-200',
          badgeColor: 'bg-blue-100 text-blue-800',
        };
      case 'pending_review':
        return {
          icon: Clock,
          label: 'Pending Review',
          color: 'bg-yellow-50 border-yellow-200',
          badgeColor: 'bg-yellow-100 text-yellow-800',
        };
      case 'status_change':
        return {
          icon: CheckCircle,
          label: 'Status Changed',
          color: 'bg-green-50 border-green-200',
          badgeColor: 'bg-green-100 text-green-800',
        };
      case 'system_alert':
        return {
          icon: AlertCircle,
          label: 'System Alert',
          color: 'bg-red-50 border-red-200',
          badgeColor: 'bg-red-100 text-red-800',
        };
      default:
        return {
          icon: Bell,
          label: 'Notification',
          color: 'bg-gray-50 border-gray-200',
          badgeColor: 'bg-gray-100 text-gray-800',
        };
    }
  };

  const getPriorityConfig = (p: string) => {
    switch (p) {
      case 'high':
        return 'border-l-4 border-l-red-500';
      case 'medium':
        return 'border-l-4 border-l-yellow-500';
      case 'low':
        return 'border-l-4 border-l-blue-500';
      default:
        return 'border-l-4 border-l-gray-500';
    }
  };

  const typeConfig = getTypeConfig(type);
  const TypeIcon = typeConfig.icon;

  return (
    <Card
      className={cn(
        'p-4 hover:shadow-md transition-shadow',
        typeConfig.color,
        getPriorityConfig(priority),
        !isRead && 'bg-opacity-100',
        isRead && 'opacity-75',
      )}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <TypeIcon className="h-5 w-5 flex-shrink-0" />
            <h4 className="font-semibold text-gray-900">{title}</h4>
            {!isRead && (
              <div className="h-2 w-2 rounded-full bg-blue-500 flex-shrink-0" />
            )}
          </div>

          <p className="text-sm text-gray-700 mb-2">{message}</p>

          {/* Business Info */}
          {businessName && (
            <div className="text-xs text-gray-600 mb-2">
              Business: <span className="font-medium">{businessName}</span>
            </div>
          )}

          {/* Metadata */}
          {metadata && (
            <div className="text-xs text-gray-600 space-y-1">
              {metadata.status && (
                <div>
                  Current Status: <span className="font-medium">{metadata.status}</span>
                </div>
              )}
              {metadata.reason && (
                <div>
                  Reason: <span className="font-medium">{metadata.reason}</span>
                </div>
              )}
            </div>
          )}

          {/* Timestamp */}
          <p className="text-xs text-gray-500 mt-2">
            {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge className={typeConfig.badgeColor}>{typeConfig.label}</Badge>
          {type === 'verification_submitted' && onNavigate && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onNavigate(`/admin/verification/${metadata?.verificationId}`)}
            >
              Review
            </Button>
          )}
          {!isRead && onMarkAsRead && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onMarkAsRead(id)}
            >
              Mark Read
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
