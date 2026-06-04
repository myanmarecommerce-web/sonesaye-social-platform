# Sonesaye Chat Migration Plan

## Overview

This document outlines the strategy for renaming the Messenger system to "Sonesaye Chat" without breaking existing functionality. The migration is designed to be backward-compatible, allowing for a phased rollout if needed.

## Current State

The Messenger system is currently implemented with:

- **Database Schema**: `schema-chat.ts` (conversations, messages, presence, typing indicators)
- **Repository Layer**: ConversationRepository, MessageRepository, PresenceRepository
- **Service Layer**: PresenceService
- **API Layer**: tRPC routers (presence, messaging)
- **Frontend**: Chat UI components (ConversationList, ChatWindow, etc.)

## Migration Strategy

### Phase 1: Backend Renaming (Non-Breaking)

#### 1.1 Database Schema Renaming
- Keep existing table names (conversations, messages, presence, typing_indicators)
- Add comments/documentation indicating these are "Sonesaye Chat" tables
- No schema changes required - backward compatible

**Rationale**: Table names are internal implementation details. Changing them would require complex migrations and risk data loss.

#### 1.2 Repository Renaming
- Rename `ConversationRepository` → `SonesayeConversationRepository`
- Rename `MessageRepository` → `SonesayeMessageRepository`
- Rename `PresenceRepository` → `SonesayePresenceRepository`
- Create aliases for backward compatibility:
  ```typescript
  export const ConversationRepository = SonesayeConversationRepository;
  export const MessageRepository = SonesayeMessageRepository;
  export const PresenceRepository = SonesayePresenceRepository;
  ```

**Files to Update**:
- `server/repositories/conversation.repository.ts` → `server/repositories/sonesaye-conversation.repository.ts`
- `server/repositories/message.repository.ts` → `server/repositories/sonesaye-message.repository.ts`
- `server/repositories/presence.repository.ts` → `server/repositories/sonesaye-presence.repository.ts`

#### 1.3 Service Renaming
- Rename `PresenceService` → `SonesayePresenceService`
- Create alias for backward compatibility:
  ```typescript
  export const PresenceService = SonesayePresenceService;
  ```

**Files to Update**:
- `server/services/presence.service.ts` → `server/services/sonesaye-presence.service.ts`

#### 1.4 Router Renaming
- Rename tRPC router from `presence` → `sonesaye.presence`
- Rename tRPC router from `message` → `sonesaye.message`
- Rename tRPC router from `conversation` → `sonesaye.conversation`
- Create aliases for backward compatibility:
  ```typescript
  export const routers = {
    presence: sonesayePresenceRouter,
    message: sonesayeMessageRouter,
    conversation: sonesayeConversationRouter,
    sonesaye: {
      presence: sonesayePresenceRouter,
      message: sonesayeMessageRouter,
      conversation: sonesayeConversationRouter
    }
  };
  ```

**Files to Update**:
- `server/routers/presence.router.ts` → `server/routers/sonesaye-presence.router.ts`
- `server/routers/message.router.ts` → `server/routers/sonesaye-message.router.ts`
- `server/routers/conversation.router.ts` → `server/routers/sonesaye-conversation.router.ts`
- `server/routers.ts` (update router registration)

### Phase 2: Frontend Renaming (Non-Breaking)

#### 2.1 Component Renaming
- Rename `ConversationList` → `SonesayeConversationList`
- Rename `ChatWindow` → `SonesayeChatWindow`
- Rename `MessageInput` → `SonesayeMessageInput`
- Rename `TypingIndicator` → `SonesayeTypingIndicator`
- Create aliases for backward compatibility

**Files to Update**:
- `client/src/components/ConversationList.tsx` → `client/src/components/SonesayeConversationList.tsx`
- `client/src/components/ChatWindow.tsx` → `client/src/components/SonesayeChatWindow.tsx`
- `client/src/components/MessageInput.tsx` → `client/src/components/SonesayeMessageInput.tsx`
- `client/src/components/TypingIndicator.tsx` → `client/src/components/SonesayeTypingIndicator.tsx`

#### 2.2 Hook Renaming
- Rename `useConversations` → `useSonesayeConversations`
- Rename `useMessages` → `useSonesayeMessages`
- Rename `usePresence` → `useSonesayePresence`
- Create aliases for backward compatibility

**Files to Update**:
- `client/src/hooks/useConversations.ts` → `client/src/hooks/useSonesayeConversations.ts`
- `client/src/hooks/useMessages.ts` → `client/src/hooks/useSonesayeMessages.ts`
- `client/src/hooks/usePresence.ts` → `client/src/hooks/useSonesayePresence.ts`

#### 2.3 Page Renaming
- Rename `Messenger.tsx` → `SonesayeChat.tsx`
- Rename route `/messenger` → `/sonesaye-chat`
- Create redirect from `/messenger` to `/sonesaye-chat` for backward compatibility

**Files to Update**:
- `client/src/pages/Messenger.tsx` → `client/src/pages/SonesayeChat.tsx`
- `client/src/App.tsx` (update route)

#### 2.4 Type Renaming
- Rename `Conversation` → `SonesayeConversation`
- Rename `Message` → `SonesayeMessage`
- Rename `Presence` → `SonesayePresence`
- Create type aliases for backward compatibility

**Files to Update**:
- `shared/types.ts` (add new types, keep old ones as aliases)

### Phase 3: API Renaming (Socket.IO)

#### 3.1 Event Renaming
- Rename `message:send` → `sonesaye:message:send`
- Rename `message:new` → `sonesaye:message:new`
- Rename `typing:start` → `sonesaye:typing:start`
- Rename `typing:stop` → `sonesaye:typing:stop`
- Rename `user:online` → `sonesaye:user:online`
- Rename `user:offline` → `sonesaye:user:offline`
- Create event listeners for both old and new event names during transition period

**Implementation**:
```typescript
socket.on('message:send', handleMessageSend);
socket.on('sonesaye:message:send', handleMessageSend);

socket.on('typing:start', handleTypingStart);
socket.on('sonesaye:typing:start', handleTypingStart);
```

#### 3.2 Room Renaming
- Rename `conversationId` → `sonesaye:conversationId`
- Rename `userId` → `sonesaye:userId`
- Join both old and new rooms during transition period

**Implementation**:
```typescript
socket.join(conversationId);
socket.join(`sonesaye:${conversationId}`);

socket.join(userId);
socket.join(`sonesaye:${userId}`);
```

### Phase 4: Documentation Renaming

#### 4.1 File Renaming
- Rename `PRESENCE_SERVICE.md` → `SONESAYE_PRESENCE_SERVICE.md`
- Rename `PRESENCE_ROUTER.md` → `SONESAYE_PRESENCE_ROUTER.md`
- Rename `MESSENGER_REALTIME_INTEGRATION_PLAN.md` → `SONESAYE_REALTIME_INTEGRATION_PLAN.md`

#### 4.2 Content Updates
- Update all references to "Messenger" → "Sonesaye Chat"
- Update all code examples to use new names
- Update API documentation

## Implementation Timeline

### Week 1: Backend Renaming
- [ ] Create new repository files with Sonesaye prefix
- [ ] Create backward compatibility aliases
- [ ] Update tests to use new names
- [ ] Verify all tests pass
- [ ] Commit changes

### Week 2: Frontend Renaming
- [ ] Create new component files with Sonesaye prefix
- [ ] Create backward compatibility aliases
- [ ] Update tests to use new names
- [ ] Verify all tests pass
- [ ] Commit changes

### Week 3: API & Socket.IO Renaming
- [ ] Update tRPC router names
- [ ] Update Socket.IO event names
- [ ] Implement dual-listener pattern for transition
- [ ] Test with both old and new event names
- [ ] Commit changes

### Week 4: Documentation
- [ ] Rename documentation files
- [ ] Update all references
- [ ] Update code examples
- [ ] Create migration guide for users

### Week 5: Cleanup & Deprecation
- [ ] Remove backward compatibility aliases (after 2-3 months)
- [ ] Remove old event listeners (after 2-3 months)
- [ ] Final cleanup
- [ ] Release v2.0

## Backward Compatibility Strategy

### Transition Period (Months 1-3)
- Old names work via aliases
- New names available for new code
- Both old and new Socket.IO events supported
- Dual documentation

### Deprecation Period (Months 4-6)
- Old names marked as deprecated
- Warnings logged when old names used
- Migration guide published
- Support for old names in Q&A

### Removal (Month 7+)
- Old names removed
- Only new names supported
- v2.0 release

## Rollback Plan

If issues arise during migration:

1. **Immediate Rollback**: Revert to previous checkpoint
2. **Partial Rollback**: Keep backend changes, revert frontend
3. **Staged Rollback**: Remove new code, keep aliases

## Testing Strategy

### Unit Tests
- [ ] All repository tests pass with new names
- [ ] All service tests pass with new names
- [ ] All router tests pass with new names
- [ ] All component tests pass with new names
- [ ] All hook tests pass with new names

### Integration Tests
- [ ] Backend-to-frontend integration works
- [ ] Socket.IO events work with new names
- [ ] Backward compatibility works (old names)
- [ ] Dual event listeners work

### E2E Tests
- [ ] User can send/receive messages
- [ ] Typing indicators work
- [ ] Presence updates work
- [ ] Read receipts work
- [ ] Reactions work

## Communication Plan

### Internal Team
- [ ] Announce migration plan
- [ ] Provide migration guide
- [ ] Schedule training session
- [ ] Answer questions

### Users
- [ ] Announce new "Sonesaye Chat" name
- [ ] Explain benefits
- [ ] Provide transition timeline
- [ ] Ensure no disruption to service

## Success Criteria

- [ ] All tests pass (unit, integration, E2E)
- [ ] TypeScript: 0 errors
- [ ] No breaking changes for users
- [ ] Backward compatibility maintained for 3 months
- [ ] Documentation complete and accurate
- [ ] Performance metrics unchanged
- [ ] No data loss

## Risk Assessment

### High Risk
- Database schema changes (mitigated by keeping table names)
- Breaking API changes (mitigated by aliases and dual listeners)

### Medium Risk
- Frontend component refactoring (mitigated by aliases)
- Socket.IO event changes (mitigated by dual listeners)

### Low Risk
- Documentation updates (no code impact)
- Type renaming (no runtime impact)

## Related Documents

- PRESENCE_SERVICE.md - Presence service documentation
- PRESENCE_ROUTER.md - Presence router API documentation
- MESSENGER_REALTIME_INTEGRATION_PLAN.md - Real-time integration architecture
- SONESAYE_CHAT_MIGRATION_PLAN.md - This document

## Notes

- This migration is designed to be **non-breaking** and **reversible**
- All changes can be rolled back at any point
- Users will not experience any disruption
- The old "Messenger" name will continue to work via aliases
- This is a **branding/naming** change, not a functionality change
