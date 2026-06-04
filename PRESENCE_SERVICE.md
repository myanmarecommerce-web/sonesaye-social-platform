# Presence Service Documentation

## Overview

The Presence Service provides a business logic layer for managing user presence, status, and typing indicators in the Messenger system. It wraps the PresenceRepository and enforces validation rules, status transitions, and lifecycle management.

## Architecture

### Service Responsibilities

The PresenceService is responsible for:

1. **Status Management** - Transitioning users between online, offline, away, and busy states
2. **Validation** - Ensuring all inputs are valid before repository operations
3. **Business Logic** - Enforcing presence rules and constraints
4. **Typing Indicators** - Managing typing indicator lifecycle with automatic expiration
5. **Bulk Operations** - Handling multiple presence updates efficiently
6. **Statistics** - Computing presence metrics and analytics

### Repository vs Service Boundary

**PresenceRepository:**
- Direct database access
- CRUD operations on presence tables
- No business logic or validation
- Returns raw data from database

**PresenceService:**
- Business logic layer
- Input validation
- Status management
- Typing indicator lifecycle
- Error handling
- Data transformation

## Status Types

The service supports four user statuses:

- **online** - User is actively using the application
- **offline** - User is not connected
- **away** - User is inactive but still connected
- **busy** - User is available but prefers not to be disturbed

## API Reference

### Status Management

#### setOnline(userId, deviceType?)
Set user online with optional device type.

```typescript
const presence = await presenceService.setOnline(userId, 'mobile');
// Returns: PresenceInfo { status: 'online', isOnline: true, ... }
```

#### setOffline(userId)
Set user offline and clear typing indicators.

```typescript
const presence = await presenceService.setOffline(userId);
// Returns: PresenceInfo { status: 'offline', isOnline: false, ... }
```

#### setAway(userId)
Set user away status.

```typescript
const presence = await presenceService.setAway(userId);
// Returns: PresenceInfo { status: 'away', isOnline: true, ... }
```

#### setBusy(userId)
Set user busy status.

```typescript
const presence = await presenceService.setBusy(userId);
// Returns: PresenceInfo { status: 'busy', isOnline: true, ... }
```

### Presence Queries

#### getPresence(userId)
Get single user presence.

```typescript
const presence = await presenceService.getPresence(userId);
// Returns: PresenceInfo | null
```

#### getPresenceBatch(userIds)
Get presence for multiple users efficiently.

```typescript
const presences = await presenceService.getPresenceBatch([userId1, userId2]);
// Returns: PresenceInfo[]
```

#### getOnlineUsers()
Get all currently online users.

```typescript
const onlineUsers = await presenceService.getOnlineUsers();
// Returns: PresenceInfo[]
```

#### isUserOnline(userId)
Check if specific user is online.

```typescript
const isOnline = await presenceService.isUserOnline(userId);
// Returns: boolean
```

### Typing Indicators

#### startTyping(conversationId, userId)
Start typing indicator for user in conversation.

```typescript
const typing = await presenceService.startTyping(conversationId, userId);
// Returns: TypingInfo { expiresAt: Date, ... }
// Auto-expires after 3 seconds
```

#### stopTyping(conversationId, userId)
Stop typing indicator.

```typescript
await presenceService.stopTyping(conversationId, userId);
// Returns: boolean
```

#### getTypingUsers(conversationId)
Get all users currently typing in conversation.

```typescript
const typingUsers = await presenceService.getTypingUsers(conversationId);
// Returns: TypingInfo[]
```

#### cleanupExpiredTypingIndicators()
Clean up expired typing indicators (call periodically).

```typescript
const cleaned = await presenceService.cleanupExpiredTypingIndicators();
// Returns: number (count of cleaned indicators)
```

### Last Seen & Activity

#### updateLastSeen(userId)
Update user's last seen timestamp.

```typescript
const presence = await presenceService.updateLastSeen(userId);
// Returns: PresenceInfo | null
```

#### getTimeSinceLastSeen(userId)
Get milliseconds since user was last seen.

```typescript
const timeSinceLastSeen = await presenceService.getTimeSinceLastSeen(userId);
// Returns: number | null (milliseconds)
```

#### getIdleTime(userId)
Get milliseconds user has been idle (offline).

```typescript
const idleTime = await presenceService.getIdleTime(userId);
// Returns: number | null (milliseconds)
```

### Statistics & Analytics

#### getPresenceStatistics()
Get presence statistics.

```typescript
const stats = await presenceService.getPresenceStatistics();
// Returns: {
//   totalOnline: number,
//   totalOffline: number,
//   totalUsers: number,
//   averageLastSeen: Date,
//   onlinePercentage: number
// }
```

### Bulk Operations

#### bulkUpdatePresence(updates)
Update presence for multiple users.

```typescript
const results = await presenceService.bulkUpdatePresence([
  { userId: user1, status: 'online', deviceType: 'mobile' },
  { userId: user2, status: 'away' },
  { userId: user3, status: 'offline' }
]);
// Returns: PresenceInfo[]
```

#### getMultipleUserStatus(userIds)
Get detailed status for multiple users.

```typescript
const statuses = await presenceService.getMultipleUserStatus([userId1, userId2]);
// Returns: Array of user status objects with display names and avatars
```

## Validation Rules

The service enforces the following validation rules:

1. **User ID Validation**
   - Must be non-empty string
   - Must be valid UUID format (enforced at database level)

2. **Conversation ID Validation**
   - Must be non-empty string
   - Must be valid UUID format

3. **Status Validation**
   - Must be one of: 'online', 'offline', 'away', 'busy'
   - Invalid statuses throw error

4. **Typing Indicator Rules**
   - Auto-expires after 3 seconds
   - Duplicate indicators are prevented at repository level
   - Expired indicators cleaned up periodically

## Error Handling

The service throws errors in these cases:

- Invalid user ID: `Error('Invalid user ID')`
- Invalid conversation ID: `Error('Invalid conversation ID')`
- Invalid status: `Error('Invalid status: ...')`
- Repository failures: Propagated from repository

## Future Socket.IO Integration Points

The service is designed to integrate with Socket.IO for real-time updates:

1. **Presence Updates**
   - Broadcast user status changes to connected clients
   - Update rooms when users join/leave

2. **Typing Indicators**
   - Emit typing events to conversation participants
   - Clean up expired indicators via scheduled job

3. **Online Status**
   - Sync presence across multiple browser tabs
   - Handle reconnection scenarios

4. **Last Seen**
   - Update last seen on activity
   - Broadcast last seen changes

## Performance Considerations

1. **Batch Operations**
   - Use `getPresenceBatch()` instead of multiple `getPresence()` calls
   - Use `bulkUpdatePresence()` for multiple updates

2. **Caching**
   - Consider caching presence data in Redis for frequently accessed users
   - Invalidate cache on presence changes

3. **Typing Indicator Cleanup**
   - Schedule `cleanupExpiredTypingIndicators()` every 5 seconds
   - Prevents accumulation of expired indicators

4. **Indexes**
   - Database indexes on userId, conversationId, isOnline for fast queries

## Testing

The service includes 25+ test cases covering:

- Status transitions (online, offline, away, busy)
- Presence queries (single, batch, online users)
- Typing indicator lifecycle
- Validation and error handling
- Bulk operations
- Statistics calculation
- Time calculations (last seen, idle time)

Run tests with:
```bash
pnpm test presence.service
```

## Migration Notes

When renaming Messenger to "Sonesaye Chat":

- Service name remains `PresenceService`
- No changes to API or method signatures
- Update imports in routers/controllers
- Update Socket.IO event names to reference "Sonesaye Chat"
