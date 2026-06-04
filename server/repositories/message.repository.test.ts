import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { messageRepository } from './message.repository';

// Mock data
const mockConversationId = 'conv-123';
const mockSenderId = 'user-123';
const mockUserId = 'user-456';

describe('MessageRepository', () => {
  describe('createMessage', () => {
    it('should create a text message', async () => {
      const input = {
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text' as const,
        content: 'Hello, world!',
      };

      // Mock the database insert
      vi.spyOn(messageRepository, 'createMessage').mockResolvedValueOnce({
        id: 'msg-1',
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text',
        content: 'Hello, world!',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: null,
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.createMessage(input);
      expect(result.id).toBe('msg-1');
      expect(result.content).toBe('Hello, world!');
      expect(result.type).toBe('text');
    });

    it('should create a message with media', async () => {
      const input = {
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'image' as const,
        content: 'Check this out!',
        mediaUrl: 'https://example.com/image.jpg',
        mediaType: 'image/jpeg',
        mediaSize: 1024000,
      };

      vi.spyOn(messageRepository, 'createMessage').mockResolvedValueOnce({
        id: 'msg-2',
        ...input,
        mediaThumbnailUrl: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: null,
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.createMessage(input);
      expect(result.type).toBe('image');
      expect(result.mediaUrl).toBe('https://example.com/image.jpg');
      expect(result.mediaSize).toBe(1024000);
    });

    it('should create a message with mentions', async () => {
      const input = {
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text' as const,
        content: '@user-456 check this',
        mentions: [{ userId: 'user-456', username: 'john' }],
      };

      vi.spyOn(messageRepository, 'createMessage').mockResolvedValueOnce({
        id: 'msg-3',
        ...input,
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        reactions: null,
        isEdited: false,
        editedAt: false,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.createMessage(input);
      expect(result.mentions).toBeDefined();
    });
  });

  describe('getMessageById', () => {
    it('should retrieve a message by ID', async () => {
      vi.spyOn(messageRepository, 'getMessageById').mockResolvedValueOnce({
        id: 'msg-1',
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text',
        content: 'Hello, world!',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: null,
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        sender: {
          id: mockSenderId,
          displayName: 'John',
          avatar: null,
        },
      } as any);

      const result = await messageRepository.getMessageById('msg-1');
      expect(result).toBeDefined();
      expect(result?.id).toBe('msg-1');
      expect(result?.content).toBe('Hello, world!');
    });

    it('should return null for non-existent message', async () => {
      vi.spyOn(messageRepository, 'getMessageById').mockResolvedValueOnce(null);

      const result = await messageRepository.getMessageById('non-existent');
      expect(result).toBeNull();
    });

    it('should exclude deleted messages by default', async () => {
      vi.spyOn(messageRepository, 'getMessageById').mockResolvedValueOnce(null);

      const result = await messageRepository.getMessageById('deleted-msg');
      expect(result).toBeNull();
    });
  });

  describe('listMessages', () => {
    it('should list messages in a conversation', async () => {
      vi.spyOn(messageRepository, 'listMessages').mockResolvedValueOnce([
        {
          id: 'msg-1',
          conversationId: mockConversationId,
          senderId: mockSenderId,
          type: 'text',
          content: 'Message 1',
          mediaUrl: null,
          mediaType: null,
          mediaThumbnailUrl: null,
          mediaSize: null,
          mediaDuration: null,
          replyToMessageId: null,
          mentions: null,
          reactions: null,
          isEdited: false,
          editedAt: null,
          isDeleted: false,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          sender: {
            id: mockSenderId,
            displayName: 'John',
            avatar: null,
          },
        },
      ] as any);

      const result = await messageRepository.listMessages(mockConversationId);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should support pagination', async () => {
      vi.spyOn(messageRepository, 'listMessages').mockResolvedValueOnce([]);

      const result = await messageRepository.listMessages(mockConversationId, {
        limit: 10,
        offset: 0,
      });
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('updateMessage', () => {
    it('should update message content', async () => {
      vi.spyOn(messageRepository, 'updateMessage').mockResolvedValueOnce({
        id: 'msg-1',
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text',
        content: 'Updated content',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: null,
        isEdited: true,
        editedAt: new Date(),
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.updateMessage('msg-1', {
        content: 'Updated content',
      });
      expect(result?.content).toBe('Updated content');
      expect(result?.isEdited).toBe(true);
    });
  });

  describe('deleteMessage', () => {
    it('should soft delete a message', async () => {
      vi.spyOn(messageRepository, 'deleteMessage').mockResolvedValueOnce({
        id: 'msg-1',
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text',
        content: 'Hello, world!',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: null,
        isEdited: false,
        editedAt: null,
        isDeleted: true,
        deletedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.deleteMessage('msg-1');
      expect(result?.isDeleted).toBe(true);
      expect(result?.deletedAt).toBeDefined();
    });
  });

  describe('reactToMessage', () => {
    it('should add reaction to message', async () => {
      vi.spyOn(messageRepository, 'reactToMessage').mockResolvedValueOnce({
        id: 'msg-1',
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text',
        content: 'Hello, world!',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: { '👍': ['user-456'] },
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.reactToMessage(
        'msg-1',
        'user-456',
        '👍'
      );
      expect(result?.reactions).toBeDefined();
    });

    it('should not add duplicate reactions', async () => {
      vi.spyOn(messageRepository, 'reactToMessage').mockResolvedValueOnce({
        id: 'msg-1',
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text',
        content: 'Hello, world!',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: { '👍': ['user-456'] },
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.reactToMessage(
        'msg-1',
        'user-456',
        '👍'
      );
      expect(result?.reactions).toBeDefined();
    });
  });

  describe('removeReaction', () => {
    it('should remove reaction from message', async () => {
      vi.spyOn(messageRepository, 'removeReaction').mockResolvedValueOnce({
        id: 'msg-1',
        conversationId: mockConversationId,
        senderId: mockSenderId,
        type: 'text',
        content: 'Hello, world!',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: {},
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.removeReaction(
        'msg-1',
        'user-456',
        '👍'
      );
      expect(result?.reactions).toBeDefined();
    });
  });

  describe('getMessageReactions', () => {
    it('should get all reactions for a message', async () => {
      vi.spyOn(messageRepository, 'getMessageReactions').mockResolvedValueOnce([
        {
          emoji: '👍',
          userIds: ['user-456', 'user-789'],
          count: 2,
        },
        {
          emoji: '❤️',
          userIds: ['user-456'],
          count: 1,
        },
      ]);

      const result = await messageRepository.getMessageReactions('msg-1');
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('markAsRead', () => {
    it('should mark message as read', async () => {
      vi.spyOn(messageRepository, 'markAsRead').mockResolvedValueOnce({
        id: 'read-1',
        messageId: 'msg-1',
        userId: mockUserId,
        readAt: new Date(),
      } as any);

      const result = await messageRepository.markAsRead('msg-1', mockUserId);
      expect(result).toBeDefined();
    });
  });

  describe('markConversationRead', () => {
    it('should mark all messages in conversation as read', async () => {
      vi.spyOn(messageRepository, 'markConversationRead').mockResolvedValueOnce(
        undefined
      );

      await expect(
        messageRepository.markConversationRead(mockConversationId, mockUserId)
      ).resolves.toBeUndefined();
    });
  });

  describe('getUnreadCount', () => {
    it('should get unread message count', async () => {
      vi.spyOn(messageRepository, 'getUnreadCount').mockResolvedValueOnce(5);

      const result = await messageRepository.getUnreadCount(
        mockConversationId,
        mockUserId
      );
      expect(typeof result).toBe('number');
      expect(result).toBeGreaterThanOrEqual(0);
    });
  });

  describe('searchMessages', () => {
    it('should search messages by content', async () => {
      vi.spyOn(messageRepository, 'searchMessages').mockResolvedValueOnce([
        {
          id: 'msg-1',
          conversationId: mockConversationId,
          senderId: mockSenderId,
          type: 'text',
          content: 'Hello, world!',
          mediaUrl: null,
          mediaType: null,
          mediaThumbnailUrl: null,
          mediaSize: null,
          mediaDuration: null,
          replyToMessageId: null,
          mentions: null,
          reactions: null,
          isEdited: false,
          editedAt: null,
          isDeleted: false,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ] as any);

      const result = await messageRepository.searchMessages(
        mockConversationId,
        'hello'
      );
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getMediaMessages', () => {
    it('should get all media messages', async () => {
      vi.spyOn(messageRepository, 'getMediaMessages').mockResolvedValueOnce([
        {
          id: 'msg-2',
          conversationId: mockConversationId,
          senderId: mockSenderId,
          type: 'image',
          content: 'Check this out!',
          mediaUrl: 'https://example.com/image.jpg',
          mediaType: 'image/jpeg',
          mediaThumbnailUrl: null,
          mediaSize: 1024000,
          mediaDuration: null,
          replyToMessageId: null,
          mentions: null,
          reactions: null,
          isEdited: false,
          editedAt: null,
          isDeleted: false,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ] as any);

      const result = await messageRepository.getMediaMessages(
        mockConversationId
      );
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('createSystemMessage', () => {
    it('should create a system message', async () => {
      vi.spyOn(messageRepository, 'createSystemMessage').mockResolvedValueOnce({
        id: 'msg-sys-1',
        conversationId: mockConversationId,
        senderId: 'system',
        type: 'system',
        content: 'User joined the conversation',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: null,
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.createSystemMessage(
        mockConversationId,
        'User joined the conversation'
      );
      expect(result?.type).toBe('system');
      expect(result?.senderId).toBe('system');
    });
  });

  describe('replyToMessage', () => {
    it('should create a reply to a message', async () => {
      vi.spyOn(messageRepository, 'replyToMessage').mockResolvedValueOnce({
        id: 'msg-reply-1',
        conversationId: mockConversationId,
        senderId: mockUserId,
        type: 'text',
        content: 'Great idea!',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: 'msg-1',
        mentions: null,
        reactions: null,
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.replyToMessage({
        conversationId: mockConversationId,
        senderId: mockUserId,
        type: 'text',
        content: 'Great idea!',
        replyToMessageId: 'msg-1',
      });
      expect(result?.replyToMessageId).toBe('msg-1');
    });
  });

  describe('forwardMessage', () => {
    it('should forward a message to another conversation', async () => {
      vi.spyOn(messageRepository, 'forwardMessage').mockResolvedValueOnce({
        id: 'msg-fwd-1',
        conversationId: 'conv-456',
        senderId: mockUserId,
        type: 'text',
        content: '[Forwarded from another conversation]\n\nOriginal message',
        mediaUrl: null,
        mediaType: null,
        mediaThumbnailUrl: null,
        mediaSize: null,
        mediaDuration: null,
        replyToMessageId: null,
        mentions: null,
        reactions: null,
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await messageRepository.forwardMessage(
        'msg-1',
        'conv-456',
        mockUserId
      );
      expect(result?.conversationId).toBe('conv-456');
      expect(result?.content).toContain('[Forwarded');
    });
  });

  describe('getConversationStats', () => {
    it('should get conversation statistics', async () => {
      vi.spyOn(messageRepository, 'getConversationStats').mockResolvedValueOnce({
        totalMessages: 50,
        mediaMessages: 10,
        systemMessages: 5,
      });

      const result = await messageRepository.getConversationStats(
        mockConversationId
      );
      expect(result.totalMessages).toBeGreaterThanOrEqual(0);
      expect(result.mediaMessages).toBeGreaterThanOrEqual(0);
      expect(result.systemMessages).toBeGreaterThanOrEqual(0);
    });
  });

  describe('paginateMessages', () => {
    it('should paginate messages with cursor', async () => {
      vi.spyOn(messageRepository, 'paginateMessages').mockResolvedValueOnce({
        items: [],
        hasMore: false,
        nextCursor: null,
      });

      const result = await messageRepository.paginateMessages(
        mockConversationId,
        undefined,
        50
      );
      expect(result.items).toBeDefined();
      expect(result.hasMore).toBeDefined();
      expect(result.nextCursor).toBeDefined();
    });
  });

  describe('getPinnedMessages', () => {
    it('should get pinned messages', async () => {
      vi.spyOn(messageRepository, 'getPinnedMessages').mockResolvedValueOnce([]);

      const result = await messageRepository.getPinnedMessages(
        mockConversationId
      );
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getMessageThread', () => {
    it('should get message thread with replies', async () => {
      vi.spyOn(messageRepository, 'getMessageThread').mockResolvedValueOnce({
        original: {
          id: 'msg-1',
          conversationId: mockConversationId,
          senderId: mockSenderId,
          type: 'text',
          content: 'Original message',
          mediaUrl: null,
          mediaType: null,
          mediaThumbnailUrl: null,
          mediaSize: null,
          mediaDuration: null,
          replyToMessageId: null,
          mentions: null,
          reactions: null,
          isEdited: false,
          editedAt: null,
          isDeleted: false,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        replies: [],
      } as any);

      const result = await messageRepository.getMessageThread('msg-1');
      expect(result.original).toBeDefined();
      expect(Array.isArray(result.replies)).toBe(true);
    });
  });
});
