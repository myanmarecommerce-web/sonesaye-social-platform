# Messenger Real-Time Integration Plan

## Overview

This document outlines the Socket.IO architecture and integration strategy for real-time messaging features in the Messenger system. The plan ensures scalable, efficient real-time communication while maintaining separation of concerns between the REST/tRPC API and real-time event system.

## Architecture

### Current State (Completed)
- ✅ Presence Repository (15 methods)
- ✅ Presence Service (18 methods)
- ✅ Presence tRPC Router (14 procedures)
- ✅ Message Repository (24 methods)
- ✅ Conversation Repository (16 methods)
- ✅ Database schema with presence, typing_indicators, messages, conversations

### Future State (Socket.IO Integration)
- Socket.IO server integration
- Real-time event broadcasting
- Presence synchronization
- Typing indicator propagation
- Read receipt broadcasting
- Online/offline notifications

## Socket.IO Architecture

### Server Setup

```typescript
// server/_core/socket.ts
import { Server } from 'socket.io';
import { createServer } from 'http';
import { presenceService } from '../services/presence.service';

export function setupSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.FRONTEND_URL },
    transports: ['websocket', 'polling']
  });

  // Middleware for authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    // Verify JWT token
    next();
  });

  return io;
}
```

### Connection Lifecycle

```
User connects
  ↓
Verify authentication
  ↓
Update presence to 'online'
  ↓
Join user room (socket.join(userId))
  ↓
Join conversation rooms (socket.join(conversationId))
  ↓
Broadcast 'user:online' event
  ↓
Listen for events (message, typing, etc.)
  ↓
User disconnects
  ↓
Update presence to 'offline'
  ↓
Broadcast 'user:offline' event
```

## Event Flows

### 1. Presence Events

#### User Comes Online
```
Frontend: socket.emit('presence:online', { deviceType: 'web' })
  ↓
Server: presenceService.setOnline(userId, deviceType)
  ↓
Server: io.emit('user:online', { userId, status: 'online', deviceType })
  ↓
Frontend: Update UI with online status
```

#### User Goes Offline
```
Frontend: socket.emit('presence:offline')
  ↓
Server: presenceService.setOffline(userId)
  ↓
Server: io.emit('user:offline', { userId, status: 'offline' })
  ↓
Frontend: Update UI with offline status
```

#### Status Change (Away/Busy)
```
Frontend: socket.emit('presence:status', { status: 'away' })
  ↓
Server: presenceService.setAway(userId)
  ↓
Server: io.emit('user:status-changed', { userId, status: 'away' })
  ↓
Frontend: Update UI with new status
```

### 2. Typing Indicator Events

#### User Starts Typing
```
Frontend: socket.emit('typing:start', { conversationId })
  ↓
Server: presenceService.startTyping(conversationId, userId)
  ↓
Server: io.to(conversationId).emit('typing:user-started', { userId })
  ↓
Frontend: Show "User is typing..." indicator
```

#### User Stops Typing
```
Frontend: socket.emit('typing:stop', { conversationId })
  ↓
Server: presenceService.stopTyping(conversationId, userId)
  ↓
Server: io.to(conversationId).emit('typing:user-stopped', { userId })
  ↓
Frontend: Hide typing indicator
```

#### Auto-Expire Typing (3 seconds)
```
Server: Timer expires
  ↓
Server: presenceService.stopTyping(conversationId, userId)
  ↓
Server: io.to(conversationId).emit('typing:user-stopped', { userId })
```

### 3. Message Events

#### New Message Sent
```
Frontend: trpc.message.send.mutate({ conversationId, content })
  ↓
Server: messageRepository.createMessage(...)
  ↓
Server: io.to(conversationId).emit('message:new', { message })
  ↓
Frontend: Add message to conversation
```

#### Message Edited
```
Frontend: socket.emit('message:edit', { messageId, content })
  ↓
Server: messageRepository.updateMessage(messageId, content)
  ↓
Server: io.to(conversationId).emit('message:edited', { messageId, content })
  ↓
Frontend: Update message in UI
```

#### Message Deleted
```
Frontend: socket.emit('message:delete', { messageId })
  ↓
Server: messageRepository.deleteMessage(messageId)
  ↓
Server: io.to(conversationId).emit('message:deleted', { messageId })
  ↓
Frontend: Remove message from UI
```

### 4. Read Receipt Events

#### Message Marked as Read
```
Frontend: trpc.message.markAsRead.mutate({ messageId })
  ↓
Server: messageRepository.markAsRead(messageId, userId)
  ↓
Server: io.to(conversationId).emit('read-receipt:updated', { messageId, userId })
  ↓
Frontend: Update read receipt indicator
```

#### Conversation Marked as Read
```
Frontend: trpc.message.markConversationRead.mutate({ conversationId })
  ↓
Server: messageRepository.markConversationRead(conversationId, userId)
  ↓
Server: io.to(conversationId).emit('conversation:all-read', { userId })
  ↓
Frontend: Clear unread badge
```

### 5. Reaction Events

#### Add Reaction
```
Frontend: socket.emit('reaction:add', { messageId, emoji })
  ↓
Server: messageRepository.reactToMessage(messageId, userId, emoji)
  ↓
Server: io.to(conversationId).emit('reaction:added', { messageId, emoji, userId })
  ↓
Frontend: Show reaction on message
```

#### Remove Reaction
```
Frontend: socket.emit('reaction:remove', { messageId, emoji })
  ↓
Server: messageRepository.removeReaction(messageId, userId, emoji)
  ↓
Server: io.to(conversationId).emit('reaction:removed', { messageId, emoji, userId })
  ↓
Frontend: Remove reaction from message
```

## Room Management

### Room Structure
```
User Rooms:
  - userId: Private user room for personal notifications
  - userId:friends: Friends' presence updates
  - userId:notifications: Notification delivery

Conversation Rooms:
  - conversationId: All participants in conversation
  - conversationId:typing: Typing indicators
  - conversationId:presence: Participant presence

Group Rooms:
  - groupId: All group members
  - groupId:members: Member join/leave events
  - groupId:settings: Settings change notifications
```

### Room Joining Logic
```typescript
socket.on('connect', async (socket) => {
  const userId = socket.userId;
  
  // Join personal room
  socket.join(userId);
  
  // Join all conversation rooms
  const conversations = await conversationRepository.listUserConversations(userId);
  conversations.forEach(conv => {
    socket.join(conv.id);
    socket.join(`${conv.id}:typing`);
  });
  
  // Broadcast online status
  io.emit('user:online', { userId });
});
```

## Scalability Considerations

### Single Server (Current)
- In-memory presence tracking
- Direct socket connections
- Suitable for < 10k concurrent users

### Multi-Server Deployment

#### Redis Adapter
```typescript
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';

const pubClient = createClient();
const subClient = pubClient.duplicate();

io.adapter(createAdapter(pubClient, subClient));
```

#### Presence Synchronization
```typescript
// Store presence in Redis for cross-server access
await redis.set(`presence:${userId}`, JSON.stringify(presence));
await redis.expire(`presence:${userId}`, 3600); // 1 hour TTL

// Retrieve presence from any server
const presence = await redis.get(`presence:${userId}`);
```

#### Typing Indicator Synchronization
```typescript
// Store typing indicators in Redis
await redis.setex(
  `typing:${conversationId}:${userId}`,
  3,  // 3 second expiry
  JSON.stringify(typingInfo)
);

// Retrieve all typing users in conversation
const typingKeys = await redis.keys(`typing:${conversationId}:*`);
const typingUsers = await Promise.all(
  typingKeys.map(key => redis.get(key))
);
```

### Load Balancing
```
Client 1 ─┐
Client 2 ─┼─→ Load Balancer ─→ Server 1 ─┐
Client 3 ─┤                    Server 2 ─┼─→ Redis Pub/Sub
Client 4 ─┘                    Server 3 ─┘
```

## Rate Limiting

### Socket.IO Rate Limiting
```typescript
const rateLimiter = {
  'message:send': { max: 10, window: 1000 },      // 10 per second
  'typing:start': { max: 5, window: 1000 },       // 5 per second
  'reaction:add': { max: 20, window: 1000 },      // 20 per second
  'presence:status': { max: 2, window: 1000 }     // 2 per second
};

socket.on('message:send', rateLimit('message:send', async (data) => {
  // Handle message
}));
```

## Security Validation

### Message Validation
```typescript
socket.on('message:send', async (data) => {
  // 1. Verify user is authenticated
  if (!socket.userId) return socket.emit('error', 'Unauthorized');
  
  // 2. Verify user is member of conversation
  const isMember = await conversationRepository.isMember(
    data.conversationId,
    socket.userId
  );
  if (!isMember) return socket.emit('error', 'Not a member');
  
  // 3. Validate message content
  if (!data.content || data.content.length > 5000) {
    return socket.emit('error', 'Invalid message');
  }
  
  // 4. Process message
  const message = await messageRepository.createMessage(...);
  io.to(data.conversationId).emit('message:new', message);
});
```

### Presence Validation
```typescript
socket.on('presence:status', async (data) => {
  // 1. Verify user is authenticated
  if (!socket.userId) return;
  
  // 2. Validate status value
  const validStatuses = ['online', 'offline', 'away', 'busy'];
  if (!validStatuses.includes(data.status)) return;
  
  // 3. Update presence
  await presenceService.setStatus(socket.userId, data.status);
  io.emit('user:status-changed', { userId: socket.userId, status: data.status });
});
```

## Reconnection Strategy

### Client-Side Reconnection
```typescript
const socket = io(SERVER_URL, {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5
});

socket.on('disconnect', () => {
  console.log('Disconnected, attempting to reconnect...');
});

socket.on('connect', () => {
  console.log('Connected, syncing state...');
  // Sync presence, unread messages, etc.
});
```

### Server-Side Reconnection Handling
```typescript
socket.on('connect', async () => {
  const userId = socket.userId;
  
  // Restore user's presence state
  const presence = await presenceService.getPresence(userId);
  if (presence?.isOnline) {
    socket.emit('presence:restored', presence);
  }
  
  // Restore conversation memberships
  const conversations = await conversationRepository.listUserConversations(userId);
  conversations.forEach(conv => socket.join(conv.id));
});
```

## Monitoring & Debugging

### Socket.IO Metrics
```typescript
io.on('connection', (socket) => {
  console.log(`User ${socket.userId} connected`);
  console.log(`Active connections: ${io.engine.clientsCount}`);
});

io.on('disconnect', (socket) => {
  console.log(`User ${socket.userId} disconnected`);
});

// Monitor event emissions
io.on('connection', (socket) => {
  socket.on('message:send', () => {
    metrics.increment('message.sent');
  });
});
```

### Logging
```typescript
socket.on('message:send', async (data) => {
  logger.info('Message sent', {
    userId: socket.userId,
    conversationId: data.conversationId,
    timestamp: new Date()
  });
});
```

## Testing Strategy

### Unit Tests
- Presence service logic
- Message repository operations
- Conversation member validation

### Integration Tests
- Socket.IO connection/disconnection
- Event emission and reception
- Room management
- Rate limiting

### Load Tests
- Concurrent user connections
- Message throughput
- Presence update frequency
- Typing indicator performance

## Implementation Timeline

### Phase 1: Socket.IO Server (Week 1-2)
- Set up Socket.IO server
- Implement authentication middleware
- Implement connection/disconnection handlers

### Phase 2: Presence Events (Week 2-3)
- Implement presence event handlers
- Implement typing indicator handlers
- Add presence synchronization

### Phase 3: Message Events (Week 3-4)
- Implement message event handlers
- Implement read receipt handlers
- Implement reaction handlers

### Phase 4: Scalability (Week 4-5)
- Implement Redis adapter
- Implement cross-server synchronization
- Load testing

### Phase 5: Monitoring (Week 5)
- Implement metrics collection
- Implement logging
- Set up alerts

## Migration Notes

When renaming Messenger to "Sonesaye Chat":

1. **Event Names**: Update Socket.IO event names to reference "Sonesaye Chat"
   - `message:send` → `sonesaye:message:send`
   - `typing:start` → `sonesaye:typing:start`
   - etc.

2. **Room Names**: Update room naming convention
   - `conversationId` → `sonesaye:conversationId`
   - `userId` → `sonesaye:userId`
   - etc.

3. **Frontend Integration**: Update Socket.IO client configuration
   - Update event listeners
   - Update event emitters
   - Update room joins

4. **Documentation**: Update all Socket.IO documentation
   - Event reference
   - Room structure
   - Integration examples

## Dependencies

- socket.io: ^4.7.0
- redis: ^4.6.0 (for multi-server deployment)
- @socket.io/redis-adapter: ^8.1.0 (for multi-server deployment)

## Related Documents

- PRESENCE_SERVICE.md - Presence service implementation
- PRESENCE_ROUTER.md - Presence tRPC router API
- MESSENGER_REALTIME_INTEGRATION_PLAN.md - This document
