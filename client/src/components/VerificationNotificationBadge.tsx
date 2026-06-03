/**
 * VerificationNotificationBadge Component
 * Displays verification status notifications in UI
 */

import React from 'react';
import { AlertCircle, CheckCircle, Clock, XCircle, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

interface VerificationNotificationBadgeProps {
  eventType: string;
  title: string;
  message: string;
  isRead?: boolean;
  variant?: 'badge' | 'alert' | 'inline';
  className?: string;
}

export function VerificationNotificationBadge({
  eventType,
  title,
  message,
  isRead = false,
  variant = 'badge',
  className,
}: VerificationNotificationBadgeProps) {
  const getStatusConfig = (type: string) => {
    switch (type) {
      case 'verification_submitted':
        return {
          icon: FileText,
          label: 'Submitted',
          color: 'bg-blue-100 text-blue-800 border-blue-300',
          alertColor: 'border-blue-300 bg-blue-50',
          bgColor: 'bg-blue-50',
        };
      case 'verification_under_review':
        return {
          icon: Clock,
          label: 'Under Review',
          color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
          alertColor: 'border-yellow-300 bg-yellow-50',
          bgColor: 'bg-yellow-50',
        };
      case 'verification_approved':
        return {
          icon: CheckCircle,
          label: 'Approved',
          color: 'bg-green-100 text-green-800 border-green-300',
          alertColor: 'border-green-300 bg-green-50',
          bgColor: 'bg-green-50',
        };
      case 'verification_rejected':
        return {
          icon: XCircle,
          label: 'Rejected',
          color: 'bg-red-100 text-red-800 border-red-300',
          alertColor: 'border-red-300 bg-red-50',
          bgColor: 'bg-red-50',
        };
      case 'additional_documents_requested':
        return {
          icon: AlertCircle,
          label: 'Action Required',
          color: 'bg-orange-100 text-orange-800 border-orange-300',
          alertColor: 'border-orange-300 bg-orange-50',
          bgColor: 'bg-orange-50',
        };
      case 'verification_suspended':
        return {
          icon: AlertCircle,
          label: 'Suspended',
          color: 'bg-red-100 text-red-800 border-red-300',
          alertColor: 'border-red-300 bg-red-50',
          bgColor: 'bg-red-50',
        };
      default:
        return {
          icon: AlertCircle,
          label: 'Notification',
          color: 'bg-gray-100 text-gray-800 border-gray-300',
          alertColor: 'border-gray-300 bg-gray-50',
          bgColor: 'bg-gray-50',
        };
    }
  };

  const config = getStatusConfig(eventType);
  const Icon = config.icon;

  if (variant === 'badge') {
    return (
      <Badge
        className={cn(config.color, 'border', isRead && 'opacity-75', className)}
        variant="outline"
      >
        <Icon className="h-3 w-3 mr-1" />
        {config.label}
      </Badge>
    );
  }

  if (variant === 'alert') {
    return (
      <Alert className={cn(config.alertColor, 'border-2', className)}>
        <Icon className="h-4 w-4" />
        <AlertDescription>
          <div className="font-semibold mb-1">{title}</div>
          <div className="text-sm">{message}</div>
        </AlertDescription>
      </Alert>
    );
  }

  // inline variant
  return (
    <div className={cn('flex items-center gap-2 p-3 rounded-lg', config.bgColor, className)}>
      <Icon className="h-5 w-5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm">{title}</div>
        <div className="text-xs opacity-90 line-clamp-2">{message}</div>
      </div>
    </div>
  );
}
