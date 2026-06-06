# Chat Component Realtime Integration Guide

**Version:** 1.0.0  
**Last Updated:** June 6, 2026  
**Status:** Production Ready

## Overview

This guide documents the Chat component architecture for integrating realtime features into the Messenger UI. The components are designed to work seamlessly with the Socket.IO backend infrastructure and provide a responsive, real-time chat experience.

## Component Architecture

### Core Realtime Components

The following components are provided for building realtime chat interfaces:

| Component | Purpose | Location |
|-----------|---------|----------|
| `RealtimeMessageDisplay` | Display messages with realtime updates | `client/src/components/RealtimeMessageDisplay.tsx` |
| `TypingIndicator` | Show typing status for users | `client/src/components/TypingIndicator.tsx` |
| `ReadReceiptStatus` | Display read/delivered status | `client/src/components/ReadReceiptStatus.tsx` |
| `ReactionDisplay` | Show and manage message reactions | `client/src/components/ReactionDisplay.tsx` |
| `PresenceStatus` | Display online/offline status | `client/src/components/PresenceStatus.tsx` |
| `ReconnectNotification` | Handle connection status notifications | `client/src/components/ReconnectNotification.tsx` |

## Realtime State Flow

### Message Update Flow

```
User sends message
  ↓
tRPC mutation (sendMessage)
  ↓
Backend creates message
  ↓
Backend broadcasts message.created event
  ↓
Socket.IO client receives event
  ↓
useRealtimeMessages hook invalidates cache
  ↓
React Query refetches messages
  ↓
RealtimeMessageDisplay re-renders
  ↓
New message appears in chat
```

### Typing Indicator Flow

```
User starts typing
  ↓
startTyping() called
  ↓
Socket.IO emits typing.started event
  ↓
Backend broadcasts to conversation members
  ↓
Other clients receive typing.started
  ↓
useRealtimeTyping updates typing state
  ↓
TypingIndicator displays "User is typing..."
  ↓
3-second auto-timeout or typing.stopped event
  ↓
TypingIndicator clears
```

### Read Receipt Flow

```
User scrolls to bottom
  ↓
markMessageAsRead() called
  ↓
Socket.IO emits read.receipt event
  ↓
Backend broadcasts read.receipt.updated
  ↓
Other clients receive update
  ↓
useRealtimeReadReceipts invalidates cache
  ↓
React Query refetches read receipts
  ↓
ReadReceiptStatus updates checkmarks
```

### Reaction Flow

```
User clicks reaction emoji
  ↓
addReaction() called
  ↓
Socket.IO emits reaction.add event
  ↓
Backend broadcasts reaction.created
  ↓
Other clients receive update
  ↓
useRealtimeReactions invalidates cache
  ↓
React Query refetches reactions
  ↓
ReactionDisplay updates emoji counts
```

## Component Usage Examples

### Basic Chat Setup

```tsx
import { useEffect, useState } from 'react';
import { initializeSocket, disconnectSocket } from '@/lib/socket';
import { RealtimeMessageDisplay } from '@/components/RealtimeMessageDisplay';
import { TypingIndicator } from '@/components/TypingIndicator';
import { ReconnectNotification } from '@/components/ReconnectNotification';
import { useAuth } from '@/_core/hooks/useAuth';

export function ChatView({ conversationId }: { conversationId: string }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);

  // Initialize Socket.IO on mount
  useEffect(() => {
    if (user?.token) {
      initializeSocket(user.token);
    }

    return () => {
      disconnectSocket();
    };
  }, [user?.token]);

  return (
    <div className="flex flex-col h-full">
      {/* Connection status notification */}
      <ReconnectNotification />

      {/* Messages display */}
      <RealtimeMessageDisplay
        conversationId={conversationId}
        messages={messages}
        currentUserId={user?.id || ''}
        onMessageUpdate={setMessages}
      />

      {/* Typing indicator */}
      <TypingIndicator conversationId={conversationId} />

      {/* Message input */}
      <ChatInput conversationId={conversationId} />
    </div>
  );
}
```

### Message with Reactions and Read Status

```tsx
import { ReadReceiptStatus } from '@/components/ReadReceiptStatus';
import { ReactionDisplay } from '@/components/ReactionDisplay';

export function ChatMessage({ message, conversationId, currentUserId }) {
  return (
    <div className="flex gap-3">
      <img src={message.senderAvatar} className="h-8 w-8 rounded-full" />
      <div className="flex-1">
        <div className="bg-secondary rounded-lg p-3">
          <p className="text-sm">{message.content}</p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs opacity-70">{message.timestamp}</p>
            {message.isSent && (
              <ReadReceiptStatus
                conversationId={conversationId}
                messageId={message.id}
                isRead={message.isRead}
              />
            )}
          </div>
        </div>

        {/* Reactions */}
        <ReactionDisplay
          conversationId={conversationId}
          messageId={message.id}
          reactions={message.reactions}
          currentUserId={currentUserId}
        />
      </div>
    </div>
  );
}
```

### Conversation Header with Presence

```tsx
import { PresenceStatus } from '@/components/PresenceStatus';

export function ConversationHeader({ conversation, currentUserId }) {
  return (
    <div className="flex items-center justify-between p-4 border-b">
      <div className="flex items-center gap-3">
        <img src={conversation.avatar} className="h-10 w-10 rounded-full" />
        <div>
          <h3 className="font-semibold">{conversation.name}</h3>
          <div className="flex items-center gap-2">
            <PresenceStatus userId={conversation.ownerId} size="sm" />
            <span className="text-xs text-muted-foreground">
              {conversation.isOnline ? 'Active now' : 'Offline'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
```

## Reconnection Handling

### Automatic Reconnection

The Socket.IO client automatically handles reconnection with exponential backoff:

- **Initial Delay:** 1000ms
- **Maximum Delay:** 5000ms
- **Maximum Attempts:** 5
- **Backoff Strategy:** Exponential

### Manual Reconnection

```tsx
import { getSocket } from '@/lib/socket';

export function useManualReconnect() {
  const reconnect = () => {
    const socket = getSocket();
    if (socket) {
      socket.connect();
    }
  };

  return { reconnect };
}
```

### Stale State Refresh

When reconnecting, the app should refresh stale data:

```tsx
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useConnectionStatus } from '@/components/ReconnectNotification';

export function useRefreshOnReconnect() {
  const queryClient = useQueryClient();
  const connectionStatus = useConnectionStatus();

  useEffect(() => {
    if (connectionStatus === 'connected') {
      // Refresh all relevant queries
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['readReceipts'] });
      queryClient.invalidateQueries({ queryKey: ['reactions'] });
    }
  }, [connectionStatus, queryClient]);
}
```

## Error Handling

### Connection Errors

```tsx
import { useEffect } from 'react';
import { getSocket } from '@/lib/socket';

export function useConnectionErrorHandler() {
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on('connect_error', (error: Error) => {
      console.error('Connection error:', error);
      // Show user-facing error message
      // Implement retry logic or prompt user to refresh
    });

    return () => {
      socket.off('connect_error');
    };
  }, []);
}
```

### Event Handler Errors

```tsx
import { useEffect } from 'react';
import { getSocket } from '@/lib/socket';

export function useEventErrorHandling() {
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleError = (error: Error) => {
      console.error('Socket error:', error);
      // Handle specific error types
      if (error.message.includes('unauthorized')) {
        // Redirect to login
      }
    };

    socket.on('error', handleError);

    return () => {
      socket.off('error', handleError);
    };
  }, []);
}
```

## Performance Optimization

### Message Virtualization

For conversations with many messages, implement virtualization:

```tsx
import { FixedSizeList as List } from 'react-window';

export function VirtualizedMessageList({ messages, conversationId }) {
  const Row = ({ index, style }) => (
    <div style={style}>
      <ChatMessage
        message={messages[index]}
        conversationId={conversationId}
      />
    </div>
  );

  return (
    <List
      height={600}
      itemCount={messages.length}
      itemSize={80}
      width="100%"
    >
      {Row}
    </List>
  );
}
```

### Reaction Batching

Batch reaction updates to reduce re-renders:

```tsx
import { useMemo } from 'react';

export function useReactionBatches(reactions) {
  return useMemo(() => {
    return reactions.reduce((acc, reaction) => {
      const key = `${reaction.messageId}`;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(reaction);
      return acc;
    }, {});
  }, [reactions]);
}
```

## Future AI Assistant Integration Points

The components are prepared for future AI assistant integration:

### AI Message Identification

```tsx
// Future: Identify AI messages
const isAIMessage = (message) => {
  return message.senderId === 'ai-assistant';
};

// Render AI messages differently
{isAIMessage(message) && (
  <div className="bg-blue-50 border-l-4 border-blue-500">
    {/* AI message styling */}
  </div>
)}
```

### AI Typing Indicator

```tsx
// Future: Show AI typing indicator
{typingUsers.some(u => u.userId === 'ai-assistant') && (
  <div className="bg-blue-50 p-3 rounded-lg">
    <p className="text-sm text-blue-700">AI Assistant is thinking...</p>
  </div>
)}
```

### AI Reaction Prevention

```tsx
// Future: Prevent AI from reacting
const canReact = (message, currentUserId) => {
  return currentUserId !== 'ai-assistant';
};
```

## Sonesaye Chat Compatibility

The components use generic event names and hook names to support the future Sonesaye Chat rename:

- Event names: `message.created`, `typing.started` (not `messenger.message.created`)
- Hook names: `useRealtimeMessages` (not `useMessengerMessages`)
- Socket path: `/socket` (not `/messenger-socket`)

When Sonesaye Chat rename occurs, only internal service/repository names will change. The frontend components remain unchanged.

## Testing

Component tests are located in `client/src/components/realtime-components.test.tsx`.

Run tests with:
```bash
pnpm test
```

Test coverage includes:
- Message rendering and updates
- Typing indicator display
- Read receipt status
- Reaction management
- Presence status
- Reconnection notifications
- Integration scenarios

## Troubleshooting

### Messages Not Updating

1. Verify Socket.IO connection is active
2. Check browser console for connection errors
3. Verify user is in conversation room
4. Check React Query cache invalidation

### Typing Indicators Not Showing

1. Verify typing.started event is emitted
2. Check useRealtimeTyping hook initialization
3. Verify 3-second timeout is not clearing too quickly
4. Check for JavaScript errors

### Read Receipts Not Updating

1. Verify read.receipt event is emitted
2. Check useRealtimeReadReceipts hook
3. Verify React Query cache invalidation
4. Check message scroll position detection

## References

- Socket.IO Documentation: https://socket.io/docs/
- React Query Documentation: https://tanstack.com/query/latest
- React Hooks Documentation: https://react.dev/reference/react/hooks
- Tailwind CSS Documentation: https://tailwindcss.com/docs
