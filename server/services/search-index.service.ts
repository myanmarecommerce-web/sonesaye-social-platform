/**
 * Search Index Service
 *
 * Centralized indexing system for all content types:
 * - Posts
 * - Marketplace
 * - Pages
 * - Groups
 * - Videos
 * - News
 * - Future modules
 */

export type SearchContentType = "post" | "marketplace" | "page" | "group" | "video" | "news";

export interface SearchDocument {
  id: string;
  type: SearchContentType;
  title: string;
  content: string;
  description?: string;
  tags: string[];
  authorId: string;
  authorName?: string;
  visibility: "public" | "private" | "friends" | "group";
  createdAt: number;
  updatedAt: number;
  scoreMetadata: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
    rating?: number;
  };
  // Domain-specific fields
  category?: string;
  price?: number;
  groupId?: string;
  pageId?: string;
  duration?: number; // for videos
  url?: string;
  thumbnail?: string;
}

export interface SearchIndexStats {
  totalDocuments: number;
  documentsByType: Record<SearchContentType, number>;
  indexSize: number;
  lastRebuild: number;
  lastUpdate: number;
  failedIndexing: number;
}

export interface IndexingResult {
  success: boolean;
  documentId: string;
  type: SearchContentType;
  operation: "create" | "update" | "delete";
  timestamp: number;
  error?: string;
}

/**
 * Search Index Service
 * Manages centralized search index for all content types
 */
export class SearchIndexService {
  private index: Map<string, SearchDocument> = new Map();
  private indexByType: Map<SearchContentType, Set<string>> = new Map();
  private indexQueue: SearchDocument[] = [];
  private failedIndexing: IndexingResult[] = [];
  private stats: SearchIndexStats = {
    totalDocuments: 0,
    documentsByType: {
      post: 0,
      marketplace: 0,
      page: 0,
      group: 0,
      video: 0,
      news: 0,
    },
    indexSize: 0,
    lastRebuild: 0,
    lastUpdate: 0,
    failedIndexing: 0,
  };

  constructor() {
    // Initialize type maps
    const types: SearchContentType[] = ["post", "marketplace", "page", "group", "video", "news"];
    types.forEach((type) => {
      this.indexByType.set(type, new Set());
    });
  }

  /**
   * Index a document
   */
  indexDocument(document: SearchDocument): IndexingResult {
    try {
      const documentId = `${document.type}:${document.id}`;

      // Remove old document if exists
      if (this.index.has(documentId)) {
        const oldDoc = this.index.get(documentId)!;
        this.indexByType.get(oldDoc.type)?.delete(documentId);
      }

      // Add new document
      this.index.set(documentId, document);
      this.indexByType.get(document.type)?.add(documentId);

      // Update stats
      this.updateStats();

      return {
        success: true,
        documentId: document.id,
        type: document.type,
        operation: "create",
        timestamp: Date.now(),
      };
    } catch (error) {
      const result: IndexingResult = {
        success: false,
        documentId: document.id,
        type: document.type,
        operation: "create",
        timestamp: Date.now(),
        error: error instanceof Error ? error.message : "Unknown error",
      };

      this.failedIndexing.push(result);
      this.stats.failedIndexing++;

      return result;
    }
  }

  /**
   * Update indexed document
   */
  updateDocument(document: SearchDocument): IndexingResult {
    try {
      const documentId = `${document.type}:${document.id}`;

      if (!this.index.has(documentId)) {
        throw new Error(`Document not found: ${documentId}`);
      }

      // Update document
      document.updatedAt = Date.now();
      this.index.set(documentId, document);

      // Update stats
      this.updateStats();

      return {
        success: true,
        documentId: document.id,
        type: document.type,
        operation: "update",
        timestamp: Date.now(),
      };
    } catch (error) {
      const result: IndexingResult = {
        success: false,
        documentId: document.id,
        type: document.type,
        operation: "update",
        timestamp: Date.now(),
        error: error instanceof Error ? error.message : "Unknown error",
      };

      this.failedIndexing.push(result);
      this.stats.failedIndexing++;

      return result;
    }
  }

  /**
   * Delete indexed document
   */
  deleteDocument(type: SearchContentType, documentId: string): IndexingResult {
    try {
      const fullId = `${type}:${documentId}`;

      if (!this.index.has(fullId)) {
        throw new Error(`Document not found: ${fullId}`);
      }

      // Remove document
      this.index.delete(fullId);
      this.indexByType.get(type)?.delete(fullId);

      // Update stats
      this.updateStats();

      return {
        success: true,
        documentId,
        type,
        operation: "delete",
        timestamp: Date.now(),
      };
    } catch (error) {
      const result: IndexingResult = {
        success: false,
        documentId,
        type,
        operation: "delete",
        timestamp: Date.now(),
        error: error instanceof Error ? error.message : "Unknown error",
      };

      this.failedIndexing.push(result);
      this.stats.failedIndexing++;

      return result;
    }
  }

  /**
   * Search index
   */
  search(query: string, options?: { type?: SearchContentType; limit?: number }): SearchDocument[] {
    const limit = options?.limit || 20;
    const queryLower = query.toLowerCase();

    let results: SearchDocument[] = [];

    // Filter by type if specified
    if (options?.type) {
      const typeIds = this.indexByType.get(options.type) || new Set();
      typeIds.forEach((id) => {
        const doc = this.index.get(id);
        if (doc && this.matchesQuery(doc, queryLower)) {
          results.push(doc);
        }
      });
    } else {
      // Search all documents
      this.index.forEach((doc) => {
        if (this.matchesQuery(doc, queryLower)) {
          results.push(doc);
        }
      });
    }

    // Sort by relevance and engagement
    results.sort((a, b) => {
      const aScore = this.calculateRelevanceScore(a, queryLower);
      const bScore = this.calculateRelevanceScore(b, queryLower);
      return bScore - aScore;
    });

    return results.slice(0, limit);
  }

  /**
   * Get documents by type
   */
  getDocumentsByType(type: SearchContentType, limit?: number): SearchDocument[] {
    const typeIds = this.indexByType.get(type) || new Set();
    const documents: SearchDocument[] = [];

    typeIds.forEach((id) => {
      const doc = this.index.get(id);
      if (doc) {
        documents.push(doc);
      }
    });

    // Sort by creation date (newest first)
    documents.sort((a, b) => b.createdAt - a.createdAt);

    return limit ? documents.slice(0, limit) : documents;
  }

  /**
   * Get documents by author
   */
  getDocumentsByAuthor(authorId: string, limit?: number): SearchDocument[] {
    const documents: SearchDocument[] = [];

    this.index.forEach((doc) => {
      if (doc.authorId === authorId) {
        documents.push(doc);
      }
    });

    // Sort by creation date (newest first)
    documents.sort((a, b) => b.createdAt - a.createdAt);

    return limit ? documents.slice(0, limit) : documents;
  }

  /**
   * Get documents by tag
   */
  getDocumentsByTag(tag: string, limit?: number): SearchDocument[] {
    const tagLower = tag.toLowerCase();
    const documents: SearchDocument[] = [];

    this.index.forEach((doc) => {
      if (doc.tags.some((t) => t.toLowerCase() === tagLower)) {
        documents.push(doc);
      }
    });

    // Sort by engagement
    documents.sort((a, b) => {
      const aEngagement =
        a.scoreMetadata.likes +
        a.scoreMetadata.comments +
        a.scoreMetadata.shares +
        a.scoreMetadata.views / 100;
      const bEngagement =
        b.scoreMetadata.likes +
        b.scoreMetadata.comments +
        b.scoreMetadata.shares +
        b.scoreMetadata.views / 100;
      return bEngagement - aEngagement;
    });

    return limit ? documents.slice(0, limit) : documents;
  }

  /**
   * Rebuild index from scratch
   */
  rebuildIndex(documents: SearchDocument[]): { success: boolean; count: number; duration: number } {
    const startTime = Date.now();

    // Clear existing index
    this.index.clear();
    this.indexByType.forEach((set) => set.clear());
    this.failedIndexing = [];

    // Rebuild index
    let successCount = 0;
    documents.forEach((doc) => {
      const result = this.indexDocument(doc);
      if (result.success) {
        successCount++;
      }
    });

    const duration = Date.now() - startTime;
    this.stats.lastRebuild = Date.now();

    return {
      success: successCount === documents.length,
      count: successCount,
      duration,
    };
  }

  /**
   * Get index statistics
   */
  getStats(): SearchIndexStats {
    return { ...this.stats };
  }

  /**
   * Get failed indexing operations
   */
  getFailedIndexing(limit?: number): IndexingResult[] {
    return limit ? this.failedIndexing.slice(-limit) : this.failedIndexing;
  }

  /**
   * Clear failed indexing log
   */
  clearFailedIndexing(): void {
    this.failedIndexing = [];
    this.stats.failedIndexing = 0;
  }

  /**
   * Get index size (in bytes, approximate)
   */
  getIndexSize(): number {
    let size = 0;
    this.index.forEach((doc) => {
      size += JSON.stringify(doc).length;
    });
    return size;
  }

  /**
   * Export index
   */
  exportIndex(): SearchDocument[] {
    return Array.from(this.index.values());
  }

  /**
   * Import index
   */
  importIndex(documents: SearchDocument[]): { success: boolean; count: number } {
    let successCount = 0;
    documents.forEach((doc) => {
      const result = this.indexDocument(doc);
      if (result.success) {
        successCount++;
      }
    });

    return {
      success: successCount === documents.length,
      count: successCount,
    };
  }

  /**
   * Queue document for indexing (batch processing)
   */
  queueDocument(document: SearchDocument): void {
    this.indexQueue.push(document);
  }

  /**
   * Process queue
   */
  processQueue(): { processed: number; failed: number } {
    let processed = 0;
    let failed = 0;

    this.indexQueue.forEach((doc) => {
      const result = this.indexDocument(doc);
      if (result.success) {
        processed++;
      } else {
        failed++;
      }
    });

    this.indexQueue = [];
    return { processed, failed };
  }

  /**
   * Get queue size
   */
  getQueueSize(): number {
    return this.indexQueue.length;
  }

  /**
   * Private helper methods
   */

  private matchesQuery(doc: SearchDocument, query: string): boolean {
    const titleMatch = doc.title.toLowerCase().includes(query);
    const contentMatch = doc.content.toLowerCase().includes(query);
    const tagsMatch = doc.tags.some((tag) => tag.toLowerCase().includes(query));
    const descriptionMatch = doc.description?.toLowerCase().includes(query) || false;

    return titleMatch || contentMatch || tagsMatch || descriptionMatch;
  }

  private calculateRelevanceScore(doc: SearchDocument, query: string): number {
    let score = 0;

    // Title match (highest weight)
    if (doc.title.toLowerCase().includes(query)) {
      score += 100;
    }

    // Content match
    if (doc.content.toLowerCase().includes(query)) {
      score += 50;
    }

    // Tag match
    if (doc.tags.some((tag) => tag.toLowerCase().includes(query))) {
      score += 75;
    }

    // Description match
    if (doc.description?.toLowerCase().includes(query)) {
      score += 25;
    }

    // Engagement boost
    const engagement =
      doc.scoreMetadata.likes +
      doc.scoreMetadata.comments * 2 +
      doc.scoreMetadata.shares * 3 +
      doc.scoreMetadata.views / 100;
    score += Math.min(engagement / 10, 50); // Cap at 50 points

    // Recency boost (newer is better)
    const daysSinceCreation = (Date.now() - doc.createdAt) / (24 * 60 * 60 * 1000);
    const recencyBoost = Math.max(0, 20 - daysSinceCreation);
    score += recencyBoost;

    return score;
  }

  private updateStats(): void {
    this.stats.totalDocuments = this.index.size;
    this.stats.indexSize = this.getIndexSize();
    this.stats.lastUpdate = Date.now();

    // Count by type
    const types: SearchContentType[] = ["post", "marketplace", "page", "group", "video", "news"];
    types.forEach((type) => {
      this.stats.documentsByType[type] = this.indexByType.get(type)?.size || 0;
    });
  }
}

// Export singleton instance
export const searchIndexService = new SearchIndexService();
