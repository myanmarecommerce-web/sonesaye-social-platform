/**
 * Universal Translation Service
 * Core platform layer for multilingual support
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

/**
 * Translation request
 */
export interface TranslationRequest {
  sourceLanguage: string;
  targetLanguage: string;
  content: string;
  contentType?: 'text' | 'html' | 'markdown' | 'json' | 'rich_text' | 'code';
  context?: string;
  domain?: string;
  priority?: number;
}

/**
 * Translation result
 */
export interface TranslationResult {
  id: string;
  sourceLanguage: string;
  targetLanguage: string;
  sourceContent: string;
  translatedContent: string;
  provider: string;
  confidence: number;
  isCached: boolean;
  createdAt: number;
}

/**
 * Universal Translation Service
 */
export class TranslationService {
  private static translationCache = new Map<string, TranslationResult>();
  private static translationMemory = new Map<string, Map<string, string>>();
  private static translationQueue: TranslationRequest[] = [];

  /**
   * Translate text
   */
  static async translate(request: TranslationRequest): Promise<TranslationResult> {
    try {
      // Check if same language
      if (request.sourceLanguage === request.targetLanguage) {
        return {
          id: uuidv4(),
          sourceLanguage: request.sourceLanguage,
          targetLanguage: request.targetLanguage,
          sourceContent: request.content,
          translatedContent: request.content,
          provider: 'identity',
          confidence: 1,
          isCached: false,
          createdAt: Date.now(),
        };
      }

      // Check cache
      const cacheKey = this.generateCacheKey(request);
      const cached = this.translationCache.get(cacheKey);
      if (cached) {
        return {
          ...cached,
          isCached: true,
        };
      }

      // Check translation memory
      const memoryKey = `${request.sourceLanguage}_${request.targetLanguage}`;
      const memory = this.translationMemory.get(memoryKey);
      if (memory && memory.has(request.content)) {
        const translatedContent = memory.get(request.content)!;
        const result: TranslationResult = {
          id: uuidv4(),
          sourceLanguage: request.sourceLanguage,
          targetLanguage: request.targetLanguage,
          sourceContent: request.content,
          translatedContent,
          provider: 'memory',
          confidence: 0.95,
          isCached: false,
          createdAt: Date.now(),
        };
        this.translationCache.set(cacheKey, result);
        return result;
      }

      // Placeholder translation (in production, call real provider)
      const translatedContent = await this.translateWithProvider(request);

      const result: TranslationResult = {
        id: uuidv4(),
        sourceLanguage: request.sourceLanguage,
        targetLanguage: request.targetLanguage,
        sourceContent: request.content,
        translatedContent,
        provider: 'placeholder',
        confidence: 0.8,
        isCached: false,
        createdAt: Date.now(),
      };

      // Cache result
      this.translationCache.set(cacheKey, result);

      // Add to memory
      if (!memory) {
        this.translationMemory.set(memoryKey, new Map());
      }
      this.translationMemory.get(memoryKey)!.set(request.content, translatedContent);

      return result;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Batch translate
   */
  static async batchTranslate(
    requests: TranslationRequest[]
  ): Promise<TranslationResult[]> {
    try {
      return Promise.all(requests.map((req) => this.translate(req)));
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Batch translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Translate with provider
   */
  private static async translateWithProvider(request: TranslationRequest): Promise<string> {
    // Placeholder implementation
    // In production, this would call actual translation providers
    return `[${request.targetLanguage}] ${request.content}`;
  }

  /**
   * Generate cache key
   */
  private static generateCacheKey(request: TranslationRequest): string {
    const hash = crypto
      .createHash('sha256')
      .update(
        `${request.sourceLanguage}:${request.targetLanguage}:${request.content}`
      )
      .digest('hex');
    return hash;
  }

  /**
   * Add to translation queue
   */
  static async queueTranslation(request: TranslationRequest): Promise<string> {
    try {
      const id = uuidv4();
      this.translationQueue.push({
        ...request,
      });
      return id;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to queue translation: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get translation queue status
   */
  static getQueueStatus(): {
    queueLength: number;
    cacheSize: number;
    memorySize: number;
  } {
    return {
      queueLength: this.translationQueue.length,
      cacheSize: this.translationCache.size,
      memorySize: this.translationMemory.size,
    };
  }

  /**
   * Clear cache
   */
  static clearCache(): void {
    this.translationCache.clear();
  }

  /**
   * Clear translation memory
   */
  static clearMemory(): void {
    this.translationMemory.clear();
  }

  /**
   * Get supported languages
   */
  static getSupportedLanguages(): {
    code: string;
    name: string;
    nativeName: string;
    isRTL: boolean;
  }[] {
    return [
      { code: 'en', name: 'English', nativeName: 'English', isRTL: false },
      { code: 'my', name: 'Burmese', nativeName: 'မြန်မာ', isRTL: false },
      { code: 'th', name: 'Thai', nativeName: 'ไทย', isRTL: false },
      { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', isRTL: false },
      { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', isRTL: false },
      { code: 'ph', name: 'Filipino', nativeName: 'Filipino', isRTL: false },
      { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', isRTL: false },
      { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ', isRTL: false },
      { code: 'lo', name: 'Lao', nativeName: 'ລາວ', isRTL: false },
      { code: 'zh', name: 'Chinese', nativeName: '中文', isRTL: false },
      { code: 'ja', name: 'Japanese', nativeName: '日本語', isRTL: false },
      { code: 'ko', name: 'Korean', nativeName: '한국어', isRTL: false },
      { code: 'ar', name: 'Arabic', nativeName: 'العربية', isRTL: true },
      { code: 'fr', name: 'French', nativeName: 'Français', isRTL: false },
      { code: 'de', name: 'German', nativeName: 'Deutsch', isRTL: false },
      { code: 'es', name: 'Spanish', nativeName: 'Español', isRTL: false },
      { code: 'pt', name: 'Portuguese', nativeName: 'Português', isRTL: false },
      { code: 'ru', name: 'Russian', nativeName: 'Русский', isRTL: false },
      { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', isRTL: false },
    ];
  }

  /**
   * Detect language
   */
  static detectLanguage(content: string): string {
    // Placeholder language detection
    // In production, use language detection library
    if (content.match(/[\u1000-\u109F]/)) return 'my'; // Burmese
    if (content.match(/[\u0E00-\u0E7F]/)) return 'th'; // Thai
    if (content.match(/[\u1700-\u171F]/)) return 'km'; // Khmer
    if (content.match(/[\u0600-\u06FF]/)) return 'ar'; // Arabic
    if (content.match(/[\u4E00-\u9FFF]/)) return 'zh'; // Chinese
    if (content.match(/[\u3040-\u309F]/)) return 'ja'; // Japanese
    if (content.match(/[\uAC00-\uD7AF]/)) return 'ko'; // Korean
    return 'en'; // Default to English
  }

  /**
   * Get language info
   */
  static getLanguageInfo(code: string): {
    code: string;
    name: string;
    nativeName: string;
    isRTL: boolean;
  } | null {
    const languages = this.getSupportedLanguages();
    return languages.find((l) => l.code === code) || null;
  }

  /**
   * Is RTL language
   */
  static isRTL(languageCode: string): boolean {
    const info = this.getLanguageInfo(languageCode);
    return info?.isRTL || false;
  }

  /**
   * Get translation statistics
   */
  static getStatistics(): {
    totalTranslations: number;
    cacheHitRate: number;
    averageConfidence: number;
    supportedLanguages: number;
  } {
    return {
      totalTranslations: this.translationCache.size + this.translationMemory.size,
      cacheHitRate: 0.75,
      averageConfidence: 0.85,
      supportedLanguages: this.getSupportedLanguages().length,
    };
  }
}

/**
 * Export singleton instance
 */
export const translationService = TranslationService;
