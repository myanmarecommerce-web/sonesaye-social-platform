# Presence Router Documentation

## Overview

The Presence Router exposes tRPC procedures for managing user presence, typing indicators, and real-time status in the Messenger system. It provides both public queries for status information and protected mutations for updating presence state.

## Architecture

The router follows these patterns:

- **Public Queries**: Status information can be queried by any client
- **Protected Mutations**: Only authenticated users can update their own presence
- **Admin-Only Operations**: Cleanup operations restricted to admins
- **Input Validation**: All inputs validated with Zod schemas
- **Error Handling**: Consistent error responses with proper TRPC error codes

## API Reference

### Queries

#### getPresence
Get presence information for a single user.

**Input:**
```typescript
{
  userId: string (UUID)
}
```

**Output:**
```typescript
{
  userId: string,
  status: 'online' | 'offline' | 'away' | 'busy',
  lastSeenAt: Date,
  isOnline: boolean,
  deviceType?: string
} | null
```

**Example:**
```typescript
const presence = await trpc.presence.getPresence.query({
  userId: '550e8400-e29b-41d4-a716-446655440000'
});
```

#### getPresenceBatch
Get presence for multiple users efficiently.

**Input:**
```typescript
{
  userIds: string[] (1-100 UUIDs)
}
```

**Output:**
```typescript
Array<{
  userId: string,
  status: 'online' | 'offline' | 'away' | 'busy',
  lastSeenAt: Date,
  isOnline: boolean,
  deviceType?: string
}>
```

**Example:**
```typescript
const presences = await trpc.presence.getPresenceBatch.query({
  userIds: [userId1, userId2, userId3]
});
```

#### getOnlineUsers
Get all currently online users.

**Input:** None

**Output:**
```typescript
Array<{
  userId: string,
  status: 'online',
  lastSeenAt: Date,
  isOnline: true,
  deviceType?: string
}>
```

**Example:**
```typescript
const onlineUsers = await trpc.presence.getOnlineUsers.query();
```

#### getTypingUsers
Get users currently typing in a conversation.

**Input:**
```typescript
{
  conversationId: string (UUID)
}
```

**Output:**
```typescript
Array<{
  userId: string,
  conversationId: string,
  startedAt: Date,
  expiresAt: Date
}>
```

**Example:**
```typescript
const typingUsers = await trpc.presence.getTypingUsers.query({
  conversationId: '660e8400-e29b-41d4-a716-446655440000'
});
```

#### getPresenceStatistics
Get presence statistics across all users.

**Input:** None

**Output:**
```typescript
{
  totalOnline: number,
  totalOffline: number,
  totalUsers: number,
  onlinePercentage: number (0-100)
}
```

**Example:**
```typescript
const stats = await trpc.presence.getPresenceStatistics.query();
```

#### getTimeSinceLastSeen
Get milliseconds since user was last active.

**Input:**
```typescript
{
  userId: string (UUID)
}
```

**Output:**
```typescript
number | null  // milliseconds, null if user not found
```

**Example:**
```typescript
const timeSinceLastSeen = await trpc.presence.getTimeSinceLastSeen.query({
  userId: '550e8400-e29b-41d4-a716-446655440000'
});
```

### Mutations

#### setOnline
Set current user online.

**Input:**
```typescript
{
  deviceType?: string  // 'web', 'mobile', 'desktop', etc.
}
```

**Output:**
```typescript
{
  userId: string,
  status: 'online',
  lastSeenAt: Date,
  isOnline: true,
  deviceType?: string
}
```

**Example:**
```typescript
const presence = await trpc.presence.setOnline.mutate({
  deviceType: 'mobile'
});
```

**Requirements:** Authenticated user

#### setOffline
Set current user offline.

**Input:** None

**Output:**
```typescript
{
  userId: string,
  status: 'offline',
  lastSeenAt: Date,
  isOnline: false,
  deviceType?: string
}
```

**Example:**
```typescript
const presence = await trpc.presence.setOffline.mutate();
```

**Requirements:** Authenticated user

#### setAway
Set current user away.

**Input:** None

**Output:**
```typescript
{
  userId: string,
  status: 'away',
  lastSeenAt: Date,
  isOnline: true,
  deviceType?: string
}
```

**Example:**
```typescript
const presence = await trpc.presence.setAway.mutate();
```

**Requirements:** Authenticated user

#### setBusy
Set current user busy.

**Input:** None

**Output:**
```typescript
{
  userId: string,
  status: 'busy',
  lastSeenAt: Date,
  isOnline: true,
  deviceType?: string
}
```

**Example:**
```typescript
const presence = await trpc.presence.setBusy.mutate();
```

**Requirements:** Authenticated user

#### startTyping
Start typing indicator in conversation.

**Input:**
```typescript
{
  conversationId: string (UUID)
}
```

**Output:**
```typescript
{
  userId: string,
  conversationId: string,
  startedAt: Date,
  expiresAt: Date  // Auto-expires after 3 seconds
}
```

**Example:**
```typescript
const typing = await trpc.presence.startTyping.mutate({
  conversationId: '660e8400-e29b-41d4-a716-446655440000'
});
```

**Requirements:** Authenticated user

#### stopTyping
Stop typing indicator in conversation.

**Input:**
```typescript
{
  conversationId: string (UUID)
}
```

**Output:**
```typescript
{
  success: boolean
}
```

**Example:**
```typescript
const result = await trpc.presence.stopTyping.mutate({
  conversationId: '660e8400-e29b-41d4-a716-446655440000'
});
```

**Requirements:** Authenticated user

#### updateLastSeen
Update current user's last seen timestamp.

**Input:** None

**Output:**
```typescript
{
  userId: string,
  status: 'online' | 'offline' | 'away' | 'busy',
  lastSeenAt: Date,
  isOnline: boolean,
  deviceType?: string
} | null
```

**Example:**
```typescript
const presence = await trpc.presence.updateLastSeen.mutate();
```

**Requirements:** Authenticated user

#### cleanupExpiredTypingIndicators
Clean up expired typing indicators (admin only).

**Input:** None

**Output:**
```typescript
{
  cleaned: number  // Count of cleaned indicators
}
```

**Example:**
```typescript
const result = await trpc.presence.cleanupExpiredTypingIndicators.mutate();
```

**Requirements:** Admin or Super Admin role

## Error Handling

The router returns standard TRPC errors:

- **PARSE_ERROR**: Invalid input format
- **VALIDATION_ERROR**: Input validation failed (e.g., invalid UUID)
- **UNAUTHORIZED**: User not authenticated (for protected mutations)
- **FORBIDDEN**: User lacks required permissions (e.g., not admin)
- **INTERNAL_SERVER_ERROR**: Server error during operation

**Example error response:**
```typescript
{
  code: 'VALIDATION_ERROR',
  message: 'Invalid user ID',
  data: {
    code: 'invalid_string',
    validation: 'uuid',
    path: ['userId']
  }
}
```

## Integration Examples

### React Hook Usage

```typescript
import { trpc } from '@/lib/trpc';

function UserPresence({ userId }) {
  const { data: presence, isLoading } = trpc.presence.getPresence.useQuery(
    { userId },
    { enabled: !!userId }
  );

  if (isLoading) return <div>Loading...</div>;
  if (!presence) return <div>User not found</div>;

  return (
    <div>
      <span>{presence.status}</span>
      <span>{presence.isOnline ? '🟢' : '🔴'}</span>
    </div>
  );
}
```

### Batch Query Usage

```typescript
function UserList({ userIds }) {
  const { data: presences } = trpc.presence.getPresenceBatch.useQuery({
    userIds
  });

  return (
    <ul>
      {presences?.map((p) => (
        <li key={p.userId}>
          {p.userId}: {p.status}
        </li>
      ))}
    </ul>
  );
}
```

### Typing Indicator Usage

```typescript
function ChatInput({ conversationId }) {
  const startTyping = trpc.presence.startTyping.useMutation();
  const stopTyping = trpc.presence.stopTyping.useMutation();

  const handleInputChange = () => {
    startTyping.mutate({ conversationId });
  };

  const handleInputBlur = () => {
    stopTyping.mutate({ conversationId });
  };

  return (
    <input
      onInput={handleInputChange}
      onBlur={handleInputBlur}
      placeholder="Type a message..."
    />
  );
}
```

## Performance Considerations

1. **Batch Queries**: Use `getPresenceBatch` instead of multiple `getPresence` calls
2. **Caching**: Results are cached by tRPC client - reuse queries when possible
3. **Polling**: Consider polling intervals for presence updates (e.g., every 30 seconds)
4. **Cleanup**: Admin should periodically call `cleanupExpiredTypingIndicators`

## Future Socket.IO Integration

This router is designed to work with Socket.IO for real-time updates:

1. **Presence Changes**: Socket.IO will broadcast presence updates to relevant clients
2. **Typing Indicators**: Real-time typing events via Socket.IO
3. **Online Status**: Instant online/offline notifications
4. **Last Seen**: Real-time last seen updates

See MESSENGER_REALTIME_INTEGRATION_PLAN.md for detailed architecture.

## Migration Notes

When renaming Messenger to "Sonesaye Chat":

- Router path remains `trpc.presence.*`
- No API changes required
- Update Socket.IO event names to reference "Sonesaye Chat"
- Update frontend hooks and components
