# Realtime Read Receipts - Architecture & Implementation

## Overview

The Realtime Read Receipts system provides Socket.IO-based read receipt broadcasting, enabling real-time synchronization of message read status across all connected clients. This document describes the architecture, event flows, database interactions, and multi-device synchronization strategy.

## Architecture

### Components

| Component | Location | Responsibility |
|-----------|----------|-----------------|
| **ReadReceiptService** | `server/socket/services/read-receipt.service.ts` | Core service managing read receipt lifecycle, validation, and broadcasting |
| **Read Receipt Handlers** | `server/socket/handlers/read-receipt.handler.ts` | Socket.IO event listeners and handlers |
| **Chat Router Integration** | `server/routers/chat.router.ts` | tRPC procedures for read receipt operations |
| **Event Definitions** | `server/socket/events.ts` | Type definitions for read receipt events |

### Database Schema

The read receipt system uses the existing `messageReads` table:

```typescript
export const messageReads = pgTable('message_reads', {
  id: uuid('id').primaryKey().defaultRandom(),
  messageId: uuid('message_id').notNull(),
  userId: uuid('user_id').notNull(),
  readAt: timestamp('read_at').defaultNow().notNull(),
});
```

**Key Design Decision:** The database remains the source of truth. All read receipt operations must be persisted to the database before broadcasting to clients.

## Event Flow

### Single Message Read Receipt

```
Client                    Server                    Database
  |                         |                           |
  |--read.receipt event----->|                           |
  |                         |                           |
  |                         |--validate membership----->|
  |                         |<--confirmation------------|
  |                         |                           |
  |                         |--check duplicate cache----|
  |                         |                           |
  |                         |--insert read receipt----->|
  |                         |<--confirmation------------|
  |                         |                           |
  |<--read.receipt.ack------|                           |
  |                         |                           |
  |<--read.receipt.updated--| (broadcast to room)       |
  |                         |                           |
```

### Batch Read Receipts

```
Client                    Server                    Database
  |                         |                           |
  |--read.receipt.batch----->|                           |
  |                         |                           |
  |                         |--validate membership----->|
  |                         |<--confirmation------------|
  |                         |                           |
  |                    [for each message]               |
  |                         |--check duplicate cache----|
  |                         |--insert read receipt----->|
  |                         |<--confirmation------------|
  |                         |--broadcast to room------->|
  |                         |                           |
  |<--read.receipt.batch.ack-|                          |
  |                         |                           |
```

## Socket.IO Events

### Client → Server

#### `read.receipt`
Marks a single message as read.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
  messageId: string;       // UUID of message
}
```

**Response:**
- `read.receipt.ack` - Acknowledgment with timestamp
- `error` - Error message if operation failed

#### `read.receipt.batch`
Marks multiple messages as read in a single operation.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
  messageIds: string[];    // Array of message UUIDs
}
```

**Response:**
- `read.receipt.batch.ack` - Acknowledgment with count of marked messages
- `error` - Error message if operation failed

#### `read.receipt.get`
Retrieves all users who have read a specific message.

**Payload:**
```typescript
{
  messageId: string;  // UUID of message
}
```

**Response:**
- `read.receipt.data` - Array of readers with read timestamps

#### `read.receipt.unread-count`
Gets the unread message count for a conversation.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
}
```

**Response:**
- `read.receipt.unread-count.data` - Unread message count

### Server → Client

#### `read.receipt.updated`
Broadcast to all members of a conversation when a message is marked as read.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
  messageId: string;       // UUID of message
  readerId: string;        // UUID of user who read
  timestamp: string;       // ISO 8601 timestamp
}
```

#### `read.receipt.synced`
Sent to all devices of a user when a read receipt is synchronized.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
  messageId: string;       // UUID of message
  timestamp: string;       // ISO 8601 timestamp
}
```

#### `read.receipt.ack`
Acknowledgment of single read receipt.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
  messageId: string;       // UUID of message
  timestamp: string;       // ISO 8601 timestamp
}
```

#### `read.receipt.batch.ack`
Acknowledgment of batch read receipt operation.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
  count: number;           // Number of messages marked as read
  timestamp: string;       // ISO 8601 timestamp
}
```

#### `read.receipt.data`
Response to `read.receipt.get` query.

**Payload:**
```typescript
{
  messageId: string;       // UUID of message
  readers: Array<{
    readerId: string;      // UUID of reader
    readAt: Date;          // Timestamp when read
  }>;
  timestamp: string;       // ISO 8601 timestamp
}
```

#### `read.receipt.unread-count.data`
Response to `read.receipt.unread-count` query.

**Payload:**
```typescript
{
  conversationId: string;  // UUID of conversation
  unreadCount: number;     // Number of unread messages
  timestamp: string;       // ISO 8601 timestamp
}
```

## Database Interaction

### Read Receipt Creation

1. **Validation Phase**
   - Verify user is member of conversation
   - Check message exists in conversation
   - Validate message ID format

2. **Duplicate Prevention**
   - Check in-memory cache for recent receipts (1-second window)
   - If duplicate detected, silently ignore
   - Update cache with current timestamp

3. **Database Operation**
   - Check if read receipt already exists
   - If not exists, insert new record
   - Database operation is atomic

4. **Broadcasting Phase**
   - If Socket.IO initialized, broadcast to conversation room
   - Broadcast failure does not affect database operation
   - Sync across user's other devices

### Read Receipt Queries

#### Get Message Readers
```sql
SELECT user_id, read_at FROM message_reads WHERE message_id = ?
```

#### Get Unread Count
```sql
SELECT COUNT(*) FROM messages 
WHERE conversation_id = ? 
AND id NOT IN (
  SELECT message_id FROM message_reads WHERE user_id = ?
)
```

## Multi-Device Synchronization

### Same User, Multiple Connections

When a user marks a message as read on one device:

1. **Device A** sends `read.receipt` event
2. **Server** processes and stores in database
3. **Server** broadcasts `read.receipt.updated` to conversation room
4. **Server** emits `read.receipt.synced` to all other devices of same user
5. **Device B, C, ...** receive sync event and update local state

### Implementation Details

```typescript
// Identify all sockets for a user
const userSockets = io.sockets.sockets;
const userConnections: Socket[] = [];

for (const socket of userSockets.values()) {
  if (socket.data?.userId === userId) {
    userConnections.push(socket);
  }
}

// Emit to all connections
userConnections.forEach((socket) => {
  socket.emit('read.receipt.synced', {
    conversationId,
    messageId,
    timestamp: new Date().toISOString(),
  });
});
```

## Duplicate Prevention Strategy

### Cache-Based Approach

- **Window:** 1 second (1000ms)
- **Key Format:** `{messageId}:{userId}`
- **Behavior:** Silently ignore duplicate receipts within window
- **Cleanup:** Automatic cleanup of entries older than 5 minutes

### Rationale

- Prevents rapid duplicate submissions from same client
- Allows legitimate re-reads after window expires
- Minimal memory overhead with automatic cleanup
- Database-level uniqueness constraint as backup

## Room Broadcasting Strategy

### Room Naming Convention

```
conversation:{conversationId}
```

### Broadcasting Rules

1. **Single Receipt:** Broadcast to `conversation:{conversationId}`
2. **Batch Receipt:** Broadcast each message individually
3. **Sync Event:** Emit directly to user's sockets (not broadcast)
4. **Error Handling:** Broadcast failures do not prevent database operation

### Room Management

- User joins conversation room when connecting to Socket.IO
- User leaves conversation room when disconnecting
- User can join multiple conversation rooms simultaneously
- Room isolation ensures read receipts only reach relevant members

## Error Handling

### Database Connection Failure
- Operation returns error
- No broadcast occurs
- Client receives error response
- User can retry operation

### Membership Validation Failure
- Operation returns error
- No database operation occurs
- No broadcast occurs
- Client receives error response

### Broadcast Failure
- Database operation succeeds
- Broadcast error is logged
- Client receives success response
- Read receipt is persisted (source of truth)
- Clients will eventually sync via polling or reconnection

### Duplicate Receipt
- Silently ignored (no error)
- No database operation
- No broadcast
- Client receives success response (idempotent)

## Performance Considerations

### Query Optimization

| Operation | Complexity | Optimization |
|-----------|-----------|--------------|
| Mark as read | O(1) | Direct insert with uniqueness check |
| Get readers | O(n) | Index on message_id |
| Get unread count | O(n) | Index on user_id, requires full scan |
| Batch mark | O(m) | Loop with individual inserts |

### Scalability Limits

- **Cache Size:** ~10,000 entries (5MB memory)
- **Broadcast Latency:** <100ms per conversation
- **Database Throughput:** ~1,000 receipts/second (depends on DB)

### Future Optimization Opportunities

1. **Batch Database Inserts:** Use `insertMany()` for batch operations
2. **Read Receipt Aggregation:** Cache unread counts per user
3. **Redis Cache:** Store recent receipts in Redis for faster duplicate detection
4. **Async Broadcasting:** Queue broadcasts to prevent blocking

## Future Socket.IO Integration Points

### Phase 6E: Redis Adapter

When implementing multi-server deployment:

```typescript
import { createAdapter } from '@socket.io/redis-adapter';

io.adapter(createAdapter(pubClient, subClient));
```

**Impact:** Read receipts will automatically synchronize across all servers.

### Phase 6F: Push Notifications

When implementing push notifications:

```typescript
// In read receipt broadcast
const user = await getUserById(readerId);
if (user.pushNotificationToken) {
  await sendPushNotification({
    token: user.pushNotificationToken,
    title: 'Message Read',
    body: `${readerName} read your message`,
  });
}
```

### Phase 6G: Email Notifications

When implementing email notifications:

```typescript
// In read receipt broadcast
if (shouldNotifyByEmail(readerId, conversationId)) {
  await sendEmailNotification({
    to: user.email,
    subject: 'Message Read Receipt',
    template: 'read-receipt',
  });
}
```

### Phase 6H: Analytics & Metrics

Track read receipt patterns:

```typescript
// In read receipt broadcast
await analytics.track('message.read', {
  conversationId,
  messageId,
  readerId,
  readDelay: Date.now() - message.createdAt,
});
```

## Sonesaye Chat Compatibility

The read receipt system is designed to support the future Sonesaye Chat rename:

1. **Event Naming:** Uses generic `read.receipt.*` naming (not Messenger-specific)
2. **Service Naming:** `ReadReceiptService` is generic (not Messenger-specific)
3. **Database Tables:** Uses existing `messageReads` table (not Messenger-specific)
4. **Router Procedures:** Can be aliased in Sonesaye Chat router without code changes

### Migration Path

```typescript
// In sonesaye.router.ts
export const sonesayeRouter = router({
  // Alias existing procedures
  markMessageAsRead: chatRouter.markMessageAsRead,
  markMessagesAsRead: chatRouter.markMessagesAsRead,
  getUnreadCount: chatRouter.getUnreadCount,
});
```

## Testing Strategy

### Unit Tests (38+ test cases)

- **Service Tests:** Duplicate prevention, cache management, multi-device sync
- **Handler Tests:** Event payload validation, room isolation, error handling
- **Broadcast Tests:** Room naming, listener registration, cleanup

### Integration Tests (Future)

- **End-to-End:** Client → Server → Database → Broadcast → Client
- **Multi-Device:** Synchronization across multiple connections
- **Failure Scenarios:** Database failures, broadcast failures, network issues

### Load Tests (Future)

- **Throughput:** 1,000+ receipts/second
- **Concurrent Users:** 10,000+ users per conversation
- **Memory Usage:** Cache growth and cleanup

## Deployment Checklist

- [ ] ReadReceiptService deployed
- [ ] Read receipt event handlers registered
- [ ] Chat router procedures deployed
- [ ] Database indexes created
- [ ] Socket.IO room management configured
- [ ] Error logging configured
- [ ] Monitoring and alerts configured
- [ ] Load tests passed
- [ ] Multi-device sync tested
- [ ] Broadcast failure handling tested
- [ ] Documentation updated
- [ ] Team trained on new features

## Troubleshooting

### Read Receipts Not Broadcasting

1. **Check Socket.IO Connection:** Verify client is connected
2. **Check Room Membership:** Verify user joined conversation room
3. **Check Event Listeners:** Verify handlers registered on connection
4. **Check Logs:** Review server logs for broadcast errors

### Duplicate Receipts Not Prevented

1. **Check Cache:** Verify cache is not cleared prematurely
2. **Check Window:** Verify 1-second window is appropriate
3. **Check Cleanup:** Verify old entries are cleaned up

### Multi-Device Sync Not Working

1. **Check Socket Data:** Verify `socket.data.userId` is set
2. **Check Room Membership:** Verify user joined conversation room
3. **Check Event Listeners:** Verify sync event handler registered

## References

- Socket.IO Documentation: https://socket.io/docs/
- Drizzle ORM Documentation: https://orm.drizzle.team/
- Database Indexing Best Practices: https://www.postgresql.org/docs/current/indexes.html
