import { useRealtimeReadReceipts } from '@/hooks/useRealtimeReadReceipts';
import { CheckCheck, Check } from 'lucide-react';

interface ReadReceipt {
  userId: string;
  userName: string;
  timestamp: number;
}

interface ReadReceiptStatusProps {
  conversationId: string;
  messageId: string;
  readReceipts?: ReadReceipt[];
  isDelivered?: boolean;
  isRead?: boolean;
}

/**
 * Component that displays read receipt status for a message
 * Shows delivery/read indicators with tooltips
 */
export function ReadReceiptStatus({
  conversationId,
  messageId,
  readReceipts = [],
  isDelivered = false,
  isRead = false,
}: ReadReceiptStatusProps) {
  useRealtimeReadReceipts(conversationId);

  if (!isDelivered && !isRead && readReceipts.length === 0) {
    return null;
  }

  const getStatusIcon = () => {
    if (isRead || readReceipts.length > 0) {
      return <CheckCheck className="h-3 w-3 text-blue-500" />;
    }
    if (isDelivered) {
      return <Check className="h-3 w-3 text-gray-500" />;
    }
    return null;
  };

  const getStatusTooltip = () => {
    if (readReceipts.length > 0) {
      const names = readReceipts.map((r) => r.userName).join(', ');
      return `Read by ${names}`;
    }
    if (isRead) {
      return 'Read';
    }
    if (isDelivered) {
      return 'Delivered';
    }
    return 'Sending...';
  };

  return (
    <div
      className="flex items-center gap-1"
      title={getStatusTooltip()}
    >
      {getStatusIcon()}
    </div>
  );
}
