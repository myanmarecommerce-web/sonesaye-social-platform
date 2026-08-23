/**
 * Data Language Integration Service
 * EPIC 8 Phase 9 - Language Integration
 */

import { TRPCError } from '@trpc/server';

/**
 * Data Language Integration Service
 */
export class DataLanguageIntegrationService {
  private static supportedLanguages = [
    'en',
    'my',
    'th',
    'vi',
    'id',
    'tl',
    'km',
    'lo',
    'bn',
    'hi',
    'zh',
    'ja',
    'ko',
    'es',
    'fr',
    'de',
    'pt',
    'ru',
    'ar',
  ];

  /**
   * Translate event metadata
   */
  static async translateEventMetadata(
    metadata: Record<string, any>,
    targetLanguage: string
  ): Promise<Record<string, any>> {
    try {
      if (!this.supportedLanguages.includes(targetLanguage)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Unsupported language: ${targetLanguage}`,
        });
      }

      // Placeholder for actual translation
      const translated = { ...metadata };

      if (metadata.eventName) {
        translated.eventName_translated = `${metadata.eventName} [${targetLanguage}]`;
      }

      if (metadata.description) {
        translated.description_translated = `${metadata.description} [${targetLanguage}]`;
      }

      return translated;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate metadata: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get supported languages
   */
  static getSupportedLanguages(): string[] {
    return this.supportedLanguages;
  }

  /**
   * Detect language
   */
  static async detectLanguage(text: string): Promise<string> {
    try {
      // Placeholder language detection
      // In production, use a language detection library

      if (text.match(/[\u1000-\u109F]/)) {
        return 'my'; // Myanmar
      }

      if (text.match(/[\u0E00-\u0E7F]/)) {
        return 'th'; // Thai
      }

      if (text.match(/[\u0600-\u06FF]/)) {
        return 'ar'; // Arabic
      }

      if (text.match(/[\u4E00-\u9FFF]/)) {
        return 'zh'; // Chinese
      }

      if (text.match(/[\u3040-\u309F\u30A0-\u30FF]/)) {
        return 'ja'; // Japanese
      }

      if (text.match(/[\uAC00-\uD7AF]/)) {
        return 'ko'; // Korean
      }

      return 'en'; // Default to English
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to detect language: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Add language metadata
   */
  static async addLanguageMetadata(
    event: Record<string, any>,
    language: string
  ): Promise<Record<string, any>> {
    try {
      return {
        ...event,
        language,
        language_detected: await this.detectLanguage(JSON.stringify(event)),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to add language metadata: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const dataLanguageIntegrationService = DataLanguageIntegrationService;
