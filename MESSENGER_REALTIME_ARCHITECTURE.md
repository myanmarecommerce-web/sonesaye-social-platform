# Messenger Realtime Architecture

**Version:** 1.0  
**Author:** Manus AI  
**Last Updated:** June 2026  
**Status:** Architecture Planning

## Executive Summary

This document provides a comprehensive audit of the existing Messenger infrastructure and recommends a Socket.IO-based realtime architecture for the Sonesaye Chat system. The current implementation uses REST/tRPC for all operations, which requires polling for updates. The proposed realtime architecture will enable instant message delivery, presence updates, typing indicators, and read receipts through bidirectional WebSocket connections.

## Part 1: Existing Infrastructure Audit

### 1.1 Presence System

The current presence system is implemented through three layers: repository, service, and router.

**Repository Layer** (`presence.repository.ts`): The presence repository manages user online/offline status, device tracking, and typing indicators. It provides 15 core operations including `updatePresence()` for setting user status, `disconnectUser()` for logout, `startTyping()` for typing indicators, and `getOnlineUsers()` for fetching active users. The repository uses the `onlineStatus` table to persist presence data with timestamps for last activity tracking.

**Service Layer** (`presence.service.ts`): The presence service wraps repository operations with validation and business logic. It supports four user statuses: `online`, `offline`, `away`, and `busy`. The service includes methods for status transitions (`setOnline()`, `setOffline()`, `setAway()`, `setBusy()`), typing management (`startTyping()`, `stopTyping()`), and batch operations (`getPresenceBatch()`, `getOnlineUsers()`). The service enforces a 3-second timeout for typing indicators, automatically expiring stale typing states.

**Router Layer** (`presence.router.ts`): The presence router exposes 14 tRPC procedures for frontend consumption. Query procedures include `getPresence()` for single user status, `getPresenceBatch()` for multiple users, `getOnlineUsers()` for all active users, `getTypingUsers()` for conversation-specific typing indicators, and `getPresenceStatistics()` for aggregate metrics. Mutation procedures include `setOnline()`, `setOffline()`, `setAway()`, `setBusy()`, `startTyping()`, `stopTyping()`, `updateLastSeen()`, and `cleanupExpiredTypingIndicators()`.

**Current Limitations**: The presence system requires explicit API calls for status changes. There is no automatic heartbeat mechanism—users must manually call `setOnline()` when they connect. Typing indicators expire after 3 seconds, requiring continuous re-transmission. The system lacks automatic offline detection when network connections drop. Batch operations are limited to 100 users maximum. There is no real-time broadcasting of presence changes to other users.

### 1.2 Message Flow

The message creation lifecycle involves multiple steps across repositories, services, and routers.

**Message Creation Flow**:

```
1. Frontend calls trpc.chat.sendMessage()
2. Router validates input (conversationId, content, type)
3. Message inserted into database
4. Conversation updated with lastMessageAt, lastMessageSenderId
5. MessageNotificationService triggered asynchronously
6. Notification created for recipients (if preferences allow)
7. Response returned to frontend
8. Frontend polls for new messages or uses pagination
```

**Current Limitations**: Message delivery is not real-time—recipients must poll or refresh to see new messages. There is no automatic notification of message creation to other users in the conversation. Read receipts require explicit API calls. Message editing and deletion require separate procedures. Reactions are not real-time. Typing indicators are separate from message flow.

### 1.3 Notification System

The notification system is production-ready and handles all Messenger events through the `MessageNotificationService`.

**Notification Events**:

- Direct message notifications
- Group message notifications
- Mention notifications (@username)
- Reply notifications
- Reaction notifications
- User added to group
- User removed from group
- Read receipt notifications

**Current Limitations**: Notifications are created asynchronously after message operations complete. There is no real-time delivery to connected clients. Push notifications are not yet implemented. Email notifications are not yet implemented. Notification preferences are checked but not enforced at the API level. There is no notification delivery confirmation.

### 1.4 Conversation Events

The current system supports the following conversation-related operations through REST/tRPC:

| Event | Current Implementation | Real-time Support |
|-------|----------------------|-------------------|
| message.created | tRPC mutation | No—requires polling |
| message.updated | tRPC mutation | No—requires polling |
| message.deleted | tRPC mutation | No—requires polling |
| reaction.created | Planned | No |
| reaction.removed | Planned | No |
| typing.started | tRPC mutation | No—3s timeout |
| typing.stopped | tRPC mutation | No—manual call |
| user.online | tRPC mutation | No—manual call |
| user.offline | tRPC mutation | No—automatic on logout |
| read.receipt | Planned | No |
| conversation.updated | tRPC mutation | No—requires polling |
| member.added | tRPC mutation | No—requires polling |
| member.removed | tRPC mutation | No—requires polling |

### 1.5 Database Schema

The chat schema includes the following tables for Messenger functionality:

- `conversations` - Stores conversation metadata (type, name, member count, last message)
- `conversationMembers` - Tracks membership and roles (admin, member)
- `messages` - Stores message content, metadata, and timestamps
- `messageReads` - Tracks read receipts per user
- `onlineStatus` - Stores presence data (status, device, last activity)
- `conversationSettings` - User-specific conversation preferences
- `blockedUsers` - Tracks blocked user relationships
- `callHistory` - Stores call metadata (future feature)
- `chatNotifications` - Stores chat-specific notifications

## Part 2: Socket.IO vs Native WebSocket Analysis

### 2.1 Comparison Matrix

| Feature | Socket.IO | Native WebSocket |
|---------|-----------|------------------|
| Fallback Transport | Yes (HTTP long-polling) | No—requires WebSocket support |
| Browser Support | All browsers (IE 8+) | Modern browsers only |
| Automatic Reconnection | Yes—built-in | Manual implementation required |
| Room/Namespace Support | Yes—built-in | Manual implementation required |
| Event Acknowledgments | Yes—built-in | Manual implementation required |
| Binary Support | Yes | Yes |
| Compression | Yes—optional | Yes—optional |
| Authentication | Middleware support | Manual implementation |
| Horizontal Scaling | Redis adapter available | Manual implementation |
| Learning Curve | Moderate | Steep |
| Production Maturity | Highly mature (10+ years) | Mature but requires more code |

### 2.2 Recommendation: Socket.IO

**Decision**: Implement Socket.IO for the Messenger realtime system.

**Rationale**:

1. **Fallback Support**: Socket.IO automatically falls back to HTTP long-polling for environments where WebSocket is blocked or unavailable. This is critical for enterprise deployments with restrictive firewalls.

2. **Horizontal Scaling**: Socket.IO provides a Redis adapter that enables multi-server deployments. Native WebSocket requires custom implementation for cross-server broadcasting.

3. **Built-in Features**: Socket.IO includes automatic reconnection, room management, acknowledgments, and middleware—all of which would require custom implementation with native WebSocket.

4. **Production Maturity**: Socket.IO has been battle-tested in production for over a decade. The ecosystem is mature with excellent documentation and community support.

5. **Development Speed**: Using Socket.IO reduces development time significantly compared to building custom WebSocket infrastructure.

6. **Future Compatibility**: Socket.IO's namespace and room system aligns perfectly with Messenger's conversation-based architecture.

## Part 3: Recommended Architecture

### 3.1 Socket.IO Server Setup

The Socket.IO server will run as part of the existing Express server in `server/_core/index.ts`.

**Architecture Overview**:

```
┌─────────────────────────────────────────────────────────────┐
│ Express Server (Port 3000)                                  │
│                                                             │
│ ┌──────────────────────────────────────────────────────┐  │
│ │ Socket.IO Server                                     │  │
│ │                                                      │  │
│ │ ┌─────────────────────────────────────────────────┐ │  │
│ │ │ Namespaces                                      │ │  │
│ │ │ - /messenger (default)                          │ │  │
│ │ │ - /presence                                     │ │  │
│ │ │ - /typing                                       │ │  │
│ │ │ - /notifications                                │ │  │
│ │ └─────────────────────────────────────────────────┘ │  │
│ │                                                      │  │
│ │ ┌─────────────────────────────────────────────────┐ │  │
│ │ │ Rooms (per conversation)                        │ │  │
│ │ │ - conversation:{conversationId}                 │ │  │
│ │ │ - user:{userId}                                 │ │  │
│ │ │ - presence:online                               │ │  │
│ │ └─────────────────────────────────────────────────┘ │  │
│ │                                                      │  │
│ │ ┌─────────────────────────────────────────────────┐ │  │
│ │ │ Middleware                                      │ │  │
│ │ │ - Authentication (JWT/Session)                  │ │  │
│ │ │ - Rate Limiting                                 │ │  │
│ │ │ - Event Logging                                 │ │  │
│ │ └─────────────────────────────────────────────────┘ │  │
│ └──────────────────────────────────────────────────────┘  │
│                                                             │
│ ┌──────────────────────────────────────────────────────┐  │
│ │ Redis Adapter (for horizontal scaling)               │  │
│ │ - Pub/Sub for cross-server events                    │  │
│ │ - Session storage                                    │  │
│ │ - Rate limit tracking                                │  │
│ └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Authentication Strategy

Socket.IO authentication will use the existing JWT session mechanism.

**Authentication Flow**:

```
1. User logs in via OAuth (existing flow)
2. Session cookie set with JWT token
3. Frontend connects to Socket.IO with credentials
4. Socket.IO middleware validates JWT
5. User ID extracted and stored in socket.data.userId
6. User joined to personal room: user:{userId}
7. User joined to presence room: presence:online
8. Connection acknowledged
```

**Implementation**:

```typescript
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }
  
  try {
    const decoded = verifyJWT(token);
    socket.data.userId = decoded.id;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
});
```

### 3.3 Room Strategy

Rooms organize users and conversations for targeted event broadcasting.

**Room Types**:

1. **Conversation Rooms**: `conversation:{conversationId}` - All members of a conversation join this room to receive message events
2. **User Rooms**: `user:{userId}` - Personal room for user-specific events (notifications, presence updates)
3. **Presence Rooms**: `presence:online`, `presence:away`, `presence:busy`, `presence:offline` - Global presence tracking
4. **Typing Rooms**: `typing:{conversationId}` - Conversation-specific typing indicators
5. **Notification Rooms**: `notifications:{userId}` - User-specific notifications

### 3.4 Namespace Strategy

Namespaces separate concerns and enable independent scaling.

**Namespaces**:

1. **`/messenger`** (default) - Message events, conversation updates, reactions
2. **`/presence`** - User status changes, online/offline events
3. **`/typing`** - Typing indicators
4. **`/notifications`** - In-app notifications

### 3.5 Event Flow Architecture

**Message Event Flow**:

```
Frontend                     Socket.IO Server              Database
   │                              │                           │
   ├─ sendMessage()               │                           │
   │  (tRPC or Socket.IO)         │                           │
   │                              ├─ Validate message         │
   │                              ├─ Insert into DB ────────→ │
   │                              │                           │
   │                              ├─ Create notification      │
   │                              │                           │
   │                              ├─ Broadcast to room
   │                              │  (conversation:xxx)
   │                              │
   │ ← message:created ◄──────────┤
   │   (real-time)
   │
   ├─ Update local UI
   │
   └─ Emit read receipt
      (if enabled)
```

**Presence Event Flow**:

```
Frontend                     Socket.IO Server              Database
   │                              │                           │
   ├─ setOnline()                 │                           │
   │  (Socket.IO)                 │                           │
   │                              ├─ Update presence in DB ──→│
   │                              │                           │
   │                              ├─ Broadcast to presence
   │                              │  rooms
   │                              │
   │ ← user:online ◄──────────────┤
   │   (to presence:online room)
   │
   ├─ Update user list
   │
   └─ Notify other users
```

## Part 4: Scalability Strategy

### 4.1 Redis Adapter

For horizontal scaling across multiple Socket.IO servers, a Redis adapter enables cross-server communication.

**Redis Adapter Architecture**:

```
┌──────────────────────────────────────────────────────────┐
│ Load Balancer                                            │
└─────────────────┬──────────────────────────────────────┘
                  │
        ┌─────────┼─────────┐
        │         │         │
    ┌───▼──┐ ┌───▼──┐ ┌───▼──┐
    │ S.IO │ │ S.IO │ │ S.IO │
    │ Srv1 │ │ Srv2 │ │ Srv3 │
    └───┬──┘ └───┬──┘ └───┬──┘
        │         │         │
        └─────────┼─────────┘
                  │
            ┌─────▼─────┐
            │   Redis   │
            │ Pub/Sub   │
            └───────────┘
```

**Redis Usage**:

- **Pub/Sub**: Cross-server event broadcasting (message.created, user.online, etc.)
- **Session Storage**: Shared session data across servers
- **Rate Limiting**: Distributed rate limit tracking
- **Presence Cache**: Shared online user list

### 4.2 Rate Limiting Strategy

Rate limiting prevents abuse and ensures fair resource allocation.

**Rate Limits**:

| Event | Limit | Window |
|-------|-------|--------|
| sendMessage | 10 messages | 1 minute |
| startTyping | 30 events | 1 minute |
| setOnline | 5 events | 1 minute |
| reaction.add | 20 reactions | 1 minute |
| read.receipt | 50 receipts | 1 minute |

**Implementation**: Use Redis for distributed rate limit tracking with sliding window algorithm.

### 4.3 Connection Limits

**Per-Server Limits**:

- Maximum 10,000 concurrent connections per server
- Maximum 100 conversations per user
- Maximum 500 users per conversation
- Maximum 50 typing users per conversation

### 4.4 Message Queue Strategy

For high-volume scenarios, implement a message queue for event processing.

**Queue Architecture**:

```
Socket.IO Event → Message Queue (Redis/RabbitMQ) → Workers → Database
```

**Benefits**:

- Decouples event reception from processing
- Enables parallel processing of events
- Provides retry mechanism for failed events
- Reduces database load during spikes

## Part 5: Event Specifications

### 5.1 Message Events

**`message:created`** - Emitted when a new message is sent

```typescript
{
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'voice' | 'file';
  mediaUrl?: string;
  replyToMessageId?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**`message:updated`** - Emitted when a message is edited

```typescript
{
  id: string;
  conversationId: string;
  content: string;
  updatedAt: Date;
  editedBy: string;
}
```

**`message:deleted`** - Emitted when a message is deleted

```typescript
{
  id: string;
  conversationId: string;
  deletedBy: string;
  deletedAt: Date;
}
```

### 5.2 Presence Events

**`user:online`** - Emitted when user comes online

```typescript
{
  userId: string;
  status: 'online';
  deviceType: string;
  timestamp: Date;
}
```

**`user:offline`** - Emitted when user goes offline

```typescript
{
  userId: string;
  status: 'offline';
  lastSeenAt: Date;
  timestamp: Date;
}
```

**`user:status`** - Emitted when user changes status

```typescript
{
  userId: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  timestamp: Date;
}
```

### 5.3 Typing Events

**`typing:started`** - Emitted when user starts typing

```typescript
{
  userId: string;
  userName: string;
  conversationId: string;
  timestamp: Date;
}
```

**`typing:stopped`** - Emitted when user stops typing

```typescript
{
  userId: string;
  conversationId: string;
  timestamp: Date;
}
```

### 5.4 Reaction Events

**`reaction:created`** - Emitted when reaction is added

```typescript
{
  messageId: string;
  conversationId: string;
  userId: string;
  emoji: string;
  timestamp: Date;
}
```

**`reaction:removed`** - Emitted when reaction is removed

```typescript
{
  messageId: string;
  conversationId: string;
  userId: string;
  emoji: string;
  timestamp: Date;
}
```

### 5.5 Read Receipt Events

**`read:receipt`** - Emitted when message is read

```typescript
{
  messageId: string;
  conversationId: string;
  userId: string;
  readAt: Date;
}
```

**`read:conversation`** - Emitted when entire conversation is marked as read

```typescript
{
  conversationId: string;
  userId: string;
  readAt: Date;
}
```

### 5.6 Conversation Events

**`conversation:updated`** - Emitted when conversation metadata changes

```typescript
{
  conversationId: string;
  name?: string;
  description?: string;
  avatarUrl?: string;
  updatedBy: string;
  updatedAt: Date;
}
```

**`member:added`** - Emitted when member is added

```typescript
{
  conversationId: string;
  userId: string;
  addedBy: string;
  addedAt: Date;
}
```

**`member:removed`** - Emitted when member is removed

```typescript
{
  conversationId: string;
  userId: string;
  removedBy: string;
  removedAt: Date;
}
```

## Part 6: Reconnection Strategy

### 6.1 Automatic Reconnection

Socket.IO provides built-in automatic reconnection with exponential backoff.

**Reconnection Configuration**:

```typescript
const socket = io(SERVER_URL, {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: Infinity,
});
```

### 6.2 State Synchronization

When a client reconnects, it must synchronize state with the server.

**Synchronization Flow**:

```
1. Client connects
2. Server receives connection
3. Server queries database for:
   - Unread messages
   - Unread notifications
   - Current presence state
   - Typing indicators
4. Server sends sync event to client
5. Client updates local state
6. Client acknowledges sync complete
```

### 6.3 Offline Message Queuing

When a client is offline, messages should be queued and delivered on reconnection.

**Offline Queue Strategy**:

- Store up to 100 messages per user in Redis
- Include message metadata (sender, timestamp, content)
- Deliver on reconnection in chronological order
- Clear queue after successful delivery

## Part 7: Security Considerations

### 7.1 Authentication

All Socket.IO connections must be authenticated using the existing JWT mechanism.

**Security Requirements**:

- Validate JWT on every connection
- Reject unauthenticated connections
- Refresh tokens periodically
- Revoke tokens on logout

### 7.2 Authorization

Users can only access conversations they are members of.

**Authorization Checks**:

- Verify user membership before joining conversation room
- Verify user permissions before allowing actions (send message, add member, etc.)
- Prevent access to private conversations
- Enforce role-based permissions (admin vs member)

### 7.3 Rate Limiting

Prevent abuse through rate limiting on all events.

**Rate Limit Strategy**:

- Per-user limits on message sending
- Per-user limits on typing indicators
- Per-user limits on presence updates
- Global limits on connection attempts

### 7.4 Data Validation

All incoming events must be validated.

**Validation Requirements**:

- Validate event payload structure
- Validate data types
- Validate field lengths
- Sanitize text content

## Part 8: Compatibility Considerations

### 8.1 Sonesaye Chat Migration

The realtime architecture is designed to support the future Sonesaye Chat rename without breaking changes.

**Migration Path**:

- Namespaces can be renamed from `/messenger` to `/sonesaye`
- Events can be prefixed with `sonesaye:` instead of `message:`
- Room names can be updated to `sonesaye:{conversationId}`
- Backward compatibility maintained through aliases

### 8.2 AI Assistant Account

The architecture supports AI assistant accounts that participate in conversations without generating notification loops.

**AI Account Handling**:

- AI accounts identified by special flag in database
- AI messages bypass notification creation
- AI presence updates not broadcast to users
- AI typing indicators not displayed

### 8.3 Push Notifications

The realtime architecture integrates with push notifications for offline users.

**Push Notification Flow**:

- When user is offline, messages are queued
- On reconnection, queued messages delivered via Socket.IO
- For long-term offline (>1 hour), push notifications sent
- Push notifications include message preview and sender info

### 8.4 Mobile Applications

Socket.IO supports mobile applications through native libraries.

**Mobile Support**:

- iOS: Socket.IO-client-swift
- Android: Socket.IO-client-java
- React Native: Socket.IO-client-JS
- All mobile clients use same event format and authentication

## Part 9: Risk Assessment

### 9.1 Technical Risks

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Connection drops | High | Automatic reconnection with exponential backoff |
| Message loss | High | Database persistence + acknowledgments |
| Scalability limits | Medium | Redis adapter for horizontal scaling |
| Memory leaks | Medium | Regular monitoring and testing |
| Security vulnerabilities | High | JWT authentication + rate limiting + input validation |

### 9.2 Operational Risks

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Server overload | High | Rate limiting + connection limits |
| Redis failure | High | Redis sentinel for failover |
| Network latency | Medium | Compression + binary protocol |
| Monitoring gaps | Medium | Comprehensive logging + metrics |

## Part 10: Implementation Timeline

The realtime implementation will be completed in three phases:

**Phase 6B: Socket.IO Server Setup** (1-2 weeks)
- Install Socket.IO dependencies
- Configure Socket.IO server in Express
- Implement authentication middleware
- Set up Redis adapter
- Create namespace and room structure

**Phase 6C: Event Implementation** (2-3 weeks)
- Implement message events
- Implement presence events
- Implement typing events
- Implement reaction events
- Implement read receipt events
- Implement conversation events

**Phase 6D: Frontend Integration** (2-3 weeks)
- Create Socket.IO client configuration
- Update Chat components to use Socket.IO
- Implement real-time message updates
- Implement real-time presence updates
- Implement real-time typing indicators
- Implement real-time read receipts

## Conclusion

The recommended Socket.IO-based realtime architecture provides a robust foundation for real-time Messenger functionality. The architecture is designed for scalability, security, and future compatibility with the Sonesaye Chat rename. Implementation will proceed in three phases, with comprehensive testing at each stage to ensure production readiness.

The transition from polling-based REST/tRPC to event-driven Socket.IO will significantly improve user experience through instant message delivery, real-time presence updates, and live typing indicators. The architecture supports horizontal scaling through Redis, ensuring the system can handle growth in users and conversations.

## References

- Socket.IO Documentation: https://socket.io/docs/v4/
- Socket.IO Redis Adapter: https://socket.io/docs/v4/redis-adapter/
- WebSocket RFC 6455: https://tools.ietf.org/html/rfc6455
- Express.js Guide: https://expressjs.com/
- Redis Documentation: https://redis.io/documentation
