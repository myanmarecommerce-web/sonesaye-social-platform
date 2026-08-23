/**
 * Cross-Language Search Service
 * Multilingual search with automatic translation
 */

import { TRPCError } from '@trpc/server';

/**
 * Cross-Language Search Result
 */
export interface CrossLanguageSearchResult {
  id: string;
  entityId: string;
  entityType: string;
  title: string;
  originalLanguage: string;
  searchLanguage: string;
  translationConfidence: number;
  score: number;
}

/**
 * Cross-Language Search Service
 */
export class CrossLanguageSearchService {
  private static translationCache = new Map<string, string>();
  private static supportedLanguages = [
    'en', 'my', 'th', 'vi', 'id', 'fil', 'ms', 'km', 'lo', 'bn', 'hi',
    'zh', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ru', 'ar', 'tr'
  ];

  /**
   * Translate query
   */
  static async translateQuery(query: string, fromLang: string, toLang: string): Promise<{
    translated: string;
    confidence: number;
  }> {
    try {
      const cacheKey = `${query}:${fromLang}:${toLang}`;

      if (this.translationCache.has(cacheKey)) {
        return {
          translated: this.translationCache.get(cacheKey)!,
          confidence: 0.95,
        };
      }

      // Simulate translation (in production, use Google Translate API or similar)
      const translated = query; // Placeholder
      this.translationCache.set(cacheKey, translated);

      return {
        translated,
        confidence: 0.85,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to translate query: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Search across languages
   */
  static async searchMultilingual(
    query: string,
    searchLanguage: string,
    limit: number = 20
  ): Promise<CrossLanguageSearchResult[]> {
    try {
      const results: CrossLanguageSearchResult[] = [];

      // Search in original language
      for (const lang of this.supportedLanguages) {
        if (lang === searchLanguage) continue;

        const { translated, confidence } = await this.translateQuery(
          query,
          searchLanguage,
          lang
        );

        // In production, perform actual search with translated query
        // For now, return placeholder results
        if (confidence > 0.7) {
          results.push({
            id: `${lang}-${Date.now()}`,
            entityId: `entity-${lang}`,
            entityType: 'post',
            title: translated,
            originalLanguage: lang,
            searchLanguage,
            translationConfidence: confidence,
            score: confidence,
          });
        }
      }

      return results.slice(0, limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to search multilingually: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
   * Check if language is supported
   */
  static isLanguageSupported(language: string): boolean {
    return this.supportedLanguages.includes(language);
  }

  /**
   * Get language name
   */
  static getLanguageName(languageCode: string): string {
    const languageNames: Record<string, string> = {
      en: 'English',
      my: 'Myanmar',
      th: 'Thai',
      vi: 'Vietnamese',
      id: 'Indonesian',
      fil: 'Filipino',
      ms: 'Malay',
      km: 'Khmer',
      lo: 'Lao',
      bn: 'Bengali',
      hi: 'Hindi',
      zh: 'Chinese',
      ja: 'Japanese',
      ko: 'Korean',
      es: 'Spanish',
      fr: 'French',
      de: 'German',
      pt: 'Portuguese',
      ru: 'Russian',
      ar: 'Arabic',
      tr: 'Turkish',
    };

    return languageNames[languageCode] || languageCode;
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    supportedLanguages: number;
    cachedTranslations: number;
  } {
    return {
      supportedLanguages: this.supportedLanguages.length,
      cachedTranslations: this.translationCache.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const crossLanguageSearchService = CrossLanguageSearchService;
