/**
 * Conversation Context Service
 *
 * Tracks and manages context within a conversation.
 */

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  entities?: string[];
  intent?: string;
}

export interface ConversationContext {
  conversationId: string;
  userId: string;
  messages: ConversationMessage[];
  activeTopic: string | null;
  activeEntities: Set<string>;
  currentIntent: string | null;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

/**
 * Conversation Context Service
 */
export class ConversationContextService {
  private conversations: Map<string, ConversationContext> = new Map();
  private contextWindowSize: number = 10; // Keep last 10 messages
  private contextTTL: number = 30 * 60 * 1000; // 30 minutes

  /**
   * Create new conversation
   */
  createConversation(userId: string, conversationId: string): ConversationContext {
    const context: ConversationContext = {
      conversationId,
      userId,
      messages: [],
      activeTopic: null,
      activeEntities: new Set(),
      currentIntent: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: Date.now() + this.contextTTL,
    };

    this.conversations.set(conversationId, context);
    return context;
  }

  /**
   * Get conversation context
   */
  getContext(conversationId: string): ConversationContext | null {
    const context = this.conversations.get(conversationId);

    if (!context) return null;

    // Check if expired
    if (context.expiresAt < Date.now()) {
      this.conversations.delete(conversationId);
      return null;
    }

    return context;
  }

  /**
   * Add message to conversation
   */
  addMessage(
    conversationId: string,
    message: ConversationMessage,
    topic?: string,
    entities?: string[],
    intent?: string
  ): ConversationContext | null {
    const context = this.getContext(conversationId);
    if (!context) return null;

    // Add message
    context.messages.push(message);

    // Maintain context window
    if (context.messages.length > this.contextWindowSize) {
      context.messages.shift();
    }

    // Update context
    if (topic) context.activeTopic = topic;
    if (entities) {
      for (const entity of entities) {
        context.activeEntities.add(entity);
      }
    }
    if (intent) context.currentIntent = intent;

    context.updatedAt = Date.now();
    context.expiresAt = Date.now() + this.contextTTL;

    return context;
  }

  /**
   * Get recent messages
   */
  getRecentMessages(conversationId: string, limit: number = 5): ConversationMessage[] {
    const context = this.getContext(conversationId);
    if (!context) return [];

    return context.messages.slice(-limit);
  }

  /**
   * Get conversation summary
   */
  getSummary(conversationId: string): {
    messageCount: number;
    activeTopic: string | null;
    activeEntities: string[];
    currentIntent: string | null;
    duration: number;
  } | null {
    const context = this.getContext(conversationId);
    if (!context) return null;

    return {
      messageCount: context.messages.length,
      activeTopic: context.activeTopic,
      activeEntities: Array.from(context.activeEntities),
      currentIntent: context.currentIntent,
      duration: Date.now() - context.createdAt,
    };
  }

  /**
   * Compress context
   */
  compressContext(conversationId: string): ConversationContext | null {
    const context = this.getContext(conversationId);
    if (!context) return null;

    // Keep only last 5 messages
    if (context.messages.length > 5) {
      context.messages = context.messages.slice(-5);
    }

    return context;
  }

  /**
   * Clear context
   */
  clearContext(conversationId: string): boolean {
    return this.conversations.delete(conversationId);
  }

  /**
   * Get all active conversations for user
   */
  getUserConversations(userId: string): ConversationContext[] {
    const userConversations: ConversationContext[] = [];

    for (const context of this.conversations.values()) {
      if (context.userId === userId && context.expiresAt > Date.now()) {
        userConversations.push(context);
      }
    }

    return userConversations;
  }

  /**
   * Clean expired conversations
   */
  cleanExpired(): number {
    let count = 0;
    const now = Date.now();

    for (const [conversationId, context] of this.conversations.entries()) {
      if (context.expiresAt < now) {
        this.conversations.delete(conversationId);
        count++;
      }
    }

    return count;
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalConversations: number;
    totalMessages: number;
    avgMessagesPerConversation: number;
    avgContextSize: number;
  } {
    const conversations = Array.from(this.conversations.values());
    const totalMessages = conversations.reduce((sum, c) => sum + c.messages.length, 0);
    const avgMessagesPerConversation =
      conversations.length > 0 ? Math.round((totalMessages / conversations.length) * 100) / 100 : 0;

    const totalContextSize = conversations.reduce((sum, c) => sum + c.activeEntities.size, 0);
    const avgContextSize =
      conversations.length > 0 ? Math.round((totalContextSize / conversations.length) * 100) / 100 : 0;

    return {
      totalConversations: conversations.length,
      totalMessages,
      avgMessagesPerConversation,
      avgContextSize,
    };
  }

  /**
   * Export conversation
   */
  exportConversation(conversationId: string): ConversationContext | null {
    return this.getContext(conversationId);
  }

  /**
   * Set context TTL
   */
  setContextTTL(ttl: number): void {
    this.contextTTL = ttl;
  }

  /**
   * Set context window size
   */
  setContextWindowSize(size: number): void {
    this.contextWindowSize = size;
  }
}

// Export factory function
export function createConversationContextService(): ConversationContextService {
  return new ConversationContextService();
}
