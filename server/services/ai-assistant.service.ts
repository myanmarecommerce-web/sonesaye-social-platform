import { db } from '../db';
import { 
  aiAssistantAccounts, 
  aiAssistantConversations, 
  aiAssistantMessages,
  aiAssistantRecommendations,
  aiAssistantKnowledgeBase,
  aiUsageAnalytics
} from '../../drizzle/schema-ai-assistant';
import { invokeLLM } from '../_core/llm';
import { eq, and, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export class AIAssistantService {
  /**
   * Initialize AI Assistant account
   */
  static async initializeAssistant(userId: string): Promise<typeof aiAssistantAccounts.$inferSelect> {
    const assistantId = uuidv4();
    
    const [assistant] = await db
      .insert(aiAssistantAccounts)
      .values({
        id: assistantId,
        userId: assistantId,
        name: 'Sonesaye Assistant',
        bio: 'Your friendly Sonesaye AI Assistant. I can help you discover products, find communities, and navigate the platform.',
        systemPrompt: `You are Sonesaye Assistant, a helpful AI that assists users on the Sonesaye platform. 
You can:
- Answer questions about Sonesaye features
- Recommend products and communities
- Help users discover content
- Provide platform guidance
- Suggest relevant groups and pages

Always be friendly, helpful, and concise. If you don't know something, say so and offer to help with something else.`,
      })
      .returning();

    return assistant;
  }

  /**
   * Get or create conversation with AI Assistant
   */
  static async getOrCreateConversation(userId: string, assistantId: string): Promise<typeof aiAssistantConversations.$inferSelect> {
    const [existing] = await db
      .select()
      .from(aiAssistantConversations)
      .where(
        and(
          eq(aiAssistantConversations.userId, userId),
          eq(aiAssistantConversations.assistantId, assistantId)
        )
      )
      .limit(1);

    if (existing) {
      return existing;
    }

    const [conversation] = await db
      .insert(aiAssistantConversations)
      .values({
        id: uuidv4(),
        userId,
        assistantId,
        title: 'New Conversation',
        context: {},
      })
      .returning();

    return conversation;
  }

  /**
   * Send message to AI Assistant
   */
  static async sendMessage(
    conversationId: string,
    userId: string,
    message: string,
    context?: Record<string, any>
  ): Promise<{
    messageId: string;
    response: string;
    recommendations: Array<any>;
    tokensUsed: number;
    responseTime: number;
  }> {
    const startTime = Date.now();

    try {
      const [userMessage] = await db
        .insert(aiAssistantMessages)
        .values({
          id: uuidv4(),
          conversationId,
          senderId: userId,
          messageType: 'text',
          content: message,
          metadata: context,
        })
        .returning();

      const history = await db
        .select()
        .from(aiAssistantMessages)
        .where(eq(aiAssistantMessages.conversationId, conversationId))
        .orderBy(desc(aiAssistantMessages.createdAt))
        .limit(10);

      type MessageRole = 'system' | 'user' | 'assistant';
      type MessageItem = { role: MessageRole; content: string };
      
      const messages: MessageItem[] = [
        {
          role: 'system',
          content: `You are Sonesaye Assistant, a helpful AI that assists users on the Sonesaye platform.
You can:
- Answer questions about Sonesaye features
- Recommend products and communities
- Help users discover content
- Provide platform guidance
- Suggest relevant groups and pages

Always be friendly, helpful, and concise. If you don't know something, say so and offer to help with something else.`,
        },
      ];

      for (const msg of history.reverse()) {
        const role: MessageRole = msg.senderId === userId ? 'user' : 'assistant';
        messages.push({
          role,
          content: msg.content,
        });
      }

      messages.push({
        role: 'user',
        content: message,
      });

      const response = await invokeLLM({
        messages: messages as any,
      });

      const responseContent = response.choices[0]?.message?.content;
      const assistantResponse = typeof responseContent === 'string' 
        ? responseContent 
        : 'I apologize, I had trouble processing your request.';
      
      const tokensUsed = response.usage?.total_tokens || 0;

      const [assistantMessage] = await db
        .insert(aiAssistantMessages)
        .values({
          id: uuidv4(),
          conversationId,
          senderId: 'ai-assistant',
          messageType: 'text',
          content: assistantResponse,
          tokens: tokensUsed,
        })
        .returning();

      const recommendations = await this.generateRecommendations(
        conversationId,
        assistantMessage.id,
        message,
        assistantResponse
      );

      const responseTime = Date.now() - startTime;
      await db.insert(aiUsageAnalytics).values({
        id: uuidv4(),
        userId,
        featureType: 'assistant',
        actionType: 'message',
        tokensUsed,
        responseTime,
        success: true,
      });

      await db
        .update(aiAssistantConversations)
        .set({ lastMessageAt: new Date() })
        .where(eq(aiAssistantConversations.id, conversationId));

      return {
        messageId: assistantMessage.id,
        response: assistantResponse,
        recommendations,
        tokensUsed,
        responseTime,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      await db.insert(aiUsageAnalytics).values({
        id: uuidv4(),
        userId,
        featureType: 'assistant',
        actionType: 'message',
        responseTime,
        success: false,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  }

  /**
   * Generate recommendations based on conversation
   */
  private static async generateRecommendations(
    conversationId: string,
    messageId: string,
    userMessage: string,
    assistantResponse: string
  ): Promise<Array<any>> {
    return [];
  }

  /**
   * Get conversation history
   */
  static async getConversationHistory(conversationId: string, limit_: number = 50): Promise<Array<typeof aiAssistantMessages.$inferSelect>> {
    return await db
      .select()
      .from(aiAssistantMessages)
      .where(eq(aiAssistantMessages.conversationId, conversationId))
      .orderBy(desc(aiAssistantMessages.createdAt))
      .limit(limit_);
  }

  /**
   * Get user conversations
   */
  static async getUserConversations(userId: string, limit_: number = 20): Promise<Array<typeof aiAssistantConversations.$inferSelect>> {
    return await db
      .select()
      .from(aiAssistantConversations)
      .where(eq(aiAssistantConversations.userId, userId))
      .orderBy(desc(aiAssistantConversations.lastMessageAt))
      .limit(limit_);
  }

  /**
   * Track recommendation click
   */
  static async trackRecommendationClick(recommendationId: string): Promise<void> {
    await db
      .update(aiAssistantRecommendations)
      .set({ clicked: true, clickedAt: new Date() })
      .where(eq(aiAssistantRecommendations.id, recommendationId));
  }

  /**
   * Initialize knowledge base with platform information
   */
  static async initializeKnowledgeBase(): Promise<void> {
    const knowledgeItems = [
      {
        category: 'Getting Started',
        topic: 'How to create an account',
        content: 'To create an account on Sonesaye, click the Sign Up button and follow the registration process.',
      },
      {
        category: 'Getting Started',
        topic: 'How to find products',
        content: 'You can find products by browsing the Marketplace, using the search feature, or exploring product categories.',
      },
      {
        category: 'Marketplace',
        topic: 'How to make a purchase',
        content: 'Browse products, add items to your cart, proceed to checkout, and select your payment method.',
      },
      {
        category: 'Marketplace',
        topic: 'Payment methods',
        content: 'Sonesaye supports wallet payments, card payments, and bank transfers for your convenience.',
      },
      {
        category: 'Communities',
        topic: 'How to join a group',
        content: 'Search for groups in the Groups section, click Join, and start participating in discussions.',
      },
      {
        category: 'Live Shopping',
        topic: 'What is live shopping',
        content: 'Live shopping allows you to watch live streams and purchase products in real-time with other viewers.',
      },
      {
        category: 'Creator Economy',
        topic: 'How to become a creator',
        content: 'Set up your creator profile, start creating content, and monetize through subscriptions and digital products.',
      },
    ];

    for (const item of knowledgeItems) {
      const existing = await db
        .select()
        .from(aiAssistantKnowledgeBase)
        .where(
          and(
            eq(aiAssistantKnowledgeBase.category, item.category),
            eq(aiAssistantKnowledgeBase.topic, item.topic)
          )
        )
        .limit(1);

      if (!existing.length) {
        await db.insert(aiAssistantKnowledgeBase).values({
          id: uuidv4(),
          category: item.category,
          topic: item.topic,
          content: item.content,
          embedding: null,
        });
      }
    }
  }

  /**
   * Get usage statistics
   */
  static async getUsageStats(userId: string, days: number = 7): Promise<{
    totalMessages: number;
    totalTokens: number;
    averageResponseTime: number;
    successRate: number;
  }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await db
      .select()
      .from(aiUsageAnalytics)
      .where(
        and(
          eq(aiUsageAnalytics.userId, userId),
          eq(aiUsageAnalytics.featureType, 'assistant')
        )
      );

    const totalMessages = stats.length;
    const totalTokens = stats.reduce((sum: number, stat: any) => sum + (stat.tokensUsed || 0), 0);
    const averageResponseTime = stats.length > 0 
      ? stats.reduce((sum: number, stat: any) => sum + (stat.responseTime || 0), 0) / stats.length 
      : 0;
    const successCount = stats.filter((stat: any) => stat.success).length;
    const successRate = stats.length > 0 ? (successCount / stats.length) * 100 : 0;

    return {
      totalMessages,
      totalTokens,
      averageResponseTime,
      successRate,
    };
  }
}
