import { useRealtimeTyping } from '@/hooks/useRealtimeTyping';

interface TypingUser {
  userId: string;
  userName: string;
}

interface TypingIndicatorProps {
  conversationId: string;
}

/**
 * Component that displays typing indicators for users in a conversation
 * Shows "User is typing..." with animated dots
 */
export function TypingIndicator({ conversationId }: TypingIndicatorProps) {
  const { typingUsers } = useRealtimeTyping(conversationId);

  if (typingUsers.length === 0) {
    return null;
  }

  const typingText =
    typingUsers.length === 1
      ? `${typingUsers[0].userName} is typing`
      : `${typingUsers.length} people are typing`;

  return (
    <div className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground">
      <span>{typingText}</span>
      <span className="flex gap-1">
        <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" />
        <span
          className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce"
          style={{ animationDelay: '0.1s' }}
        />
        <span
          className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce"
          style={{ animationDelay: '0.2s' }}
        />
      </span>
    </div>
  );
}
