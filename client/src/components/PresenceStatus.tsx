import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';

interface PresenceStatusProps {
  userId: string;
  userName?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Component that displays online/offline status for a user
 * Shows a colored dot indicator with optional label
 */
export function PresenceStatus({
  userId,
  userName,
  showLabel = false,
  size = 'md',
}: PresenceStatusProps) {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Listen for presence updates
    const handleUserOnline = (data: { userId: string }) => {
      if (data.userId === userId) {
        setIsOnline(true);
      }
    };

    const handleUserOffline = (data: { userId: string }) => {
      if (data.userId === userId) {
        setIsOnline(false);
      }
    };

    socket.on('user.online', handleUserOnline);
    socket.on('user.offline', handleUserOffline);

    return () => {
      socket.off('user.online', handleUserOnline);
      socket.off('user.offline', handleUserOffline);
    };
  }, [userId]);

  const sizeClasses = {
    sm: 'h-2 w-2',
    md: 'h-3 w-3',
    lg: 'h-4 w-4',
  };

  return (
    <div className="flex items-center gap-2">
      <div
        className={`${sizeClasses[size]} rounded-full ${
          isOnline ? 'bg-green-500' : 'bg-gray-400'
        }`}
      />
      {showLabel && (
        <span className="text-xs text-muted-foreground">
          {userName} is {isOnline ? 'online' : 'offline'}
        </span>
      )}
    </div>
  );
}
