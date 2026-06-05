/**
 * Messenger Notification Service Tests
 * Comprehensive test coverage for all notification methods
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { MessengerNotificationService } from './messenger-notification.service';
import * as notificationService from './notification-service';

// ============================================================================
// MOCKS
// ============================================================================

// Mock the notification service
vi.mock('./notification-service', () => ({
  createNotification: vi.fn(),
  getNotificationPreferences: vi.fn(),
}));

// Mock repositories
vi.mock('../repositories/conversation.repository', () => ({
  ConversationRepository: vi.fn().mockImplementation(() => ({
    getConversationById: vi.fn(),
    getConversationWithMembers: vi.fn(),
  })),
}));

vi.mock('../repositories/message.repository', () => ({
  MessageRepository: vi.fn().mockImplementation(() => ({
    getMessageById: vi.fn(),
  })),
}));

// ============================================================================
// TEST FIXTURES
// ============================================================================

const mockUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  displayName: 'John Doe',
  avatar: 'https://example.com/avatar.jpg',
  email: 'john@example.com',
};

const mockSender = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  displayName: 'Jane Smith',
  avatar: 'https://example.com/avatar2.jpg',
  email: 'jane@example.com',
};

const mockMessage = {
  id: '550e8400-e29b-41d4-a716-446655440002',
  conversationId: '550e8400-e29b-41d4-a716-446655440003',
  senderId: mockSender.id,
  type: 'text',
  content: 'Hello, this is a test message',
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
};

const mockConversation = {
  id: '550e8400-e29b-41d4-a716-446655440003',
  type: 'direct',
  name: null,
  description: null,
  avatarUrl: null,
  createdBy: mockSender.id,
  memberCount: 2,
  messageCount: 1,
  lastMessageAt: new Date(),
  lastMessageContent: 'Hello, this is a test message',
  lastMessageSenderId: mockSender.id,
  isArchived: false,
  isPinned: false,
  isMuted: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockGroupConversation = {
  ...mockConversation,
  id: '550e8400-e29b-41d4-a716-446655440004',
  type: 'group',
  name: 'Test Group',
  memberCount: 3,
};

const mockConversationWithMembers = {
  ...mockConversation,
  members: [
    {
      userId: mockSender.id,
      role: 'admin',
      joinedAt: new Date(),
      lastReadMessageId: null,
      lastReadAt: null,
      unreadCount: 0,
      isMuted: false,
      user: mockSender,
    },
    {
      userId: mockUser.id,
      role: 'member',
      joinedAt: new Date(),
      lastReadMessageId: null,
      lastReadAt: null,
      unreadCount: 1,
      isMuted: false,
      user: mockUser,
    },
  ],
};

const mockGroupConversationWithMembers = {
  ...mockGroupConversation,
  members: [
    {
      userId: mockSender.id,
      role: 'admin',
      joinedAt: new Date(),
      lastReadMessageId: null,
      lastReadAt: null,
      unreadCount: 0,
      isMuted: false,
      user: mockSender,
    },
    {
      userId: mockUser.id,
      role: 'member',
      joinedAt: new Date(),
      lastReadMessageId: null,
      lastReadAt: null,
      unreadCount: 1,
      isMuted: false,
      user: mockUser,
    },
    {
      userId: '550e8400-e29b-41d4-a716-446655440005',
      role: 'member',
      joinedAt: new Date(),
      lastReadMessageId: null,
      lastReadAt: null,
      unreadCount: 1,
      isMuted: false,
      user: {
        id: '550e8400-e29b-41d4-a716-446655440005',
        displayName: 'Bob Johnson',
        avatar: 'https://example.com/avatar3.jpg',
      },
    },
  ],
};

const businessId = '550e8400-e29b-41d4-a716-446655440099';

// ============================================================================
// TESTS
// ============================================================================

describe('MessengerNotificationService', () => {
  let service: MessengerNotificationService;
  let mockConversationRepo: any;
  let mockMessageRepo: any;
  let mockUserFetcher: any;

  beforeEach(() => {
    vi.clearAllMocks();

    service = new MessengerNotificationService();

    // Setup repository mocks after service creation
    mockConversationRepo = (service as any).conversationRepo;
    mockMessageRepo = (service as any).messageRepo;

    // Setup user fetcher mock
    mockUserFetcher = vi.fn().mockImplementation(async (userId: string) => {
      if (userId === mockUser.id) return mockUser;
      if (userId === mockSender.id) return mockSender;
      if (userId === '550e8400-e29b-41d4-a716-446655440005') {
        return {
          id: '550e8400-e29b-41d4-a716-446655440005',
          displayName: 'Bob Johnson',
          avatar: 'https://example.com/avatar3.jpg',
        };
      }
      return null;
    });

    service.setUserFetcher(mockUserFetcher);

    // Default mock implementations for notification service
    vi.mocked(notificationService.createNotification).mockResolvedValue({
      id: '550e8400-e29b-41d4-a716-446655440100',
      businessId,
      userId: mockUser.id,
      eventType: 'message_new',
      channel: 'in_app',
      title: 'Test notification',
      message: 'Test message',
      metadata: {},
      isRead: false,
      readAt: null,
      status: 'pending',
      deliveredAt: null,
      failureReason: null,
      retryCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    vi.mocked(notificationService.getNotificationPreferences).mockResolvedValue({
      id: '550e8400-e29b-41d4-a716-446655440101',
      userId: mockUser.id,
      verificationUpdates: true,
      emailNotifications: true,
      adminAlerts: false,
      digestFrequency: 'immediate',
      unsubscribedChannels: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('notifyNewDirectMessage', () => {
    it('should create notification for direct message recipient', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);
      mockConversationRepo.getConversationById.mockResolvedValue(mockConversation);
      mockConversationRepo.getConversationWithMembers.mockResolvedValue(mockConversationWithMembers);

      const result = await service.notifyNewDirectMessage(
        mockMessage.id,
        mockConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(1);
      expect(result.notificationIds).toHaveLength(1);
    });

    it('should not create notification if message not found', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(null);

      const result = await service.notifyNewDirectMessage(
        'invalid-id',
        mockConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
      expect(result.errors).toContain('Message not found');
    });

    it('should not create notification if conversation not found', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);
      mockConversationRepo.getConversationById.mockResolvedValue(null);

      const result = await service.notifyNewDirectMessage(
        mockMessage.id,
        'invalid-conversation-id',
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });

    it('should handle errors gracefully', async () => {
      mockMessageRepo.getMessageById.mockRejectedValue(new Error('Database error'));

      const result = await service.notifyNewDirectMessage(
        mockMessage.id,
        mockConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
      expect(result.errors).toBeDefined();
    });
  });

  describe('notifyNewGroupMessage', () => {
    it('should create notifications for all group members except sender', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);
      mockConversationRepo.getConversationWithMembers.mockResolvedValue(mockGroupConversationWithMembers);

      const result = await service.notifyNewGroupMessage(
        mockMessage.id,
        mockGroupConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(2); // Two members besides sender
      expect(notificationService.createNotification).toHaveBeenCalledTimes(2);
    });

    it('should not create notifications if message not found', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(null);

      const result = await service.notifyNewGroupMessage(
        'invalid-id',
        mockGroupConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('notifyMentions', () => {
    it('should create notifications for mentioned users', async () => {
      const mentionedUserIds = [mockUser.id, '550e8400-e29b-41d4-a716-446655440005'];
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);
      mockConversationRepo.getConversationById.mockResolvedValue(mockGroupConversation);

      const result = await service.notifyMentions(
        mockMessage.id,
        mockGroupConversation.id,
        mockSender.id,
        mentionedUserIds,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(2);
    });

    it('should exclude sender from mentions', async () => {
      const mentionedUserIds = [mockSender.id, mockUser.id];
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);
      mockConversationRepo.getConversationById.mockResolvedValue(mockGroupConversation);

      const result = await service.notifyMentions(
        mockMessage.id,
        mockGroupConversation.id,
        mockSender.id,
        mentionedUserIds,
        businessId,
      );

      expect(result.notificationsCreated).toBe(1); // Only mockUser, not sender
    });

    it('should not create notifications if no mentions provided', async () => {
      const result = await service.notifyMentions(
        mockMessage.id,
        mockGroupConversation.id,
        mockSender.id,
        [],
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(0);
    });

    it('should not create notifications if message not found', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(null);

      const result = await service.notifyMentions(
        'invalid-id',
        mockGroupConversation.id,
        mockSender.id,
        [mockUser.id],
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('notifyMessageReaction', () => {
    it('should create notification for message author', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);

      const result = await service.notifyMessageReaction(
        mockMessage.id,
        mockConversation.id,
        mockUser.id,
        '👍',
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(1);
    });

    it('should not notify if user reacted to own message', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);

      const result = await service.notifyMessageReaction(
        mockMessage.id,
        mockConversation.id,
        mockSender.id, // Same as message sender
        '👍',
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(0);
    });

    it('should not create notification if message not found', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(null);

      const result = await service.notifyMessageReaction(
        'invalid-id',
        mockConversation.id,
        mockUser.id,
        '👍',
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('notifyGroupInvitation', () => {
    it('should create notification for invited user', async () => {
      mockConversationRepo.getConversationById.mockResolvedValue(mockGroupConversation);

      const result = await service.notifyGroupInvitation(
        mockGroupConversation.id,
        mockUser.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(1);
    });

    it('should not create notification if conversation not found', async () => {
      mockConversationRepo.getConversationById.mockResolvedValue(null);

      const result = await service.notifyGroupInvitation(
        'invalid-id',
        mockUser.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('notifyGroupMemberAdded', () => {
    it('should create notifications for all members except added user', async () => {
      mockConversationRepo.getConversationWithMembers.mockResolvedValue(mockGroupConversationWithMembers);

      const newUserId = "550e8400-e29b-41d4-a716-446655440006";
      const newUser = { id: newUserId, displayName: "Alice Brown", avatar: "https://example.com/avatar4.jpg" };
      mockUserFetcher.mockImplementation(async (userId: string) => {
        if (userId === mockUser.id) return mockUser;
        if (userId === mockSender.id) return mockSender;
        if (userId === "550e8400-e29b-41d4-a716-446655440005") return { id: "550e8400-e29b-41d4-a716-446655440005", displayName: "Bob Johnson", avatar: "https://example.com/avatar3.jpg" };
        if (userId === newUserId) return newUser;
        return null;
      });
      const result = await service.notifyGroupMemberAdded(
        mockGroupConversation.id,
        newUserId,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(3); // All existing members
    });

    it('should not create notifications if conversation not found', async () => {
      mockConversationRepo.getConversationWithMembers.mockResolvedValue(null);

      const result = await service.notifyGroupMemberAdded(
        'invalid-id',
        mockUser.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('notifyGroupMemberRemoved', () => {
    it('should create notifications for removed user and remaining members', async () => {
      mockConversationRepo.getConversationWithMembers.mockResolvedValue(mockGroupConversationWithMembers);

      const result = await service.notifyGroupMemberRemoved(
        mockGroupConversation.id,
        mockUser.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBeGreaterThan(0);
    });

    it('should not create notifications if conversation not found', async () => {
      mockConversationRepo.getConversationWithMembers.mockResolvedValue(null);

      const result = await service.notifyGroupMemberRemoved(
        'invalid-id',
        mockUser.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('notifyGroupRoleChanged', () => {
    it('should create notification for role change', async () => {
      mockConversationRepo.getConversationById.mockResolvedValue(mockGroupConversation);

      const result = await service.notifyGroupRoleChanged(
        mockGroupConversation.id,
        mockUser.id,
        'admin',
        'member',
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(1);
    });

    it('should not create notification if conversation not found', async () => {
      mockConversationRepo.getConversationById.mockResolvedValue(null);

      const result = await service.notifyGroupRoleChanged(
        'invalid-id',
        mockUser.id,
        'admin',
        'member',
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('notifyMessageRead', () => {
    it('should create notification for message sender', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);

      const result = await service.notifyMessageRead(
        mockMessage.id,
        mockConversation.id,
        mockUser.id,
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(1);
    });

    it('should not notify if message sender is the reader', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);

      const result = await service.notifyMessageRead(
        mockMessage.id,
        mockConversation.id,
        mockSender.id, // Same as message sender
        businessId,
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(0);
    });

    it('should not create notification if message not found', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(null);

      const result = await service.notifyMessageRead(
        'invalid-id',
        mockConversation.id,
        mockUser.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockMessageRepo.getMessageById.mockRejectedValue(new Error('Database connection failed'));

      const result = await service.notifyNewDirectMessage(
        mockMessage.id,
        mockConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should handle missing user data gracefully', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);
      mockConversationRepo.getConversationById.mockResolvedValue(mockConversation);
      mockConversationRepo.getConversationWithMembers.mockResolvedValue({
        ...mockConversationWithMembers,
        members: [], // No members
      });

      const result = await service.notifyNewDirectMessage(
        mockMessage.id,
        mockConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });
  });

  describe('Notification Result Structure', () => {
    it('should return correct result structure on success', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(mockMessage);
      mockConversationRepo.getConversationById.mockResolvedValue(mockConversation);
      mockConversationRepo.getConversationWithMembers.mockResolvedValue(mockConversationWithMembers);

      const result = await service.notifyNewDirectMessage(
        mockMessage.id,
        mockConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
      expect(Array.isArray(result.notificationIds)).toBe(true);
    });

    it('should return correct result structure on failure', async () => {
      mockMessageRepo.getMessageById.mockResolvedValue(null);

      const result = await service.notifyNewDirectMessage(
        'invalid-id',
        mockConversation.id,
        mockSender.id,
        businessId,
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
      expect(result).toHaveProperty('errors');
    });
  });
});
