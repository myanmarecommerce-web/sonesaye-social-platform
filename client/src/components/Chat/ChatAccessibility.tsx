import { useEffect, useRef } from 'react';

interface ChatAccessibilityProps {
  messageCount?: number;
  unreadCount?: number;
}

export function ChatAccessibilityProvider({ messageCount = 0, unreadCount = 0 }: ChatAccessibilityProps) {
  const announcerRef = useRef<HTMLDivElement>(null);

  // Announce unread message count
  useEffect(() => {
    if (announcerRef.current && unreadCount > 0) {
      announcerRef.current.textContent = `You have ${unreadCount} unread message${unreadCount !== 1 ? 's' : ''}`;
    }
  }, [unreadCount]);

  return (
    <>
      {/* Screen reader announcements */}
      <div
        ref={announcerRef}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      />

      {/* Chat container with proper ARIA attributes */}
      <div
        role="region"
        aria-label="Chat messages"
        data-chat-container
        className="space-y-4"
      >
        {/* Messages will be rendered here */}
      </div>
    </>
  );
}

// Accessible message component
interface AccessibleMessageProps {
  id: string;
  author: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
  isRead?: boolean;
}

export function AccessibleMessage({
  id,
  author,
  content,
  timestamp,
  isOwn,
  isRead = true,
}: AccessibleMessageProps) {
  return (
    <div
      id={`message-${id}`}
      role="article"
      aria-label={`Message from ${author} at ${timestamp}`}
      className={`p-4 rounded-lg ${isOwn ? 'bg-primary/10' : 'bg-muted'}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <p className="font-semibold text-foreground">{author}</p>
          <p className="text-foreground mt-1">{content}</p>
          <p className="text-xs text-muted-foreground mt-2">{timestamp}</p>
        </div>

        {isOwn && !isRead && (
          <div
            aria-label="Message not read"
            className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-1"
          />
        )}
      </div>
    </div>
  );
}

// Accessible input component
interface AccessibleMessageInputProps {
  onSend?: (message: string) => void;
  disabled?: boolean;
}

export function AccessibleMessageInput({
  onSend,
  disabled = false,
}: AccessibleMessageInputProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Send on Ctrl/Cmd + Enter
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      const message = inputRef.current?.value.trim();
      if (message) {
        onSend?.(message);
        if (inputRef.current) inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor="message-input" className="text-sm font-medium text-foreground">
        Message
      </label>
      <textarea
        id="message-input"
        ref={inputRef}
        onKeyDown={handleKeyDown}
        placeholder="Type your message... (Ctrl/Cmd + Enter to send)"
        disabled={disabled}
        className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 resize-none"
        rows={3}
        aria-label="Message input"
        aria-describedby="message-help"
      />
      <p id="message-help" className="text-xs text-muted-foreground">
        Press Ctrl/Cmd + Enter to send, or Shift + Enter for a new line
      </p>
    </div>
  );
}

// Accessible conversation list
interface AccessibleConversationListProps {
  conversations: Array<{
    id: string;
    name: string;
    lastMessage: string;
    unreadCount: number;
  }>;
  selectedId?: string;
  onSelect?: (id: string) => void;
}

export function AccessibleConversationList({
  conversations,
  selectedId,
  onSelect,
}: AccessibleConversationListProps) {
  return (
    <nav aria-label="Conversations">
      <ul className="space-y-2">
        {conversations.map(conversation => (
          <li key={conversation.id}>
            <button
              onClick={() => onSelect?.(conversation.id)}
              aria-selected={selectedId === conversation.id}
              aria-label={`${conversation.name}${conversation.unreadCount > 0 ? `, ${conversation.unreadCount} unread` : ''}`}
              className={`w-full text-left p-3 rounded-lg transition-colors ${
                selectedId === conversation.id
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted'
              }`}
            >
              <p className="font-medium">{conversation.name}</p>
              <p className="text-sm opacity-75 truncate">{conversation.lastMessage}</p>
              {conversation.unreadCount > 0 && (
                <span className="inline-block mt-1 px-2 py-1 bg-destructive text-destructive-foreground text-xs rounded-full">
                  {conversation.unreadCount} new
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Keyboard shortcuts helper
export function ChatKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + / to show shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        // Show shortcuts modal
        console.log('Show keyboard shortcuts');
      }

      // Escape to close modals
      if (e.key === 'Escape') {
        // Close any open modals
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return null;
}

// Shortcuts list
export const CHAT_KEYBOARD_SHORTCUTS = [
  { key: 'Ctrl/Cmd + Enter', action: 'Send message' },
  { key: 'Shift + Enter', action: 'New line' },
  { key: 'Escape', action: 'Close modal' },
  { key: 'Ctrl/Cmd + /', action: 'Show shortcuts' },
  { key: 'Tab', action: 'Navigate between elements' },
  { key: 'Enter', action: 'Activate button/link' },
];
