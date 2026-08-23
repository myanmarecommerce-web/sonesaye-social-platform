/**
 * Language Integration Service
 * Universal integration interfaces for all modules
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Module translation request
 */
export interface ModuleTranslationRequest {
  moduleId: string;
  contentId: string;
  contentType: string;
  sourceLanguage: string;
  targetLanguage: string;
  content: Record<string, any>;
  context?: Record<string, any>;
}

/**
 * Module translation result
 */
export interface ModuleTranslationResult {
  id: string;
  moduleId: string;
  contentId: string;
  sourceLanguage: string;
  targetLanguage: string;
  translatedContent: Record<string, any>;
  timestamp: number;
}

/**
 * Language Integration Service
 */
export class LanguageIntegrationService {
  private static integrations: Map<string, (content: any) => Promise<any>> = new Map();

  /**
   * Register module translation handler
   */
  static registerModule(
    moduleId: string,
    handler: (content: any, targetLanguage?: string) => Promise<any>
  ): void {
    this.integrations.set(moduleId, handler);
  }

  /**
   * Translate feed content
   */
  static async translateFeedContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        caption: `[${targetLanguage}] ${content.caption}`,
        comments: content.comments?.map((c: any) => ({
          ...c,
          text: `[${targetLanguage}] ${c.text}`,
        })),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate feed content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate product content
   */
  static async translateProductContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        name: `[${targetLanguage}] ${content.name}`,
        description: `[${targetLanguage}] ${content.description}`,
        specifications: content.specifications?.map((s: any) => ({
          ...s,
          value: `[${targetLanguage}] ${s.value}`,
        })),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate product content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate marketplace content
   */
  static async translateMarketplaceContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        title: `[${targetLanguage}] ${content.title}`,
        description: `[${targetLanguage}] ${content.description}`,
        reviews: content.reviews?.map((r: any) => ({
          ...r,
          text: `[${targetLanguage}] ${r.text}`,
        })),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate marketplace content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate messenger content
   */
  static async translateMessengerContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        message: `[${targetLanguage}] ${content.message}`,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate messenger content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate live chat content
   */
  static async translateLiveChatContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        message: `[${targetLanguage}] ${content.message}`,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate live chat content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate order content
   */
  static async translateOrderContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        notes: `[${targetLanguage}] ${content.notes}`,
        shippingNotes: `[${targetLanguage}] ${content.shippingNotes}`,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate order content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate business page content
   */
  static async translateBusinessPageContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        name: `[${targetLanguage}] ${content.name}`,
        description: `[${targetLanguage}] ${content.description}`,
        about: `[${targetLanguage}] ${content.about}`,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate business page content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate notification content
   */
  static async translateNotificationContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        title: `[${targetLanguage}] ${content.title}`,
        message: `[${targetLanguage}] ${content.message}`,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate notification content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate search query
   */
  static async translateSearchQuery(
    query: string,
    targetLanguage: string
  ): Promise<string> {
    try {
      return `[${targetLanguage}] ${query}`;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate search query: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate mini program content
   */
  static async translateMiniProgramContent(
    content: any,
    targetLanguage: string
  ): Promise<any> {
    try {
      return {
        ...content,
        name: `[${targetLanguage}] ${content.name}`,
        description: `[${targetLanguage}] ${content.description}`,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate mini program content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate AI assistant response
   */
  static async translateAIResponse(
    content: string,
    targetLanguage: string
  ): Promise<string> {
    try {
      return `[${targetLanguage}] ${content}`;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate AI response: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all registered modules
   */
  static getRegisteredModules(): string[] {
    return Array.from(this.integrations.keys());
  }

  /**
   * Check if module is registered
   */
  static isModuleRegistered(moduleId: string): boolean {
    return this.integrations.has(moduleId);
  }

  /**
   * Translate module content
   */
  static async translateModuleContent(
    request: ModuleTranslationRequest
  ): Promise<ModuleTranslationResult> {
    try {
      const handler = this.integrations.get(request.moduleId);
      if (!handler) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Module ${request.moduleId} not registered for translation`,
        });
      }

      const translatedContent = await handler(request.content);

      return {
        id: uuidv4(),
        moduleId: request.moduleId,
        contentId: request.contentId,
        sourceLanguage: request.sourceLanguage,
        targetLanguage: request.targetLanguage,
        translatedContent,
        timestamp: Date.now(),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate module content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const languageIntegrationService = LanguageIntegrationService;
