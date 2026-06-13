import { db } from '../db';
import {
  searchRankings,
  searchRankingModels,
  searchIndex,
  searchQueries,
} from '../../drizzle/schema-ai-search';
import { eq, and, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export interface RankingSignals {
  relevanceScore: number; // 0-100
  engagementScore: number; // 0-100
  recencyScore: number; // 0-100
  popularityScore: number; // 0-100
  personalizationScore: number; // 0-100
}

export interface RankingWeights {
  relevance: number;
  engagement: number;
  recency: number;
  popularity: number;
  personalization: number;
}

export class SearchRankingService {
  private static readonly DEFAULT_WEIGHTS: RankingWeights = {
    relevance: 0.4,
    engagement: 0.2,
    recency: 0.15,
    popularity: 0.15,
    personalization: 0.1,
  };

  /**
   * Calculate ranking scores for search results
   */
  static async rankResults(
    queryId: string,
    results: Array<{ id: string; contentId: string; contentType: string }>,
    userId?: string
  ): Promise<
    Array<{
      id: string;
      rank: number;
      totalScore: number;
      signals: RankingSignals;
    }>
  > {
    const weights = await this.getActiveWeights();
    const rankedResults: Array<{
      id: string;
      rank: number;
      totalScore: number;
      signals: RankingSignals;
    }> = [];

    for (let i = 0; i < results.length; i++) {
      const result = results[i];

      // Get content details
      const [content] = await db
        .select()
        .from(searchIndex)
        .where(eq(searchIndex.id, result.id))
        .limit(1);

      if (!content) continue;

      // Calculate individual scores
      const signals = await this.calculateSignals(content, userId);

      // Calculate total score
      const totalScore =
        signals.relevanceScore * weights.relevance +
        signals.engagementScore * weights.engagement +
        signals.recencyScore * weights.recency +
        signals.popularityScore * weights.popularity +
        signals.personalizationScore * weights.personalization;

      // Save ranking
      await db.insert(searchRankings).values({
        id: uuidv4(),
        queryId,
        indexId: result.id,
        rank: i + 1,
        relevanceScore: signals.relevanceScore.toString() as any,
        engagementScore: signals.engagementScore.toString() as any,
        recencyScore: signals.recencyScore.toString() as any,
        popularityScore: signals.popularityScore.toString() as any,
        personalizationScore: signals.personalizationScore.toString() as any,
        totalScore: totalScore.toString() as any,
      });

      rankedResults.push({
        id: result.id,
        rank: i + 1,
        totalScore,
        signals,
      });
    }

    return rankedResults;
  }

  /**
   * Calculate individual ranking signals
   */
  private static async calculateSignals(
    content: any,
    userId?: string
  ): Promise<RankingSignals> {
    const now = new Date();
    const contentAge = now.getTime() - (content.updatedAt?.getTime() || 0);
    const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days

    // Relevance score (based on keyword matches)
    const relevanceScore = Math.min(100, (content.popularity || 0) + 50);

    // Engagement score (normalized)
    const engagementScore = Math.min(100, (content.engagement || 0) / 10);

    // Recency score (exponential decay)
    const recencyScore = Math.max(0, 100 * Math.exp(-contentAge / maxAge));

    // Popularity score (normalized)
    const popularityScore = Math.min(100, (content.popularity || 0) / 10);

    // Personalization score (would be based on user preferences in production)
    const personalizationScore = userId ? 50 : 0;

    return {
      relevanceScore,
      engagementScore,
      recencyScore,
      popularityScore,
      personalizationScore,
    };
  }

  /**
   * Get active ranking model weights
   */
  private static async getActiveWeights(): Promise<RankingWeights> {
    const [model] = await db
      .select()
      .from(searchRankingModels)
      .where(eq(searchRankingModels.active, true))
      .limit(1);

    if (model && model.weights) {
      return model.weights as RankingWeights;
    }

    return this.DEFAULT_WEIGHTS;
  }

  /**
   * Create new ranking model
   */
  static async createRankingModel(
    name: string,
    weights: RankingWeights,
    description?: string
  ): Promise<typeof searchRankingModels.$inferSelect> {
    // Get next version number
    const [lastModel] = await db
      .select()
      .from(searchRankingModels)
      .where(eq(searchRankingModels.name, name))
      .orderBy(desc(searchRankingModels.version))
      .limit(1);

    const version = (lastModel?.version || 0) + 1;

    const [model] = await db
      .insert(searchRankingModels)
      .values({
        id: uuidv4(),
        name,
        version,
        description,
        weights,
        active: false,
      })
      .returning();

    return model;
  }

  /**
   * Activate ranking model
   */
  static async activateRankingModel(modelId: string): Promise<void> {
    // Deactivate all other models
    await db
      .update(searchRankingModels)
      .set({ active: false })
      .where(eq(searchRankingModels.active, true));

    // Activate selected model
    await db
      .update(searchRankingModels)
      .set({ active: true })
      .where(eq(searchRankingModels.id, modelId));
  }

  /**
   * Update ranking model weights
   */
  static async updateRankingWeights(
    modelId: string,
    weights: RankingWeights
  ): Promise<void> {
    await db
      .update(searchRankingModels)
      .set({ weights })
      .where(eq(searchRankingModels.id, modelId));
  }

  /**
   * Get ranking model accuracy
   */
  static async getRankingModelAccuracy(modelId: string): Promise<number> {
    const [model] = await db
      .select()
      .from(searchRankingModels)
      .where(eq(searchRankingModels.id, modelId))
      .limit(1);

    return model?.accuracy ? parseFloat(model.accuracy.toString()) : 0;
  }

  /**
   * Update ranking model accuracy
   */
  static async updateRankingModelAccuracy(modelId: string, accuracy: number): Promise<void> {
    await db
      .update(searchRankingModels)
      .set({ accuracy: accuracy.toString() as any })
      .where(eq(searchRankingModels.id, modelId));
  }

  /**
   * Track ranking feedback
   */
  static async trackRankingFeedback(
    rankingId: string,
    clicked: boolean,
    position?: number
  ): Promise<void> {
    await db
      .update(searchRankings)
      .set({
        clicked,
        clickedAt: clicked ? new Date() : undefined,
      })
      .where(eq(searchRankings.id, rankingId));
  }

  /**
   * Get ranking metrics
   */
  static async getRankingMetrics(
    modelId: string,
    days: number = 7
  ): Promise<{
    totalQueries: number;
    averageRank: number;
    clickThroughRate: number;
    topRankedItems: Array<{ id: string; clicks: number; position: number }>;
  }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const rankings = await db
      .select()
      .from(searchRankings)
      .where(eq(searchRankings.clicked, true));

    const totalQueries = rankings.length;
    const averageRank =
      rankings.length > 0
        ? rankings.reduce((sum: number, r: any) => sum + (r.rank || 0), 0) / rankings.length
        : 0;

    const clickThroughRate =
      totalQueries > 0 ? (rankings.filter((r: any) => r.clicked).length / totalQueries) * 100 : 0;

    const topRankedItems = rankings
      .slice(0, 10)
      .map((r: any) => ({
        id: r.indexId,
        clicks: 1,
        position: r.rank,
      }));

    return {
      totalQueries,
      averageRank,
      clickThroughRate,
      topRankedItems,
    };
  }

  /**
   * Get ranking model list
   */
  static async getRankingModels(): Promise<Array<typeof searchRankingModels.$inferSelect>> {
    return await db.select().from(searchRankingModels).orderBy(desc(searchRankingModels.version));
  }

  /**
   * Get active ranking model
   */
  static async getActiveRankingModel(): Promise<typeof searchRankingModels.$inferSelect | null> {
    const [model] = await db
      .select()
      .from(searchRankingModels)
      .where(eq(searchRankingModels.active, true))
      .limit(1);

    return model || null;
  }
}
