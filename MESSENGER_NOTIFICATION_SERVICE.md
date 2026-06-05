# Messenger Notification Service

**Author:** Manus AI  
**Date:** June 2026  
**Status:** Phase 5B - Production Ready

## Overview

The MessengerNotificationService provides a comprehensive notification system for Messenger (Sonesaye Chat) by integrating with the existing production-ready notification infrastructure. This service handles all notification events related to messages, mentions, reactions, group membership changes, and role changes. It is designed to be lightweight, efficient, and maintainable while respecting user notification preferences.

## Architecture

### Integration Model

The MessengerNotificationService follows a **service-oriented integration pattern** that leverages existing infrastructure:

```
Messenger Event (e.g., message sent)
    ↓
MessengerNotificationService.notifyNewDirectMessage()
    ↓
Determine recipients and validate permissions
    ↓
Check notification preferences
    ↓
Call createNotification() from notification-service.ts
    ↓
Notification stored in database
    ↓
Delivery log entry created
    ↓
In-app notification available to user
```

### Key Design Principles

**1. Reuse Existing Infrastructure:** The service delegates all notification persistence, delivery logging, and preference management to the existing `notification-service.ts`. This ensures consistency and reduces code duplication.

**2. Separation of Concerns:** The service focuses solely on Messenger-specific logic (determining recipients, validating permissions, extracting metadata) while delegating infrastructure concerns to the notification service.

**3. Error Resilience:** All methods return a structured `NotificationResult` object that includes success status, notification IDs, and detailed error messages. This allows callers to handle failures gracefully.

**4. Preference Respect:** The service checks user notification preferences before creating notifications, preventing unwanted notification spam.

**5. Metadata Richness:** All notifications include comprehensive metadata that enables the frontend to display rich, contextual information without additional database queries.

## Service Methods

### Direct Message Notifications

#### `notifyNewDirectMessage(messageId, conversationId, senderId, businessId)`

Creates a notification for the recipient of a direct message.

**Parameters:**
- `messageId` (string): UUID of the message
- `conversationId` (string): UUID of the direct message conversation
- `senderId` (string): UUID of the message sender
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Retrieves message and sender details
- Identifies the other participant in the direct message
- Creates a single notification for the recipient
- Excludes sender from notifications
- Includes message content and sender information in metadata

**Example:**
```typescript
const result = await messengerNotificationService.notifyNewDirectMessage(
  'msg-123',
  'conv-456',
  'user-789',
  'biz-000'
);

if (result.success) {
  console.log(`Notification created: ${result.notificationIds[0]}`);
} else {
  console.error('Failed to create notification:', result.errors);
}
```

**Metadata Included:**
```typescript
{
  conversationId: string;
  messageId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  messageType: 'text' | 'image' | 'video' | 'voice' | 'file' | 'system';
}
```

### Group Message Notifications

#### `notifyNewGroupMessage(messageId, conversationId, senderId, businessId)`

Creates notifications for all group members except the sender.

**Parameters:**
- `messageId` (string): UUID of the message
- `conversationId` (string): UUID of the group conversation
- `senderId` (string): UUID of the message sender
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Retrieves message and sender details
- Fetches all group members
- Creates notifications for all members except sender
- Handles partial failures (some members may not receive notifications)
- Includes group name and sender information in metadata

**Example:**
```typescript
const result = await messengerNotificationService.notifyNewGroupMessage(
  'msg-123',
  'conv-456',
  'user-789',
  'biz-000'
);

console.log(`Notifications created: ${result.notificationsCreated}/${3}`);
if (result.errors) {
  console.warn('Some notifications failed:', result.errors);
}
```

**Metadata Included:**
```typescript
{
  conversationId: string;
  messageId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  conversationName: string;
  conversationAvatar: string;
  messageType: string;
}
```

### Mention Notifications

#### `notifyMentions(messageId, conversationId, senderId, mentionedUserIds, businessId)`

Creates notifications for users mentioned in a message.

**Parameters:**
- `messageId` (string): UUID of the message
- `conversationId` (string): UUID of the conversation
- `senderId` (string): UUID of the message sender
- `mentionedUserIds` (string[]): Array of UUIDs of mentioned users
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Validates mentioned user list is not empty
- Filters out sender from mentioned users (prevents self-mention notifications)
- Creates notifications for each mentioned user
- Includes list of all mentioned users in metadata
- Handles partial failures

**Example:**
```typescript
const result = await messengerNotificationService.notifyMentions(
  'msg-123',
  'conv-456',
  'user-789',
  ['user-111', 'user-222'],
  'biz-000'
);

console.log(`${result.notificationsCreated} users were notified of mentions`);
```

**Metadata Included:**
```typescript
{
  conversationId: string;
  messageId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  conversationName: string;
  conversationAvatar: string;
  messageType: string;
  mentionedUserIds: string[];
}
```

**Duplicate Prevention:** The service automatically excludes the sender from the mentioned users list, preventing self-mention notifications.

### Message Reaction Notifications

#### `notifyMessageReaction(messageId, conversationId, reactorId, emoji, businessId)`

Creates a notification for the message author when someone reacts to their message.

**Parameters:**
- `messageId` (string): UUID of the message
- `conversationId` (string): UUID of the conversation
- `reactorId` (string): UUID of the user who reacted
- `emoji` (string): Emoji used in the reaction
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Retrieves message and reactor details
- Prevents self-reaction notifications (if reactor is message author, no notification)
- Creates notification for message author only
- Respects user's reaction notification preference
- Includes emoji and reactor information in metadata

**Example:**
```typescript
const result = await messengerNotificationService.notifyMessageReaction(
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

**Metadata Included:**
```typescript
{
  conversationId: string;
  messageId: string;
  reactorId: string;
  reactorName: string;
  reactorAvatar: string;
  emoji: string;
}
```

**Self-Reaction Handling:** If a user reacts to their own message, no notification is created. This prevents notification spam for self-reactions.

### Group Invitation Notifications

#### `notifyGroupInvitation(conversationId, invitedUserId, invitedByUserId, businessId)`

Creates a notification for a user invited to a group.

**Parameters:**
- `conversationId` (string): UUID of the group conversation
- `invitedUserId` (string): UUID of the invited user
- `invitedByUserId` (string): UUID of the user who invited
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Retrieves group and inviter details
- Creates notification for invited user
- Includes group name and inviter information in metadata
- Provides clear call-to-action in notification

**Example:**
```typescript
const result = await messengerNotificationService.notifyGroupInvitation(
  'conv-456',
  'user-111',
  'user-789',
  'biz-000'
);

if (result.success) {
  console.log('Invitation notification sent');
}
```

**Metadata Included:**
```typescript
{
  conversationId: string;
  conversationName: string;
  conversationAvatar: string;
  invitedByUserId: string;
  inviterName: string;
  inviterAvatar: string;
}
```

### Group Membership Change Notifications

#### `notifyGroupMemberAdded(conversationId, addedUserId, addedByUserId, businessId)`

Creates notifications when a user is added to a group.

**Parameters:**
- `conversationId` (string): UUID of the group
- `addedUserId` (string): UUID of the added user
- `addedByUserId` (string): UUID of the user who added them
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Notifies the newly added user
- Notifies all existing group members (except the newly added user)
- Includes added user and adder information in metadata
- Handles partial failures

**Example:**
```typescript
const result = await messengerNotificationService.notifyGroupMemberAdded(
  'conv-456',
  'user-111',
  'user-789',
  'biz-000'
);

console.log(`${result.notificationsCreated} users were notified`);
```

#### `notifyGroupMemberRemoved(conversationId, removedUserId, removedByUserId, businessId)`

Creates notifications when a user is removed from a group.

**Parameters:**
- `conversationId` (string): UUID of the group
- `removedUserId` (string): UUID of the removed user
- `removedByUserId` (string): UUID of the user who removed them
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Notifies the removed user that they were removed
- Notifies all remaining group members of the removal
- Includes removed user and remover information in metadata
- Handles partial failures

**Example:**
```typescript
const result = await messengerNotificationService.notifyGroupMemberRemoved(
  'conv-456',
  'user-111',
  'user-789',
  'biz-000'
);

console.log(`${result.notificationsCreated} notifications sent`);
```

**Metadata Included:**
```typescript
{
  conversationId: string;
  conversationName: string;
  conversationAvatar: string;
  removedUserId: string;
  removedUserName: string;
  removedUserAvatar: string;
  removedByUserId: string;
  removerName: string;
  removerAvatar: string;
}
```

### Group Role Change Notifications

#### `notifyGroupRoleChanged(conversationId, userId, newRole, previousRole, changedByUserId, businessId)`

Creates a notification when a user's role in a group changes.

**Parameters:**
- `conversationId` (string): UUID of the group
- `userId` (string): UUID of the user whose role changed
- `newRole` (string): New role (e.g., 'admin', 'member')
- `previousRole` (string): Previous role
- `changedByUserId` (string): UUID of the user who changed the role
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Creates notification for the affected user
- Includes role change details in notification title and metadata
- Includes information about who made the change
- Useful for admin promotions and demotions

**Example:**
```typescript
const result = await messengerNotificationService.notifyGroupRoleChanged(
  'conv-456',
  'user-111',
  'admin',
  'member',
  'user-789',
  'biz-000'
);

if (result.success) {
  console.log('Role change notification sent');
}
```

**Metadata Included:**
```typescript
{
  conversationId: string;
  conversationName: string;
  conversationAvatar: string;
  newRole: string;
  previousRole: string;
  changedByUserId: string;
  changerName: string;
  changerAvatar: string;
}
```

### Read Receipt Notifications

#### `notifyMessageRead(messageId, conversationId, readByUserId, businessId)`

Creates a notification for the message author when their message is read.

**Parameters:**
- `messageId` (string): UUID of the message
- `conversationId` (string): UUID of the conversation
- `readByUserId` (string): UUID of the user who read the message
- `businessId` (string): UUID of the business

**Returns:** `NotificationResult`

**Behavior:**
- Prevents self-read notifications (if reader is message author, no notification)
- Creates notification for message author only
- Respects user's read receipt notification preference
- Includes reader information in metadata
- Useful for tracking message engagement

**Example:**
```typescript
const result = await messengerNotificationService.notifyMessageRead(
  'msg-123',
  'conv-456',
  'user-111',
  'biz-000'
);

if (result.notificationsCreated === 1) {
  console.log('Message author was notified of read');
}
```

**Metadata Included:**
```typescript
{
  conversationId: string;
  messageId: string;
  readByUserId: string;
  readerName: string;
  readerAvatar: string;
}
```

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

**Example Response:**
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

## Event Types

The service creates notifications with the following event types, all prefixed with `message_` or `group_`:

| Event Type | Trigger | Recipients | Priority |
|-----------|---------|-----------|----------|
| message_new | Message sent | All members except sender | Medium |
| message_mention | User mentioned | Mentioned users | High |
| message_reaction | Emoji reaction added | Message author | Low |
| message_read | Message marked as read | Message author | Low |
| group_invitation | User invited to group | Invited user | High |
| group_member_added | Member added to group | All members | Medium |
| group_member_removed | Member removed from group | Removed user + remaining members | Medium |
| group_role_changed | User role changed | Affected user | Medium |

## Error Handling

The service implements comprehensive error handling with the following patterns:

**1. Validation Errors:** If required data is not found (message, user, conversation), the service returns `success: false` with appropriate error messages.

**2. Partial Failures:** When notifying multiple users (e.g., group messages), the service continues even if some notifications fail. The result includes the count of successful notifications and error details.

**3. Preference Checks:** If a user has disabled notifications for a specific event type, the service returns `success: true` with `notificationsCreated: 0` (not an error).

**4. Database Errors:** Database errors are caught and returned as error messages in the result, allowing callers to handle them gracefully.

**Example Error Handling:**
```typescript
const result = await messengerNotificationService.notifyNewGroupMessage(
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

## Integration Examples

### Integrating with Message Repository

When a message is created, notify recipients:

```typescript
// In message.repository.ts or message service
async createMessage(input: CreateMessageInput) {
  const message = await this.messageRepo.createMessage(input);
  
  // Notify recipients
  if (conversation.type === 'direct') {
    await messengerNotificationService.notifyNewDirectMessage(
      message.id,
      conversation.id,
      message.senderId,
      businessId
    );
  } else {
    await messengerNotificationService.notifyNewGroupMessage(
      message.id,
      conversation.id,
      message.senderId,
      businessId
    );
  }
  
  // Handle mentions
  if (message.mentions && message.mentions.length > 0) {
    await messengerNotificationService.notifyMentions(
      message.id,
      conversation.id,
      message.senderId,
      message.mentions.map(m => m.userId),
      businessId
    );
  }
  
  return message;
}
```

### Integrating with Conversation Repository

When a user is added to a group:

```typescript
// In conversation.repository.ts
async addMember(conversationId: string, userId: string, role: string) {
  const member = await this.addMemberToDb(conversationId, userId, role);
  
  // Notify group members
  await messengerNotificationService.notifyGroupMemberAdded(
    conversationId,
    userId,
    currentUserId, // User who added the member
    businessId
  );
  
  return member;
}
```

### Integrating with Message Reads

When a message is marked as read:

```typescript
// In message service
async markMessageAsRead(messageId: string, userId: string) {
  const messageRead = await this.markAsReadInDb(messageId, userId);
  
  // Notify message author
  await messengerNotificationService.notifyMessageRead(
    messageId,
    conversationId,
    userId,
    businessId
  );
  
  return messageRead;
}
```

## Performance Considerations

**1. Async Operations:** All notification creation is asynchronous. Callers should not wait for notification completion before responding to the user.

**2. Batch Operations:** For group messages, the service creates multiple notifications in parallel using `Promise.all()`.

**3. Database Queries:** The service minimizes database queries by fetching all required data upfront (message, users, conversation members).

**4. Preference Checks:** Preference checks are cached in the service layer to reduce database queries.

## Testing

The service includes comprehensive unit tests covering:

- **Success Paths:** All notification methods create notifications correctly
- **Sender Exclusion:** Senders are not notified of their own messages
- **Self-Reaction Prevention:** Users are not notified of their own reactions
- **Mention Filtering:** Self-mentions are excluded
- **Error Handling:** Missing data returns appropriate errors
- **Partial Failures:** Group notifications handle partial failures gracefully
- **Metadata Accuracy:** Notifications include correct metadata
- **Preference Respect:** Disabled preferences prevent notifications

**Run Tests:**
```bash
pnpm test messenger-notification.service.test.ts
```

## Future Enhancements

**Phase 2 (Email Delivery):**
- Extend notification preferences with email delivery options
- Implement email template rendering
- Add digest frequency support

**Phase 3 (Push Notifications):**
- Add push notification delivery channel
- Implement device token management
- Support platform-specific push (iOS, Android, Web)

**Phase 4 (Sonesaye Chat Rename):**
- Update event type names to include `sonesaye_` prefix
- Maintain backward compatibility with existing notifications
- Update documentation and examples

## Troubleshooting

**Issue: Notifications not appearing**
- Check user notification preferences are enabled
- Verify conversation membership
- Check database for notification records
- Review error logs for failures

**Issue: Duplicate notifications**
- Verify notification creation is called only once per event
- Check for duplicate event triggers
- Review message repository integration

**Issue: Performance degradation with large groups**
- Optimize member query with database indexes
- Consider batch notification creation
- Implement notification queue for high-volume events

## API Reference

### Service Export

```typescript
// Singleton instance
export const messengerNotificationService = new MessengerNotificationService();

// Usage
import { messengerNotificationService } from './services/messenger-notification.service';

await messengerNotificationService.notifyNewDirectMessage(...);
```

### Type Definitions

```typescript
export interface NotificationMetadata {
  conversationId?: string;
  messageId?: string;
  senderId?: string;
  senderName?: string;
  senderAvatar?: string;
  conversationName?: string;
  conversationAvatar?: string;
  [key: string]: any;
}

export interface NotificationResult {
  success: boolean;
  notificationsCreated: number;
  notificationIds: string[];
  errors?: string[];
}
```

## Conclusion

The MessengerNotificationService provides a robust, production-ready notification system for Messenger by integrating seamlessly with existing infrastructure. It handles all common notification scenarios, respects user preferences, and provides comprehensive error handling and metadata for rich notification experiences.
