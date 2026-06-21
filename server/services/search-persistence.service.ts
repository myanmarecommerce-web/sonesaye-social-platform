/**
 * Search Persistence Service
 * 
 * Handles persistent storage of search data with fallback mode
 * Part of Phase 4B Database Persistence Implementation
 */

import { db } from '../db';
import { searchIndexes, searchHistory, searchRankingMetadata, trendingSearches, searchSuggestions, searchCache } from '../../drizzle/schema-search';
import { eq, desc, and, gte, lte } from 'drizzle-orm';

// ============================================================================
// TYPES
// ============================================================================

export interface PersistenceConfig {
  useDatabase: boolean; // Use real DB or fallback mode
  fallbackMode: boolean; // Currently in fallback mode
  syncOnReconnect: boolean; // Sync in-memory data when DB reconnects
}

export interface SearchIndexRecord {
  id: string;
  documentId: string;
  contentType: string;
  title: string;
  description?: string;
  content?: string;
  authorId?: string;
  visibility: string;
  tags: string[];
  views: number;
  likes: number;
  comments: number;
  shares: number;
  createdAt: Date;
  updatedAt: Date;
  indexedAt: Date;
  deletedAt?: Date;
}

// ============================================================================
// FALLBACK STORAGE
// ============================================================================

class FallbackStorage {
  private searchIndexes = new Map<string, SearchIndexRecord>();
  private searchHistory: any[] = [];
  private rankingMetadata = new Map<string, any>();
  private trendingSearches = new Map<string, any>();
  private searchSuggestions = new Map<string, any>();
  private searchCache = new Map<string, any>();

  // Search Index operations
  async insertSearchIndex(record: SearchIndexRecord): Promise<void> {
    this.searchIndexes.set(record.id, record);
  }

  async updateSearchIndex(id: string, record: Partial<SearchIndexRecord>): Promise<void> {
    const existing = this.searchIndexes.get(id);
    if (existing) {
      this.searchIndexes.set(id, { ...existing, ...record, updatedAt: new Date() });
    }
  }

  async deleteSearchIndex(id: string): Promise<void> {
    this.searchIndexes.delete(id);
  }

  async getSearchIndex(id: string): Promise<SearchIndexRecord | null> {
    return this.searchIndexes.get(id) || null;
  }

  async getAllSearchIndexes(): Promise<SearchIndexRecord[]> {
    return Array.from(this.searchIndexes.values());
  }

  // Search History operations
  async insertSearchHistory(record: any): Promise<void> {
    this.searchHistory.push(record);
  }

  async getSearchHistory(userId: string, limit: number = 50): Promise<any[]> {
    return this.searchHistory
      .filter((h) => h.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }

  // Ranking Metadata operations
  async insertRankingMetadata(record: any): Promise<void> {
    this.rankingMetadata.set(record.id, record);
  }

  async getRankingMetadata(searchIndexId: string): Promise<any | null> {
    return this.rankingMetadata.get(searchIndexId) || null;
  }

  // Trending Searches operations
  async insertTrendingSearch(record: any): Promise<void> {
    this.trendingSearches.set(record.id, record);
  }

  async getTrendingSearches(timeWindow: string, limit: number = 10): Promise<any[]> {
    return Array.from(this.trendingSearches.values())
      .filter((t) => t.timeWindow === timeWindow)
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, limit);
  }

  // Search Suggestions operations
  async insertSuggestion(record: any): Promise<void> {
    this.searchSuggestions.set(record.id, record);
  }

  async getSuggestions(prefix: string, limit: number = 5): Promise<any[]> {
    return Array.from(this.searchSuggestions.values())
      .filter((s) => s.prefix === prefix)
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, limit);
  }

  // Cache operations
  async setCacheEntry(key: string, record: any): Promise<void> {
    this.searchCache.set(key, record);
  }

  async getCacheEntry(key: string): Promise<any | null> {
    const entry = this.searchCache.get(key);
    if (!entry) return null;

    // Check if expired
    if (entry.expiresAt && new Date(entry.expiresAt) < new Date()) {
      this.searchCache.delete(key);
      return null;
    }

    return entry;
  }

  async deleteCacheEntry(key: string): Promise<void> {
    this.searchCache.delete(key);
  }

  // Cleanup expired cache
  async cleanupExpiredCache(): Promise<number> {
    let count = 0;
    const now = new Date();
    for (const [key, entry] of this.searchCache.entries()) {
      if (entry.expiresAt && new Date(entry.expiresAt) < now) {
        this.searchCache.delete(key);
        count++;
      }
    }
    return count;
  }

  // Get stats
  getStats() {
    return {
      searchIndexes: this.searchIndexes.size,
      searchHistory: this.searchHistory.length,
      rankingMetadata: this.rankingMetadata.size,
      trendingSearches: this.trendingSearches.size,
      searchSuggestions: this.searchSuggestions.size,
      searchCache: this.searchCache.size,
    };
  }
}

// ============================================================================
// SEARCH PERSISTENCE SERVICE
// ============================================================================

export class SearchPersistenceService {
  private fallbackStorage = new FallbackStorage();
  private config: PersistenceConfig = {
    useDatabase: true,
    fallbackMode: false,
    syncOnReconnect: true,
  };

  constructor() {
    this.detectDatabaseMode();
  }

  /**
   * Detect if database is available
   */
  private detectDatabaseMode(): void {
    try {
      // Try to access database
      if (!db) {
        this.config.fallbackMode = true;
        console.log('[SearchPersistence] Database unavailable, using fallback mode');
      }
    } catch (error) {
      this.config.fallbackMode = true;
      console.log('[SearchPersistence] Database error, using fallback mode:', error);
    }
  }

  /**
   * Set persistence configuration
   */
  setConfig(config: Partial<PersistenceConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): PersistenceConfig {
    return { ...this.config };
  }

  // ============================================================================
  // SEARCH INDEX OPERATIONS
  // ============================================================================

  async insertSearchIndex(record: SearchIndexRecord): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.insertSearchIndex(record);
        return true;
      }

      // Try database
      try {
        await db.insert(searchIndexes).values({
          id: record.id,
          documentId: record.documentId,
          contentType: record.contentType as any,
          title: record.title,
          description: record.description,
          content: record.content,
          authorId: record.authorId,
          visibility: record.visibility as any,
          tags: record.tags,
          views: record.views,
          likes: record.likes,
          comments: record.comments,
          shares: record.shares,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
          indexedAt: record.indexedAt,
        });
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database insert failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.insertSearchIndex(record);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error inserting search index:', error);
      return false;
    }
  }

  async updateSearchIndex(id: string, record: Partial<SearchIndexRecord>): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.updateSearchIndex(id, record);
        return true;
      }

      try {
        await db.update(searchIndexes).set({ ...record, updatedAt: new Date() }).where(eq(searchIndexes.id, id));
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database update failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.updateSearchIndex(id, record);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error updating search index:', error);
      return false;
    }
  }

  async deleteSearchIndex(id: string): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.deleteSearchIndex(id);
        return true;
      }

      try {
        await db.delete(searchIndexes).where(eq(searchIndexes.id, id));
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database delete failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.deleteSearchIndex(id);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error deleting search index:', error);
      return false;
    }
  }

  async getSearchIndex(id: string): Promise<SearchIndexRecord | null> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.getSearchIndex(id);
      }

      try {
        const result = await db.query.searchIndexes.findFirst({
          where: eq(searchIndexes.id, id),
        });
        return result || null;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database query failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.getSearchIndex(id);
      }
    } catch (error) {
      console.error('[SearchPersistence] Error getting search index:', error);
      return null;
    }
  }

  async getAllSearchIndexes(): Promise<SearchIndexRecord[]> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.getAllSearchIndexes();
      }

      try {
        const results = await db.query.searchIndexes.findMany();
        return results;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database query failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.getAllSearchIndexes();
      }
    } catch (error) {
      console.error('[SearchPersistence] Error getting all search indexes:', error);
      return [];
    }
  }

  // ============================================================================
  // SEARCH HISTORY OPERATIONS
  // ============================================================================

  async insertSearchHistory(record: any): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.insertSearchHistory(record);
        return true;
      }

      try {
        await db.insert(searchHistory).values(record);
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database insert failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.insertSearchHistory(record);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error inserting search history:', error);
      return false;
    }
  }

  async getSearchHistory(userId: string, limit: number = 50): Promise<any[]> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.getSearchHistory(userId, limit);
      }

      try {
        const results = await db.query.searchHistory.findMany({
          where: eq(searchHistory.userId, userId),
          limit,
          orderBy: desc(searchHistory.createdAt),
        });
        return results;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database query failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.getSearchHistory(userId, limit);
      }
    } catch (error) {
      console.error('[SearchPersistence] Error getting search history:', error);
      return [];
    }
  }

  // ============================================================================
  // RANKING METADATA OPERATIONS
  // ============================================================================

  async insertRankingMetadata(record: any): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.insertRankingMetadata(record);
        return true;
      }

      try {
        await db.insert(searchRankingMetadata).values(record);
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database insert failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.insertRankingMetadata(record);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error inserting ranking metadata:', error);
      return false;
    }
  }

  async getRankingMetadata(searchIndexId: string): Promise<any | null> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.getRankingMetadata(searchIndexId);
      }

      try {
        const result = await db.query.searchRankingMetadata.findFirst({
          where: eq(searchRankingMetadata.searchIndexId, searchIndexId),
        });
        return result || null;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database query failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.getRankingMetadata(searchIndexId);
      }
    } catch (error) {
      console.error('[SearchPersistence] Error getting ranking metadata:', error);
      return null;
    }
  }

  // ============================================================================
  // TRENDING SEARCHES OPERATIONS
  // ============================================================================

  async insertTrendingSearch(record: any): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.insertTrendingSearch(record);
        return true;
      }

      try {
        await db.insert(trendingSearches).values(record);
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database insert failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.insertTrendingSearch(record);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error inserting trending search:', error);
      return false;
    }
  }

  async getTrendingSearches(timeWindow: string, limit: number = 10): Promise<any[]> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.getTrendingSearches(timeWindow, limit);
      }

      try {
        const results = await db.query.trendingSearches.findMany({
          where: eq(trendingSearches.timeWindow, timeWindow),
          limit,
          orderBy: desc(trendingSearches.trendingScore),
        });
        return results;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database query failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.getTrendingSearches(timeWindow, limit);
      }
    } catch (error) {
      console.error('[SearchPersistence] Error getting trending searches:', error);
      return [];
    }
  }

  // ============================================================================
  // SEARCH SUGGESTIONS OPERATIONS
  // ============================================================================

  async insertSuggestion(record: any): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.insertSuggestion(record);
        return true;
      }

      try {
        await db.insert(searchSuggestions).values(record);
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database insert failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.insertSuggestion(record);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error inserting suggestion:', error);
      return false;
    }
  }

  async getSuggestions(prefix: string, limit: number = 5): Promise<any[]> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.getSuggestions(prefix, limit);
      }

      try {
        const results = await db.query.searchSuggestions.findMany({
          where: eq(searchSuggestions.prefix, prefix),
          limit,
          orderBy: desc(searchSuggestions.frequency),
        });
        return results;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database query failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.getSuggestions(prefix, limit);
      }
    } catch (error) {
      console.error('[SearchPersistence] Error getting suggestions:', error);
      return [];
    }
  }

  // ============================================================================
  // CACHE OPERATIONS
  // ============================================================================

  async setCacheEntry(key: string, record: any): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.setCacheEntry(key, record);
        return true;
      }

      try {
        await db.insert(searchCache).values({ ...record, cacheKey: key });
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database insert failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.setCacheEntry(key, record);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error setting cache entry:', error);
      return false;
    }
  }

  async getCacheEntry(key: string): Promise<any | null> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.getCacheEntry(key);
      }

      try {
        const result = await db.query.searchCache.findFirst({
          where: eq(searchCache.cacheKey, key),
        });

        if (!result) return null;

        // Check if expired
        if (result.expiresAt && new Date(result.expiresAt) < new Date()) {
          await db.delete(searchCache).where(eq(searchCache.cacheKey, key));
          return null;
        }

        return result;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database query failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.getCacheEntry(key);
      }
    } catch (error) {
      console.error('[SearchPersistence] Error getting cache entry:', error);
      return null;
    }
  }

  async deleteCacheEntry(key: string): Promise<boolean> {
    try {
      if (this.config.fallbackMode) {
        await this.fallbackStorage.deleteCacheEntry(key);
        return true;
      }

      try {
        await db.delete(searchCache).where(eq(searchCache.cacheKey, key));
        return true;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database delete failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        await this.fallbackStorage.deleteCacheEntry(key);
        return true;
      }
    } catch (error) {
      console.error('[SearchPersistence] Error deleting cache entry:', error);
      return false;
    }
  }

  async cleanupExpiredCache(): Promise<number> {
    try {
      if (this.config.fallbackMode) {
        return await this.fallbackStorage.cleanupExpiredCache();
      }

      try {
        const now = new Date();
        const result = await db.delete(searchCache).where(lte(searchCache.expiresAt, now));
        return result.rowCount || 0;
      } catch (dbError) {
        console.warn('[SearchPersistence] Database cleanup failed, using fallback:', dbError);
        this.config.fallbackMode = true;
        return await this.fallbackStorage.cleanupExpiredCache();
      }
    } catch (error) {
      console.error('[SearchPersistence] Error cleaning up cache:', error);
      return 0;
    }
  }

  // ============================================================================
  // UTILITY OPERATIONS
  // ============================================================================

  getStats() {
    if (this.config.fallbackMode) {
      return {
        mode: 'fallback',
        ...this.fallbackStorage.getStats(),
      };
    }

    return {
      mode: 'database',
      message: 'Database mode stats not yet implemented',
    };
  }

  getMode(): 'database' | 'fallback' {
    return this.config.fallbackMode ? 'fallback' : 'database';
  }

  isInFallbackMode(): boolean {
    return this.config.fallbackMode;
  }
}

// Export singleton instance
export const searchPersistenceService = new SearchPersistenceService();
