import { useEffect, useRef } from 'react';
import { useRealtimeMessages } from '@/hooks/useRealtimeMessages';
import { CheckCheck, Check } from 'lucide-react';

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  timestamp: number;
  isRead?: boolean;
  isSent: boolean;
}

interface RealtimeMessageDisplayProps {
  conversationId: string;
  messages: Message[];
  currentUserId: string;
  onMessageUpdate?: (messages: Message[]) => void;
}

/**
 * Component that displays messages with realtime updates
 * Automatically updates when new messages arrive via Socket.IO
 */
export function RealtimeMessageDisplay({
  conversationId,
  messages,
  currentUserId,
  onMessageUpdate,
}: RealtimeMessageDisplayProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useRealtimeMessages();

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Notify parent when messages update
  useEffect(() => {
    onMessageUpdate?.(messages);
  }, [messages, onMessageUpdate]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white">
      {messages.length === 0 ? (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <p>No messages yet. Start the conversation!</p>
        </div>
      ) : (
        messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.isSent ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}
          >
            <div
              className={`max-w-xs px-4 py-2 rounded-lg ${
                msg.isSent
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground'
              }`}
            >
              <p className="text-sm">{msg.content}</p>
              <div className="flex items-center justify-between gap-2 mt-1">
                <p className="text-xs opacity-70">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                {msg.isSent && (
                  <div className="flex items-center">
                    {msg.isRead ? (
                      <CheckCheck className="h-3 w-3 opacity-70" />
                    ) : (
                      <Check className="h-3 w-3 opacity-70" />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}
