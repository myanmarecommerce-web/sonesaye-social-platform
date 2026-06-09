/**
 * AI Conversation Service
 * Manages AI chat sessions, context handling, and message orchestration
 */

export interface ConversationMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderType: 'user' | 'ai';
  content: string;
  timestamp: number;
  metadata?: Record<string, any>;
}

export interface ConversationContext {
  userId: string;
  conversationId: string;
  topic: string;
  intent: string;
  entities: string[];
  history: ConversationMessage[];
  metadata: Record<string, any>;
}

export interface AIResponse {
  id: string;
  conversationId: string;
  content: string;
  confidence: number;
  sources: string[];
  recommendations?: string[];
  metadata?: Record<string, any>;
  timestamp: number;
}

export interface Conversation {
  id: string;
  userId: string;
  startTime: number;
  endTime?: number;
  messageCount: number;
  topic: string;
  status: 'active' | 'ended' | 'archived';
  context: ConversationContext;
  messages: ConversationMessage[];
}

export class AIConversationService {
  private conversations: Map<string, Conversation> = new Map();
  private messageHistory: Map<string, ConversationMessage[]> = new Map();
  private contextStore: Map<string, ConversationContext> = new Map();
  private conversationIdCounter: number = 0;
  private maxConversationsPerUser: number = 50;

  /**
   * Create a new conversation
   */
  createConversation(userId: string, topic: string = 'general'): Conversation {
    const conversationId = `conv-${userId}-${++this.conversationIdCounter}`;

    const context: ConversationContext = {
      userId,
      conversationId,
      topic,
      intent: '',
      entities: [],
      history: [],
      metadata: {},
    };

    const conversation: Conversation = {
      id: conversationId,
      userId,
      startTime: Date.now(),
      messageCount: 0,
      topic,
      status: 'active',
      context,
      messages: [],
    };

    this.conversations.set(conversationId, conversation);
    this.contextStore.set(conversationId, context);
    this.messageHistory.set(conversationId, []);

    return conversation;
  }

  /**
   * Process user message
   */
  processMessage(
    conversationId: string,
    userId: string,
    content: string,
    metadata?: Record<string, any>
  ): ConversationMessage {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    const messageId = `msg-${conversationId}-${Date.now()}`;
    const message: ConversationMessage = {
      id: messageId,
      conversationId,
      senderId: userId,
      senderType: 'user',
      content,
      timestamp: Date.now(),
      metadata,
    };

    conversation.messages.push(message);
    conversation.messageCount++;

    const history = this.messageHistory.get(conversationId) || [];
    history.push(message);
    this.messageHistory.set(conversationId, history);

    // Update context
    this.updateContext(conversationId, content);

    return message;
  }

  /**
   * Build AI response
   */
  buildResponse(
    conversationId: string,
    content: string,
    confidence: number = 0.8,
    sources: string[] = [],
    recommendations: string[] = []
  ): AIResponse {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    const responseId = `resp-${conversationId}-${Date.now()}`;
    const response: AIResponse = {
      id: responseId,
      conversationId,
      content,
      confidence,
      sources,
      recommendations,
      timestamp: Date.now(),
    };

    // Add AI message to conversation
    const aiMessage: ConversationMessage = {
      id: responseId,
      conversationId,
      senderId: 'SYSTEM_AI',
      senderType: 'ai',
      content,
      timestamp: Date.now(),
      metadata: { confidence, sources, recommendations },
    };

    conversation.messages.push(aiMessage);
    conversation.messageCount++;

    const history = this.messageHistory.get(conversationId) || [];
    history.push(aiMessage);
    this.messageHistory.set(conversationId, history);

    return response;
  }

  /**
   * Get conversation history
   */
  getConversationHistory(conversationId: string, limit: number = 50): ConversationMessage[] {
    const history = this.messageHistory.get(conversationId) || [];
    return history.slice(-limit);
  }

  /**
   * Get full conversation
   */
  getConversation(conversationId: string): Conversation | undefined {
    return this.conversations.get(conversationId);
  }

  /**
   * Get all conversations for user
   */
  getUserConversations(userId: string): Conversation[] {
    const conversations: Conversation[] = [];
    for (const [, conv] of this.conversations) {
      if (conv.userId === userId) {
        conversations.push(conv);
      }
    }
    return conversations;
  }

  /**
   * End conversation
   */
  endConversation(conversationId: string): Conversation | undefined {
    const conversation = this.conversations.get(conversationId);
    if (conversation) {
      conversation.status = 'ended';
      conversation.endTime = Date.now();
    }
    return conversation;
  }

  /**
   * Archive conversation
   */
  archiveConversation(conversationId: string): Conversation | undefined {
    const conversation = this.conversations.get(conversationId);
    if (conversation) {
      conversation.status = 'archived';
    }
    return conversation;
  }

  /**
   * Update conversation context
   */
  private updateContext(conversationId: string, userMessage: string): void {
    const context = this.contextStore.get(conversationId);
    if (!context) return;

    // Extract intent from message (simplified)
    if (userMessage.includes('recommend')) {
      context.intent = 'recommendation';
    } else if (userMessage.includes('search')) {
      context.intent = 'search';
    } else if (userMessage.includes('help')) {
      context.intent = 'help';
    } else if (userMessage.includes('explain')) {
      context.intent = 'explanation';
    } else {
      context.intent = 'general';
    }

    // Extract entities (simplified)
    const words = userMessage.toLowerCase().split(' ');
    context.entities = words.filter((w) => w.length > 3);
  }

  /**
   * Get conversation context
   */
  getContext(conversationId: string): ConversationContext | undefined {
    return this.contextStore.get(conversationId);
  }

  /**
   * Update context metadata
   */
  updateContextMetadata(conversationId: string, metadata: Record<string, any>): void {
    const context = this.contextStore.get(conversationId);
    if (context) {
      context.metadata = { ...context.metadata, ...metadata };
    }
  }

  /**
   * Clear conversation
   */
  clearConversation(conversationId: string): boolean {
    this.conversations.delete(conversationId);
    this.messageHistory.delete(conversationId);
    this.contextStore.delete(conversationId);
    return true;
  }

  /**
   * Get conversation statistics
   */
  getConversationStats(conversationId: string): {
    messageCount: number;
    userMessages: number;
    aiMessages: number;
    duration: number;
    averageMessageLength: number;
  } {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) {
      return {
        messageCount: 0,
        userMessages: 0,
        aiMessages: 0,
        duration: 0,
        averageMessageLength: 0,
      };
    }

    const userMessages = conversation.messages.filter((m) => m.senderType === 'user').length;
    const aiMessages = conversation.messages.filter((m) => m.senderType === 'ai').length;
    const duration = (conversation.endTime || Date.now()) - conversation.startTime;
    const totalLength = conversation.messages.reduce((sum, m) => sum + m.content.length, 0);
    const averageMessageLength = conversation.messageCount > 0 ? totalLength / conversation.messageCount : 0;

    return {
      messageCount: conversation.messageCount,
      userMessages,
      aiMessages,
      duration,
      averageMessageLength,
    };
  }

  /**
   * Get all active conversations
   */
  getActiveConversations(): Conversation[] {
    const active: Conversation[] = [];
    for (const [, conv] of this.conversations) {
      if (conv.status === 'active') {
        active.push(conv);
      }
    }
    return active;
  }

  /**
   * Get total conversation count
   */
  getTotalConversationCount(): number {
    return this.conversations.size;
  }

  /**
   * Get total message count
   */
  getTotalMessageCount(): number {
    let total = 0;
    for (const [, messages] of this.messageHistory) {
      total += messages.length;
    }
    return total;
  }

  /**
   * Search conversations
   */
  searchConversations(userId: string, query: string): Conversation[] {
    const results: Conversation[] = [];
    const lowerQuery = query.toLowerCase();

    for (const [, conv] of this.conversations) {
      if (conv.userId !== userId) continue;

      // Search in messages
      const found = conv.messages.some((m) => m.content.toLowerCase().includes(lowerQuery));

      if (found || conv.topic.toLowerCase().includes(lowerQuery)) {
        results.push(conv);
      }
    }

    return results;
  }

  /**
   * Get conversation summary
   */
  getConversationSummary(conversationId: string): {
    id: string;
    userId: string;
    topic: string;
    messageCount: number;
    startTime: number;
    endTime?: number;
    status: string;
  } | null {
    const conv = this.conversations.get(conversationId);
    if (!conv) return null;

    return {
      id: conv.id,
      userId: conv.userId,
      topic: conv.topic,
      messageCount: conv.messageCount,
      startTime: conv.startTime,
      endTime: conv.endTime,
      status: conv.status,
    };
  }

  /**
   * Reset all conversations
   */
  reset(): void {
    this.conversations.clear();
    this.messageHistory.clear();
    this.contextStore.clear();
    this.conversationIdCounter = 0;
  }
}
