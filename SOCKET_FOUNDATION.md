# Socket.IO Foundation Layer Documentation

**Version:** 1.0  
**Author:** Manus AI  
**Last Updated:** June 2026  
**Status:** Production Ready

## Overview

The Socket.IO Foundation Layer provides the core infrastructure for real-time communication in the Messenger system. This layer handles server initialization, client authentication, room management, and presence integration without implementing message broadcasting or event handlers.

## Architecture

### Core Components

The Socket.IO Foundation consists of four main components:

**Socket.IO Server** (`socket/server.ts`) - Initializes and configures the Socket.IO server with CORS, transports, and namespace setup. Provides utility functions for broadcasting and room management.

**Authentication Middleware** (`socket/middleware/auth.middleware.ts`) - Validates incoming connections using existing session tokens and attaches authenticated user context to socket instances.

**Room Management Service** (`socket/services/room.service.ts`) - Provides utilities for joining/leaving rooms and managing room membership across different room types (user, conversation, presence, typing, notification).

**Presence Integration Service** (`socket/services/presence-integration.service.ts`) - Integrates Socket.IO connection/disconnection events with the existing PresenceService to maintain accurate online status.

### Namespace Structure

The Socket.IO server uses four dedicated namespaces for logical separation:

| Namespace | Purpose | Events |
|-----------|---------|--------|
| `/messenger` | Direct messaging and group chats | message:*, reaction:*, read:* |
| `/presence` | User online/offline status | user:online, user:offline, user:status-changed |
| `/typing` | Typing indicators | typing:started, typing:stopped |
| `/notifications` | In-app notifications | notification:received, notification:dismissed |

### Room Strategy

Rooms are organized by type with consistent naming conventions:

| Room Type | Format | Example | Purpose |
|-----------|--------|---------|---------|
| User | `user:{userId}` | `user:abc123` | Send messages to specific user |
| Conversation | `conversation:{conversationId}` | `conversation:conv456` | Broadcast to conversation members |
| Presence | `presence:{status}` | `presence:online` | Track users by status |
| Typing | `typing:{conversationId}` | `typing:conv789` | Typing indicators per conversation |
| Notification | `notification:{userId}` | `notification:user123` | User-specific notifications |

## Authentication Flow

### Connection Handshake

When a client connects to Socket.IO, the following authentication flow occurs:

1. Client sends connection request with authentication token in one of three locations:
   - Query parameter: `?token=...`
   - Authorization header: `Authorization: Bearer ...`
   - Auth payload: `{ token: '...' }`

2. Server middleware intercepts the connection and validates the token using the existing SDK

3. If valid, user ID and metadata are attached to socket.data

4. If invalid, connection is rejected with specific error message

5. Socket is added to user room and appropriate presence room

### Token Validation

The authentication middleware uses the existing `sdk.getUserInfo()` function to validate tokens. This ensures consistency with the application's authentication system and reuses existing validation logic.

```typescript
const userInfo = await sdk.getUserInfo(token);
socket.data.userId = userInfo.openId;
socket.data.email = userInfo.email;
socket.data.name = userInfo.name;
```

## Room Management

### Joining Rooms

Rooms are joined automatically during connection setup and can be manually joined for specific operations:

```typescript
// Automatic on connection
joinUserRoom(socket, userId);
joinPresenceRoom(socket, 'online');
joinNotificationRoom(socket, userId);

// Manual join for conversation
joinConversationRoom(socket, conversationId);
joinTypingRoom(socket, conversationId);
```

### Leaving Rooms

Rooms are left when the user disconnects or changes status:

```typescript
// On disconnection
leaveAllRooms(socket);

// On status change
leavePresenceRoom(socket, 'online');
joinPresenceRoom(socket, 'away');

// On conversation exit
leaveConversationRoom(socket, conversationId);
leaveTypingRoom(socket, conversationId);
```

### Room Information

Query room membership and socket information:

```typescript
// Get all rooms for a socket
const rooms = getSocketRooms(socket);

// Get room information
const roomInfo = await getRoomInfo(io, 'conversation:conv123');
console.log(roomInfo.memberCount); // Number of connected members
console.log(roomInfo.members); // Array of user IDs
```

## Presence Integration

### Connection Lifecycle

When a user connects via Socket.IO:

1. Socket connects and authenticates
2. `handleSocketConnection()` is called
3. User status is set to `online` via PresenceService
4. Socket joins user room and online presence room
5. Presence update is broadcast to all clients

When a user disconnects:

1. Socket disconnects
2. `handleSocketDisconnection()` is called
3. Grace period (5 seconds) begins
4. If no other connections exist after grace period, user is set to `offline`
5. Socket leaves all rooms

### Grace Period

The 5-second grace period prevents rapid online/offline status changes when users switch networks or refresh pages. During this period, the user remains online if they reconnect.

```typescript
// Grace period configuration (in milliseconds)
const gracePeriodMs = 5000;

await handleSocketDisconnection(socket, io, presenceService, gracePeriodMs);
```

### Status Transitions

Users can transition between presence statuses:

```typescript
// User goes away
await presenceService.setAway(userId);
await handlePresenceStatusChange(socket, io, presenceService, userId, 'away');

// User returns online
await presenceService.setOnline(userId);
await handlePresenceStatusChange(socket, io, presenceService, userId, 'online');
```

## Event Definitions

All Socket.IO events are defined in `socket/events.ts` with TypeScript interfaces for type safety:

### User Events

- `user:online` - User came online
- `user:offline` - User went offline
- `user:status-changed` - User status changed (online/away/busy/offline)
- `user:presence-updated` - Presence information updated

### Message Events

- `message:created` - New message created
- `message:updated` - Message edited
- `message:deleted` - Message deleted

### Typing Events

- `typing:started` - User started typing
- `typing:stopped` - User stopped typing

### Reaction Events

- `reaction:created` - Reaction added to message
- `reaction:removed` - Reaction removed from message

### Read Receipt Events

- `read:receipt` - Message marked as read
- `read:conversation` - Conversation marked as read

### Conversation Events

- `conversation:updated` - Conversation details updated
- `conversation:member-added` - Member added to conversation
- `conversation:member-removed` - Member removed from conversation

### Notification Events

- `notification:received` - In-app notification received
- `notification:dismissed` - Notification dismissed

## Configuration

### Server Configuration

The Socket.IO server can be configured with custom options:

```typescript
const config: SocketIOConfig = {
  cors: {
    origin: 'https://example.com',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  maxHttpBufferSize: 1e6, // 1MB
  pingInterval: 25000,
  pingTimeout: 60000,
};

const io = await initializeSocketServer(expressServer, config);
```

### Default Configuration

| Option | Default | Purpose |
|--------|---------|---------|
| CORS Origin | `process.env.FRONTEND_URL` | Allowed client origins |
| Transports | `['websocket', 'polling']` | Connection protocols |
| Max Buffer Size | `1e6` (1MB) | Maximum message size |
| Ping Interval | `25000` (25s) | Server heartbeat interval |
| Ping Timeout | `60000` (60s) | Client response timeout |

## Broadcasting

### Broadcast Functions

The foundation layer provides utility functions for broadcasting to different room types:

```typescript
// Broadcast to all connected clients
broadcastToAll(io, 'event:name', data);

// Broadcast to specific namespace
broadcastToNamespace(io, '/messenger', 'event:name', data);

// Broadcast to specific room
broadcastToRoom(io, 'conversation:conv123', 'event:name', data);

// Broadcast to room in namespace
broadcastToRoomInNamespace(io, '/messenger', 'conversation:conv123', 'event:name', data);

// Send to specific socket
sendToSocket(io, socketId, 'event:name', data);
```

### Room-Specific Broadcasting

Convenience functions for broadcasting to specific room types:

```typescript
// Broadcast to user room
broadcastToUserRoom(io, userId, 'event:name', data);

// Broadcast to conversation room
broadcastToConversationRoom(io, conversationId, 'event:name', data);

// Broadcast to presence room
broadcastToPresenceRoom(io, 'online', 'event:name', data);

// Broadcast to typing room
broadcastToTypingRoom(io, conversationId, 'event:name', data);

// Broadcast to notification room
broadcastToNotificationRoom(io, userId, 'event:name', data);
```

## Error Handling

### Connection Errors

Connection errors are logged and reported to clients:

```typescript
socket.on('error', (error) => {
  console.error(`[Socket.IO] Error for user ${userId}:`, error);
});
```

### Authentication Errors

Authentication failures prevent connection and log the reason:

```
Authentication error: No token provided
Authentication error: Invalid token
Authentication error: Invalid token payload
Authentication error: Internal server error
```

### Graceful Degradation

If presence updates fail during connection, the connection is not rejected. This ensures users can still connect even if the presence service is temporarily unavailable.

## Extension Points

The Socket.IO Foundation Layer is designed to be extended with event handlers and business logic:

### Adding Event Handlers

Event handlers are added in Phase 6C. The foundation layer provides the infrastructure for:

- Message event handlers
- Typing indicator handlers
- Reaction handlers
- Read receipt handlers
- Conversation event handlers

### Adding Custom Namespaces

Additional namespaces can be added by modifying `setupNamespaces()` in `socket/server.ts`:

```typescript
function setupNamespaces(io: SocketIOServer): void {
  // Existing namespaces...

  // Add custom namespace
  io.of('/custom').on('connection', (socket) => {
    console.log(`User ${socket.data.userId} connected to /custom`);
  });
}
```

### Adding Custom Rooms

Custom room types can be added by extending the room service:

```typescript
export function getCustomRoom(customId: string): string {
  return `custom:${customId}`;
}

export function joinCustomRoom(socket: Socket, customId: string): void {
  const room = getCustomRoom(customId);
  socket.join(room);
}
```

## Testing

### Test Coverage

The foundation layer includes 38+ unit tests covering:

- Room naming and generation
- Room join/leave operations
- Socket authentication
- Event categorization
- Room isolation
- Multiple presence statuses
- Room cleanup

### Running Tests

```bash
pnpm test socket.foundation.test.ts
```

### Test Structure

Tests are organized by component:

- **Room Naming** - Verify correct room name generation
- **Room Operations** - Test join/leave functionality
- **Socket Authentication** - Validate auth middleware
- **Socket Events** - Verify event definitions
- **Room Isolation** - Ensure room types don't mix
- **Edge Cases** - Handle special characters and formats

## Monitoring and Debugging

### Connection Metrics

Get real-time connection statistics:

```typescript
// Total connected clients
const clientCount = getConnectedClientsCount(io);

// Connected clients in namespace
const namespaceCount = getConnectedClientsCountInNamespace(io, '/messenger');
```

### Logging

The foundation layer logs all major operations:

```
[Socket.IO] User abc123 connected with socket ID socket456
[Socket.IO Rooms] Socket socket456 joined room user:abc123
[Socket.IO Auth] User abc123 authenticated
[Presence Integration] User abc123 connected and set to online
```

### Debugging Tips

Enable verbose logging by setting environment variable:

```bash
DEBUG=socket.io:* npm run dev
```

## Performance Considerations

### Connection Limits

Socket.IO can handle thousands of concurrent connections. For production deployments with high concurrency, consider:

- Using Redis adapter for horizontal scaling (Phase 6C)
- Implementing rate limiting on connection attempts
- Monitoring memory usage and connection count

### Message Size

The default maximum message size is 1MB. For applications with larger messages:

```typescript
const config: SocketIOConfig = {
  maxHttpBufferSize: 10e6, // 10MB
};
```

### Heartbeat Tuning

Adjust ping interval and timeout for different network conditions:

```typescript
const config: SocketIOConfig = {
  pingInterval: 30000,  // 30 seconds
  pingTimeout: 90000,   // 90 seconds
};
```

## Security Considerations

### Token Validation

All connections are validated using existing authentication tokens. Tokens are validated on every connection attempt.

### CORS Configuration

CORS is configured to allow only specified origins. Update the `FRONTEND_URL` environment variable for production:

```bash
FRONTEND_URL=https://yourdomain.com npm run dev
```

### Rate Limiting

Rate limiting should be implemented in Phase 6C to prevent connection spam and abuse.

## Next Steps

The Socket.IO Foundation Layer is complete and ready for extension:

- **Phase 6C** - Implement event handlers for all message, typing, reaction, and read receipt events
- **Phase 6D** - Update frontend components to use Socket.IO for real-time updates
- **Phase 6E** - Implement Redis adapter for horizontal scaling

## Conclusion

The Socket.IO Foundation Layer provides a solid, extensible infrastructure for real-time communication. With proper authentication, room management, and presence integration, it's ready to support the full Messenger experience as additional event handlers are added in subsequent phases.
