/**
 * Universal Search Service
 * Core search platform layer
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Search Result
 */
export interface SearchResult {
  id: string;
  entityId: string;
  entityType: string;
  title: string;
  description?: string;
  score: number;
  scope: string;
  language: string;
}

/**
 * Search Service
 */
export class SearchService {
  private static searchIndex = new Map<string, SearchResult>();
  private static searchHistory: Array<{
    userId: string;
    query: string;
    timestamp: number;
  }> = [];
  private static savedSearches = new Map<string, any>();

  /**
   * Index entity
   */
  static async indexEntity(
    entityId: string,
    entityType: string,
    title: string,
    description: string,
    content: string,
    language: string = 'en',
    scope: string = 'global'
  ): Promise<SearchResult> {
    try {
      const id = uuidv4();
      const result: SearchResult = {
        id,
        entityId,
        entityType,
        title,
        description,
        score: 1,
        scope,
        language,
      };

      this.searchIndex.set(id, result);
      return result;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to index entity: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Global search
   */
  static async globalSearch(query: string, limit: number = 20): Promise<SearchResult[]> {
    try {
      const results: SearchResult[] = [];
      const lowerQuery = query.toLowerCase();

      for (const result of this.searchIndex.values()) {
        if (
          result.title.toLowerCase().includes(lowerQuery) ||
          result.description?.toLowerCase().includes(lowerQuery)
        ) {
          results.push(result);
        }
      }

      return results.slice(0, limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to perform global search: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Search by entity type
   */
  static async searchByType(
    query: string,
    entityType: string,
    limit: number = 20
  ): Promise<SearchResult[]> {
    try {
      const results: SearchResult[] = [];
      const lowerQuery = query.toLowerCase();

      for (const result of this.searchIndex.values()) {
        if (
          result.entityType === entityType &&
          (result.title.toLowerCase().includes(lowerQuery) ||
            result.description?.toLowerCase().includes(lowerQuery))
        ) {
          results.push(result);
        }
      }

      return results.slice(0, limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to search by type: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Search by scope
   */
  static async searchByScope(
    query: string,
    scope: string,
    limit: number = 20
  ): Promise<SearchResult[]> {
    try {
      const results: SearchResult[] = [];
      const lowerQuery = query.toLowerCase();

      for (const result of this.searchIndex.values()) {
        if (
          result.scope === scope &&
          (result.title.toLowerCase().includes(lowerQuery) ||
            result.description?.toLowerCase().includes(lowerQuery))
        ) {
          results.push(result);
        }
      }

      return results.slice(0, limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to search by scope: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Add to search history
   */
  static async addToHistory(userId: string, query: string): Promise<void> {
    try {
      this.searchHistory.push({
        userId,
        query,
        timestamp: Date.now(),
      });

      // Keep only last 1000 entries
      if (this.searchHistory.length > 1000) {
        this.searchHistory = this.searchHistory.slice(-1000);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to add to search history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get search history
   */
  static async getSearchHistory(userId: string, limit: number = 20): Promise<string[]> {
    try {
      const userHistory = this.searchHistory
        .filter((h) => h.userId === userId)
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, limit)
        .map((h) => h.query);

      return userHistory;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get search history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Save search
   */
  static async saveSearch(userId: string, query: string, name?: string): Promise<void> {
    try {
      const id = uuidv4();
      this.savedSearches.set(id, {
        userId,
        query,
        name,
        createdAt: Date.now(),
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to save search: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get saved searches
   */
  static async getSavedSearches(userId: string): Promise<any[]> {
    try {
      const results: any[] = [];
      for (const search of this.savedSearches.values()) {
        if (search.userId === userId) {
          results.push(search);
        }
      }
      return results;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get saved searches: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get trending searches
   */
  static async getTrendingSearches(limit: number = 10): Promise<string[]> {
    try {
      const queryFreq = new Map<string, number>();

      for (const entry of this.searchHistory) {
        queryFreq.set(entry.query, (queryFreq.get(entry.query) || 0) + 1);
      }

      const trending = Array.from(queryFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map((entry) => entry[0]);

      return trending;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get trending searches: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get search suggestions
   */
  static async getSearchSuggestions(prefix: string, limit: number = 10): Promise<string[]> {
    try {
      const suggestions = new Set<string>();
      const lowerPrefix = prefix.toLowerCase();

      for (const result of this.searchIndex.values()) {
        if (result.title.toLowerCase().startsWith(lowerPrefix)) {
          suggestions.add(result.title);
        }
      }

      return Array.from(suggestions).slice(0, limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get search suggestions: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    indexedEntities: number;
    totalSearches: number;
    uniqueQueries: number;
    savedSearches: number;
  } {
    const uniqueQueries = new Set(this.searchHistory.map((h) => h.query)).size;

    return {
      indexedEntities: this.searchIndex.size,
      totalSearches: this.searchHistory.length,
      uniqueQueries,
      savedSearches: this.savedSearches.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const searchService = SearchService;
