/**
 * Cross-Language Communication Service
 * Integrates Universal Language Layer with Communication Layer
 */

import { TRPCError } from '@trpc/server';
import { translationService } from './translation.service';

/**
 * Cross-language message
 */
export interface CrossLanguageMessage {
  id: string;
  conversationId: string;
  senderId: string;
  originalLanguage: string;
  originalContent: string;
  translatedContent: Record<string, string>;
  targetLanguages: string[];
  confidence: number;
  isCached: boolean;
  createdAt: number;
}

/**
 * Cross-Language Communication Service
 */
export class CrossLanguageCommunicationService {
  private static messageTranslationCache = new Map<string, CrossLanguageMessage>();

  /**
   * Translate message for user
   */
  static async translateMessageForUser(
    message: any,
    userId: string,
    userLanguage: string
  ): Promise<any> {
    try {
      // If same language, return original
      if (message.originalLanguage === userLanguage) {
        return {
          ...message,
          displayContent: message.content,
          isTranslated: false,
        };
      }

      // Check cache
      const cacheKey = `${message.id}:${userLanguage}`;
      const cached = this.messageTranslationCache.get(cacheKey);
      if (cached && cached.translatedContent[userLanguage]) {
        return {
          ...message,
          displayContent: cached.translatedContent[userLanguage],
          isTranslated: true,
          isCached: true,
          confidence: cached.confidence,
        };
      }

      // Translate using Language Layer
      const translation = await translationService.translate({
        sourceLanguage: message.originalLanguage,
        targetLanguage: userLanguage,
        content: message.content,
        contentType: 'text',
      });

      // Cache result
      const crossLanguageMessage: CrossLanguageMessage = {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        originalLanguage: message.originalLanguage,
        originalContent: message.content,
        translatedContent: {
          [userLanguage]: translation.translatedContent,
        },
        targetLanguages: [userLanguage],
        confidence: translation.confidence,
        isCached: translation.isCached,
        createdAt: Date.now(),
      };

      this.messageTranslationCache.set(cacheKey, crossLanguageMessage);

      return {
        ...message,
        displayContent: translation.translatedContent,
        isTranslated: true,
        isCached: translation.isCached,
        confidence: translation.confidence,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Batch translate messages for user
   */
  static async batchTranslateMessagesForUser(
    messages: any[],
    userId: string,
    userLanguage: string
  ): Promise<any[]> {
    try {
      return Promise.all(
        messages.map((msg) => this.translateMessageForUser(msg, userId, userLanguage))
      );
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to batch translate messages: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get original message
   */
  static async getOriginalMessage(message: any): Promise<any> {
    try {
      return {
        ...message,
        displayContent: message.content,
        isOriginal: true,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get original message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get translation confidence
   */
  static async getTranslationConfidence(
    messageId: string,
    targetLanguage: string
  ): Promise<number> {
    try {
      const cacheKey = `${messageId}:${targetLanguage}`;
      const cached = this.messageTranslationCache.get(cacheKey);
      return cached?.confidence || 0;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get translation confidence: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Clear translation cache
   */
  static clearCache(): void {
    this.messageTranslationCache.clear();
  }

  /**
   * Get cache statistics
   */
  static getCacheStatistics(): {
    cacheSize: number;
    averageConfidence: number;
  } {
    let totalConfidence = 0;
    let count = 0;

    for (const message of this.messageTranslationCache.values()) {
      totalConfidence += message.confidence;
      count++;
    }

    return {
      cacheSize: this.messageTranslationCache.size,
      averageConfidence: count > 0 ? totalConfidence / count : 0,
    };
  }
}

/**
 * Export singleton instance
 */
export const crossLanguageCommunicationService = CrossLanguageCommunicationService;
