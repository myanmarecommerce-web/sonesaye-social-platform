# Messenger Notification Integration Plan

**Author:** Manus AI  
**Date:** June 2026  
**Status:** Phase 5A - Audit & Planning (No Code Changes)

## Executive Summary

This document presents a comprehensive audit of the existing notification infrastructure and a detailed integration plan for Messenger (to be renamed Sonesaye Chat). The audit reveals a production-ready, database-backed notification system with support for multiple delivery channels, retry logic, and admin alerts. The integration plan recommends extending this existing system rather than creating new infrastructure, ensuring consistency, maintainability, and alignment with the platform's notification architecture.

## Part A: Existing Notification Infrastructure Audit

### A.1 Database Schema

The notification system is built on five core tables defined in `drizzle/schema-notifications.ts`:

| Table | Purpose | Key Fields | Relationships |
|-------|---------|-----------|-----------------|
| **notifications** | Central notification records | id, businessId, userId, eventType, channel, title, message, metadata, isRead, status, retryCount | One-to-many with notificationDeliveryLog; One-to-one with adminAlerts |
| **notificationPreferences** | Per-user notification settings | id, userId, verificationUpdates, emailNotifications, adminAlerts, digestFrequency, unsubscribedChannels | One-to-one with users |
| **notificationDeliveryLog** | Delivery attempt tracking | id, notificationId, channel, status, deliveredAt, failureReason, retryCount, nextRetryAt | One-to-many with notifications |
| **notificationTemplates** | Message templates by event type | id, eventType, channel, title, messageTemplate, metadata, isActive | Reference by eventType |
| **adminAlerts** | Critical alerts for administrators | id, notificationId, severity, targetAdminIds, title, message, actionUrl, isAcknowledged | One-to-one with notifications |

**Indexes:** The schema includes 18 strategic indexes across all tables for query performance, with unique constraints on user-event combinations and event-channel pairs.

**Enums:** Three PostgreSQL enums define valid values:
- `notification_event_type`: Currently limited to verification events (verification_submitted, verification_under_review, verification_approved, verification_rejected, verification_suspended, additional_documents_requested)
- `notification_channel`: in_app, email, admin_alert
- `notification_status`: pending, delivered, failed, read, deleted

### A.2 Service Layer

The `notification-service.ts` file implements 18 core functions providing complete notification lifecycle management:

**Core Operations (8 functions):**
- `createNotification()`: Creates notification with automatic delivery log entry and audit logging
- `getNotifications()`: Paginated retrieval with filtering by user, event type, channel, and read status
- `getNotification()`: Single notification retrieval
- `getUnreadCount()`: Returns count of unread notifications for a user
- `markAsRead()`: Marks individual notification as read with timestamp and audit logging
- `markAllAsRead()`: Bulk mark-as-read operation with audit logging
- `deleteNotification()`: Soft delete with status update
- `deleteAllNotifications()`: Bulk soft delete operation

**Preference Management (2 functions):**
- `getNotificationPreferences()`: Retrieves user preferences with automatic creation of defaults
- `updateNotificationPreferences()`: Updates preferences with audit logging

**Delivery Management (2 functions):**
- `markAsDelivered()`: Updates both notification and delivery log to delivered status
- `markDeliveryFailed()`: Implements exponential backoff retry strategy (2^retryCount * 5 minutes), marks as failed after 3 retries

**Admin Alerts (2 functions):**
- `createAdminAlert()`: Creates admin alert linked to notification with severity level
- `acknowledgeAdminAlert()`: Marks alert as acknowledged by admin with audit trail

**Analytics & Queue (2 functions):**
- `getNotificationStats()`: Returns 30-day statistics including total, unread, by-event-type, by-channel, delivery rate, and failure rate
- `getFailedNotifications()`: Queries pending deliveries due for retry
- `getQueueStats()`: Placeholder for queue monitoring
- `processNotificationQueue()`: Iterates failed notifications and processes retries

**Key Characteristics:**
- All operations include automatic audit logging via `auditLog()` function
- Delivery log entries created automatically on notification creation
- Exponential backoff retry strategy with 3-retry maximum
- Soft deletes preserve audit trail
- Default preferences auto-created on first access
- Metadata stored as JSONB for flexibility

### A.3 tRPC Router

The `notifications.router.ts` file exposes 10 tRPC procedures:

**Query Procedures (6):**
- `getNotifications`: Paginated list with filtering (limit, offset, unreadOnly, eventType, channel)
- `getNotification`: Single notification with ownership validation
- `getUnreadCount`: User's unread count
- `getNotificationPreferences`: User's preference settings
- `getNotificationStats`: System-wide statistics (admin-only)
- `getFailedNotifications`: Failed delivery queue (admin-only)

**Mutation Procedures (4):**
- `markAsRead`: Mark single notification as read
- `markAllAsRead`: Mark all as read
- `deleteNotification`: Delete single notification
- `updatePreferences`: Update user preferences
- `deleteAllNotifications`: Delete all notifications
- `getQueueStats`: Queue monitoring (admin-only)
- `processQueue`: Process retry queue (admin-only)

**Security:** All procedures include authentication checks, ownership validation for user-specific data, and RBAC protection for admin operations.

### A.4 Chat-Specific Infrastructure

The `schema-chat.ts` file includes a dedicated `chatNotifications` table separate from the main notification system:

| Field | Type | Purpose |
|-------|------|---------|
| id | UUID | Primary key |
| userId | UUID | Recipient |
| conversationId | UUID | Associated conversation |
| messageId | UUID | Associated message (optional) |
| type | varchar(50) | Notification type: message, mention, call, system |
| title | varchar(255) | Notification title |
| body | text | Notification body |
| isRead | boolean | Read status |
| readAt | timestamp | Read timestamp |

**Observation:** This table exists but is not currently integrated with the main notification system. It represents a separate, parallel notification infrastructure specifically for chat.

### A.5 Existing Event Types

The current notification system supports only verification-related events:
- verification_submitted
- verification_under_review
- verification_approved
- verification_rejected
- verification_suspended
- additional_documents_requested

These are defined as a PostgreSQL enum, which requires schema migration to add new event types.

## Part B: Messenger Event Catalog

The Messenger system requires notifications for the following events:

### B.1 Direct Message Events

| Event | Trigger | Recipients | Priority | Description |
|-------|---------|-----------|----------|-------------|
| message_new | Message sent | All conversation members except sender | Medium | New message in conversation |
| message_mention | Message with @mention | Mentioned users | High | User was mentioned in message |
| message_reply | Message is reply to another | Original message sender | High | Someone replied to your message |
| message_reaction | Emoji reaction added | Original message sender | Low | Someone reacted to your message |

### B.2 Group Conversation Events

| Event | Trigger | Recipients | Priority | Description |
|-------|---------|-----------|----------|-------------|
| group_invitation | User invited to group | Invited users | High | You were invited to a group |
| group_member_added | Member added by admin | All members | Medium | New member joined group |
| group_member_removed | Member removed | Removed member | Medium | You were removed from group |
| group_role_changed | User role changed | Affected user | Medium | Your role in group changed |
| group_settings_changed | Group settings modified | All members | Low | Group settings were updated |

### B.3 Read Receipt Events

| Event | Trigger | Recipients | Priority | Description |
|-------|---------|-----------|----------|-------------|
| message_read | Message marked as read | Original message sender | Low | Your message was read |
| conversation_all_read | All messages in conversation read | Other members | Low | Conversation marked as read |

### B.4 Call Events

| Event | Trigger | Recipients | Priority | Description |
|-------|---------|-----------|----------|-------------|
| call_incoming | Call initiated | Called user | Critical | Incoming call |
| call_missed | Call not answered | Caller | Medium | Missed call |
| call_ended | Call completed | Both participants | Low | Call ended |

### B.5 System Events

| Event | Trigger | Recipients | Priority | Description |
|-------|---------|-----------|----------|-------------|
| conversation_archived | Conversation archived | User | Low | Conversation archived |
| conversation_unarchived | Conversation unarchived | User | Low | Conversation unarchived |

**Total Messenger Events:** 16 distinct event types requiring notification support.

## Part C: Notification Preference Matrix

### C.1 Current Preference Model

The existing system supports these per-user preferences:
- `verificationUpdates` (boolean): Enable/disable verification notifications
- `emailNotifications` (boolean): Enable/disable email delivery
- `adminAlerts` (boolean): Enable/disable admin alerts
- `digestFrequency` (enum): immediate, daily, weekly
- `unsubscribedChannels` (array): List of channels to skip

**Limitation:** This model is verification-centric and does not support granular per-event-type or per-channel preferences.

### C.2 Proposed Messenger Preference Model

For Messenger notifications, users should control:

| Preference | Type | Default | Purpose |
|-----------|------|---------|---------|
| directMessages | boolean | true | Receive notifications for direct messages |
| groupMessages | boolean | true | Receive notifications for group messages |
| mentions | boolean | true | Receive notifications for mentions |
| reactions | boolean | false | Receive notifications for reactions |
| replies | boolean | true | Receive notifications for message replies |
| readReceipts | boolean | false | Receive notifications when messages are read |
| groupInvitations | boolean | true | Receive notifications for group invitations |
| callNotifications | boolean | true | Receive notifications for calls |
| muteNotifications | boolean | false | Temporarily mute all notifications |
| digestFrequency | enum | immediate | Notification delivery frequency |
| deliveryChannels | array | [in_app] | Preferred delivery channels |

**Recommendation:** Extend the existing `notificationPreferences` table with Messenger-specific boolean columns rather than creating a separate preferences table. This maintains consistency with the current architecture.

## Part D: Delivery Strategy

### D.1 Multi-Channel Delivery

The notification system supports three delivery channels:

**In-App Notifications:**
- Stored in `notifications` table
- Retrieved via `getNotifications()` query
- Displayed in notification center UI
- Immediate delivery (no retry needed)
- Supports full notification lifecycle (read, delete, archive)

**Email Notifications:**
- Delivery tracked in `notificationDeliveryLog`
- Requires email service integration (not yet implemented)
- Supports retry with exponential backoff
- Respects user preferences and digest frequency
- Future implementation required

**Admin Alerts:**
- Stored in `adminAlerts` table
- Targeted to specific admin IDs
- Supports severity levels (info, warning, critical)
- Requires acknowledgment from admin
- Useful for critical Messenger events (abuse reports, system alerts)

### D.2 Recommended Messenger Delivery Strategy

**Phase 1 (Current):** In-app notifications only
- All Messenger events create in-app notifications
- Stored in main `notifications` table with event type
- No external delivery required
- Supports read/unread tracking and history

**Phase 2 (Future):** Email digest notifications
- Implement email service integration
- Support daily/weekly digest delivery
- Respect user preferences
- Use notification templates for formatting

**Phase 3 (Future):** Push notifications
- Implement push notification service
- Support mobile and web push
- Respect user device preferences
- Integrate with presence system

### D.3 Notification Lifecycle

```
1. Event Occurs (e.g., message sent)
   ↓
2. createNotification() called with event details
   ↓
3. Notification record created with status='pending'
   ↓
4. Delivery log entry created for each channel
   ↓
5. For in-app: status='delivered' immediately
   ↓
6. For email/push: status='pending' until delivery attempted
   ↓
7. User views notification: markAsRead() called
   ↓
8. Notification status='read', readAt timestamp set
   ↓
9. User deletes notification: deleteNotification() called
   ↓
10. Notification status='deleted' (soft delete)
```

## Part E: Rate Limiting Strategy

### E.1 Notification Spam Prevention

To prevent notification spam, implement rate limiting at multiple levels:

**Per-User Rate Limits:**
- Maximum 100 notifications per hour per user
- Maximum 10 notifications per minute per user
- Burst allowance: 5 notifications per 10 seconds

**Per-Event Rate Limits:**
- message_new: 1 per second per conversation
- message_reaction: 5 per minute per message
- message_mention: 1 per second per user
- group_invitation: 1 per minute per user

**Per-Sender Rate Limits:**
- Prevent single user from triggering >50 notifications per hour
- Detect and throttle rapid-fire messages
- Implement cooldown periods for repeated events

### E.2 Implementation Approach

Rate limiting should be implemented at the notification creation point:

```
1. Check user's notification count in last hour
2. If >= 100, reject or queue for later delivery
3. Check event-specific rate limit
4. If exceeded, apply exponential backoff
5. Log rate limit violations for monitoring
6. Alert admins if user exceeds thresholds
```

**Recommendation:** Implement using Redis cache for fast lookups, with fallback to database queries if Redis unavailable.

## Part F: AI Assistant Compatibility

### F.1 AI Chat Account Considerations

When integrating AI Chat assistants into conversations, prevent notification loops:

**AI Account Characteristics:**
- Marked with `isAIAccount` flag in users table (future addition)
- Does not generate notifications for its own messages
- Does not receive notifications from other AI accounts
- Can receive notifications from human users if configured
- Does not trigger read receipts or typing indicators

**Notification Filtering:**
- Exclude AI accounts from `message_new` notifications
- Exclude AI accounts from `message_mention` notifications
- Exclude AI accounts from `group_member_added` notifications
- Allow AI accounts to send notifications but not receive them

**Implementation:**
- Add `isAIAccount` boolean flag to users table
- Filter AI accounts in notification recipient queries
- Skip notification creation for AI-to-AI conversations
- Document AI account behavior in notification system

## Part G: Sonesaye Chat Migration Compatibility

### G.1 Migration Strategy

The Messenger → Sonesaye Chat rename will not require notification architecture changes:

**Event Type Naming:**
- Current: `message_new`, `message_mention`, etc.
- Future: `sonesaye_message_new`, `sonesaye_message_mention`, etc.
- Implementation: Update event type strings in code, no schema changes needed

**Backward Compatibility:**
- Existing notifications remain unchanged in database
- New notifications use new event type names
- Queries can filter by event type prefix if needed
- No data migration required

**Router Naming:**
- Current: `trpc.notifications.*`
- Future: `trpc.sonesaye.notifications.*` (optional)
- Implementation: Can keep existing router path or create alias

**Recommendation:** Keep existing notification infrastructure unchanged. The rename is purely a branding/naming change that does not require architectural modifications.

## Part H: Architecture Review & Recommendations

### H.1 Should Integration Use Existing Services?

**Yes.** The existing notification system is production-ready and should be extended for Messenger integration:

**Advantages:**
- Database-backed persistence (no in-memory loss)
- Comprehensive delivery log tracking
- Retry logic with exponential backoff
- Admin alert system for critical events
- Audit logging on all operations
- Preference management framework
- Statistics and analytics
- Proven in production for verification system

**Disadvantages:**
- Event type enum requires schema migration for new events
- Preferences table needs extension for Messenger-specific settings
- Chat-specific `chatNotifications` table is unused (should be deprecated)
- Email/push delivery not yet implemented

### H.2 Required Extensions

**Schema Changes:**
1. Add Messenger event types to `notification_event_type` enum
2. Add Messenger preference columns to `notificationPreferences` table
3. Deprecate unused `chatNotifications` table

**Service Changes:**
1. No changes to core service functions
2. Add helper functions for Messenger-specific logic (e.g., extractMentions, getConversationMembers)
3. Add rate limiting middleware

**Router Changes:**
1. No changes to existing router
2. Create new `messageNotifications.router.ts` with Messenger-specific procedures
3. Register new router in main `routers.ts`

**No New Tables Required:** Use existing infrastructure

### H.3 Reusable Infrastructure

The following components are immediately reusable for Messenger:

| Component | Reusable | Notes |
|-----------|----------|-------|
| Notification creation | Yes | Use `createNotification()` directly |
| Delivery log tracking | Yes | Automatic on creation |
| Read/unread tracking | Yes | Use `markAsRead()` |
| Preferences | Partial | Extend existing table with new columns |
| Admin alerts | Yes | Use for critical events |
| Statistics | Yes | Query by event type |
| Audit logging | Yes | Automatic on all operations |
| Retry logic | Yes | Use existing exponential backoff |

### H.4 What Needs New Implementation

| Component | Status | Effort |
|-----------|--------|--------|
| Messenger event types (enum) | Schema migration | Low (1 SQL statement) |
| Messenger preferences (columns) | Schema migration | Low (1 SQL statement) |
| Message notification procedures | New router | Medium (5-6 procedures) |
| Rate limiting middleware | New service | Medium (rate limit logic) |
| Email integration | New service | High (email provider setup) |
| Push notification integration | New service | High (push service setup) |

## Part I: Integration Architecture

### I.1 Proposed Integration Flow

```
Messenger Event Occurs
  ↓
Validate event (ownership, permissions)
  ↓
Check rate limits
  ↓
Determine recipients (conversation members, mentioned users, etc.)
  ↓
For each recipient:
  - Check notification preferences
  - Check user is not blocked/muted
  - Create notification via createNotification()
  ↓
Notification stored in database
  ↓
Delivery log entry created
  ↓
In-app notification delivered immediately
  ↓
Email/push delivery queued (future)
  ↓
User receives notification in notification center
  ↓
User can read, delete, or archive notification
```

### I.2 Recommended Messenger Notification Router

Create `server/routers/message-notifications.router.ts` with procedures:

- `notifyNewMessage(messageId, conversationId)`: Notify all members
- `notifyMention(messageId, mentionedUserIds)`: Notify mentioned users
- `notifyReadReceipt(messageId, readByUserId)`: Notify message sender
- `notifyGroupInvitation(conversationId, invitedUserIds)`: Notify invited users
- `notifyGroupMemberAdded(conversationId, newMemberId)`: Notify all members
- `notifyGroupMemberRemoved(conversationId, removedUserId)`: Notify removed user
- `notifyGroupRoleChanged(conversationId, userId, newRole)`: Notify affected user
- `notifyCallIncoming(conversationId, callerId, calledUserId)`: Notify called user
- `notifyCallMissed(conversationId, callerId, missedUserId)`: Notify caller

Each procedure:
- Validates input and permissions
- Checks rate limits
- Retrieves recipient information
- Checks notification preferences
- Calls `createNotification()` for each recipient
- Returns success/failure status

## Part J: Implementation Roadmap

### Phase 1: Schema Preparation (Week 1)
- Add Messenger event types to enum
- Add Messenger preference columns to preferences table
- Execute migrations

### Phase 2: Router Implementation (Week 2)
- Create `message-notifications.router.ts`
- Implement 9 notification procedures
- Add rate limiting middleware
- Write comprehensive tests

### Phase 3: Integration (Week 3)
- Update message repository to emit notifications
- Update conversation repository to emit notifications
- Update presence service for call notifications
- Test end-to-end flows

### Phase 4: Frontend Integration (Week 4)
- Update notification center UI
- Add Messenger notification display
- Implement notification preferences UI
- Test notification delivery

### Phase 5: Monitoring & Optimization (Week 5)
- Set up notification metrics
- Monitor delivery rates
- Optimize query performance
- Document system

## Part K: Risk Assessment

### K.1 Low Risk Items
- Using existing `createNotification()` function
- Extending preferences table
- Adding event types to enum
- Creating new router procedures

### K.2 Medium Risk Items
- Rate limiting implementation (needs careful tuning)
- Handling high-volume events (message_new)
- Preventing notification loops

### K.3 High Risk Items
- Email delivery integration (requires external service)
- Push notification implementation (platform-specific)
- Performance under high load (100+ users in single conversation)

## Part L: Success Criteria

The Messenger notification integration will be considered successful when:

1. All 16 Messenger event types generate appropriate notifications
2. Users receive notifications within 1 second of event
3. Notification preferences are respected (no notifications for disabled events)
4. Rate limiting prevents spam (< 1% false positives)
5. Read/unread tracking works correctly
6. Audit logs capture all notification operations
7. Admin alerts work for critical events
8. System handles 1000+ notifications per minute
9. Email delivery works (Phase 2)
10. Push notifications work (Phase 3)

## Conclusion

The existing notification infrastructure is well-designed, production-ready, and suitable for Messenger integration. Rather than creating new notification systems, the recommended approach is to extend the existing system with Messenger-specific event types, preferences, and procedures. This ensures consistency, maintainability, and leverages proven infrastructure. The integration can be completed in 5 weeks with low risk and high confidence in system reliability.

## References

- Notification Schema: `/home/ubuntu/myanmarecommerce-social/drizzle/schema-notifications.ts`
- Notification Service: `/home/ubuntu/myanmarecommerce-social/server/services/notification-service.ts`
- Notifications Router: `/home/ubuntu/myanmarecommerce-social/server/routers/notifications.router.ts`
- Chat Schema: `/home/ubuntu/myanmarecommerce-social/drizzle/schema-chat.ts`
- Presence Router: `/home/ubuntu/myanmarecommerce-social/server/routers/presence.router.ts`
