# Notification System Architecture

## Overview

This document outlines the complete architecture for Phase 4 Notification System implementation. The system is event-driven, uses the repository pattern, and integrates with Phase 2 RBAC and Phase 3 Verification Workflow.

## System Design

### Architecture Layers

```
┌─────────────────────────────────────────────────┐
│  tRPC Routers (notification.router.ts)          │
│  - Get notifications                            │
│  - Mark as read                                 │
│  - Delete notifications                         │
│  - Update preferences                           │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────┐
│  Notification Service (notification.service.ts) │
│  - Event publishing                             │
│  - Notification creation                        │
│  - Preference management                        │
│  - History tracking                             │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────┐
│  Event Publisher/Subscriber System              │
│  - Event routing                                │
│  - Channel dispatch                             │
│  - Retry logic                                  │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────┐
│  Notification Repository                        │
│  - Persistence layer                            │
│  - Query interface                              │
│  - Bulk operations                              │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────┐
│  Database (notifications table)                 │
│  - Notification records                         │
│  - Preferences                                  │
│  - Read/unread tracking                         │
└─────────────────────────────────────────────────┘
```

## Database Schema

### Notifications Table

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  event_type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  related_entity_id UUID,
  related_entity_type VARCHAR(50),
  channels JSON NOT NULL, -- ['in-app', 'admin', 'email']
  metadata JSON,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL,
  
  INDEX idx_user_id_created_at (user_id, created_at DESC),
  INDEX idx_user_id_is_read (user_id, is_read),
  INDEX idx_event_type (event_type),
  INDEX idx_entity (related_entity_id, related_entity_type)
);
```

### Notification Preferences Table

```sql
CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id),
  email_verification_events BOOLEAN DEFAULT TRUE,
  email_admin_notifications BOOLEAN DEFAULT TRUE,
  in_app_verification_events BOOLEAN DEFAULT TRUE,
  in_app_admin_notifications BOOLEAN DEFAULT TRUE,
  admin_notification_digest ENUM('immediate', 'daily', 'weekly', 'never') DEFAULT 'immediate',
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL,
  
  INDEX idx_user_id (user_id)
);
```

### Notification Events Table (Optional - for audit trail)

```sql
CREATE TABLE notification_events (
  id UUID PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  triggered_by_user_id UUID REFERENCES users(id),
  related_entity_id UUID,
  related_entity_type VARCHAR(50),
  event_data JSON,
  created_at TIMESTAMP NOT NULL,
  
  INDEX idx_event_type_created_at (event_type, created_at DESC),
  INDEX idx_entity (related_entity_id, related_entity_type)
);
```

## Notification Events

### Verification Events

```typescript
enum VerificationNotificationEvent {
  // User events
  VERIFICATION_SUBMITTED = 'verification_submitted',
  VERIFICATION_APPROVED = 'verification_approved',
  VERIFICATION_REJECTED = 'verification_rejected',
  VERIFICATION_SUSPENDED = 'verification_suspended',
  DOCUMENTS_REQUESTED = 'documents_requested',
  VERIFICATION_UNDER_REVIEW = 'verification_under_review',
  
  // Admin events
  VERIFICATION_PENDING_REVIEW = 'verification_pending_review',
  VERIFICATION_QUEUE_UPDATED = 'verification_queue_updated',
}
```

### Notification Channels

```typescript
enum NotificationChannel {
  IN_APP = 'in-app',        // In-app notification
  ADMIN = 'admin',          // Admin dashboard notification
  EMAIL = 'email',          // Email notification hook
}
```

## Service Implementation

### 1. Notification Repository

```typescript
interface INotificationRepository {
  // Create
  createNotification(data: CreateNotificationData): Promise<Notification>;
  bulkCreateNotifications(data: CreateNotificationData[]): Promise<Notification[]>;
  
  // Read
  getNotificationById(id: string): Promise<Notification | null>;
  getUserNotifications(userId: string, limit?: number, offset?: number): Promise<Notification[]>;
  getUnreadCount(userId: string): Promise<number>;
  getEntityNotificationHistory(entityId: string, entityType: string): Promise<Notification[]>;
  
  // Update
  markAsRead(notificationId: string): Promise<void>;
  markMultipleAsRead(notificationIds: string[]): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
  
  // Delete
  deleteNotification(notificationId: string): Promise<void>;
  deleteMultiple(notificationIds: string[]): Promise<void>;
  archiveOldNotifications(olderThanDays: number): Promise<number>;
  
  // Preferences
  getPreferences(userId: string): Promise<NotificationPreferences | null>;
  updatePreferences(userId: string, preferences: Partial<NotificationPreferences>): Promise<NotificationPreferences>;
}
```

### 2. Notification Service

```typescript
class NotificationService {
  // Event publishing
  async publishVerificationSubmitted(data: {
    verificationRequestId: string;
    businessId: string;
    userId: string;
  }): Promise<void>;
  
  async publishVerificationApproved(data: {
    verificationRequestId: string;
    businessId: string;
    userId: string;
    approvedBy: string;
  }): Promise<void>;
  
  async publishVerificationRejected(data: {
    verificationRequestId: string;
    businessId: string;
    userId: string;
    rejectionReason: string;
  }): Promise<void>;
  
  async publishDocumentsRequested(data: {
    verificationRequestId: string;
    businessId: string;
    userId: string;
    requestedDocuments: string[];
  }): Promise<void>;
  
  async publishVerificationSuspended(data: {
    verificationRequestId: string;
    businessId: string;
    userId: string;
    suspensionReason: string;
  }): Promise<void>;
  
  // Admin notifications
  async notifyAdminsVerificationPending(data: {
    verificationRequestId: string;
    businessId: string;
    businessName: string;
  }): Promise<void>;
  
  // Notification retrieval
  async getUserNotifications(ctx: EnhancedContext, limit?: number, offset?: number): Promise<Notification[]>;
  async getUnreadCount(userId: string): Promise<number>;
  
  // Notification management
  async markAsRead(ctx: EnhancedContext, notificationId: string): Promise<void>;
  async markAllAsRead(ctx: EnhancedContext): Promise<void>;
  async deleteNotification(ctx: EnhancedContext, notificationId: string): Promise<void>;
  
  // Preferences
  async getPreferences(userId: string): Promise<NotificationPreferences>;
  async updatePreferences(ctx: EnhancedContext, preferences: Partial<NotificationPreferences>): Promise<NotificationPreferences>;
}
```

### 3. Event Publisher/Subscriber

```typescript
class NotificationEventPublisher {
  // Register event handlers
  subscribe(eventType: string, handler: (event: NotificationEvent) => Promise<void>): void;
  
  // Publish event
  async publish(event: NotificationEvent): Promise<void>;
  
  // Get subscribers for event
  getSubscribers(eventType: string): Array<(event: NotificationEvent) => Promise<void>>;
}

// Event handlers
async function handleVerificationSubmitted(event: NotificationEvent): Promise<void> {
  // Create user notification
  // Create admin notification
  // Trigger email hook
}

async function handleVerificationApproved(event: NotificationEvent): Promise<void> {
  // Create user notification
  // Trigger email hook
}

// Register handlers
publisher.subscribe('verification_submitted', handleVerificationSubmitted);
publisher.subscribe('verification_approved', handleVerificationApproved);
```

## Integration Points

### 1. Verification Workflow Integration

In `verification-status.service.ts`, after status transition:

```typescript
async transitionStatus(requestId: string, newStatus: string, metadata?: any) {
  // ... perform transition ...
  
  // Publish notification event
  const notificationService = getNotificationService();
  
  if (newStatus === 'approved') {
    await notificationService.publishVerificationApproved({
      verificationRequestId: requestId,
      businessId: metadata.businessId,
      userId: metadata.userId,
      approvedBy: metadata.approvedBy,
    });
  }
  
  if (newStatus === 'rejected') {
    await notificationService.publishVerificationRejected({
      verificationRequestId: requestId,
      businessId: metadata.businessId,
      userId: metadata.userId,
      rejectionReason: metadata.rejectionReason,
    });
  }
}
```

### 2. RBAC Integration

Notification permissions:

```typescript
// In permission matrix
'VIEW_NOTIFICATIONS': ['user', 'admin'],
'MANAGE_NOTIFICATIONS': ['user', 'admin'],
'MANAGE_NOTIFICATION_PREFERENCES': ['user', 'admin'],
'VIEW_ADMIN_NOTIFICATIONS': ['admin'],
```

### 3. Audit Logging Integration

```typescript
// In notification service
const auditService = getAuditService();
await auditService.logEvent({
  userId: ctx.user.id,
  action: 'NOTIFICATION_CREATED',
  entityType: 'notification',
  entityId: notification.id,
  ipAddress: ctx.ipAddress,
  userAgent: ctx.userAgent,
  details: { eventType: notification.eventType },
});
```

## tRPC Router

```typescript
export const notificationRouter = t.router({
  // Get notifications
  list: protectedProcedure
    .input(z.object({ limit: z.number(), offset: z.number() }))
    .query(async ({ ctx, input }) => {
      const service = getNotificationService();
      return service.getUserNotifications(ctx, input.limit, input.offset);
    }),
  
  // Get unread count
  unreadCount: protectedProcedure
    .query(async ({ ctx }) => {
      const service = getNotificationService();
      return service.getUnreadCount(ctx.user.id);
    }),
  
  // Mark as read
  markAsRead: protectedProcedure
    .input(z.object({ notificationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const service = getNotificationService();
      await service.markAsRead(ctx, input.notificationId);
      return { success: true };
    }),
  
  // Mark all as read
  markAllAsRead: protectedProcedure
    .mutation(async ({ ctx }) => {
      const service = getNotificationService();
      await service.markAllAsRead(ctx);
      return { success: true };
    }),
  
  // Delete notification
  delete: protectedProcedure
    .input(z.object({ notificationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const service = getNotificationService();
      await service.deleteNotification(ctx, input.notificationId);
      return { success: true };
    }),
  
  // Get preferences
  getPreferences: protectedProcedure
    .query(async ({ ctx }) => {
      const service = getNotificationService();
      return service.getPreferences(ctx.user.id);
    }),
  
  // Update preferences
  updatePreferences: protectedProcedure
    .input(z.object({
      emailVerificationEvents: z.boolean().optional(),
      inAppVerificationEvents: z.boolean().optional(),
      adminNotificationDigest: z.enum(['immediate', 'daily', 'weekly', 'never']).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const service = getNotificationService();
      return service.updatePreferences(ctx, input);
    }),
});
```

## Implementation Checklist

### Phase 4.1: Database Schema
- [ ] Create notifications table
- [ ] Create notification_preferences table
- [ ] Create notification_events table (optional)
- [ ] Create indexes
- [ ] Run migrations

### Phase 4.2: Repository Implementation
- [ ] Implement NotificationRepository
- [ ] Add CRUD operations
- [ ] Add query operations
- [ ] Add bulk operations
- [ ] Add preference operations

### Phase 4.3: Service Implementation
- [ ] Implement NotificationService
- [ ] Add event publishing methods
- [ ] Add notification retrieval methods
- [ ] Add preference management
- [ ] Add audit logging

### Phase 4.4: Event System
- [ ] Implement EventPublisher
- [ ] Register event handlers
- [ ] Implement handler functions
- [ ] Add error handling
- [ ] Add retry logic

### Phase 4.5: Router Integration
- [ ] Create notification.router.ts
- [ ] Add all procedures
- [ ] Add permission checks
- [ ] Add error handling
- [ ] Add input validation

### Phase 4.6: Verification Integration
- [ ] Hook into verification-status.service
- [ ] Publish events on status changes
- [ ] Create admin notifications
- [ ] Create user notifications

### Phase 4.7: Testing
- [ ] Unit tests for repository
- [ ] Unit tests for service
- [ ] Unit tests for event system
- [ ] Integration tests for router
- [ ] End-to-end tests

### Phase 4.8: Documentation
- [ ] API documentation
- [ ] Integration guide
- [ ] Event reference
- [ ] Troubleshooting guide

## Email Notification Hooks

The system provides provider-agnostic email hooks:

```typescript
interface EmailNotificationHook {
  // Called when email notification is triggered
  async onEmailNotification(data: {
    userId: string;
    userEmail: string;
    eventType: string;
    title: string;
    content: string;
    metadata?: Record<string, any>;
  }): Promise<void>;
}

// Implementation example (SendGrid)
class SendGridEmailHook implements EmailNotificationHook {
  async onEmailNotification(data) {
    const sgMail = require('@sendgrid/mail');
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    
    await sgMail.send({
      to: data.userEmail,
      from: 'noreply@myanmarecommerce.com',
      subject: data.title,
      html: data.content,
    });
  }
}
```

## Next Steps

1. **Implement database schema** (Phase 4.1)
2. **Implement repository** (Phase 4.2)
3. **Implement service** (Phase 4.3)
4. **Implement event system** (Phase 4.4)
5. **Create router** (Phase 4.5)
6. **Integrate with verification** (Phase 4.6)
7. **Add tests** (Phase 4.7)
8. **Document** (Phase 4.8)

## Notes

- All services use EnhancedContext for metadata extraction
- All services use getDb() async pattern
- All services integrate with Phase 2 RBAC
- All services have comprehensive audit logging
- Event system is extensible for future event types
- Email hooks are provider-agnostic
