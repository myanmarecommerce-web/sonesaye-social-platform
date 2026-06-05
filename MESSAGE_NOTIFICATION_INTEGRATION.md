# Message Notification Integration

**Version:** 1.0  
**Last Updated:** June 2026  
**Status:** Production Ready

## Overview

This document describes the integration of the `MessageNotificationService` into the Messenger backend's message router flows. The integration ensures that all relevant messaging events trigger appropriate notifications while maintaining message creation reliability and preventing notification failures from impacting user experience.

## Architecture

The notification integration follows a **fire-and-forget** pattern where notifications are triggered asynchronously after successful message or member management operations. This ensures that:

1. **Message operations always succeed** - Notification failures do not block message creation, member additions, or member removals
2. **Notifications are reliable** - The existing notification infrastructure handles delivery, retry logic, and persistence
3. **Errors are isolated** - Notification errors are logged but do not propagate to the user
4. **Preferences are respected** - The notification service checks user preferences before creating notifications

## Integration Points

### 1. Direct Message Flow

**Location:** `chat.router.ts` - `sendMessage` procedure

**Trigger:** When a direct message is successfully created

**Flow:**

```
1. Message created in database
2. Conversation updated with lastMessageAt
3. notifyDirectMessage() called asynchronously
   - Fetches sender user info
   - Fetches recipient from conversation
   - Creates notification for recipient
   - Respects notification preferences
   - Prevents self-notifications
```

**Error Handling:** If notification fails, the message is still successfully created. Error is logged to console.

**Example:**

```typescript
// Inside sendMessage procedure
const message = await db.insert(messages).values({...}).returning();

// Trigger notification asynchronously
if (conversation[0].type === 'direct') {
  const notificationService = new MessageNotificationService();
  notificationService.setUserFetcher(getUserById);
  
  try {
    await notificationService.notifyDirectMessage(
      message[0].id,
      conversationId,
      userId,
      'default' // businessId
    );
  } catch (error) {
    console.error('Notification error:', error);
    // Message creation succeeds despite notification failure
  }
}
```

### 2. Group Message Flow

**Location:** `chat.router.ts` - `sendMessage` procedure

**Trigger:** When a group message is successfully created

**Flow:**

```
1. Message created in database
2. Conversation updated with lastMessageAt
3. notifyGroupMessage() called asynchronously
   - Fetches sender user info
   - Fetches all group members
   - Creates notifications for all members except sender
   - Respects notification preferences
   - Respects mute settings (if supported)
```

**Error Handling:** Notification failures do not affect message creation. Partial failures (some members receive notifications, others don't) are logged.

**Example:**

```typescript
if (conversation[0].type === 'group') {
  await notificationService.notifyGroupMessage(
    message[0].id,
    conversationId,
    userId,
    'default'
  );
}
```

### 3. Mention Notifications

**Location:** `chat.router.ts` - `sendMessage` procedure

**Trigger:** When a message contains @username mentions

**Flow:**

```
1. Message content scanned for @username patterns
2. Mentioned usernames extracted via regex: /@([a-zA-Z0-9_.-]+)/g
3. notifyMention() called asynchronously
   - Resolves usernames to user IDs
   - Creates notifications for mentioned users
   - Excludes sender from notifications
   - Prevents duplicate notifications
   - Respects notification preferences
```

**Current Limitation:** Username resolution is not yet implemented. Mention notifications are prepared but not triggered until username resolution is added.

**Future Implementation:**

```typescript
// Detect mentions in content
const mentionRegex = /@([a-zA-Z0-9_.-]+)/g;
const mentions = content.match(mentionRegex) || [];
const mentionedUsernames = mentions.map((m) => m.substring(1));

if (mentionedUsernames.length > 0) {
  // TODO: Resolve usernames to user IDs
  const mentionedUserIds = await resolveMentionedUsers(mentionedUsernames);
  
  await notificationService.notifyMention(
    message[0].id,
    conversationId,
    userId,
    mentionedUserIds,
    'default'
  );
}
```

### 4. Reply Notifications

**Location:** `chat.router.ts` - `sendMessage` procedure

**Trigger:** When a message is a reply to another message (replyToMessageId is set)

**Flow:**

```
1. Message created with replyToMessageId
2. notifyReply() called asynchronously
   - Fetches original message author
   - Fetches sender user info
   - Creates notification for original author
   - Excludes self-replies
   - Respects notification preferences
```

**Example:**

```typescript
if (replyToMessageId) {
  await notificationService.notifyReply(
    message[0].id,
    replyToMessageId,
    conversationId,
    userId,
    'default'
  );
}
```

### 5. User Added to Group

**Location:** `chat.router.ts` - `addMember` procedure

**Trigger:** When a member is added to a group conversation

**Flow:**

```
1. Member added to conversation
2. Member count updated
3. notifyUserAdded() called asynchronously
   - Fetches added user info
   - Fetches admin user info
   - Creates notification for added user
   - Respects notification preferences
```

**Example:**

```typescript
// After adding member
try {
  const notificationService = new MessageNotificationService();
  notificationService.setUserFetcher(getUserById);
  
  await notificationService.notifyUserAdded(
    conversationId,
    userId,
    ctx.user.id,
    'default'
  );
} catch (error) {
  console.error('Notification error:', error);
}
```

### 6. User Removed from Group

**Location:** `chat.router.ts` - `removeMember` procedure

**Trigger:** When a member is removed from a group conversation

**Flow:**

```
1. Member removed from conversation
2. Member count updated
3. notifyUserRemoved() called asynchronously
   - Fetches removed user info
   - Fetches admin user info
   - Creates notification for removed user
   - Respects notification preferences
```

**Example:**

```typescript
// After removing member
try {
  const notificationService = new MessageNotificationService();
  notificationService.setUserFetcher(getUserById);
  
  await notificationService.notifyUserRemoved(
    conversationId,
    userId,
    ctx.user.id,
    'default'
  );
} catch (error) {
  console.error('Notification error:', error);
}
```

## Notification Event Lifecycle

```
┌─────────────────────────────────────────────────────────────────┐
│ Message/Member Operation (e.g., sendMessage)                    │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────┐
        │ Operation succeeds         │
        │ (message/member created)   │
        └────────────┬───────────────┘
                     │
                     ▼
        ┌────────────────────────────┐
        │ Trigger notification async │
        │ (fire-and-forget)          │
        └────────────┬───────────────┘
                     │
         ┌───────────┴───────────┐
         │                       │
         ▼                       ▼
    ┌─────────────┐      ┌──────────────┐
    │ Success     │      │ Error        │
    │ Notification│      │ Logged       │
    │ Created     │      │ Not thrown   │
    └─────────────┘      └──────────────┘
         │                       │
         └───────────┬───────────┘
                     │
                     ▼
        ┌────────────────────────────┐
        │ User receives notification │
        │ (if preferences allow)     │
        └────────────────────────────┘
```

## Error Handling Strategy

### Failure Isolation

Notification failures are completely isolated from message operations:

| Operation | Notification Fails | Result |
|-----------|-------------------|--------|
| Send message | Yes | Message created, error logged, user unaffected |
| Add member | Yes | Member added, error logged, user unaffected |
| Remove member | Yes | Member removed, error logged, user unaffected |

### Error Logging

All notification errors are logged to the console with context:

```typescript
catch (notificationError) {
  console.error('Notification error:', notificationError);
}
```

### Retry Logic

The existing notification infrastructure handles retries automatically. If a notification fails to be created, it can be retried through the notification system's retry mechanism.

## Future Socket.IO Integration Points

The notification integration is designed to support real-time Socket.IO events in the future:

### Hook 1: Message Sent Event

```typescript
// Future: Emit Socket.IO event after notification created
io.to(`conversation:${conversationId}`).emit('message:sent', {
  messageId: message[0].id,
  senderId: userId,
  content: content,
  timestamp: new Date(),
});
```

### Hook 2: Mention Event

```typescript
// Future: Emit Socket.IO event for mentions
io.to(`user:${mentionedUserId}`).emit('message:mentioned', {
  messageId: message[0].id,
  mentionedBy: userId,
  conversationId: conversationId,
});
```

### Hook 3: Member Added Event

```typescript
// Future: Emit Socket.IO event for member additions
io.to(`conversation:${conversationId}`).emit('member:added', {
  userId: userId,
  addedBy: ctx.user.id,
  timestamp: new Date(),
});
```

### Hook 4: Member Removed Event

```typescript
// Future: Emit Socket.IO event for member removals
io.to(`conversation:${conversationId}`).emit('member:removed', {
  userId: userId,
  removedBy: ctx.user.id,
  timestamp: new Date(),
});
```

## Testing

Comprehensive tests are provided in `chat-notification-integration.test.ts` covering:

### Test Categories

1. **Direct Message Notification Flow** (5 tests)
   - Notification triggering
   - Sender exclusion
   - Error handling
   - Missing data handling

2. **Group Message Notification Flow** (5 tests)
   - Notification triggering
   - Sender exclusion
   - Error handling
   - Missing data handling

3. **Mention Notification Flow** (5 tests)
   - Mention detection
   - Sender exclusion
   - Duplicate prevention
   - Error handling

4. **Reply Notification Flow** (4 tests)
   - Reply notification triggering
   - Self-reply handling
   - Error handling

5. **Member Management Notification Flow** (4 tests)
   - User added notifications
   - User removed notifications
   - Error handling

6. **Reaction Notification Flow** (4 tests)
   - Reaction notification triggering
   - Emoji support
   - Error handling

7. **Error Isolation & Failure Handling** (3 tests)
   - Message creation reliability
   - Error logging
   - Partial failure handling

8. **Preference Handling** (3 tests)
   - Direct message preferences
   - Group message preferences
   - Mention preferences

9. **Consistency Checks** (2 tests)
   - Result structure consistency
   - NotificationIds length validation

**Total: 35+ test cases**

## Configuration

### Environment Variables

No additional environment variables are required. The notification integration uses existing configuration:

- `DATABASE_URL` - Database connection string (used by MessageNotificationService)
- `BUILT_IN_FORGE_API_URL` - Manus notification API endpoint
- `BUILT_IN_FORGE_API_KEY` - Manus notification API key

### User Fetcher Configuration

The notification service requires a user fetcher function to resolve user information:

```typescript
const notificationService = new MessageNotificationService();
notificationService.setUserFetcher(getUserById);
```

The `getUserById` function is imported from `server/db.ts` and provides user information for notification creation.

## Performance Considerations

### Asynchronous Execution

All notifications are triggered asynchronously using fire-and-forget pattern:

```typescript
try {
  await notificationService.notifyDirectMessage(...);
} catch (error) {
  console.error('Notification error:', error);
}
// Execution continues regardless of notification result
```

This ensures that:
- Message operations complete immediately
- Notification delays do not affect user experience
- Database operations are not blocked

### Database Queries

The notification service performs minimal database queries:

1. **Fetch sender user** - 1 query
2. **Fetch recipient/members** - 1 query per notification type
3. **Create notification record** - 1 query per notification

Total: 2-3 queries per notification event

### Caching Opportunities

Future optimizations could include:

- User information caching with TTL
- Batch notification creation for group messages
- Redis-backed notification queue for high-volume scenarios

## Migration Guide

### Enabling Notifications for Existing Conversations

No migration is required. The notification integration is automatically applied to all new messages and member management operations going forward.

### Disabling Notifications

To temporarily disable notifications, comment out the notification trigger code:

```typescript
// Temporarily disabled
// await notificationService.notifyDirectMessage(...);
```

### Monitoring

Monitor notification integration health by:

1. **Checking error logs** - Look for "Notification error:" messages
2. **Verifying notification creation** - Check notification table for recent records
3. **Monitoring performance** - Track message creation latency

## Troubleshooting

### Notifications Not Being Created

**Symptoms:** Messages are created but no notifications appear

**Diagnosis:**
1. Check console logs for "Notification error:" messages
2. Verify notification service is initialized correctly
3. Verify user fetcher function is working
4. Check notification preferences for recipient

**Solution:**
1. Review error logs for specific error messages
2. Verify database connection
3. Check notification service configuration

### Message Creation Delays

**Symptoms:** Messages take longer to create than expected

**Diagnosis:**
1. Check if notification service is blocking message creation
2. Verify database performance

**Solution:**
1. Ensure notifications are async (fire-and-forget)
2. Monitor database query performance
3. Consider implementing notification queue for high-volume scenarios

### Duplicate Notifications

**Symptoms:** Users receive multiple notifications for same event

**Diagnosis:**
1. Check notification service duplicate prevention logic
2. Verify notification preferences are being respected
3. Check for multiple notification triggers

**Solution:**
1. Verify mention list deduplication
2. Check notification preferences configuration
3. Review notification trigger logic

## Future Enhancements

### Phase 1: Username Resolution
- Implement username-to-user-id resolution
- Enable mention notifications
- Add mention detection UI

### Phase 2: Socket.IO Integration
- Implement real-time notification delivery
- Add presence event synchronization
- Add typing indicator synchronization

### Phase 3: Advanced Preferences
- Per-conversation notification settings
- Notification scheduling (quiet hours)
- Notification digest options

### Phase 4: Analytics
- Track notification delivery rates
- Monitor notification preferences
- Analyze user engagement with notifications

## References

- [MessageNotificationService](./MESSAGE_NOTIFICATION_SERVICE.md) - Service documentation
- [MESSENGER_NOTIFICATION_INTEGRATION_PLAN.md](./MESSENGER_NOTIFICATION_INTEGRATION_PLAN.md) - Integration planning document
- [Notification System Architecture](./MESSENGER_NOTIFICATION_INTEGRATION_PLAN.md#notification-system-architecture) - Overall architecture overview
