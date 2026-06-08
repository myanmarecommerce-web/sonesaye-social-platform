/**
 * Cultural Recommendation Engine
 *
 * Provides recommendations for:
 * - Similar Artists
 * - Similar Artworks
 * - Similar Photography
 * - Similar Music
 * - Similar Writing
 * - Related Content
 */

export interface ContentItem {
  id: string;
  type: "artwork" | "photography" | "music" | "writing" | "artist" | "page" | "group";
  title: string;
  category: string;
  style?: string;
  genre?: string;
  tags: string[];
  creatorId?: string;
  engagement: number;
  quality: number;
  createdAt: number;
}

export interface Recommendation {
  id: string;
  title: string;
  type: string;
  similarity: number;
  reason: string;
  engagement: number;
  quality: number;
}

/**
 * Cultural Recommendation Engine
 */
export class CulturalRecommendationEngine {
  private contentIndex: Map<string, ContentItem> = new Map();
  private creatorIndex: Map<string, ContentItem[]> = new Map();

  /**
   * Index content item
   */
  indexContent(item: ContentItem): void {
    this.contentIndex.set(item.id, item);

    if (item.creatorId) {
      if (!this.creatorIndex.has(item.creatorId)) {
        this.creatorIndex.set(item.creatorId, []);
      }
      this.creatorIndex.get(item.creatorId)!.push(item);
    }
  }

  /**
   * Get recommendations for content
   */
  getContentRecommendations(contentId: string, limit: number = 10): Recommendation[] {
    const content = this.contentIndex.get(contentId);
    if (!content) return [];

    const similarities: Array<{ id: string; similarity: number; reason: string }> = [];

    for (const [otherId, otherContent] of this.contentIndex) {
      if (otherId === contentId) continue;

      const similarity = this.calculateContentSimilarity(content, otherContent);
      if (similarity > 0.3) {
        const reason = this.generateSimilarityReason(content, otherContent, similarity);
        similarities.push({ id: otherId, similarity, reason });
      }
    }

    // Sort by similarity
    similarities.sort((a, b) => b.similarity - a.similarity);

    // Get top recommendations
    return similarities.slice(0, limit).map((s) => {
      const item = this.contentIndex.get(s.id)!;
      return {
        id: item.id,
        title: item.title,
        type: item.type,
        similarity: Math.round(s.similarity * 100),
        reason: s.reason,
        engagement: item.engagement,
        quality: item.quality,
      };
    });
  }

  /**
   * Get similar artists
   */
  getSimilarArtists(artistId: string, limit: number = 5): Recommendation[] {
    const artistWorks = this.creatorIndex.get(artistId) || [];
    if (artistWorks.length === 0) return [];

    // Calculate average metrics for artist
    const avgEngagement = artistWorks.reduce((sum, w) => sum + w.engagement, 0) / artistWorks.length;
    const avgQuality = artistWorks.reduce((sum, w) => sum + w.quality, 0) / artistWorks.length;
    const tags = new Set<string>();
    artistWorks.forEach((w) => w.tags.forEach((t) => tags.add(t)));

    const similarities: Array<{ creatorId: string; similarity: number }> = [];

    for (const [otherId, otherWorks] of this.creatorIndex) {
      if (otherId === artistId) continue;

      const otherEngagement = otherWorks.reduce((sum, w) => sum + w.engagement, 0) / otherWorks.length;
      const otherQuality = otherWorks.reduce((sum, w) => sum + w.quality, 0) / otherWorks.length;
      const otherTags = new Set<string>();
      otherWorks.forEach((w) => w.tags.forEach((t) => otherTags.add(t)));

      // Calculate similarity
      const engagementSimilarity = 1 - Math.abs(avgEngagement - otherEngagement) / Math.max(avgEngagement, otherEngagement, 1);
      const qualitySimilarity = 1 - Math.abs(avgQuality - otherQuality) / 100;
      const tagSimilarity = this.calculateTagSimilarity(tags, otherTags);

      const similarity = engagementSimilarity * 0.3 + qualitySimilarity * 0.3 + tagSimilarity * 0.4;

      similarities.push({ creatorId: otherId, similarity });
    }

    // Sort by similarity
    similarities.sort((a, b) => b.similarity - a.similarity);

    // Get top similar artists
    return similarities.slice(0, limit).map((s) => {
      const firstWork = this.creatorIndex.get(s.creatorId)?.[0];
      return {
        id: s.creatorId,
        title: `Artist ${s.creatorId}`,
        type: "artist",
        similarity: Math.round(s.similarity * 100),
        reason: "Similar style and engagement patterns",
        engagement: 0,
        quality: 0,
      };
    });
  }

  /**
   * Get trending content
   */
  getTrendingContent(limit: number = 10): Recommendation[] {
    const trending: ContentItem[] = [];

    for (const content of this.contentIndex.values()) {
      trending.push(content);
    }

    // Sort by engagement and quality
    trending.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return trending.slice(0, limit).map((item) => ({
      id: item.id,
      title: item.title,
      type: item.type,
      similarity: 100,
      reason: "Trending in your area of interest",
      engagement: item.engagement,
      quality: item.quality,
    }));
  }

  /**
   * Get recommendations by category
   */
  getRecommendationsByCategory(category: string, limit: number = 10): Recommendation[] {
    const categoryContent: ContentItem[] = [];

    for (const content of this.contentIndex.values()) {
      if (content.category === category) {
        categoryContent.push(content);
      }
    }

    // Sort by engagement and quality
    categoryContent.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return categoryContent.slice(0, limit).map((item) => ({
      id: item.id,
      title: item.title,
      type: item.type,
      similarity: 100,
      reason: `Popular ${category} content`,
      engagement: item.engagement,
      quality: item.quality,
    }));
  }

  /**
   * Get recommendations by tag
   */
  getRecommendationsByTag(tag: string, limit: number = 10): Recommendation[] {
    const tagContent: ContentItem[] = [];

    for (const content of this.contentIndex.values()) {
      if (content.tags.includes(tag)) {
        tagContent.push(content);
      }
    }

    // Sort by engagement and quality
    tagContent.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return tagContent.slice(0, limit).map((item) => ({
      id: item.id,
      title: item.title,
      type: item.type,
      similarity: 100,
      reason: `Related to ${tag}`,
      engagement: item.engagement,
      quality: item.quality,
    }));
  }

  /**
   * Get personalized recommendations
   */
  getPersonalizedRecommendations(
    userTags: string[],
    userCategories: string[],
    limit: number = 10
  ): Recommendation[] {
    const scores: Array<{ id: string; score: number }> = [];

    for (const content of this.contentIndex.values()) {
      let score = 0;

      // Tag match
      const tagMatches = content.tags.filter((t) => userTags.includes(t)).length;
      score += tagMatches * 0.3;

      // Category match
      if (userCategories.includes(content.category)) {
        score += 0.5;
      }

      // Quality and engagement
      score += content.quality * 0.1;
      score += content.engagement * 0.1;

      if (score > 0) {
        scores.push({ id: content.id, score });
      }
    }

    // Sort by score
    scores.sort((a, b) => b.score - a.score);

    // Get top recommendations
    return scores.slice(0, limit).map((s) => {
      const item = this.contentIndex.get(s.id)!;
      return {
        id: item.id,
        title: item.title,
        type: item.type,
        similarity: Math.round(s.score * 10),
        reason: "Personalized recommendation",
        engagement: item.engagement,
        quality: item.quality,
      };
    });
  }

  /**
   * Calculate content similarity
   */
  private calculateContentSimilarity(content1: ContentItem, content2: ContentItem): number {
    // Type match
    const typeMatch = content1.type === content2.type ? 0.2 : 0;

    // Category match
    const categoryMatch = content1.category === content2.category ? 0.2 : 0;

    // Style match
    const styleMatch = content1.style && content2.style && content1.style === content2.style ? 0.15 : 0;

    // Genre match
    const genreMatch = content1.genre && content2.genre && content1.genre === content2.genre ? 0.15 : 0;

    // Tag similarity
    const tagSimilarity = this.calculateTagSimilarity(new Set(content1.tags), new Set(content2.tags)) * 0.2;

    // Recency bonus (newer content gets slight boost)
    const recencyBonus = Math.abs(content1.createdAt - content2.createdAt) < 7 * 24 * 60 * 60 * 1000 ? 0.1 : 0;

    return typeMatch + categoryMatch + styleMatch + genreMatch + tagSimilarity + recencyBonus;
  }

  /**
   * Calculate tag similarity
   */
  private calculateTagSimilarity(tags1: Set<string>, tags2: Set<string>): number {
    if (tags1.size === 0 || tags2.size === 0) return 0;

    const intersection = new Set([...tags1].filter((t) => tags2.has(t)));
    const union = new Set([...tags1, ...tags2]);

    return intersection.size / union.size;
  }

  /**
   * Generate similarity reason
   */
  private generateSimilarityReason(content1: ContentItem, content2: ContentItem, similarity: number): string {
    const reasons: string[] = [];

    if (content1.category === content2.category) {
      reasons.push(`Similar ${content1.category}`);
    }

    if (content1.type === content2.type) {
      reasons.push(`Same content type`);
    }

    if (content1.style && content2.style && content1.style === content2.style) {
      reasons.push(`${content1.style} style`);
    }

    if (content1.genre && content2.genre && content1.genre === content2.genre) {
      reasons.push(`${content1.genre} genre`);
    }

    const commonTags = content1.tags.filter((t) => content2.tags.includes(t));
    if (commonTags.length > 0) {
      reasons.push(`Shared interests: ${commonTags.slice(0, 2).join(", ")}`);
    }

    return reasons.length > 0 ? reasons.join(" • ") : "Similar content";
  }

  /**
   * Get content statistics
   */
  getContentStats(): {
    totalContent: number;
    byType: Record<string, number>;
    byCategory: Record<string, number>;
    averageEngagement: number;
    averageQuality: number;
  } {
    const stats = {
      totalContent: this.contentIndex.size,
      byType: {} as Record<string, number>,
      byCategory: {} as Record<string, number>,
      averageEngagement: 0,
      averageQuality: 0,
    };

    let totalEngagement = 0;
    let totalQuality = 0;

    for (const content of this.contentIndex.values()) {
      // Count by type
      stats.byType[content.type] = (stats.byType[content.type] || 0) + 1;

      // Count by category
      stats.byCategory[content.category] = (stats.byCategory[content.category] || 0) + 1;

      // Accumulate metrics
      totalEngagement += content.engagement;
      totalQuality += content.quality;
    }

    if (stats.totalContent > 0) {
      stats.averageEngagement = Math.round(totalEngagement / stats.totalContent);
      stats.averageQuality = Math.round(totalQuality / stats.totalContent);
    }

    return stats;
  }

  /**
   * Clear index
   */
  clearIndex(): void {
    this.contentIndex.clear();
    this.creatorIndex.clear();
  }

  /**
   * Export index
   */
  exportIndex(): Map<string, ContentItem> {
    return new Map(this.contentIndex);
  }
}

// Export factory function
export function createCulturalRecommendationEngine(): CulturalRecommendationEngine {
  return new CulturalRecommendationEngine();
}
