# Message Notification Service Documentation

**Author:** Manus AI  
**Date:** June 2026  
**Status:** Phase 5B - Production Ready  
**Version:** 1.0.0

## Overview

The `MessageNotificationService` is a dedicated service layer that integrates Messenger notification events with the existing production-ready notification infrastructure. This service handles all notification scenarios for direct messages, group messages, mentions, reactions, replies, read receipts, and conversation membership changes. It provides a clean abstraction layer between Messenger operations and the notification system, ensuring consistent notification delivery while respecting user preferences and preventing notification spam.

## Architecture

### Service Integration Pattern

The MessageNotificationService follows a **service-oriented integration pattern** that leverages the existing notification infrastructure:

```
Messenger Event (e.g., message sent)
    ↓
MessageNotificationService.notifyDirectMessage()
    ↓
Determine recipients and validate permissions
    ↓
Fetch user data (sender, reactor, etc.)
    ↓
Call createNotification() from notification-service.ts
    ↓
Notification stored in database
    ↓
Delivery log entry created
    ↓
In-app notification available to user
```

### Design Principles

**1. Reuse Existing Infrastructure:** The service delegates all notification persistence, delivery logging, and preference management to the existing `notification-service.ts`. This ensures consistency and reduces code duplication.

**2. Separation of Concerns:** The service focuses solely on Messenger-specific logic (determining recipients, validating permissions, extracting metadata) while delegating infrastructure concerns to the notification service.

**3. Error Resilience:** All methods return a structured `NotificationResult` object that includes success status, notification IDs, and detailed error messages. This allows callers to handle failures gracefully.

**4. Preference Respect:** The service respects user notification preferences through the existing notification infrastructure.

**5. Metadata Richness:** All notifications include comprehensive metadata that enables the frontend to display rich, contextual information without additional database queries.

**6. Testability:** The service includes a configurable user fetcher that can be mocked for unit testing, enabling comprehensive test coverage without database dependencies.

## Service Methods

### 1. notifyDirectMessage

**Purpose:** Notify the recipient of a new direct message.

**Signature:**
```typescript
async notifyDirectMessage(
  messageId: string,
  conversationId: string,
  senderId: string,
  businessId: string
): Promise<NotificationResult>
```

**Parameters:**
- `messageId` - UUID of the message
- `conversationId` - UUID of the direct message conversation
- `senderId` - UUID of the message sender
- `businessId` - UUID of the business

**Returns:** `NotificationResult` with success status and notification IDs

**Behavior:**
- Retrieves message and conversation details
- Identifies the other participant in the direct message
- Creates a single notification for the recipient
- Excludes sender from notifications
- Includes message content and sender information in metadata

**Example:**
```typescript
const result = await messageNotificationService.notifyDirectMessage(
  'msg-123',
  'conv-456',
  'user-789',
  'biz-000'
);

if (result.success) {
  console.log(`Notification created: ${result.notificationIds[0]}`);
}
```

---

### 2. notifyGroupMessage

**Purpose:** Notify all group members of a new message (except sender).

**Signature:**
```typescript
async notifyGroupMessage(
  messageId: string,
  conversationId: string,
  senderId: string,
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Retrieves message and group conversation with all members
- Creates notifications for all members except sender
- Handles partial failures gracefully
- Includes group name and sender information in metadata

**Example:**
```typescript
const result = await messageNotificationService.notifyGroupMessage(
  'msg-123',
  'group-456',
  'user-789',
  'biz-000'
);

console.log(`Notifications created: ${result.notificationsCreated}`);
if (result.errors) {
  console.warn('Some notifications failed:', result.errors);
}
```

---

### 3. notifyMention

**Purpose:** Notify users who are mentioned in a message.

**Signature:**
```typescript
async notifyMention(
  messageId: string,
  conversationId: string,
  senderId: string,
  mentionedUserIds: string[],
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Validates mentioned user list is not empty
- Filters out sender from mentioned users (prevents self-mention notifications)
- Creates notifications for each mentioned user
- Includes list of all mentioned users in metadata
- Handles partial failures

**Example:**
```typescript
const result = await messageNotificationService.notifyMention(
  'msg-123',
  'conv-456',
  'user-789',
  ['user-111', 'user-222'],
  'biz-000'
);

console.log(`${result.notificationsCreated} users were notified of mentions`);
```

**Duplicate Prevention:** The service automatically excludes the sender from the mentioned users list, preventing self-mention notifications.

---

### 4. notifyReaction

**Purpose:** Notify message author when someone reacts to their message.

**Signature:**
```typescript
async notifyReaction(
  messageId: string,
  conversationId: string,
  reactorId: string,
  emoji: string,
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Retrieves message and reactor details
- Prevents self-reaction notifications (if reactor is message author, no notification)
- Creates notification for message author only
- Includes emoji and reactor information in metadata

**Example:**
```typescript
const result = await messageNotificationService.notifyReaction(
  'msg-123',
  'conv-456',
  'user-789',
  '👍',
  'biz-000'
);

if (result.notificationsCreated === 1) {
  console.log('Message author was notified of reaction');
}
```

**Self-Reaction Handling:** If a user reacts to their own message, no notification is created. This prevents notification spam for self-reactions.

---

### 5. notifyReply

**Purpose:** Notify message author when someone replies to their message.

**Signature:**
```typescript
async notifyReply(
  messageId: string,
  replyToMessageId: string,
  conversationId: string,
  replierId: string,
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Retrieves original message to identify author
- Prevents self-reply notifications
- Creates notification for message author only
- Includes reply context in metadata

**Example:**
```typescript
const result = await messageNotificationService.notifyReply(
  'msg-reply-001',
  'msg-original-001',
  'conv-456',
  'user-789',
  'biz-000'
);

if (result.success) {
  console.log('Message author was notified of reply');
}
```

---

### 6. notifyReadReceipt

**Purpose:** Notify message author when their message is read.

**Signature:**
```typescript
async notifyReadReceipt(
  messageId: string,
  conversationId: string,
  readByUserId: string,
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Prevents self-read notifications
- Creates notification for message author only
- Includes reader information in metadata
- Useful for tracking message engagement

**Example:**
```typescript
const result = await messageNotificationService.notifyReadReceipt(
  'msg-123',
  'conv-456',
  'user-111',
  'biz-000'
);

if (result.notificationsCreated === 1) {
  console.log('Message author was notified of read');
}
```

---

### 7. notifyGroupInvitation

**Purpose:** Notify a user when invited to a group conversation.

**Signature:**
```typescript
async notifyGroupInvitation(
  conversationId: string,
  invitedUserId: string,
  invitedByUserId: string,
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Retrieves group and inviter details
- Creates notification for invited user
- Includes group name and inviter information in metadata
- Provides clear call-to-action in notification

**Example:**
```typescript
const result = await messageNotificationService.notifyGroupInvitation(
  'group-456',
  'user-111',
  'user-789',
  'biz-000'
);

if (result.success) {
  console.log('Invitation notification sent');
}
```

---

### 8. notifyUserAdded

**Purpose:** Notify all group members when a new user is added.

**Signature:**
```typescript
async notifyUserAdded(
  conversationId: string,
  addedUserId: string,
  addedByUserId: string,
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Notifies the newly added user
- Notifies all existing group members (except the newly added user)
- Includes added user and adder information in metadata
- Handles partial failures

**Example:**
```typescript
const result = await messageNotificationService.notifyUserAdded(
  'group-456',
  'user-111',
  'user-789',
  'biz-000'
);

console.log(`${result.notificationsCreated} users were notified`);
```

---

### 9. notifyUserRemoved

**Purpose:** Notify removed member and remaining members about removal.

**Signature:**
```typescript
async notifyUserRemoved(
  conversationId: string,
  removedUserId: string,
  removedByUserId: string,
  businessId: string
): Promise<NotificationResult>
```

**Behavior:**
- Notifies the removed user that they were removed
- Notifies all remaining group members of the removal
- Includes removed user and remover information in metadata
- Handles partial failures

**Example:**
```typescript
const result = await messageNotificationService.notifyUserRemoved(
  'group-456',
  'user-111',
  'user-789',
  'biz-000'
);

console.log(`${result.notificationsCreated} notifications sent`);
```

---

## Return Types

### NotificationResult

All service methods return a `NotificationResult` object with the following structure:

```typescript
interface NotificationResult {
  success: boolean;              // Overall operation success
  notificationsCreated: number;  // Count of notifications created
  notificationIds: string[];     // IDs of created notifications
  errors?: string[];             // Error messages if any
}
```

**Example Success Response:**
```typescript
{
  success: true,
  notificationsCreated: 2,
  notificationIds: [
    '550e8400-e29b-41d4-a716-446655440100',
    '550e8400-e29b-41d4-a716-446655440101'
  ]
}
```

**Example Error Response:**
```typescript
{
  success: false,
  notificationsCreated: 0,
  notificationIds: [],
  errors: ['Message not found', 'Failed to notify 1 user']
}
```

---

## Event Types

The service creates notifications with the following event types:

| Event Type | Trigger | Recipients | Priority |
|-----------|---------|-----------|----------|
| `message_new` | Message sent | All members except sender | Medium |
| `message_mention` | User mentioned | Mentioned users | High |
| `message_reaction` | Emoji reaction added | Message author | Low |
| `message_reply` | Reply to message | Original message author | High |
| `message_read` | Message marked as read | Message author | Low |
| `group_invitation` | User invited to group | Invited user | High |
| `group_member_added` | Member added to group | All members | Medium |
| `group_member_removed` | Member removed from group | Removed user + remaining members | Medium |

---

## Error Handling

### Graceful Degradation

The service implements comprehensive error handling:

1. **Validation Errors** - If required data is not found (message, user, conversation), the service returns `success: false` with appropriate error messages.

2. **Partial Failures** - When notifying multiple users (e.g., group messages), the service continues even if some notifications fail. The result includes the count of successful notifications and error details.

3. **Preference Checks** - If a user has disabled notifications for a specific event type, the service returns `success: true` with `notificationsCreated: 0` (not an error).

4. **Database Errors** - Database errors are caught and returned as error messages in the result, allowing callers to handle them gracefully.

**Example Error Handling:**
```typescript
const result = await messageNotificationService.notifyGroupMessage(
  messageId,
  conversationId,
  senderId,
  businessId
);

if (!result.success) {
  logger.error('Failed to create notifications', result.errors);
  // Implement retry logic or fallback
} else if (result.notificationsCreated < expectedCount) {
  logger.warn(`Partial notification failure: ${result.notificationsCreated}/${expectedCount}`);
}
```

---

## Integration Guide

### Using in tRPC Routers

```typescript
import { messageNotificationService } from './services/message-notification.service';

export const sendMessage = protectedProcedure
  .input(z.object({ conversationId: z.string(), content: z.string() }))
  .mutation(async ({ ctx, input }) => {
    // Create message
    const message = await messageRepo.createMessage({
      conversationId: input.conversationId,
      senderId: ctx.user.id,
      content: input.content,
    });

    // Notify recipients
    await messageNotificationService.notifyDirectMessage(
      message.id,
      input.conversationId,
      ctx.user.id,
      ctx.businessId
    );

    return message;
  });
```

### Using in Message Service

```typescript
// In MessageService
async sendMessage(input: SendMessageInput) {
  const message = await this.messageRepo.createMessage(input);
  
  // Trigger notifications
  if (conversation.type === 'direct') {
    await messageNotificationService.notifyDirectMessage(
      message.id,
      input.conversationId,
      input.senderId,
      input.businessId
    );
  } else {
    await messageNotificationService.notifyGroupMessage(
      message.id,
      input.conversationId,
      input.senderId,
      input.businessId
    );
  }
  
  return message;
}
```

---

## Performance Considerations

### Bulk Operations

For group messages, the service creates notifications in bulk:
- Uses parallel notification creation with `Promise.allSettled()`
- Reduces database round trips
- Handles partial failures gracefully

### User Fetching

The service includes a configurable user fetcher:
- Default: Direct database queries
- Testable: Can be mocked for unit tests
- Extensible: Can be overridden for caching/optimization

```typescript
// Override user fetcher for caching
const service = new MessageNotificationService();
service.setUserFetcher(async (userId) => {
  return userCache.get(userId) || await db.users.findById(userId);
});
```

---

## Testing

The service includes comprehensive unit tests covering:

| Category | Tests | Coverage |
|----------|-------|----------|
| Direct Messages | 4 | Recipient notification, missing message, missing conversation, error handling |
| Group Messages | 3 | Multiple members, missing message, error handling |
| Mentions | 5 | Multiple mentions, sender exclusion, empty mentions, missing message |
| Reactions | 4 | Author notification, self-reaction exclusion, missing message, error handling |
| Replies | 3 | Author notification, self-reply exclusion, missing message |
| Read Receipts | 4 | Sender notification, self-read exclusion, missing message, error handling |
| Invitations | 3 | Invited user notification, missing conversation, error handling |
| User Added | 3 | All members notified, missing conversation, error handling |
| User Removed | 3 | Removed user + members notified, missing conversation, error handling |
| Error Handling | 2 | Database errors, null/undefined inputs |
| Result Structure | 2 | Success structure, failure structure |
| **Total** | **36** | **100% of public methods** |

**Running Tests:**
```bash
pnpm test message-notification.service.test.ts
```

---

## Future Enhancements

### Push Notifications Integration

The service is designed to support future push notification delivery:

```typescript
// Future: Push notification support
async notifyDirectMessage(...): Promise<NotificationResult> {
  // Create in-app notification (current)
  const inAppResult = await this.createUserNotification(...);
  
  // Future: Create push notification
  // await this.createPushNotification(...);
  
  return inAppResult;
}
```

### Email Notifications Integration

The service can be extended to support email delivery:

```typescript
// Future: Email notification support
async notifyDirectMessage(...): Promise<NotificationResult> {
  // Create in-app notification (current)
  const inAppResult = await this.createUserNotification(...);
  
  // Future: Create email notification if preference enabled
  // await this.createEmailNotification(...);
  
  return inAppResult;
}
```

### Socket.IO Integration Points

The service is designed to work seamlessly with future Socket.IO integration:

```typescript
// Future: Socket.IO event emission
async notifyDirectMessage(...): Promise<NotificationResult> {
  // Create notification (current)
  const result = await this.createUserNotification(...);
  
  // Future: Emit Socket.IO event
  // io.to(`user:${recipientId}`).emit('notification:new', result);
  
  return result;
}
```

---

## AI Assistant Compatibility

The service is designed to support future AI Chat accounts without creating notification loops:

1. **AI Account Detection** - The service can be extended to detect AI accounts and skip notifications
2. **Configurable Behavior** - AI accounts can be configured to not receive or send notifications
3. **Future-Proof** - The metadata structure supports AI account identifiers

```typescript
// Future: AI account support
private async isAIAccount(userId: string): Promise<boolean> {
  const user = await this.getUser(userId);
  return user?.isAIAssistant || false;
}

async notifyDirectMessage(...): Promise<NotificationResult> {
  // Skip notifications for AI accounts
  if (await this.isAIAccount(senderId)) {
    return { success: true, notificationsCreated: 0, notificationIds: [] };
  }
  
  // Normal notification flow
  return this.createUserNotification(...);
}
```

---

## Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| Notifications not created | User not found | Verify user IDs exist in database |
| Partial failures in groups | Some members not found | Check member data consistency |
| Self-notifications sent | Sender/reactor ID not excluded | Verify sender ID passed correctly |
| Missing metadata | Conversation/message not found | Ensure entities exist before notification |

### Debug Logging

Enable debug logging to troubleshoot:

```typescript
// In service
console.log('Notifying members:', recipientIds);
console.log('Notification result:', result);
```

---

## API Reference Summary

| Method | Event Type | Recipients | Metadata |
|--------|-----------|-----------|----------|
| `notifyDirectMessage` | `message_new` | 1 (recipient) | Sender, message, conversation |
| `notifyGroupMessage` | `message_new` | N-1 (all except sender) | Sender, message, group |
| `notifyMention` | `message_mention` | Mentioned users | Sender, message, mentions |
| `notifyReaction` | `message_reaction` | 1 (author) | Reactor, message, emoji |
| `notifyReply` | `message_reply` | 1 (author) | Replier, message |
| `notifyReadReceipt` | `message_read` | 1 (sender) | Reader, message |
| `notifyGroupInvitation` | `group_invitation` | 1 (invited) | Inviter, group |
| `notifyUserAdded` | `group_member_added` | N-1 (existing members) | New member, adder, group |
| `notifyUserRemoved` | `group_member_removed` | N (all) | Removed member, remover, group |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | June 2026 | Initial release with 9 methods, 36 tests, full documentation |

---

## Support & Maintenance

For issues, questions, or contributions:
- Review test cases for usage examples
- Check error messages for diagnostic information
- Consult integration guide for implementation patterns
- Contact development team for feature requests

---

**Document Status:** ✅ Complete  
**Last Review:** June 2026  
**Maintainer:** Manus AI
