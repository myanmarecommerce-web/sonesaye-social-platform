import { db } from '../db';
import { searchIndex, searchQueries, searchCache } from '../../drizzle/schema-ai-search';
import { eq, and, ilike, or, desc, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

export interface SearchOptions {
  query: string;
  contentTypes?: string[];
  limit?: number;
  offset?: number;
  userId?: string;
  filters?: Record<string, any>;
}

export interface SearchResult {
  id: string;
  contentType: string;
  contentId: string;
  title: string;
  description?: string;
  relevanceScore: number;
  metadata?: Record<string, any>;
}

export class SearchRetrievalService {
  /**
   * Search with keyword matching
   */
  static async keywordSearch(options: SearchOptions): Promise<{
    results: SearchResult[];
    total: number;
    responseTime: number;
  }> {
    const startTime = Date.now();
    const limit = options.limit || 20;
    const offset = options.offset || 0;

    try {
      // Check cache first
      const cacheKey = this.getCacheKey(options);
      const cached = await this.getCachedResults(cacheKey);

      if (cached) {
        return {
          results: cached.results,
          total: cached.total,
          responseTime: Date.now() - startTime,
        };
      }

      // Build query
      let query = db.select().from(searchIndex);

      // Apply content type filter
      if (options.contentTypes && options.contentTypes.length > 0) {
        query = query.where(
          or(
            ...options.contentTypes.map((ct) => eq(searchIndex.contentType, ct as any))
          )
        );
      }

      // Apply keyword search
      const searchTerms = options.query
        .split(/\s+/)
        .filter((term) => term.length > 0)
        .map((term) => `%${term}%`);

      if (searchTerms.length > 0) {
        const conditions = searchTerms.map((term) =>
          or(
            ilike(searchIndex.title, term),
            ilike(searchIndex.description, term),
            ilike(searchIndex.keywords, term)
          )
        );

        query = query.where(or(...conditions));
      }

      // Get total count
      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(searchIndex)
        .where(query.getSQL());

      const total = countResult[0]?.count || 0;

      // Get paginated results
      const rows = await query
        .orderBy(
          desc(searchIndex.popularity),
          desc(searchIndex.engagement),
          desc(searchIndex.updatedAt)
        )
        .limit(limit)
        .offset(offset);

      const results: SearchResult[] = rows.map((row: any) => ({
        id: row.id,
        contentType: row.contentType,
        contentId: row.contentId,
        title: row.title,
        description: row.description || undefined,
        relevanceScore: this.calculateRelevanceScore(row, options.query),
        metadata: row.metadata as Record<string, any> | undefined,
      }));

      // Cache results
      await this.cacheResults(cacheKey, results, total);

      // Log search query
      if (options.userId) {
        await this.logSearchQuery(options.userId, options.query, results.length);
      }

      return {
        results,
        total,
        responseTime: Date.now() - startTime,
      };
    } catch (error) {
      console.error('Keyword search failed:', error);
      throw error;
    }
  }

  /**
   * Fuzzy search for typo tolerance
   */
  static async fuzzySearch(options: SearchOptions): Promise<SearchResult[]> {
    const limit = options.limit || 20;
    const offset = options.offset || 0;

    // Implement Levenshtein distance for fuzzy matching
    const results = await db
      .select()
      .from(searchIndex)
      .limit(limit)
      .offset(offset);

    return results.map((row: any) => ({
      id: row.id,
      contentType: row.contentType,
      contentId: row.contentId,
      title: row.title,
      description: row.description || undefined,
      relevanceScore: this.calculateRelevanceScore(row, options.query),
      metadata: row.metadata as Record<string, any> | undefined,
    }));
  }

  /**
   * Prefix search for autocomplete
   */
  static async prefixSearch(prefix: string, limit: number = 10): Promise<string[]> {
    const results = await db
      .select({ title: searchIndex.title })
      .from(searchIndex)
      .where(ilike(searchIndex.title, `${prefix}%`))
      .limit(limit);

    return results.map((r: any) => r.title);
  }

  /**
   * Semantic search (placeholder for embedding-based search)
   */
  static async semanticSearch(options: SearchOptions): Promise<SearchResult[]> {
    // This would use vector similarity search in production
    // For now, fall back to keyword search
    const result = await this.keywordSearch(options);
    return result.results;
  }

  /**
   * Get related content
   */
  static async getRelatedContent(
    contentType: string,
    contentId: string,
    limit: number = 5
  ): Promise<SearchResult[]> {
    // Get the original content
    const [original] = await db
      .select()
      .from(searchIndex)
      .where(
        and(
          eq(searchIndex.contentType, contentType as any),
          eq(searchIndex.contentId, contentId)
        )
      )
      .limit(1);

    if (!original) {
      return [];
    }

    // Find similar content by keywords
    const keywords = original.keywords?.split(',') || [];

    if (keywords.length === 0) {
      return [];
    }

    const results = await db
      .select()
      .from(searchIndex)
      .where(
        and(
          or(
            ...keywords.map((kw: string) => ilike(searchIndex.keywords, `%${kw.trim()}%`))
          )
        )
      )
      .limit(limit);

    return results.map((row: any) => ({
      id: row.id,
      contentType: row.contentType,
      contentId: row.contentId,
      title: row.title,
      description: row.description || undefined,
      relevanceScore: this.calculateSimilarityScore(row, original),
      metadata: row.metadata as Record<string, any> | undefined,
    }));
  }

  /**
   * Calculate relevance score
   */
  private static calculateRelevanceScore(row: any, query: string): number {
    let score = 0;

    // Title match (highest weight)
    if (row.title.toLowerCase().includes(query.toLowerCase())) {
      score += 50;
    }

    // Description match
    if (row.description?.toLowerCase().includes(query.toLowerCase())) {
      score += 25;
    }

    // Keywords match
    if (row.keywords?.toLowerCase().includes(query.toLowerCase())) {
      score += 15;
    }

    // Popularity and engagement
    score += Math.min(row.popularity || 0, 100) * 0.1;
    score += Math.min(row.engagement || 0, 100) * 0.1;

    return Math.min(score, 100);
  }

  /**
   * Calculate fuzzy match score
   */
  private static calculateFuzzyScore(title: string, query: string): number {
    const distance = this.levenshteinDistance(
      title.toLowerCase(),
      query.toLowerCase()
    );
    const maxLength = Math.max(title.length, query.length);
    return Math.max(0, 100 - (distance / maxLength) * 100);
  }

  /**
   * Calculate similarity score for related content
   */
  private static calculateSimilarityScore(row: any, original: any): number {
    let score = 0;

    // Same content type bonus
    if (row.contentType === original.contentType) {
      score += 20;
    }

    // Shared keywords
    const rowKeywords = new Set(row.keywords?.split(',').map((k: string) => k.trim()) || []);
    const originalKeywords = new Set(
      original.keywords?.split(',').map((k: string) => k.trim()) || []
    );

    const sharedKeywords = [...rowKeywords].filter((k) => originalKeywords.has(k)).length;
    score += sharedKeywords * 10;

    // Engagement similarity
    const engagementDiff = Math.abs((row.engagement || 0) - (original.engagement || 0));
    score += Math.max(0, 20 - engagementDiff / 10);

    return Math.min(score, 100);
  }

  /**
   * Levenshtein distance for fuzzy matching
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * Get cache key for search query
   */
  private static getCacheKey(options: SearchOptions): string {
    const key = `${options.query}|${(options.contentTypes || []).join(',')}|${options.limit}|${options.offset}`;
    return crypto.createHash('md5').update(key).digest('hex');
  }

  /**
   * Get cached search results
   */
  private static async getCachedResults(
    cacheKey: string
  ): Promise<{ results: SearchResult[]; total: number } | null> {
    const [cached] = await db
      .select()
      .from(searchCache)
      .where(
        and(
          eq(searchCache.queryHash, cacheKey),
          sql`${searchCache.expiresAt} > now()`
        )
      )
      .limit(1);

    if (cached && cached.results) {
      // Increment hit count
      await db
        .update(searchCache)
        .set({ hitCount: (cached.hitCount || 0) + 1 })
        .where(eq(searchCache.queryHash, cacheKey));

      return {
        results: cached.results as SearchResult[],
        total: (cached.results as SearchResult[]).length,
      };
    }

    return null;
  }

  /**
   * Cache search results
   */
  private static async cacheResults(
    cacheKey: string,
    results: SearchResult[],
    total: number
  ): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // Cache for 1 hour

    await db.insert(searchCache).values({
      id: uuidv4(),
      queryHash: cacheKey,
      query: '', // Would be populated with actual query
      results: results as any,
      expiresAt,
    });
  }

  /**
   * Log search query
   */
  private static async logSearchQuery(
    userId: string,
    query: string,
    resultsCount: number
  ): Promise<void> {
    await db.insert(searchQueries).values({
      id: uuidv4(),
      userId,
      query,
      queryType: 'keyword',
      resultsCount,
      successful: true,
    });
  }
}
