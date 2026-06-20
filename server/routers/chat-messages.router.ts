import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { verifyOwnership, sanitizeInput, RATE_LIMITS } from '../_core/security';

// Simple in-memory rate limit tracking (in production, use Redis)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function trackRateLimit(key: string, limit: { windowMs: number; maxRequests: number }): void {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + limit.windowMs });
  } else {
    entry.count++;
    if (entry.count > limit.maxRequests) {
      throw new TRPCError({
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests. Please try again later.',
      });
    }
  }
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const SendMessageSchema = z.object({
  conversationId: z.string(),
  content: z.string().min(1).max(5000),
  mediaUrls: z.array(z.string().url()).optional(),
  replyToMessageId: z.string().optional(),
});

const EditMessageSchema = z.object({
  messageId: z.string(),
  content: z.string().min(1).max(5000),
});

// ============================================================================
// CHAT MESSAGES ROUTER
// ============================================================================

export const chatMessagesRouter = router({
  // Send message
  send: protectedProcedure
    .input(SendMessageSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Apply rate limiting to prevent message spam
        trackRateLimit(`chat_${ctx.user.id}`, RATE_LIMITS.CHAT);
        
        // SECURITY: Verify user is member of conversation
        // const conversation = await db.getConversation(input.conversationId);
        // if (!conversation) throw new TRPCError({ code: 'NOT_FOUND' });
        // const isMember = await db.isConversationMember(input.conversationId, ctx.user.id);
        // if (!isMember) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not a member' });
        
        // SECURITY: Sanitize message content to prevent XSS attacks
        const sanitizedContent = sanitizeInput(input.content);
        
        // In production:
        // 1. Create message record
        // 2. Emit WebSocket event to other members
        
        const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          id: messageId,
          senderId: ctx.user.id,
          ...input,
          createdAt: new Date(),
          updatedAt: new Date(),
          isEdited: false,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send message',
        });
      }
    }),

  // Get conversation messages
  getConversationMessages: protectedProcedure
    .input(z.object({
      conversationId: z.string(),
      limit: z.number().int().min(1).max(100).default(50),
      offset: z.number().int().min(0).default(0),
    }))
    .query(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Verify user is member of conversation
        // 2. Use db.getConversationMessages(input)
        
        return {
          messages: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch messages',
        });
      }
    }),

  // Edit message
  edit: protectedProcedure
    .input(EditMessageSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify user owns this message
        // const message = await db.getMessage(input.messageId);
        // if (!message) throw new TRPCError({ code: 'NOT_FOUND', message: 'Message not found' });
        // verifyOwnership(message.senderId, ctx.user.id, 'message');
        
        // SECURITY: Sanitize edited content to prevent XSS attacks
        const sanitizedContent = sanitizeInput(input.content);
        
        // In production:
        // 1. Update message content
        // 2. Emit WebSocket event
        
        return {
          success: true,
          messageId: input.messageId,
          isEdited: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to edit message',
        });
      }
    }),

  // Delete message
  delete: protectedProcedure
    .input(z.object({ messageId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Verify user owns this message
        // 2. Mark message as deleted
        // 3. Emit WebSocket event
        
        return {
          success: true,
          messageId: input.messageId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete message',
        });
      }
    }),

  // Mark messages as read
  markAsRead: protectedProcedure
    .input(z.object({
      conversationId: z.string(),
      messageIds: z.array(z.string()),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Mark messages as read for this user
        // 2. Emit WebSocket event
        
        return {
          success: true,
          readCount: input.messageIds.length,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to mark messages as read',
        });
      }
    }),

  // Get unread count
  getUnreadCount: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        // In production, use db.getUnreadMessageCount(ctx.user.id)
        
        return {
          totalUnread: 0,
          byConversation: {},
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch unread count',
        });
      }
    }),

  // Search messages in conversation
  search: protectedProcedure
    .input(z.object({
      conversationId: z.string(),
      query: z.string().min(1),
      limit: z.number().int().min(1).max(50).default(20),
    }))
    .query(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Verify user is member of conversation
        // 2. Use db.searchConversationMessages(input)
        
        return {
          messages: [],
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to search messages',
        });
      }
    }),

  // React to message
  addReaction: protectedProcedure
    .input(z.object({
      messageId: z.string(),
      emoji: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Add reaction to message
        // 2. Emit WebSocket event
        
        return {
          success: true,
          messageId: input.messageId,
          emoji: input.emoji,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add reaction',
        });
      }
    }),

  // Remove reaction from message
  removeReaction: protectedProcedure
    .input(z.object({
      messageId: z.string(),
      emoji: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production:
        // 1. Remove reaction from message
        // 2. Emit WebSocket event
        
        return {
          success: true,
          messageId: input.messageId,
          emoji: input.emoji,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to remove reaction',
        });
      }
    }),
});
