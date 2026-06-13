import { db } from '../db';
import {
  searchIndex,
  searchIndexingJobs,
  searchContentTypeEnum,
} from '../../drizzle/schema-ai-search';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { invokeLLM } from '../_core/llm';

export type ContentType = 'post' | 'product' | 'group' | 'page' | 'video' | 'live_shopping' | 'creator_content' | 'arts_culture';

export interface IndexableContent {
  id: string;
  title: string;
  description?: string;
  content?: string;
  keywords?: string[];
  metadata?: Record<string, any>;
}

export class SearchIndexingService {
  /**
   * Index content from various sources
   */
  static async indexContent(
    contentType: ContentType,
    content: IndexableContent
  ): Promise<void> {
    try {
      // Check if already indexed
      const existing = await db
        .select()
        .from(searchIndex)
        .where(
          and(
            eq(searchIndex.contentType, contentType),
            eq(searchIndex.contentId, content.id)
          )
        )
        .limit(1);

      const keywords = (content.keywords || []).join(', ');
      const fullContent = `${content.title} ${content.description || ''} ${content.content || ''}`;

      // Generate embedding for semantic search
      const embedding = await this.generateEmbedding(fullContent);

      if (existing.length > 0) {
        // Update existing index
        await db
          .update(searchIndex)
          .set({
            title: content.title,
            description: content.description,
            content: content.content,
            keywords,
            embedding,
            metadata: content.metadata,
            updatedAt: new Date(),
            indexedAt: new Date(),
          })
          .where(
            and(
              eq(searchIndex.contentType, contentType),
              eq(searchIndex.contentId, content.id)
            )
          );
      } else {
        // Create new index
        await db.insert(searchIndex).values({
          id: uuidv4(),
          contentType,
          contentId: content.id,
          title: content.title,
          description: content.description,
          content: content.content,
          keywords,
          embedding,
          metadata: content.metadata,
          popularity: 0,
          engagement: 0,
        });
      }
    } catch (error) {
      console.error(`Failed to index ${contentType} ${content.id}:`, error);
      throw error;
    }
  }

  /**
   * Batch index multiple contents
   */
  static async batchIndexContent(
    contentType: ContentType,
    contents: IndexableContent[]
  ): Promise<{ indexed: number; failed: number; errors: Array<{ id: string; error: string }> }> {
    const results = {
      indexed: 0,
      failed: 0,
      errors: [] as Array<{ id: string; error: string }>,
    };

    for (const content of contents) {
      try {
        await this.indexContent(contentType, content);
        results.indexed++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          id: content.id,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * Full re-index of content type
   */
  static async reindexContentType(
    contentType: ContentType,
    fetchFunction: (limit: number, offset: number) => Promise<IndexableContent[]>
  ): Promise<{ jobId: string; status: string }> {
    const jobId = uuidv4();

    // Create indexing job record
    const [job] = await db
      .insert(searchIndexingJobs)
      .values({
        id: jobId,
        jobType: 're-index',
        contentType,
        status: 'pending',
      })
      .returning();

    // Start background job
    this.startReindexJob(jobId, contentType, fetchFunction).catch((error) => {
      console.error(`Reindex job ${jobId} failed:`, error);
    });

    return {
      jobId,
      status: 'pending',
    };
  }

  /**
   * Start reindex job (background)
   */
  private static async startReindexJob(
    jobId: string,
    contentType: ContentType,
    fetchFunction: (limit: number, offset: number) => Promise<IndexableContent[]>
  ): Promise<void> {
    const batchSize = 100;
    let offset = 0;
    let totalProcessed = 0;
    let totalFailed = 0;

    try {
      // Update job status to running
      await db
        .update(searchIndexingJobs)
        .set({ status: 'running', startedAt: new Date() })
        .where(eq(searchIndexingJobs.id, jobId));

      // Clear existing index for this content type
      await db
        .delete(searchIndex)
        .where(eq(searchIndex.contentType, contentType));

      // Fetch and index in batches
      while (true) {
        const contents = await fetchFunction(batchSize, offset);

        if (contents.length === 0) {
          break;
        }

        const result = await this.batchIndexContent(contentType, contents);
        totalProcessed += result.indexed;
        totalFailed += result.failed;

        // Update job progress
        await db
          .update(searchIndexingJobs)
          .set({
            totalItems: totalProcessed + totalFailed,
            processedItems: totalProcessed,
            failedItems: totalFailed,
          })
          .where(eq(searchIndexingJobs.id, jobId));

        offset += batchSize;
      }

      // Mark job as completed
      await db
        .update(searchIndexingJobs)
        .set({
          status: 'completed',
          completedAt: new Date(),
        })
        .where(eq(searchIndexingJobs.id, jobId));
    } catch (error) {
      await db
        .update(searchIndexingJobs)
        .set({
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date(),
        })
        .where(eq(searchIndexingJobs.id, jobId));

      throw error;
    }
  }

  /**
   * Incremental index - index only new/updated content
   */
  static async incrementalIndex(
    contentType: ContentType,
    fetchFunction: (since: Date) => Promise<IndexableContent[]>
  ): Promise<{ indexed: number; failed: number }> {
    const jobId = uuidv4();

    // Create indexing job record
    await db.insert(searchIndexingJobs).values({
      id: jobId,
      jobType: 'incremental',
      contentType,
      status: 'running',
      startedAt: new Date(),
    });

    try {
      // Get last indexed time
      const lastJob = await db
        .select()
        .from(searchIndexingJobs)
        .where(
          and(
            eq(searchIndexingJobs.contentType, contentType),
            eq(searchIndexingJobs.status, 'completed')
          )
        )
        .orderBy((table: any) => table.completedAt)
        .limit(1);

      const since = lastJob.length > 0 ? lastJob[0].completedAt || new Date(0) : new Date(0);

      // Fetch new/updated content
      const contents = await fetchFunction(since);

      // Index content
      const result = await this.batchIndexContent(contentType, contents);

      // Update job
      await db
        .update(searchIndexingJobs)
        .set({
          status: 'completed',
          totalItems: result.indexed + result.failed,
          processedItems: result.indexed,
          failedItems: result.failed,
          completedAt: new Date(),
        })
        .where(eq(searchIndexingJobs.id, jobId));

      return result;
    } catch (error) {
      await db
        .update(searchIndexingJobs)
        .set({
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date(),
        })
        .where(eq(searchIndexingJobs.id, jobId));

      throw error;
    }
  }

  /**
   * Delete content from index
   */
  static async deleteFromIndex(contentType: ContentType, contentId: string): Promise<void> {
    await db
      .delete(searchIndex)
      .where(
        and(
          eq(searchIndex.contentType, contentType),
          eq(searchIndex.contentId, contentId)
        )
      );
  }

  /**
   * Generate embedding for content
   */
  private static async generateEmbedding(content: string): Promise<string> {
    try {
      // Truncate content to avoid token limits
      const truncatedContent = content.substring(0, 2000);

      // Call LLM to generate embedding
      // Note: This would use an actual embedding model in production
      // For now, we'll store a placeholder
      return JSON.stringify({
        model: 'text-embedding-3-small',
        content: truncatedContent,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to generate embedding:', error);
      return '';
    }
  }

  /**
   * Get indexing job status
   */
  static async getJobStatus(jobId: string): Promise<typeof searchIndexingJobs.$inferSelect | null> {
    const [job] = await db
      .select()
      .from(searchIndexingJobs)
      .where(eq(searchIndexingJobs.id, jobId))
      .limit(1);

    return job || null;
  }

  /**
   * Get index statistics
   */
  static async getIndexStats(): Promise<{
    totalDocuments: number;
    documentsByType: Record<ContentType, number>;
    lastIndexedAt: Date | null;
  }> {
    const allDocs = await db.select().from(searchIndex);

    const documentsByType: Record<ContentType, number> = {
      post: 0,
      product: 0,
      group: 0,
      page: 0,
      video: 0,
      live_shopping: 0,
      creator_content: 0,
      arts_culture: 0,
    };

    for (const doc of allDocs) {
      documentsByType[doc.contentType as ContentType]++;
    }

    const lastDoc = allDocs.length > 0 ? allDocs[allDocs.length - 1] : null;

    return {
      totalDocuments: allDocs.length,
      documentsByType,
      lastIndexedAt: lastDoc?.indexedAt || null,
    };
  }

  /**
   * Update engagement metrics
   */
  static async updateEngagementMetrics(
    contentType: ContentType,
    contentId: string,
    engagement: number
  ): Promise<void> {
    await db
      .update(searchIndex)
      .set({
        engagement: engagement,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(searchIndex.contentType, contentType),
          eq(searchIndex.contentId, contentId)
        )
      );
  }

  /**
   * Update popularity metrics
   */
  static async updatePopularityMetrics(
    contentType: ContentType,
    contentId: string,
    popularity: number
  ): Promise<void> {
    await db
      .update(searchIndex)
      .set({
        popularity: popularity,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(searchIndex.contentType, contentType),
          eq(searchIndex.contentId, contentId)
        )
      );
  }
}
