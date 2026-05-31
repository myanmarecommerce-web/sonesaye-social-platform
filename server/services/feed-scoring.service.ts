import { getDb } from '../db';
import {
  posts,
  engagements,
  feeds,
  trendingPosts,
  userPreferences,
  feedAnalytics,
} from '../../drizzle/schema-feed';
import { users } from '../../drizzle/schema';
import { eq, and, gt, lt, desc, sql } from 'drizzle-orm';
import crypto from 'crypto';

// ============================================================================
// CONSTANTS
// ============================================================================

export const FEED_CONSTANTS = {
  // Scoring weights
  LIKE_WEIGHT: 1,
  COMMENT_WEIGHT: 2,
  SHARE_WEIGHT: 3,
  SAVE_WEIGHT: 2.5,
  VIEW_WEIGHT: 0.1,
  
  // Time decay (hours)
  DECAY_HALF_LIFE: 24,
  
  // Trending thresholds
  TRENDING_THRESHOLD: 10,
  VIRAL_THRESHOLD: 50,
  
  // Feed cache
  FEED_CACHE_SIZE: 1000,
  FEED_CACHE_TTL: 3600, // 1 hour
  
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // Algorithm parameters
  FOLLOWING_WEIGHT: 0.6,
  FOR_YOU_WEIGHT: 0.3,
  TRENDING_WEIGHT: 0.1,
};

// ============================================================================
// TYPES
// ============================================================================

export interface FeedPost {
  id: string;
  userId: string;
  content: string | null;
  postType: string;
  likeCount: number | null;
  commentCount: number | null;
  shareCount: number | null;
  saveCount: number | null;
  viewCount: number | null;
  engagementScore: number | string | null;
  trendingScore: number | string | null;
  relevanceScore: number | string | null;
  createdAt: Date;
  publishedAt?: Date | null;
}

export interface FeedItem {
  postId: string;
  score: number;
  rank: number;
  reason: string;
}

export interface FeedResponse {
  items: FeedPost[];
  nextCursor?: string;
  hasMore: boolean;
}

// ============================================================================
// ENGAGEMENT SCORING
// ============================================================================

/**
 * Calculate engagement score for a post
 * Formula: (likes * LIKE_WEIGHT + comments * COMMENT_WEIGHT + shares * SHARE_WEIGHT + saves * SAVE_WEIGHT + views * VIEW_WEIGHT)
 */
export function calculateEngagementScore(post: FeedPost): number {
  const likeCount = Number(post.likeCount) || 0;
  const commentCount = Number(post.commentCount) || 0;
  const shareCount = Number(post.shareCount) || 0;
  const saveCount = Number(post.saveCount) || 0;
  const viewCount = Number(post.viewCount) || 0;

  const engagementScore =
    likeCount * FEED_CONSTANTS.LIKE_WEIGHT +
    commentCount * FEED_CONSTANTS.COMMENT_WEIGHT +
    shareCount * FEED_CONSTANTS.SHARE_WEIGHT +
    saveCount * FEED_CONSTANTS.SAVE_WEIGHT +
    viewCount * FEED_CONSTANTS.VIEW_WEIGHT;

  return engagementScore;
}

/**
 * Calculate time decay factor
 * Posts lose relevance over time using exponential decay
 * Formula: 2^(-t / half_life)
 */
export function calculateTimeDecay(createdAt: Date): number {
  const now = Date.now();
  const postAge = (now - createdAt.getTime()) / (1000 * 60 * 60); // hours
  const halfLife = FEED_CONSTANTS.DECAY_HALF_LIFE;
  
  return Math.pow(2, -postAge / halfLife);
}

/**
 * Calculate trending score
 * Combines engagement rate and velocity
 */
export function calculateTrendingScore(post: FeedPost): number {
  const engagementScore = calculateEngagementScore(post);
  const timeDecay = calculateTimeDecay(post.createdAt);
  
  // Velocity: engagement per hour
  const postAge = (Date.now() - post.createdAt.getTime()) / (1000 * 60 * 60);
  const velocity = postAge > 0 ? engagementScore / postAge : engagementScore;
  
  // Trending score: velocity * time decay
  const trendingScore = velocity * timeDecay;
  
  return trendingScore;
}

/**
 * Calculate relevance score based on user preferences
 */
export function calculateRelevanceScore(
  post: FeedPost,
  userPrefs: any,
  userFollowing: Set<string>,
): number {
  let relevanceScore = 0;

  // Following bonus
  if (userFollowing.has(post.userId)) {
    relevanceScore += 50;
  }

  // Post type preference
  if (userPrefs?.preferredPostTypes?.includes(post.postType)) {
    relevanceScore += 20;
  }

  // Content length bonus (more content = more relevant)
  const contentLength = post.content?.length || 0;
  relevanceScore += Math.min(contentLength / 100, 10);

  // Media bonus
  if (post.postType === 'video' || post.postType === 'image') {
    relevanceScore += 15;
  }

  // Engagement rate bonus
  const viewCount = Number(post.viewCount) || 1;
  const engagementRate = calculateEngagementScore(post) / Math.max(viewCount, 1);
  relevanceScore += Math.min(engagementRate * 10, 20);

  return relevanceScore;
}

// ============================================================================
// FEED RANKING
// ============================================================================

/**
 * Calculate final feed score combining all factors
 */
export function calculateFeedScore(
  post: FeedPost,
  userPrefs: any,
  userFollowing: Set<string>,
  feedType: 'following' | 'for_you' | 'trending',
): number {
  const engagementScore = calculateEngagementScore(post);
  const trendingScore = calculateTrendingScore(post);
  const relevanceScore = calculateRelevanceScore(post, userPrefs, userFollowing);
  const timeDecay = calculateTimeDecay(post.createdAt);

  let finalScore = 0;

  switch (feedType) {
    case 'following':
      // Prioritize following users' posts
      if (userFollowing.has(post.userId)) {
        finalScore = engagementScore * timeDecay * 1.5;
      } else {
        finalScore = engagementScore * timeDecay * 0.5;
      }
      break;

    case 'for_you':
      // Balance between engagement, trending, and relevance
      finalScore =
        engagementScore * 0.4 +
        trendingScore * 0.3 +
        relevanceScore * 0.3;
      break;

    case 'trending':
      // Prioritize trending posts
      finalScore = trendingScore * 2 + engagementScore * 0.5;
      break;
  }

  return finalScore;
}

// ============================================================================
// FEED GENERATION
// ============================================================================

/**
 * Generate following feed for user
 */
export async function generateFollowingFeed(
  userId: string,
  limit: number = FEED_CONSTANTS.DEFAULT_PAGE_SIZE,
  offset: number = 0,
): Promise<FeedResponse> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    // Get user's following list
    const userFollowing = await db
      .select({ followingId: sql`following_id` })
      .from(sql`user_follows`)
      .where(sql`user_id = ${userId}`);

    const followingIds = new Set(userFollowing.map((f: any) => f.followingId));
    followingIds.add(userId); // Include own posts

    // Get recent posts from following
    const followingIdArray = Array.from(followingIds);
    const recentPosts = followingIdArray.length > 0
      ? await db
          .select()
          .from(posts)
          .where(
            and(
              sql`user_id = ANY(${followingIdArray})`,
              eq(posts.isPublished, true),
              eq(posts.isDeleted, false),
            ),
          )
          .orderBy(desc(posts.createdAt))
          .limit(limit + offset)
          .offset(offset)
      : []

    // Get user preferences
    const userPrefs = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .then((rows) => rows[0]);

    // Score and rank posts
    const scoredPosts = recentPosts
      .map((post: any) => {
        const feedPost: FeedPost = {
          ...post,
          engagementScore: Number(post.engagementScore) || 0,
          trendingScore: Number(post.trendingScore) || 0,
          relevanceScore: Number(post.relevanceScore) || 0,
        };
        return {
          ...post,
          score: calculateFeedScore(
            feedPost,
            userPrefs,
            followingIds,
            'following',
          ),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return {
      items: scoredPosts as FeedPost[],
      hasMore: recentPosts.length > limit,
    };
  } catch (error) {
    console.error('Error generating following feed:', error);
    throw error;
  }
}

/**
 * Generate For You feed using collaborative filtering
 */
export async function generateForYouFeed(
  userId: string,
  limit: number = FEED_CONSTANTS.DEFAULT_PAGE_SIZE,
  offset: number = 0,
): Promise<FeedResponse> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    // Get user's engagement history
    const userEngagements = await db
      .select({ postId: engagements.postId })
      .from(engagements)
      .where(eq(engagements.userId, userId))
      .limit(100);

    const engagedPostIds = new Set(userEngagements.map((e: any) => e.postId));

    // Get user preferences
    const userPrefs = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .then((rows) => rows[0]);

    // Get user's following
    const userFollowing = await db
      .select({ followingId: sql`following_id` })
      .from(sql`user_follows`)
      .where(sql`user_id = ${userId}`);

    const followingIds = new Set(userFollowing.map((f: any) => f.followingId));

    // Get posts user hasn't seen yet
    const engagedPostIdArray = Array.from(engagedPostIds);
    const candidatePosts = engagedPostIdArray.length > 0
      ? await db
          .select()
          .from(posts)
          .where(
            and(
              sql`id NOT IN (${engagedPostIdArray})`,
              eq(posts.isPublished, true),
              eq(posts.isDeleted, false),
            ),
          )
          .orderBy(desc(posts.engagementScore))
          .limit(limit * 5)
      : await db
          .select()
          .from(posts)
          .where(
            and(
              eq(posts.isPublished, true),
              eq(posts.isDeleted, false),
            ),
          )
          .orderBy(desc(posts.engagementScore))
          .limit(limit * 5);

    // Score and rank posts
    const scoredPosts = candidatePosts
      .map((post: any) => {
        const feedPost: FeedPost = {
          ...post,
          engagementScore: Number(post.engagementScore) || 0,
          trendingScore: Number(post.trendingScore) || 0,
          relevanceScore: Number(post.relevanceScore) || 0,
        };
        return {
          ...post,
          score: calculateFeedScore(
            feedPost,
            userPrefs,
            followingIds,
            'for_you',
          ),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(offset, offset + limit);

    return {
      items: scoredPosts as FeedPost[],
      hasMore: candidatePosts.length > offset + limit,
    };
  } catch (error) {
    console.error('Error generating For You feed:', error);
    throw error;
  }
}

/**
 * Generate trending feed
 */
export async function generateTrendingFeed(
  limit: number = FEED_CONSTANTS.DEFAULT_PAGE_SIZE,
  offset: number = 0,
  timeframe: 'hour' | 'day' | 'week' = 'day',
): Promise<FeedResponse> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    // Calculate time threshold
    const now = new Date();
    let timeThreshold = new Date();

    switch (timeframe) {
      case 'hour':
        timeThreshold.setHours(now.getHours() - 1);
        break;
      case 'day':
        timeThreshold.setDate(now.getDate() - 1);
        break;
      case 'week':
        timeThreshold.setDate(now.getDate() - 7);
        break;
    }

    // Get trending posts
    const trendingPostIds = await db
      .select({ postId: trendingPosts.postId })
      .from(trendingPosts)
      .where(sql`${trendingPosts.trendingScore}::numeric > ${FEED_CONSTANTS.TRENDING_THRESHOLD}`)
      .orderBy(desc(trendingPosts.trendingScore))
      .limit(limit + offset);

    // Get full post details
    const postIds = trendingPostIds.map((t: any) => t.postId);
    const trendingPostsList = postIds.length > 0 
      ? await db
          .select()
          .from(posts)
          .where(sql`id IN (${postIds})`)
          .orderBy(desc(posts.trendingScore))
      : [];

    return {
      items: trendingPostsList.slice(offset, offset + limit) as FeedPost[],
      hasMore: trendingPostIds.length > offset + limit,
    };
  } catch (error) {
    console.error('Error generating trending feed:', error);
    throw error;
  }
}

// ============================================================================
// FEED CACHING
// ============================================================================

/**
 * Save feed items to database for caching
 */
export async function cacheFeedItems(
  userId: string,
  feedItems: FeedItem[],
  feedType: 'following' | 'for_you' | 'trending',
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    // Clear existing cache
    await db
      .delete(feeds)
      .where(
        and(
          eq(feeds.userId, userId),
          eq(feeds.feedType, feedType),
        ),
      );

    // Insert new feed items
    const feedValues = feedItems.map((item, index) => ({
      id: crypto.randomUUID(),
      userId,
      postId: item.postId,
      feedType: feedType as any,
      rank: index + 1,
      score: item.score.toString(),
      reason: item.reason,
      isViewed: false,
      addedAt: new Date(),
      expiresAt: new Date(Date.now() + FEED_CONSTANTS.FEED_CACHE_TTL * 1000),
    }));

    await db.insert(feeds).values(feedValues);
  } catch (error) {
    console.error('Error caching feed items:', error);
    throw error;
  }
}

/**
 * Get cached feed items
 */
export async function getCachedFeedItems(
  userId: string,
  feedType: 'following' | 'for_you' | 'trending',
  limit: number = FEED_CONSTANTS.DEFAULT_PAGE_SIZE,
  offset: number = 0,
): Promise<FeedPost[] | null> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    const cachedItems = await db
      .select()
      .from(feeds)
      .where(
        and(
          eq(feeds.userId, userId),
          eq(feeds.feedType, feedType),
          gt(feeds.expiresAt, new Date()),
        ),
      )
      .orderBy(sql`rank ASC`)
      .limit(limit)
      .offset(offset);

    if (cachedItems.length === 0) return null;

    // Get full post details
    const postIds = cachedItems.map((item: any) => item.postId);
    const postsList = await db
      .select()
      .from(posts)
      .where(sql`id IN (${postIds})`);

    return postsList as FeedPost[];
  } catch (error) {
    console.error('Error getting cached feed items:', error);
    return null;
  }
}

// ============================================================================
// TRENDING CALCULATION
// ============================================================================

/**
 * Calculate and update trending posts
 * Should be run periodically (e.g., every 15 minutes)
 */
export async function updateTrendingPosts(): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    // Get posts from last 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const recentPosts = await db
      .select()
      .from(posts)
      .where(
        and(
          gt(posts.createdAt, oneDayAgo),
          eq(posts.isPublished, true),
          eq(posts.isDeleted, false),
        ),
      );

    // Calculate trending scores
    const trendingScores = recentPosts
      .map((post: any) => {
        const feedPost: FeedPost = {
          ...post,
          engagementScore: Number(post.engagementScore) || 0,
          trendingScore: Number(post.trendingScore) || 0,
          relevanceScore: Number(post.relevanceScore) || 0,
        };
        return {
          postId: post.id,
          trendingScore: calculateTrendingScore(feedPost),
        };
      })
      .filter((item) => item.trendingScore > FEED_CONSTANTS.TRENDING_THRESHOLD)
      .sort((a, b) => b.trendingScore - a.trendingScore);

    // Update or insert trending posts
    for (const item of trendingScores) {
      const existingTrending = await db
        .select()
        .from(trendingPosts)
        .where(eq(trendingPosts.postId, item.postId))
        .then((rows) => rows[0]);

      if (existingTrending) {
        await db
          .update(trendingPosts)
          .set({
            trendingScore: item.trendingScore.toString(),
            calculatedAt: new Date(),
          })
          .where(eq(trendingPosts.postId, item.postId));
      } else {
        await db.insert(trendingPosts).values({
          id: crypto.randomUUID(),
          postId: item.postId,
          trendingScore: item.trendingScore.toString(),
          trendingStartedAt: new Date(),
          calculatedAt: new Date(),
        } as any);
      }
    }

    console.log(`✅ Updated ${trendingScores.length} trending posts`);
  } catch (error) {
    console.error('Error updating trending posts:', error);
    throw error;
  }
}

// ============================================================================
// ENGAGEMENT TRACKING
// ============================================================================

/**
 * Track post view
 */
export async function trackPostView(
  userId: string,
  postId: string,
  timeSpent: number = 0,
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    // Update post view count
    await db
      .update(posts)
      .set({
        viewCount: sql`view_count + 1`,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId));

    // Record engagement
    await db.insert(engagements).values({
      id: crypto.randomUUID(),
      userId,
      postId,
      engagementType: 'view' as any,
      createdAt: new Date(),
    } as any);

    // Update analytics
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingAnalytics = await db
      .select()
      .from(feedAnalytics)
      .where(
        and(
          eq(feedAnalytics.userId, userId),
          eq(feedAnalytics.postId, postId),
          sql`DATE(date) = ${today}`,
        ),
      )
      .then((rows) => rows[0]);

    if (existingAnalytics) {
      await db
        .update(feedAnalytics)
        .set({
          impressions: sql`impressions + 1`,
          timeSpent: sql`time_spent + ${timeSpent}`,
        })
        .where(eq(feedAnalytics.id, existingAnalytics.id));
    } else {
      await db.insert(feedAnalytics).values({
        id: crypto.randomUUID(),
        userId,
        postId,
        impressions: 1,
        timeSpent,
        date: new Date(),
        createdAt: new Date(),
      } as any);
    }
  } catch (error) {
    console.error('Error tracking post view:', error);
    throw error;
  }
}

/**
 * Recalculate engagement scores for all posts
 */
export async function recalculateEngagementScores(): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database connection failed');

  try {
    const allPosts = await db.select().from(posts);

    for (const post of allPosts) {
      const engagementScore = calculateEngagementScore(post as FeedPost);
      const trendingScore = calculateTrendingScore(post as FeedPost);

      await db
        .update(posts)
        .set({
          engagementScore: engagementScore.toString(),
          trendingScore: trendingScore.toString(),
          updatedAt: new Date(),
        })
        .where(eq(posts.id, post.id));
    }

    console.log(`✅ Recalculated scores for ${allPosts.length} posts`);
  } catch (error) {
    console.error('Error recalculating engagement scores:', error);
    throw error;
  }
}
