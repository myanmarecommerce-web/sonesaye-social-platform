import { useEffect, useState } from 'react';

interface PresenceIndicatorProps {
  isOnline: boolean;
  isTyping?: boolean;
  lastSeen?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function PresenceIndicator({
  isOnline,
  isTyping = false,
  lastSeen,
  size = 'md',
}: PresenceIndicatorProps) {
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    if (isTyping) {
      setDisplayText('typing...');
    } else if (isOnline) {
      setDisplayText('Active now');
    } else if (lastSeen) {
      setDisplayText(`Last seen ${lastSeen}`);
    } else {
      setDisplayText('Offline');
    }
  }, [isOnline, isTyping, lastSeen]);

  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <div className={`${sizeClasses[size]} rounded-full ${
          isOnline ? 'bg-secondary' : 'bg-muted-foreground'
        }`} />
        {isTyping && (
          <div className={`${sizeClasses[size]} rounded-full bg-secondary absolute top-0 left-0 animate-pulse`} />
        )}
      </div>
      <span className={`${textSizeClasses[size]} ${
        isOnline ? 'text-secondary font-medium' : 'text-muted-foreground'
      }`}>
        {displayText}
      </span>
    </div>
  );
}

interface TypingIndicatorProps {
  userName: string;
}

export function TypingIndicator({ userName }: TypingIndicatorProps) {
  return (
    <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
      </div>
      <span className="text-sm text-muted-foreground">{userName} is typing...</span>
    </div>
  );
}

interface ReadReceiptProps {
  isRead: boolean;
  isSent: boolean;
  size?: 'sm' | 'md';
}

export function ReadReceipt({ isRead, isSent, size = 'sm' }: ReadReceiptProps) {
  const sizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
  };

  if (!isSent) {
    return (
      <div className={`${sizeClasses[size]} border border-muted-foreground rounded-full`} />
    );
  }

  if (isRead) {
    return (
      <div className="flex gap-0.5">
        <svg className={`${sizeClasses[size]} text-secondary`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
        </svg>
        <svg className={`${sizeClasses[size]} text-secondary -ml-2`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
        </svg>
      </div>
    );
  }

  return (
    <svg className={`${sizeClasses[size]} text-muted-foreground`} fill="currentColor" viewBox="0 0 20 20">
      <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
    </svg>
  );
}
