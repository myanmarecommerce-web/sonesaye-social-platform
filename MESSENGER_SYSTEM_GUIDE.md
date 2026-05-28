# 💬 Real-Time Messenger System Guide

## Overview

This document provides comprehensive documentation for the **Real-Time Messenger System** - a production-grade messaging platform similar to Facebook Messenger with direct messaging, group chats, voice notes, media sharing, and real-time synchronization.

---

## 📋 Table of Contents

1. [Architecture](#architecture)
2. [Features](#features)
3. [Database Schema](#database-schema)
4. [Backend Services](#backend-services)
5. [Frontend Components](#frontend-components)
6. [WebSocket Events](#websocket-events)
7. [API Reference](#api-reference)
8. [Setup & Installation](#setup--installation)
9. [Real-Time Features](#real-time-features)
10. [Performance Optimization](#performance-optimization)

---

## Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────┐
│                    Frontend (React)                          │
│  - MessengerLayout (Main container)                          │
│  - ConversationList (Sidebar)                                │
│  - ConversationScreen (Chat view)                            │
│  - MessageBubble (Message display)                           │
└────────────────────┬─────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
    ┌───▼──┐    ┌────▼────┐  ┌───▼──────┐
    │tRPC  │    │Socket.IO│  │REST APIs │
    │APIs  │    │Gateway  │  │          │
    └───┬──┘    └────┬────┘  └───┬──────┘
        │            │            │
        └────────────┼────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
    ┌───▼──┐  ┌──────▼────┐  ┌───▼──────┐
    │Redis │  │PostgreSQL │  │Bull Queue│
    │Cache │  │ Database  │  │Processing│
    └──────┘  └───────────┘  └──────────┘
```

### Real-Time Communication Flow

```
User A sends message
        ↓
Socket.IO Gateway (Server)
        ↓
Store in Database
        ↓
Broadcast to conversation room
        ↓
User B receives message (real-time)
        ↓
Update UI instantly
```

---

## Features

### Core Features

✅ **Direct Messaging**
- One-on-one conversations
- Automatic conversation creation
- Block/unblock users

✅ **Group Chats**
- Create group conversations
- Add/remove members
- Admin controls
- Member roles (admin, member)

✅ **Message Types**
- Text messages
- Image sharing
- Video sharing
- Voice notes
- File attachments

✅ **Real-Time Features**
- WebSocket synchronization
- Typing indicators
- Online status
- Read receipts
- Message reactions

✅ **Media Support**
- Image compression
- Video streaming
- Voice recording
- File upload/download

### Advanced Features

✅ **Message Management**
- Edit messages
- Delete messages (soft delete)
- Message reactions (emoji)
- Reply to messages

✅ **Notifications**
- Push notifications
- In-app notifications
- Notification settings
- Mute conversations

✅ **Call Features**
- Voice calls
- Video calls
- Call history
- Call recording

---

## Database Schema

### Core Tables

| Table | Purpose |
|-------|---------|
| `conversations` | Main chat containers |
| `conversation_members` | User membership |
| `messages` | Message content |
| `message_reads` | Read receipts |
| `typing_indicators` | Typing status |
| `online_status` | User presence |
| `conversation_settings` | Chat settings |
| `blocked_users` | User blocking |
| `call_history` | Call records |
| `chat_notifications` | Notifications |

### Key Relationships

```
Conversations (1) ──→ (Many) ConversationMembers
Conversations (1) ──→ (Many) Messages
Messages (1) ──→ (Many) MessageReads
Conversations (1) ──→ (Many) CallHistory
```

---

## Backend Services

### Socket.IO Gateway

**Initialization:**
```typescript
const gateway = new SocketGateway(httpServer, redisUrl);
```

**Key Methods:**
```typescript
// Join conversation
gateway.joinConversation(userId, conversationId);

// Leave conversation
gateway.leaveConversation(userId, conversationId);

// Get Socket.IO instance
const io = gateway.getIO();

// Shutdown
await gateway.shutdown();
```

### tRPC Procedures

**Create Direct Message:**
```typescript
trpc.chat.createDirectMessage.useMutation({
  recipientId: "uuid",
  content: "Hello!"
})
```

**Send Message:**
```typescript
trpc.chat.sendMessage.useMutation({
  conversationId: "uuid",
  content: "Message content",
  type: "text"
})
```

**Get Messages:**
```typescript
trpc.chat.getMessages.useQuery({
  conversationId: "uuid",
  limit: 50,
  offset: 0
})
```

---

## Frontend Components

### MessengerLayout

Main container component with sidebar and chat view.

```typescript
<MessengerLayout initialConversationId="uuid" />
```

**Features:**
- Conversation list
- Search functionality
- New chat creation
- Settings access

### ConversationList

Displays list of conversations with preview.

```typescript
<ConversationList
  conversations={conversations}
  selectedId={selectedId}
  onSelect={onSelect}
  isLoading={isLoading}
/>
```

### ConversationScreen

Main chat interface with message display and input.

```typescript
<ConversationScreen conversationId="uuid" />
```

**Features:**
- Message display
- Message input
- Typing indicator
- Action buttons (call, video, info)

### MessageBubble

Individual message display component.

```typescript
<MessageBubble
  message={message}
  onDelete={handleDelete}
  onEdit={handleEdit}
/>
```

---

## WebSocket Events

### Client → Server

| Event | Data | Purpose |
|-------|------|---------|
| `user:join` | `{userId, deviceType}` | User connection |
| `message:send` | `{conversationId, content, type}` | Send message |
| `message:edit` | `{messageId, content}` | Edit message |
| `message:delete` | `{messageId}` | Delete message |
| `message:react` | `{messageId, emoji, action}` | React to message |
| `typing:start` | `{conversationId}` | Start typing |
| `typing:stop` | `{conversationId}` | Stop typing |
| `message:read` | `{messageId}` | Mark as read |
| `conversation:read` | `{conversationId}` | Mark all as read |
| `call:initiate` | `{conversationId, callType, targetUserId}` | Start call |
| `call:answer` | `{conversationId, callerId}` | Answer call |
| `call:reject` | `{conversationId, callerId}` | Reject call |
| `call:end` | `{conversationId}` | End call |

### Server → Client

| Event | Data | Purpose |
|-------|------|---------|
| `message:new` | `{message}` | New message |
| `message:edited` | `{messageId, content}` | Message edited |
| `message:deleted` | `{messageId}` | Message deleted |
| `message:reacted` | `{messageId, emoji, userId}` | Message reacted |
| `typing:indicator` | `{userId, isTyping}` | Typing status |
| `message:read` | `{messageId, userId}` | Read receipt |
| `conversation:read` | `{conversationId, userId}` | Conversation read |
| `user:online` | `{userId, isOnline}` | User status |
| `user:offline` | `{userId, isOnline}` | User offline |
| `call:incoming` | `{callerId, callType}` | Incoming call |
| `call:answered` | `{answererSocketId}` | Call answered |
| `call:rejected` | `{conversationId}` | Call rejected |
| `call:ended` | `{conversationId}` | Call ended |
| `notification:new` | `{type, title, body}` | New notification |
| `error` | `{message}` | Error message |

---

## API Reference

### Create Direct Message

```typescript
POST /api/trpc/chat.createDirectMessage

{
  "recipientId": "uuid",
  "content": "Hello!"
}

Response:
{
  "conversationId": "uuid",
  "messageId": "uuid",
  "success": true
}
```

### Send Message

```typescript
POST /api/trpc/chat.sendMessage

{
  "conversationId": "uuid",
  "content": "Message content",
  "type": "text",
  "mediaUrl": "https://..."
}

Response:
{
  "messageId": "uuid",
  "success": true
}
```

### Get Messages

```typescript
GET /api/trpc/chat.getMessages?input={"conversationId":"uuid","limit":50}

Response:
{
  "items": [
    {
      "id": "uuid",
      "conversationId": "uuid",
      "senderId": "uuid",
      "content": "Message",
      "type": "text",
      "createdAt": "2026-05-29T..."
    }
  ],
  "total": 50
}
```

### Get Conversations

```typescript
GET /api/trpc/chat.getConversations?input={"limit":20,"offset":0}

Response:
{
  "items": [
    {
      "id": "uuid",
      "type": "direct",
      "name": "John Doe",
      "lastMessageContent": "See you later!",
      "lastMessageAt": "2026-05-29T...",
      "memberCount": 2
    }
  ],
  "total": 20
}
```

---

## Setup & Installation

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 7+

### Step 1: Install Dependencies

```bash
pnpm install
pnpm add socket.io @socket.io/redis-adapter redis
pnpm add -D @types/socket.io
```

### Step 2: Database Setup

```bash
# Generate migrations
pnpm drizzle-kit generate

# Apply migrations
pnpm drizzle-kit migrate
```

### Step 3: Environment Variables

```bash
# .env
DATABASE_URL=postgresql://user:pass@localhost:5432/db
REDIS_URL=redis://localhost:6379
SOCKET_IO_CORS_ORIGIN=http://localhost:5173
```

### Step 4: Initialize Socket Gateway

```typescript
// server/index.ts
import SocketGateway from './services/socket-gateway';

const gateway = new SocketGateway(httpServer, process.env.REDIS_URL!);
```

### Step 5: Start Services

```bash
# Terminal 1: Backend
pnpm run dev

# Terminal 2: Frontend
pnpm run dev:client
```

---

## Real-Time Features

### Typing Indicators

```typescript
// Client
socket.emit('typing:start', { conversationId });

// Server broadcasts
socket.on('typing:indicator', (data) => {
  // Update UI with typing status
});
```

### Read Receipts

```typescript
// Client
socket.emit('message:read', { messageId });

// Server broadcasts
socket.on('message:read', (data) => {
  // Show read status
});
```

### Online Status

```typescript
// Client
socket.on('user:online', (data) => {
  // Update user status
});

socket.on('user:offline', (data) => {
  // Update user status
});
```

### Message Reactions

```typescript
// Client
socket.emit('message:react', {
  messageId,
  emoji: '👍',
  action: 'add'
});

// Server broadcasts
socket.on('message:reacted', (data) => {
  // Update reactions
});
```

---

## Performance Optimization

### Caching Strategy

```typescript
// Cache conversation list (5 minutes)
const cacheKey = `conversations:${userId}`;
const cached = await redis.get(cacheKey);

// Cache online status (1 minute)
const statusKey = `online:${userId}`;
await redis.setex(statusKey, 60, JSON.stringify(status));
```

### Database Indexes

```sql
-- Critical indexes
CREATE INDEX idx_conversations_created_by ON conversations(created_by);
CREATE INDEX idx_conversation_members_user_id ON conversation_members(user_id);
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_message_reads_message_id ON message_reads(message_id);
CREATE INDEX idx_online_status_user_id ON online_status(user_id);
```

### Connection Pooling

```typescript
// Use connection pooling for database
const pool = new Pool({
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

### Message Pagination

```typescript
// Load messages in batches
const PAGE_SIZE = 50;

// Load older messages on scroll
const loadMoreMessages = async (offset) => {
  const messages = await getMessages(conversationId, PAGE_SIZE, offset);
};
```

---

## Troubleshooting

### Issue: Messages not appearing in real-time

**Causes:**
- Socket.IO not connected
- Redis adapter not working
- CORS misconfigured

**Solutions:**
```bash
# Check Socket.IO connection
console.log(socket.connected);

# Verify Redis connection
redis-cli ping

# Check CORS settings
SOCKET_IO_CORS_ORIGIN=http://localhost:5173
```

### Issue: High memory usage

**Causes:**
- Too many open connections
- Message cache not expiring
- Memory leaks in event handlers

**Solutions:**
```typescript
// Limit connections
io.engine.maxHttpBufferSize = 1e6; // 1MB

// Clear expired cache
redis.expire(key, 3600);

// Remove event listeners
socket.off('event');
```

### Issue: Slow message delivery

**Causes:**
- Database queries slow
- Network latency
- Redis bottleneck

**Solutions:**
```typescript
// Add database indexes
// Use Redis for caching
// Implement message batching
```

---

## Best Practices

✅ **DO:**
- Use WebSockets for real-time features
- Cache frequently accessed data
- Implement message pagination
- Use database indexes
- Monitor connection health
- Implement rate limiting
- Validate all inputs

❌ **DON'T:**
- Store large files in database
- Send all messages at once
- Ignore connection errors
- Cache sensitive data
- Skip input validation
- Use synchronous operations
- Hardcode configuration

---

## Support & Resources

- **Documentation**: See MESSENGER_SYSTEM_GUIDE.md
- **Issues**: GitHub Issues
- **Performance**: See PERFORMANCE.md
- **Deployment**: See DEPLOYMENT.md

---

**Last Updated**: 2026-05-29
**Version**: 1.0.0
**Status**: Production Ready
