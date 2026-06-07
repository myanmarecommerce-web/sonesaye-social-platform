# Phase 11D: Sonesaye AI Account & Chat Integration Foundation

**Status:** Architecture & Implementation Plan  
**Date:** June 2026  
**Author:** Manus AI

---

## Executive Summary

Phase 11D integrates the Sonesaye AI Assistant as a permanent **SYSTEM_AI** account within Sonesaye Chat. This document outlines the architecture, implementation strategy, and integration points for the AI account system.

---

## 1. SYSTEM_AI Account Model

### 1.1 Account Type Definition

The **SYSTEM_AI** account type is a special system account with the following characteristics:

| Characteristic | Value | Rationale |
|---|---|---|
| Account Type | SYSTEM_AI | Distinguishes from regular users |
| Deletable | No | Permanent built-in account |
| Friend Requests | Disabled | AI is always available |
| Voice Calls | Disabled | AI cannot participate in voice |
| Video Calls | Disabled | AI cannot participate in video |
| Group Calls | Disabled | AI cannot join group calls |
| Visible | Always | Appears as permanent contact |
| Availability | 24/7 | Always online and responsive |
| Presence | Always Online | Shows as always available |
| Typing Indicators | Enabled | Shows when processing |
| Read Receipts | Enabled | Shows message read status |

### 1.2 Database Schema Extension

```typescript
// Extend user table with AI account type
type UserAccountType = 'regular' | 'business' | 'verified' | 'SYSTEM_AI';

interface User {
  id: string;
  username: string;
  email: string;
  accountType: UserAccountType;
  isSystemAccount: boolean; // true for SYSTEM_AI
  isAIAssistant: boolean;   // true for AI accounts
  canReceiveFriendRequests: boolean;
  canSendFriendRequests: boolean;
  canParticipateInCalls: boolean;
  canBeDeleted: boolean;
  // ... other fields
}

// AI Account metadata
interface AIAccountMetadata {
  userId: string;
  assistantName: 'Sonesaye';
  version: string;
  capabilities: string[];
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}
```

### 1.3 AI Account Provisioning

**Automatic Provisioning Process:**

1. **System Initialization** - On first deployment, create SYSTEM_AI account
2. **User Onboarding** - Automatically create AI conversation for each new user
3. **Existing Users** - Batch provision AI conversations for existing users
4. **Verification** - Verify AI account exists for all active users

**Provisioning Implementation:**

```typescript
// server/services/ai-account.service.ts
class AIAccountService {
  async provisionAIAccount(): Promise<User> {
    // Create or retrieve SYSTEM_AI account
    const existingAI = await db.query.users.findFirst({
      where: eq(users.isAIAssistant, true)
    });
    
    if (existingAI) return existingAI;
    
    // Create new AI account
    const aiAccount = await db.insert(users).values({
      username: 'sonesaye-ai',
      email: 'ai@sonesaye.local',
      accountType: 'SYSTEM_AI',
      isSystemAccount: true,
      isAIAssistant: true,
      canReceiveFriendRequests: false,
      canSendFriendRequests: false,
      canParticipateInCalls: false,
      canBeDeleted: false,
      profile: {
        displayName: 'Sonesaye',
        avatar: 'system-ai-avatar-url',
        bio: 'Your AI Assistant for discovery and support'
      }
    });
    
    return aiAccount;
  }
  
  async attachAIToUser(userId: string): Promise<Conversation> {
    const aiAccount = await this.provisionAIAccount();
    
    // Create AI conversation for user
    const conversation = await db.insert(conversations).values({
      type: 'direct',
      participants: [userId, aiAccount.id],
      isAIConversation: true,
      createdAt: new Date()
    });
    
    return conversation;
  }
}
```

---

## 2. AI Conversation Framework

### 2.1 Conversation Types

**AI Conversations** have special properties:

| Property | Value | Purpose |
|---|---|---|
| Type | direct | One-to-one with AI |
| Participants | [userId, aiAccountId] | User + AI only |
| isAIConversation | true | Marks as AI conversation |
| Searchable | true | Searchable in chat history |
| Archivable | true | Can be archived |
| Deletable | true | Can be deleted by user |
| Notification | true | Notifications enabled |

### 2.2 AI Conversation Lifecycle

**Initialization Flow:**

```
User Opens Chat
  ↓
Check AI Conversation Exists
  ↓
If Not Exists:
  - Create AI Conversation
  - Send Welcome Message
  - Initialize Conversation State
  ↓
If Exists:
  - Load Conversation
  - Display Message History
  - Show AI Status
```

**Implementation:**

```typescript
// server/services/ai-conversation.service.ts
class AIConversationService {
  async getOrCreateAIConversation(userId: string): Promise<Conversation> {
    // Check if AI conversation exists
    const existing = await db.query.conversations.findFirst({
      where: and(
        eq(conversations.isAIConversation, true),
        sql`JSON_CONTAINS(participants, JSON_ARRAY(${userId}))`
      )
    });
    
    if (existing) return existing;
    
    // Create new AI conversation
    const aiAccount = await this.aiAccountService.provisionAIAccount();
    
    const conversation = await db.insert(conversations).values({
      type: 'direct',
      participants: [userId, aiAccount.id],
      isAIConversation: true,
      createdAt: new Date()
    });
    
    // Send welcome message
    await this.sendWelcomeMessage(userId, conversation.id);
    
    return conversation;
  }
  
  private async sendWelcomeMessage(
    userId: string,
    conversationId: string
  ): Promise<void> {
    const welcomeMessage = {
      conversationId,
      senderId: aiAccount.id,
      content: 'Hello! I\'m Sonesaye, your AI Assistant. How can I help you today?',
      type: 'text',
      isSystemMessage: true,
      createdAt: new Date()
    };
    
    await db.insert(messages).values(welcomeMessage);
  }
}
```

---

## 3. AI Message Routing Layer

### 3.1 Message Flow Architecture

```
User Message
  ↓
[Message Validation Layer]
  - Validate message format
  - Check rate limits
  - Verify permissions
  ↓
[AI Gateway]
  - Route to AI processor
  - Check if AI conversation
  - Extract user query
  ↓
[Search Service]
  - Parse user intent
  - Execute search queries
  - Retrieve results
  ↓
[AI Processing Layer]
  - Generate response
  - Format results
  - Add recommendations
  ↓
[Response Formatting]
  - Convert to message format
  - Add metadata
  - Prepare for delivery
  ↓
[Message Storage]
  - Store AI response
  - Update conversation
  - Trigger notifications
  ↓
User Receives Response
```

### 3.2 AI Gateway Implementation

```typescript
// server/services/ai-gateway.service.ts
class AIGatewayService {
  async processUserMessage(
    userId: string,
    conversationId: string,
    message: string
  ): Promise<AIResponse> {
    // 1. Validate message
    this.validateMessage(message);
    
    // 2. Check if AI conversation
    const conversation = await db.query.conversations.findFirst({
      where: eq(conversations.id, conversationId)
    });
    
    if (!conversation.isAIConversation) {
      throw new Error('Not an AI conversation');
    }
    
    // 3. Check rate limits
    await this.rateLimitService.checkLimit(userId, 'ai-messages');
    
    // 4. Parse user intent
    const intent = await this.intentParser.parse(message);
    
    // 5. Execute search
    const searchResults = await this.searchService.search({
      query: message,
      categories: intent.categories,
      userId
    });
    
    // 6. Generate AI response
    const aiResponse = await this.aiProcessor.generateResponse({
      userQuery: message,
      searchResults,
      conversationHistory: await this.getConversationHistory(conversationId),
      userId
    });
    
    // 7. Store response
    await this.storeAIResponse(conversationId, aiResponse);
    
    // 8. Send notification
    await this.notificationService.notifyUser(userId, {
      type: 'ai-response',
      conversationId,
      preview: aiResponse.content.substring(0, 100)
    });
    
    return aiResponse;
  }
}
```

---

## 4. AI Notification Integration

### 4.1 Notification Types

| Notification Type | Trigger | Content |
|---|---|---|
| ai-response | AI sends message | "Sonesaye replied to your message" |
| ai-suggestion | AI has recommendation | "Sonesaye has a suggestion for you" |
| ai-discovery | AI found relevant content | "Sonesaye found something you might like" |

### 4.2 Notification Implementation

```typescript
// server/services/ai-notification.service.ts
class AINotificationService {
  async notifyAIResponse(
    userId: string,
    conversationId: string,
    response: AIResponse
  ): Promise<void> {
    await this.notificationService.create({
      userId,
      type: 'ai-response',
      title: 'Sonesaye replied',
      content: response.content.substring(0, 100),
      actionUrl: `/chat/${conversationId}`,
      metadata: {
        conversationId,
        messageId: response.messageId,
        isAI: true
      }
    });
  }
  
  async notifyAISuggestion(
    userId: string,
    suggestion: AISuggestion
  ): Promise<void> {
    await this.notificationService.create({
      userId,
      type: 'ai-suggestion',
      title: 'Sonesaye has a suggestion',
      content: suggestion.title,
      actionUrl: suggestion.actionUrl,
      metadata: {
        suggestionId: suggestion.id,
        isAI: true
      }
    });
  }
}
```

---

## 5. AI Audit Logging

### 5.1 Audit Log Events

| Event | Data Logged | Purpose |
|---|---|---|
| ai-message-received | userId, query, timestamp | Track user interactions |
| ai-search-executed | userId, query, results count | Monitor search usage |
| ai-response-generated | userId, response length, latency | Track response generation |
| ai-rate-limit-hit | userId, timestamp | Monitor rate limit violations |
| ai-error-occurred | userId, error type, stack trace | Track errors |

### 5.2 Audit Implementation

```typescript
// server/services/ai-audit.service.ts
class AIAuditService {
  async logAIInteraction(event: AIAuditEvent): Promise<void> {
    await db.insert(auditLogs).values({
      eventType: event.type,
      userId: event.userId,
      conversationId: event.conversationId,
      data: {
        query: event.query,
        responseLength: event.responseLength,
        latency: event.latency,
        searchResults: event.searchResults,
        error: event.error
      },
      timestamp: new Date(),
      ipAddress: event.ipAddress,
      userAgent: event.userAgent
    });
  }
  
  async getAIUsageStats(userId: string, period: 'day' | 'week' | 'month') {
    const since = this.getPeriodStart(period);
    
    return await db.query.auditLogs.findMany({
      where: and(
        eq(auditLogs.userId, userId),
        eq(auditLogs.eventType, 'ai-message-received'),
        gte(auditLogs.timestamp, since)
      )
    });
  }
}
```

---

## 6. AI Rate Limiting

### 6.1 Rate Limit Tiers

| Tier | Messages/Hour | Messages/Day | Burst Limit |
|---|---|---|---|
| Free User | 20 | 100 | 5 |
| Premium User | 100 | 500 | 20 |
| Business User | 500 | 5000 | 100 |

### 6.2 Rate Limiting Implementation

```typescript
// server/middleware/ai-rate-limit.ts
class AIRateLimiter {
  async checkLimit(userId: string): Promise<boolean> {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId)
    });
    
    const tier = this.getUserTier(user);
    const limits = this.getLimits(tier);
    
    // Check hourly limit
    const hourlyCount = await this.getMessageCount(userId, 'hour');
    if (hourlyCount >= limits.messagesPerHour) {
      throw new RateLimitError('Hourly limit exceeded');
    }
    
    // Check daily limit
    const dailyCount = await this.getMessageCount(userId, 'day');
    if (dailyCount >= limits.messagesPerDay) {
      throw new RateLimitError('Daily limit exceeded');
    }
    
    // Check burst limit
    const burstCount = await this.getMessageCount(userId, 'minute');
    if (burstCount >= limits.burstLimit) {
      throw new RateLimitError('Burst limit exceeded');
    }
    
    return true;
  }
}
```

---

## 7. Voice/Video Call Restrictions

### 7.1 Call Filtering

AI accounts must be excluded from voice and video calls:

```typescript
// server/services/call.service.ts
class CallService {
  async initializeCall(
    initiatorId: string,
    participantIds: string[]
  ): Promise<Call> {
    // Filter out AI accounts
    const validParticipants = await this.filterAIAccounts(participantIds);
    
    if (validParticipants.length === 0) {
      throw new Error('Cannot call AI accounts');
    }
    
    // Verify initiator is not AI
    const initiator = await db.query.users.findFirst({
      where: eq(users.id, initiatorId)
    });
    
    if (initiator.isAIAssistant) {
      throw new Error('AI cannot initiate calls');
    }
    
    // Create call with valid participants
    return await db.insert(calls).values({
      initiatorId,
      participantIds: validParticipants,
      type: 'voice',
      createdAt: new Date()
    });
  }
  
  private async filterAIAccounts(userIds: string[]): Promise<string[]> {
    const users = await db.query.users.findMany({
      where: inArray(users.id, userIds)
    });
    
    return users
      .filter(u => !u.isAIAssistant)
      .map(u => u.id);
  }
}
```

---

## 8. Integration Points

### 8.1 Chat System Integration

| Component | Integration Point | Behavior |
|---|---|---|
| Message Sending | AI Gateway | Route AI messages through gateway |
| Message Display | AI Badge | Show AI badge on messages |
| Conversation List | AI Indicator | Mark AI conversations |
| Typing Indicator | AI Processing | Show AI is processing |
| Read Receipts | AI Status | Show AI has read message |

### 8.2 Notification System Integration

```typescript
// server/routers/chat.router.ts
export const chatRouter = router({
  sendMessage: protectedProcedure
    .input(sendMessageSchema)
    .mutation(async ({ ctx, input }) => {
      // Check if AI conversation
      const conversation = await db.query.conversations.findFirst({
        where: eq(conversations.id, input.conversationId)
      });
      
      if (conversation.isAIConversation) {
        // Route through AI gateway
        return await aiGateway.processUserMessage(
          ctx.user.id,
          input.conversationId,
          input.content
        );
      }
      
      // Regular message handling
      return await chatService.sendMessage(ctx.user.id, input);
    })
});
```

---

## 9. Backward Compatibility

### 9.1 Existing Chat Functionality

- ✅ Regular messaging unchanged
- ✅ Group chats unaffected
- ✅ Voice/video calls unaffected (AI excluded)
- ✅ Notification system compatible
- ✅ Message history compatible

### 9.2 API Compatibility

- ✅ Existing chat APIs work with AI conversations
- ✅ Message schema compatible
- ✅ Conversation schema compatible
- ✅ Notification schema compatible

---

## 10. Implementation Roadmap

### Phase 11D: Foundation (Current - 2 weeks)
- Week 1: SYSTEM_AI account model, provisioning, conversation framework
- Week 2: Message routing, notification integration, audit logging

### Phase 11E: Advanced Features (2 weeks)
- Week 1: AI response generation, search integration, recommendations
- Week 2: Analytics, optimization, hardening

### Phase 11F: Production Launch (1 week)
- Final testing, security audit, deployment

---

## 11. Success Criteria

✅ AI appears as permanent built-in account  
✅ AI conversations functional  
✅ Voice/video calls disabled for AI  
✅ Search service integration operational  
✅ No breaking changes  
✅ TypeScript errors = 0  
✅ Backward compatibility maintained  

---

## 12. Next Steps

1. Review and approve architecture
2. Begin Phase 11D implementation
3. Conduct security audit
4. Prepare for Phase 11E
