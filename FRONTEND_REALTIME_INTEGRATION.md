# Frontend Realtime Integration Guide

**Version:** 1.0.0  
**Last Updated:** June 6, 2026  
**Status:** Production Ready

## Overview

This guide documents the frontend integration of Socket.IO realtime features for the Messenger system. The frontend layer provides React hooks and utilities for seamless integration with the backend realtime infrastructure.

## Architecture

### Socket.IO Client Layer

The Socket.IO client layer (`client/src/lib/socket.ts`) provides a singleton pattern for managing WebSocket connections and event handling.

**Key Features:**
- Automatic authentication with JWT tokens
- Automatic reconnection with exponential backoff
- Connection lifecycle management
- Event listener registration and cleanup
- Type-safe event handling

### React Hooks

Custom React hooks provide component-level integration with realtime features:

| Hook | Purpose | Location |
|------|---------|----------|
| `useRealtimeMessages` | Handle message updates | `client/src/hooks/useRealtimeMessages.ts` |
| `useRealtimeTyping` | Handle typing indicators | `client/src/hooks/useRealtimeTyping.ts` |
| `useRealtimeReadReceipts` | Handle read receipt updates | `client/src/hooks/useRealtimeReadReceipts.ts` |
| `useRealtimeReactions` | Handle reaction updates | `client/src/hooks/useRealtimeReactions.ts` |

## Socket Lifecycle

### Connection Flow

```
1. User logs in
2. Frontend calls initializeSocket(token)
3. Socket.IO client connects to server with JWT auth
4. Server validates token and accepts connection
5. Client joins conversation rooms
6. Realtime events flow bidirectionally
```

### Disconnection Flow

```
1. User logs out
2. Frontend calls disconnectSocket()
3. Socket.IO client disconnects gracefully
4. All event listeners are cleaned up
5. Reconnection attempts cease
```

### Reconnection Strategy

The Socket.IO client implements automatic reconnection with the following parameters:

- **Initial Delay:** 1000ms
- **Maximum Delay:** 5000ms
- **Maximum Attempts:** 5
- **Backoff Strategy:** Exponential

If reconnection fails after 5 attempts, the user should be prompted to refresh the page.

## State Management Flow

### Message Updates

**Flow:**
```
1. User sends message via tRPC mutation
2. Backend creates message and broadcasts message.created event
3. Socket.IO client receives message.created event
4. useRealtimeMessages hook invalidates message query cache
5. React Query refetches messages for conversation
6. Chat component re-renders with new message
```

**Cache Keys:**
- `['messages', conversationId]` - Invalidated on message.created, message.updated, message.deleted

### Typing Indicators

**Flow:**
```
1. User starts typing and calls startTyping()
2. Socket.IO emits typing.started event to server
3. Server broadcasts typing.started to conversation members
4. Other clients receive typing.started event
5. useRealtimeTyping hook updates typing state
6. Chat component displays "User is typing..." indicator
7. Auto-timeout after 3 seconds or on typing.stopped
```

**Typing State:**
- Stored in component state (Map<userId, TypingUser>)
- Auto-clears after 3 seconds of inactivity
- Prevents duplicate events with rate limiting

### Read Receipts

**Flow:**
```
1. User scrolls to bottom of conversation
2. Frontend calls markMessageAsRead(messageId)
3. Socket.IO emits read.receipt event to server
4. Server broadcasts read.receipt.updated to conversation members
5. Other clients receive read.receipt.updated event
6. useRealtimeReadReceipts hook invalidates read receipt cache
7. React Query refetches read receipts
8. Chat component displays read status (checkmarks)
```

**Cache Keys:**
- `['readReceipts', conversationId]` - Invalidated on read.receipt.updated

### Reactions

**Flow:**
```
1. User clicks reaction emoji on message
2. Frontend calls addReaction(messageId, reactionType)
3. Socket.IO emits reaction.add event to server
4. Server broadcasts reaction.created to conversation members
5. Other clients receive reaction.created event
6. useRealtimeReactions hook invalidates reaction cache
7. React Query refetches reactions for message
8. Chat component displays reaction emoji with count
```

**Cache Keys:**
- `['reactions', conversationId, messageId]` - Invalidated on reaction.created, reaction.removed

## Component Integration

### Basic Usage Example

```tsx
import { useRealtimeMessages } from '@/hooks/useRealtimeMessages';
import { useRealtimeTyping } from '@/hooks/useRealtimeTyping';
import { useRealtimeReadReceipts } from '@/hooks/useRealtimeReadReceipts';
import { useRealtimeReactions } from '@/hooks/useRealtimeReactions';

export function ChatComponent({ conversationId }: { conversationId: string }) {
  // Initialize realtime hooks
  useRealtimeMessages();
  const { typingUsers, startTyping, stopTyping } = useRealtimeTyping(conversationId);
  const { markMessageAsRead } = useRealtimeReadReceipts(conversationId);
  const { addReaction, removeReaction } = useRealtimeReactions(conversationId);

  // Use hooks in component...
}
```

### Socket Connection Setup

```tsx
import { useEffect } from 'react';
import { initializeSocket, disconnectSocket } from '@/lib/socket';
import { useAuth } from '@/_core/hooks/useAuth';

export function App() {
  const { user } = useAuth();

  useEffect(() => {
    if (user?.token) {
      initializeSocket(user.token);
    }

    return () => {
      disconnectSocket();
    };
  }, [user?.token]);

  return <div>...</div>;
}
```

## Event Specifications

### Client → Server Events

| Event | Payload | Description |
|-------|---------|-------------|
| `typing.started` | `{ conversationId }` | User started typing |
| `typing.stopped` | `{ conversationId }` | User stopped typing |
| `read.receipt` | `{ conversationId, messageId }` | User read message |
| `reaction.add` | `{ conversationId, messageId, reactionType }` | User added reaction |
| `reaction.remove` | `{ conversationId, messageId, reactionType }` | User removed reaction |
| `join_conversation` | `{ conversationId }` | User joined conversation room |
| `leave_conversation` | `{ conversationId }` | User left conversation room |

### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `message.created` | `{ conversationId, messageId, senderId, content, timestamp }` | New message created |
| `message.updated` | `{ conversationId, messageId, content, timestamp }` | Message updated |
| `message.deleted` | `{ conversationId, messageId }` | Message deleted |
| `typing.started` | `{ conversationId, userId, userName }` | User started typing |
| `typing.stopped` | `{ conversationId, userId }` | User stopped typing |
| `read.receipt.updated` | `{ conversationId, messageId, userId, timestamp }` | Read receipt updated |
| `reaction.created` | `{ conversationId, messageId, reactionId, reactionType, userId, timestamp }` | Reaction added |
| `reaction.removed` | `{ conversationId, messageId, reactionId, reactionType, userId, timestamp }` | Reaction removed |
| `user.online` | `{ userId, timestamp }` | User came online |
| `user.offline` | `{ userId, timestamp }` | User went offline |

## Error Handling

### Connection Errors

```tsx
socket.on('connect_error', (error: Error) => {
  console.error('Connection error:', error);
  // Show user-facing error message
  // Implement retry logic or prompt user to refresh
});
```

### Disconnection Handling

```tsx
socket.on('disconnect', (reason: string) => {
  console.log('Disconnected:', reason);
  
  if (reason === 'io server disconnect') {
    // Server disconnected, user should log in again
  } else if (reason === 'io client namespace disconnect') {
    // Client disconnected intentionally
  } else {
    // Network error, automatic reconnection will attempt
  }
});
```

## Performance Considerations

### Message Caching

- Messages are cached using React Query with `['messages', conversationId]` key
- Realtime updates invalidate the cache and trigger refetch
- Implement pagination to limit messages loaded per conversation

### Typing Indicator Throttling

- Typing events are throttled to prevent spam
- Auto-timeout after 3 seconds of inactivity
- Consider debouncing startTyping() calls to reduce event frequency

### Reaction Batching

- Multiple reactions on same message are batched in single query
- Reactions are cached per message for efficient updates

## Future AI Assistant Integration Points

### AI Presence

The frontend is prepared for future AI assistant integration:

1. **AI User Identification:** AI accounts will have `isAI: true` flag
2. **AI Typing Indicators:** AI typing events will be marked with `isAI: true`
3. **AI Message Handling:** AI messages will be rendered differently (distinct styling)
4. **AI Reaction Prevention:** AI accounts cannot add reactions to prevent notification loops

### Implementation Hooks

```tsx
// Future: Check if user is AI
const isAIUser = (userId: string) => {
  // Query user data and check isAI flag
};

// Future: Render AI messages differently
{message.senderId === 'ai-assistant' && (
  <div className="bg-blue-50 border-l-4 border-blue-500">
    {/* AI message styling */}
  </div>
)}
```

## Sonesaye Chat Compatibility

The frontend integration is designed to support the future Sonesaye Chat rename without breaking changes:

1. **Event Namespace:** Events use generic names (message.created, not messenger.message.created)
2. **Hook Names:** Hooks use generic names (useRealtimeMessages, not useMessengerMessages)
3. **Socket Path:** Socket connection uses generic path (/socket, not /messenger-socket)

When Sonesaye Chat rename occurs:
- Event names remain unchanged
- Hook names remain unchanged
- Socket path remains unchanged
- Only internal service/repository names change

## Testing

Frontend integration tests are located in:
- `client/src/hooks/useRealtimeMessages.test.ts`
- `client/src/hooks/useRealtimeTyping.test.ts`
- `client/src/hooks/useRealtimeReadReceipts.test.ts`
- `client/src/hooks/useRealtimeReactions.test.ts`

Run tests with:
```bash
pnpm test
```

## Troubleshooting

### Socket Not Connecting

1. Verify JWT token is valid
2. Check browser console for connection errors
3. Verify Socket.IO server is running
4. Check CORS configuration on server

### Messages Not Updating in Real-time

1. Verify socket is connected (check browser console)
2. Verify user is in conversation room
3. Check React Query cache invalidation
4. Verify message.created event is being emitted by server

### Typing Indicators Not Showing

1. Verify typing.started event is being emitted
2. Check useRealtimeTyping hook is initialized
3. Verify typing timeout is not clearing too quickly
4. Check for JavaScript errors in browser console

## References

- Socket.IO Documentation: https://socket.io/docs/
- React Query Documentation: https://tanstack.com/query/latest
- React Hooks Documentation: https://react.dev/reference/react/hooks
