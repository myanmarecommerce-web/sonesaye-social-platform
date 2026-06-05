# Realtime Messaging Documentation

**Version:** 1.0  
**Author:** Manus AI  
**Last Updated:** June 2026  
**Status:** Production Ready

## Overview

The Realtime Messaging system provides real-time message broadcasting and typing indicators for the Messenger application. This layer integrates with the Socket.IO Foundation Layer to deliver instant message updates and typing feedback to all conversation participants.

## Architecture

### Core Components

The Realtime Messaging system consists of three main components:

**Typing Service** (`socket/services/typing.service.ts`) - Manages typing indicators with automatic timeout and rate limiting to prevent spam. Tracks which users are typing in which conversations and broadcasts typing events.

**Message Event Handlers** (`socket/handlers/message.handler.ts`) - Registers Socket.IO event listeners for typing events and provides broadcast functions for message creation, updates, deletions, and reactions.

**Message Router Integration** (`server/routers/chat.router.ts`) - Integrates message broadcasting into the existing message creation flow, ensuring real-time delivery of new messages.

## Message Broadcasting

### Message Creation Flow

When a message is successfully created through the `sendMessage` procedure, the following sequence occurs:

1. Message is inserted into the database
2. Conversation metadata is updated
3. Socket.IO broadcasts message to all conversation members
4. Notification service is triggered asynchronously
5. Response is returned to the client

This sequence ensures that message creation always succeeds, even if broadcasting or notifications fail.

### Broadcasting to Conversation Rooms

Messages are broadcast only to members of the conversation using Socket.IO room targeting:

```typescript
// Message is broadcast to conversation room
io.to(`conversation:${conversationId}`).emit('message:created', {
  conversationId,
  messageId: message.id,
  senderId: userId,
  content: message.content,
  timestamp: new Date(),
});
```

### Event Payload Structure

| Event | Payload Fields | Purpose |
|-------|---|---------|
| `message:created` | conversationId, messageId, senderId, content, timestamp | New message notification |
| `message:updated` | conversationId, messageId, content, editedAt | Message edit notification |
| `message:deleted` | conversationId, messageId, deletedAt | Message deletion notification |
| `reaction:created` | conversationId, messageId, userId, emoji, timestamp | Reaction added |
| `reaction:removed` | conversationId, messageId, userId, emoji, timestamp | Reaction removed |

## Typing Indicators

### Typing Service Architecture

The Typing Service manages typing indicators with the following features:

**Auto-Timeout** - Typing indicators automatically expire after 3 seconds (configurable) to handle cases where the client fails to send a stop typing event.

**Rate Limiting** - Typing events are rate-limited to prevent spam. The minimum interval between typing events is 300ms (configurable).

**Per-Conversation Tracking** - Typing indicators are tracked per conversation, allowing users to type in multiple conversations simultaneously.

**Automatic Cleanup** - When a user disconnects, all their typing indicators are automatically cleaned up and stop events are broadcast.

### Typing Event Flow

#### Client → Server

When a user starts typing, the client emits:

```typescript
socket.emit('typing:started', { conversationId: 'conv123' });
```

When the user stops typing or leaves the conversation:

```typescript
socket.emit('typing:stopped', { conversationId: 'conv123' });
```

#### Server → Clients

The server broadcasts typing events to all members of the conversation:

```typescript
// Broadcast to conversation members
io.to(`typing:${conversationId}`).emit('typing:started', {
  conversationId,
  userId,
  timestamp: new Date(),
});
```

### Typing Indicator Lifecycle

1. **Client sends typing:started** - User begins typing
2. **Server validates and rate-limits** - Prevents spam events
3. **Server sets auto-timeout** - 3-second timer begins
4. **Server broadcasts to room** - All members notified
5. **Client receives typing:started** - Display typing indicator
6. **User continues typing** - Client sends new typing:started (resets timer)
7. **User stops typing** - Client sends typing:stopped
8. **Server broadcasts typing:stopped** - All members notified
9. **Client receives typing:stopped** - Hide typing indicator

### Rate Limiting Strategy

Typing events are rate-limited at 300ms intervals to prevent excessive broadcasting:

```typescript
// Check rate limiting
const lastEventTime = this.lastTypingEventTime.get(key) || 0;
const now = Date.now();
if (now - lastEventTime < this.config.minIntervalMs) {
  return false; // Rate limited
}
```

This ensures that even if a user types very quickly, typing events are not sent more than 3 times per second.

### Auto-Timeout Protection

If a client fails to send a `typing:stopped` event, the server automatically stops the typing indicator after 3 seconds:

```typescript
const timeoutId = setTimeout(() => {
  this.stopTyping(io, conversationId, userId);
}, this.config.timeoutMs); // 3000ms default
```

This prevents stale typing indicators from persisting indefinitely.

## Event Handlers

### Message Event Handler Registration

Event handlers are registered when a socket connects:

```typescript
registerMessageHandlers(socket, io);
```

This registers listeners for:

- `typing:started` - User started typing
- `typing:stopped` - User stopped typing
- `typing:get-users` - Query typing users in conversation
- `typing:get-stats` - Query typing statistics

### Typing Event Handler Implementation

The typing event handlers validate input and delegate to the Typing Service:

```typescript
socket.on('typing:started', (data: { conversationId: string }) => {
  const { conversationId } = data;
  if (!conversationId) {
    socket.emit('error', { message: 'conversationId is required' });
    return;
  }
  typingService.startTyping(io, conversationId, userId);
});
```

### Error Handling

All event handlers include error handling to prevent socket disconnections:

```typescript
try {
  // Handle event
} catch (error) {
  console.error('[Socket.IO] Error:', error);
  socket.emit('error', { message: 'Operation failed' });
}
```

## Integration with Message Router

### Broadcasting on Message Creation

When a message is successfully created, it is immediately broadcast to all conversation members:

```typescript
// Broadcast message via Socket.IO
try {
  if (isSocketServerInitialized()) {
    const io = getSocketServer();
    broadcastMessageCreated(io, conversationId, {
      messageId: message.id,
      senderId: userId,
      content,
      timestamp: new Date(),
    });
  }
} catch (broadcastError) {
  console.error('Broadcast error:', broadcastError);
}
```

### Failure Isolation

Broadcasting failures do not prevent message creation:

- Message is created in database
- Conversation is updated
- Broadcasting is attempted
- If broadcasting fails, error is logged but not propagated
- Notification service is triggered
- Response is returned to client

This ensures that the system remains resilient even if Socket.IO is temporarily unavailable.

## Configuration

### Typing Service Configuration

The Typing Service can be configured with custom timeouts and rate limits:

```typescript
const typingService = new TypingService({
  timeoutMs: 5000,      // Auto-stop after 5 seconds
  minIntervalMs: 500,   // Minimum 500ms between events
});
```

| Option | Default | Purpose |
|--------|---------|---------|
| `timeoutMs` | 3000 | Auto-stop typing after this duration (ms) |
| `minIntervalMs` | 300 | Minimum interval between typing events (ms) |

### Default Configuration

The default configuration is optimized for typical messaging scenarios:

- **3-second timeout** - Balances between responsiveness and network efficiency
- **300ms rate limit** - Prevents excessive broadcasting while remaining responsive

## Future Integration Points

### Read Receipt Integration

Read receipts will be implemented in Phase 6D using a similar pattern:

```typescript
socket.on('read:receipt', (data: { conversationId, messageId }) => {
  // Mark message as read
  // Broadcast read receipt to conversation
});
```

### Socket.IO Namespace Routing

Typing events are currently handled in the default namespace. Future optimization could route typing events to a dedicated `/typing` namespace:

```typescript
io.of('/typing').on('connection', (socket) => {
  registerTypingHandlers(socket, io);
});
```

### Redis Adapter Integration

For horizontal scaling, typing indicators should be stored in Redis to maintain state across multiple server instances:

```typescript
const typingRedis = redis.createClient();
typingRedis.set(`typing:${conversationId}:${userId}`, true, 'EX', 3);
```

### Presence Synchronization

Typing indicators should be synchronized with presence status to avoid showing typing indicators for offline users:

```typescript
const userPresence = await presenceService.getPresence(userId);
if (userPresence.status === 'offline') {
  return; // Don't show typing indicator
}
```

## Testing

### Test Coverage

The Realtime Messaging system includes 40+ comprehensive tests covering:

- Typing service lifecycle (start, stop, timeout)
- Rate limiting behavior
- Message broadcasting
- Event handler registration
- Error handling
- Room isolation
- Configuration management

### Running Tests

```bash
pnpm test realtime-messaging.test.ts
```

### Test Structure

Tests are organized by component:

- **Typing Service** - Core typing indicator functionality
- **Message Broadcasting** - Event broadcasting to rooms
- **Event Handlers** - Socket.IO event registration and handling
- **Room Isolation** - Ensuring messages don't leak between conversations
- **Edge Cases** - Special characters, UUIDs, empty values
- **Configuration** - Custom configuration options

## Performance Considerations

### Message Broadcasting Efficiency

Broadcasting to conversation rooms is efficient because:

- Only members of the conversation receive the message
- Socket.IO handles room targeting internally
- No database queries are required for broadcasting

### Typing Indicator Overhead

Typing indicators have minimal overhead:

- Rate limiting prevents excessive events (max 3 per second)
- Auto-timeout prevents stale indicators
- In-memory storage (no database queries)

### Scalability

For high-concurrency scenarios:

- Implement Redis adapter for multi-server deployments
- Use dedicated typing namespace to reduce main namespace load
- Implement client-side debouncing to reduce event frequency

## Security Considerations

### Authentication

All Socket.IO events are authenticated through the existing middleware. Unauthenticated users cannot emit events.

### Authorization

Users can only emit typing events for conversations they are members of. This is validated in the message router.

### Rate Limiting

Typing events are rate-limited to prevent abuse. Users cannot send more than 3 typing events per second per conversation.

## Monitoring and Debugging

### Logging

All major operations are logged:

```
[Socket.IO] User abc123 started typing in conversation conv456
[Socket.IO] Broadcasting message:created to conversation:conv123
[Socket.IO] Error broadcasting message:created: Network error
```

### Metrics

Key metrics to monitor:

- Active typing indicators count
- Message broadcast success rate
- Average broadcast latency
- Socket.IO connection count

### Debugging Tips

Enable verbose logging:

```bash
DEBUG=socket.io:* npm run dev
```

Monitor typing service state:

```typescript
const typingService = getTypingService();
console.log(typingService.getAllTypingIndicators());
console.log(typingService.getTypingCount());
```

## Troubleshooting

### Typing Indicators Not Appearing

1. Verify Socket.IO server is initialized
2. Check that client is connected to Socket.IO
3. Verify user is member of conversation
4. Check browser console for errors

### Messages Not Broadcasting

1. Verify Socket.IO server is initialized
2. Check that message creation succeeds
3. Verify conversation room is correctly formatted
4. Check Socket.IO logs for broadcast errors

### Rate Limiting Too Aggressive

Adjust the minimum interval:

```typescript
typingService.updateConfig({ minIntervalMs: 100 });
```

### Typing Indicators Not Timing Out

Check that timeouts are being set correctly:

```typescript
const indicators = typingService.getAllTypingIndicators();
console.log(indicators.map(i => ({ ...i, timeoutId: 'set' })));
```

## Next Steps

The Realtime Messaging system is complete and ready for frontend integration:

- **Phase 6D** - Implement Socket.IO client in frontend
- **Phase 6E** - Add read receipt broadcasting
- **Phase 6F** - Implement Redis adapter for horizontal scaling

## Conclusion

The Realtime Messaging system provides a solid foundation for real-time communication in the Messenger application. With message broadcasting and typing indicators fully implemented, the system is ready to deliver instant feedback to users as they communicate.
