import { useEffect, useState } from 'react';
import { Bell, X, MessageSquare, Users, Heart } from 'lucide-react';
import { toast } from 'sonner';

interface ChatNotification {
  id: string;
  type: 'message' | 'group' | 'reaction' | 'mention';
  title: string;
  message: string;
  avatar?: string;
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

interface ChatNotificationsProps {
  userId: string;
  onNotificationClick?: (notification: ChatNotification) => void;
}

export function ChatNotifications({
  userId,
  onNotificationClick,
}: ChatNotificationsProps) {
  const [notifications, setNotifications] = useState<ChatNotification[]>([]);
  const [showPanel, setShowPanel] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Simulate real-time notifications
  useEffect(() => {
    const handleNewNotification = (notification: ChatNotification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);

      // Show toast for new message
      if (notification.type === 'message') {
        toast.info(`New message from ${notification.title}`, {
          description: notification.message,
        });
      }
    };

    // Listen for notifications (would be WebSocket in production)
    window.addEventListener('chat:notification', (e: any) => {
      handleNewNotification(e.detail);
    });

    return () => {
      window.removeEventListener('chat:notification', handleNewNotification as any);
    };
  }, []);

  const handleMarkAsRead = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const handleDeleteNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const handleClearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'message':
        return <MessageSquare size={16} className="text-blue-500" />;
      case 'group':
        return <Users size={16} className="text-purple-500" />;
      case 'reaction':
        return <Heart size={16} className="text-red-500" />;
      case 'mention':
        return <MessageSquare size={16} className="text-orange-500" />;
      default:
        return <Bell size={16} className="text-muted-foreground" />;
    }
  };

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        className="relative p-2 hover:bg-muted rounded-lg transition-colors"
      >
        <Bell size={20} className="text-muted-foreground" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {showPanel && (
        <div className="absolute right-0 top-12 w-96 max-h-96 bg-card border border-border rounded-lg shadow-lg flex flex-col z-50">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h3 className="font-bold text-foreground">Notifications</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-primary hover:text-primary/80 font-medium"
                >
                  Mark all as read
                </button>
              )}
              <button
                onClick={() => setShowPanel(false)}
                className="p-1 hover:bg-muted rounded transition-colors"
              >
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto">
            {notifications.length > 0 ? (
              <div className="space-y-1 p-2">
                {notifications.map(notification => (
                  <div
                    key={notification.id}
                    onClick={() => {
                      handleMarkAsRead(notification.id);
                      onNotificationClick?.(notification);
                    }}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      notification.read
                        ? 'hover:bg-muted'
                        : 'bg-primary/5 hover:bg-primary/10'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {getNotificationIcon(notification.type)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold text-foreground truncate ${
                          !notification.read ? 'font-bold' : ''
                        }`}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {notification.timestamp}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNotification(notification.id);
                        }}
                        className="flex-shrink-0 p-1 hover:bg-destructive/10 rounded transition-colors"
                      >
                        <X size={14} className="text-muted-foreground" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-center p-4">
                <p className="text-muted-foreground">No notifications</p>
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-3 border-t border-border">
              <button
                onClick={handleClearAll}
                className="w-full text-xs text-muted-foreground hover:text-foreground font-medium py-2 transition-colors"
              >
                Clear all notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Hook for sending notifications
export function useChatNotifications() {
  const sendNotification = (notification: ChatNotification) => {
    const event = new CustomEvent('chat:notification', { detail: notification });
    window.dispatchEvent(event);
  };

  return { sendNotification };
}
