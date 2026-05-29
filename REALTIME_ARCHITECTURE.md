# Real-time Communication Architecture

## Overview

The real-time communication foundation provides a scalable, type-safe infrastructure for instant messaging, presence tracking, group notifications, and future live streaming capabilities. Built on Socket.IO with Redis Pub/Sub for distributed messaging across multiple server instances.

---

## Architecture Components

### 1. Socket.IO Server

**Location**: `server/realtime/socket-server.ts`

Handles WebSocket connections with automatic fallback to polling.

**Features**:
- Automatic reconnection with exponential backoff
- Redis adapter for horizontal scaling
- JWT authentication middleware
- Per-user and per-room event routing
- Connection recovery

**Configuration**:
```typescript
{
  cors: { origin: '*', credentials: true },
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5
}
```

### 2. Redis Pub/Sub

**Purpose**: Distributed message broker for multi-instance deployments

**Components**:
- `redisClient`: Main connection for adapter
- `redisPubClient`: Dedicated publisher connection

**Benefits**:
- Scale to multiple server instances
- Persistent message delivery
- Automatic failover support

### 3. Event System

**Location**: `shared/realtime-events.ts`

Type-safe event definitions using Zod schemas.

**Event Categories**:
- **Presence**: Online/offline status, typing indicators
- **Messaging**: Messages, read receipts, delivery status
- **Groups**: Posts, members, announcements
- **Engagement**: Likes, comments, reactions
- **Notifications**: System alerts, mentions
- **Calls**: Audio/video call events (future)

### 4. Room System

**Convention-based room naming**:

```typescript
// User rooms
user:${userId}                    // Personal events
user:${userId}:notifications      // Notifications only
user:${userId}:presence           // Presence updates

// Conversation rooms
conversation:${conversationId}           // Direct/group messages
conversation:${conversationId}:typing    // Typing indicators

// Group rooms
group:${groupId}                  // Group events
group:${groupId}:feed             // Group feed updates
group:${groupId}:members          // Member changes

// Post rooms
post:${postId}                    // Post engagement
post:${postId}:comments           // Comment thread
```

---

## Event Flow

### Message Sending Flow

```
1. User sends message via UI
2. Frontend emits 'message:send' event
3. Socket.IO server receives and validates
4. Server saves message to database
5. Server emits 'message:new' to conversation room
6. All participants receive message
7. Frontend updates UI optimistically
8. Server emits 'message:delivered' confirmation
9. Server emits 'message:read' when user views
```

### Presence Tracking Flow

```
1. User connects to Socket.IO
2. Server emits 'user:online' event
3. Presence system updates user status
4. Broadcast 'presence' update to relevant rooms
5. User's contacts see online status
6. On disconnect: emit 'user:offline' event
7. Update presence to 'offline'
```

### Typing Indicator Flow

```
1. User starts typing in conversation
2. Frontend emits 'user:typing' with isTyping: true
3. Server broadcasts to conversation room
4. Other participants see typing indicator
5. User stops typing or sends message
6. Frontend emits 'user:typing' with isTyping: false
7. Typing indicator disappears
```

---

## API Reference

### Server-side Functions

#### `initializeSocketServer(config)`
Initialize Socket.IO server with Redis adapter.

```typescript
const io = await initializeSocketServer({
  httpServer,
  redisUrl: process.env.REDIS_URL,
  corsOrigin: ['https://example.com']
});
```

#### `emitToUser(userId, event, data)`
Send event to specific user.

```typescript
await emitToUser('user-123', 'notification', {
  title: 'New message',
  content: 'You have a new message'
});
```

#### `emitToRoom(room, event, data)`
Send event to all users in room.

```typescript
await emitToRoom('conversation:conv-123', 'message:new', {
  id: 'msg-123',
  content: 'Hello',
  senderId: 'user-123'
});
```

#### `broadcastEvent(event, data)`
Send event to all connected clients.

```typescript
await broadcastEvent('system:maintenance', {
  message: 'Server maintenance in 5 minutes'
});
```

#### `getConnectedUsersCount()`
Get total connected users.

```typescript
const count = await getConnectedUsersCount();
console.log(`${count} users online`);
```

#### `getUsersInRoom(room)`
Get user IDs in specific room.

```typescript
const users = await getUsersInRoom('group:group-123');
console.log(`${users.length} users in group`);
```

---

## Frontend Integration

### useRealtimeConnection Hook

```typescript
const { connected, isConnecting, error } = useRealtimeConnection({
  url: process.env.REACT_APP_SOCKET_URL,
  token: authToken
});
```

### useRealtimeEvent Hook

```typescript
useRealtimeEvent('message:new', (message) => {
  // Handle new message
  addMessageToUI(message);
});
```

### usePresence Hook

```typescript
const { onlineUsers, isUserOnline } = usePresence();

if (isUserOnline('user-123')) {
  // Show online indicator
}
```

### useTypingIndicator Hook

```typescript
const { isTyping, startTyping, stopTyping } = useTypingIndicator(conversationId);

// In input onChange
startTyping();

// On send or blur
stopTyping();
```

---

## Message Flow Examples

### Direct Message Example

**Frontend**:
```typescript
socket.emit('message:send', {
  conversationId: 'conv-123',
  content: 'Hello!',
  type: 'text'
});
```

**Backend**:
```typescript
socket.on('message:send', async (data) => {
  // Validate and save
  const message = await saveMessage(data);
  
  // Emit to conversation room
  io.to(`conversation:${data.conversationId}`)
    .emit('message:new', message);
  
  // Emit delivery confirmation
  socket.emit('message:delivered', { messageId: message.id });
});
```

**Frontend receives**:
```typescript
socket.on('message:new', (message) => {
  setMessages(prev => [...prev, message]);
});

socket.on('message:delivered', ({ messageId }) => {
  updateMessageStatus(messageId, 'delivered');
});
```

### Group Announcement Example

**Backend**:
```typescript
// Admin creates announcement
const announcement = await createAnnouncement(groupId, data);

// Emit to group room
io.to(`group:${groupId}`)
  .emit('group:announcement', announcement);
```

**Frontend**:
```typescript
socket.on('group:announcement', (announcement) => {
  showNotification(announcement.title);
  addToFeed(announcement);
});
```

---

## Error Handling & Recovery

### Connection Recovery

```typescript
socket.on('disconnect', () => {
  // Attempt automatic reconnection
  // Exponential backoff: 1s, 2s, 4s, 8s, 16s
});

socket.on('connect_error', (error) => {
  console.error('Connection error:', error);
  // Show user-friendly error message
});
```

### Message Delivery Guarantees

1. **Optimistic Updates**: UI updates immediately
2. **Delivery Confirmation**: Server confirms receipt
3. **Read Receipts**: User confirms viewing
4. **Retry Logic**: Automatic retry on failure

### Offline Handling

```typescript
// Queue messages while offline
const offlineQueue = [];

socket.on('disconnect', () => {
  isOffline = true;
});

socket.on('connect', () => {
  isOffline = false;
  // Send queued messages
  offlineQueue.forEach(msg => sendMessage(msg));
  offlineQueue = [];
});
```

---

## Performance Optimization

### Room-based Broadcasting

Instead of emitting to all users:
```typescript
// ❌ Inefficient - reaches all users
io.emit('event', data);

// ✅ Efficient - only relevant users
io.to(`conversation:${conversationId}`).emit('event', data);
```

### Message Batching

```typescript
// Batch multiple events for efficiency
const events = [];
events.push({ type: 'message:new', data: msg1 });
events.push({ type: 'message:new', data: msg2 });
io.to(room).emit('batch', events);
```

### Connection Pooling

Redis adapter automatically handles connection pooling across multiple server instances.

---

## Scalability

### Single Server
- In-memory adapter
- Up to ~10,000 concurrent connections

### Multiple Servers
- Redis adapter
- Unlimited concurrent connections
- Horizontal scaling

### Configuration for Scale

```typescript
// Redis adapter with multiple instances
const io = new SocketIOServer(httpServer, {
  adapter: createAdapter(redisClient, redisPubClient),
  transports: ['websocket'], // Disable polling for performance
  serveClient: false, // Serve Socket.IO client separately
});
```

---

## Security

### Authentication

```typescript
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  const decoded = await verifyToken(token);
  socket.userId = decoded.userId;
  next();
});
```

### Authorization

```typescript
// Only allow users in conversation
socket.on('message:send', async (data) => {
  const isMember = await checkConversationMembership(
    socket.userId,
    data.conversationId
  );
  
  if (!isMember) {
    return socket.emit('error', 'Unauthorized');
  }
  
  // Process message
});
```

### Rate Limiting

```typescript
// Limit messages per user
const messageRateLimit = new Map();

socket.on('message:send', (data) => {
  const key = socket.userId;
  const count = messageRateLimit.get(key) || 0;
  
  if (count > 10) { // 10 messages per minute
    return socket.emit('error', 'Rate limited');
  }
  
  messageRateLimit.set(key, count + 1);
  setTimeout(() => messageRateLimit.delete(key), 60000);
});
```

---

## Monitoring & Debugging

### Connection Metrics

```typescript
// Get server stats
const stats = await io.of('/').adapter.allRooms();
console.log(`Rooms: ${stats.size}`);
console.log(`Connected: ${io.engine.clientsCount}`);
```

### Event Logging

```typescript
// Log all events
io.on('connection', (socket) => {
  socket.onAny((event, ...args) => {
    console.log(`[${socket.userId}] ${event}`, args);
  });
});
```

### Performance Monitoring

```typescript
// Track message latency
const startTime = Date.now();
socket.emit('message:send', data);
socket.on('message:delivered', () => {
  const latency = Date.now() - startTime;
  console.log(`Message latency: ${latency}ms`);
});
```

---

## Future Enhancements

1. **Video/Audio Calls**: WebRTC integration
2. **Screen Sharing**: Screen capture and streaming
3. **File Transfer**: Large file support
4. **Message Search**: Full-text search integration
5. **Encryption**: End-to-end encryption
6. **Analytics**: Real-time analytics dashboard

---

## Deployment Checklist

- [ ] Redis instance running and accessible
- [ ] Socket.IO server integrated with HTTP server
- [ ] JWT authentication configured
- [ ] CORS settings configured for production
- [ ] Rate limiting enabled
- [ ] Error logging configured
- [ ] Connection monitoring enabled
- [ ] Load balancing configured (if multiple servers)
- [ ] SSL/TLS certificates installed
- [ ] Firewall rules updated for WebSocket

---

**Last Updated**: May 2026
**Status**: Foundation Ready
**Next Phase**: Messenger UI Implementation
