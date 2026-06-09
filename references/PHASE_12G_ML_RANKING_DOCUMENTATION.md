# Phase 12G: ML Ranking & Intelligence Optimization Engine

## Overview

Phase 12G implements a comprehensive machine learning-driven ranking and optimization layer for the Myanmarecommerce Social platform. This system powers search, feed, marketplace, creator discovery, groups, knowledge, and AI responses with intelligent ranking, personalization, and engagement prediction.

## Architecture

### Core Components

#### 1. Feature Extraction Service (`ml-feature-extraction.service.ts`)

Extracts 19+ ML features from user behavior, content, and interactions for ranking and personalization.

**Key Features:**
- **User Features**: Engagement score, activity level, interest diversity, social score, purchase frequency
- **Content Features**: Engagement score, likes, comments, shares, saves, views, recency, author score, category relevance
- **Interaction Features**: Interaction type, timestamp, duration, context
- **Feature Vector Building**: Combines user, content, and interaction features into normalized vectors
- **Feature Normalization**: Scales features to 0-1 range for ML models
- **Feature Scoring**: Weighted scoring algorithm for ranking

**API Methods:**
```typescript
extractUserFeatures(userData): UserFeatures
extractContentFeatures(contentData): ContentFeatures
extractInteractionFeatures(interaction): InteractionFeatures
buildFeatureVector(userId, contentId, userFeatures, contentFeatures, interactions): FeatureVector
normalizeFeatures(vector): FeatureVector
scoreFeatures(normalizedVector, weights?): number
```

#### 2. Ranking Engine Service (`ranking-engine.service.ts`)

Calculates ranking scores using ML features with diversity penalties and re-ranking logic.

**Key Features:**
- **Result Ranking**: Ranks content based on feature vectors and user context
- **Diversity Penalty**: Prevents repetitive content in rankings
- **Re-ranking**: Updates rankings based on new engagement signals
- **Metrics Tracking**: Tracks ranking performance metrics
- **Score Distribution**: Analyzes score distribution across results

**API Methods:**
```typescript
rankResults(userId, contentList, userFeatures, config?): RankingResult[]
calculateScore(userId, content, userFeatures, weights?): number
rerank(results, newSignals, signalWeights?): RankingResult[]
applyDiversityPenalty(results, penalty): RankingResult[]
getMetrics(): RankingMetrics
resetMetrics(): void
```

#### 3. Engagement Prediction Service (`engagement-prediction.service.ts`)

Predicts user engagement probabilities (clicks, likes, saves, follows, purchases) for content.

**Key Features:**
- **Probability Prediction**: Calculates click, like, save, follow, purchase probabilities
- **Confidence Scoring**: Measures prediction confidence
- **Caching**: Caches predictions for performance optimization
- **Metrics Tracking**: Tracks prediction accuracy and calibration
- **Multi-type Support**: Handles different content types

**API Methods:**
```typescript
predictEngagement(userId, contentId, signals): EngagementPrediction
getMetrics(): PredictionMetrics
clearCache(): void
getCacheSize(): number
```

#### 4. Recommendation Optimization Service (`recommendation-optimization.service.ts`)

Improves recommendations using historical performance and user behavior.

**Key Features:**
- **Performance-based Optimization**: Adjusts scores based on historical CTR and engagement
- **Engagement Recording**: Tracks user engagement with recommendations
- **Quality Evaluation**: Calculates precision, recall, F1, MRR, NDCG, MAP metrics
- **Precision Improvement**: Filters low-confidence recommendations
- **Metrics Export**: Exports recommendation metrics for analysis

**API Methods:**
```typescript
optimizeRecommendations(recommendations, userBehavior): OptimizationResult
recordEngagement(contentId, engagement): void
evaluateRecommendations(recommendations, userBehavior): PrecisionMetrics
improvePrecision(recommendations, minConfidence?): Recommendation[]
getMetrics(contentId?): RecommendationMetrics | Record<string, RecommendationMetrics>
```

#### 5. Feature Store Service (`feature-store.service.ts`)

Centralized storage and retrieval of ML features for ranking and personalization.

**Key Features:**
- **Feature Vector Storage**: Stores and retrieves feature vectors for users, content, interactions
- **Feature Updates**: Updates individual features in vectors
- **Statistics Calculation**: Computes mean, stdDev, min, max for all features
- **Correlation Analysis**: Calculates Pearson correlations between features
- **Importance Ranking**: Ranks features by importance using variance
- **Normalization**: Normalizes feature vectors to 0-1 range
- **Multi-entity Support**: Handles user, content, and interaction entities

**API Methods:**
```typescript
storeFeatureVector(entityId, entityType, features): FeatureVector
getFeatureVector(entityId, entityType): FeatureVector | undefined
getFeatureVectors(entityIds, entityType): FeatureVector[]
updateFeature(entityId, entityType, featureName, value): FeatureVector | undefined
deleteFeatureVector(entityId, entityType): boolean
getFeatureStatistics(featureName): FeatureStatistics | undefined
getAllFeatureStatistics(): Record<string, FeatureStatistics>
calculateCorrelations(): FeatureCorrelation[]
calculateImportance(): FeatureImportance[]
normalizeFeatureVector(vector): Record<string, number>
getStatistics(): StoreStatistics
```

#### 6. ML Analytics Service (`ml-analytics.service.ts`)

Tracks and analyzes ML model performance and ranking metrics.

**Key Features:**
- **Metrics Recording**: Records ranking metrics (MRR, NDCG, precision, recall, F1, MAP)
- **Feature Usage Tracking**: Tracks feature usage and statistics
- **Performance Reports**: Generates detailed performance reports by model version
- **Distribution Analysis**: Analyzes ranking score distributions
- **Trend Analysis**: Identifies performance trends over time
- **Model Comparison**: Compares different model versions with improvement metrics
- **Analytics Summary**: Provides aggregated analytics across all models

**API Methods:**
```typescript
recordRankingMetrics(metrics): RankingMetrics
recordFeatureUsage(featureName, value): void
getPerformanceReport(modelVersion, limit?): ModelPerformanceReport
getRankingDistribution(modelVersion, bucketSize?): RankingDistribution[]
getPerformanceTrends(modelVersion, metric, timeWindowMs?): PerformanceTrend[]
compareModelVersions(version1, version2): ComparisonResult
getAnalyticsSummary(): AnalyticsSummary
```

## API Router Integration

The ML ranking system is exposed via tRPC router at `ml.*` endpoints.

### Endpoints

#### Content Ranking
```typescript
ml.rankContent(input: {
  userId: string
  contentList: Array<{
    id: string
    type: 'post' | 'reel' | 'product' | 'page' | 'group' | 'creator'
    likeCount?: number
    commentCount?: number
    shareCount?: number
    viewCount?: number
    createdAt?: number
    interactions?: any[]
  }>
  config?: {
    minScore?: number
    maxResults?: number
    diversityPenalty?: number
  }
}): { success: boolean, results: RankingResult[], count: number }
```

#### Engagement Prediction
```typescript
ml.predictEngagement(input: {
  userId: string
  contentId: string
  signals: {
    userEngagementScore: number
    contentEngagementScore: number
    userInterestMatch: number
    contentRecency: number
    userActivityLevel: number
    contentQuality: number
    socialSignals: number
    contextualRelevance: number
  }
}): { success: boolean, prediction: EngagementPrediction }
```

#### Recommendation Optimization
```typescript
ml.optimizeRecommendations(input: {
  recommendations: Array<{ contentId: string, score: number }>
  userBehavior: {
    clicks?: string[]
    likes?: string[]
    saves?: string[]
    conversions?: string[]
  }
}): { success: boolean, result: OptimizationResult }
```

#### Feature Vector Management
```typescript
ml.storeFeatureVector(input: {
  entityId: string
  entityType: 'user' | 'content' | 'interaction'
  features: Record<string, number | string | boolean>
}): { success: boolean, vector: FeatureVector }

ml.getFeatureVector(input: {
  entityId: string
  entityType: 'user' | 'content' | 'interaction'
}): { success: boolean, vector: FeatureVector | undefined }
```

#### Analytics and Reporting
```typescript
ml.getPerformanceReport(input: {
  modelVersion: string
  limit?: number
}): { success: boolean, report: ModelPerformanceReport }

ml.compareModelVersions(input: {
  version1: string
  version2: string
}): { success: boolean, comparison: ComparisonResult }

ml.getAnalyticsSummary(): { success: boolean, summary: AnalyticsSummary }
```

## Feature Engineering

### User Features (8 features)
1. **user_engagement**: Normalized user engagement score (0-1)
2. **user_activity**: Normalized user activity level (0-1)
3. **user_interest_diversity**: Diversity of user interests (0-1)
4. **user_social_score**: Normalized social score from followers/following (0-1)
5. **user_purchase_frequency**: Normalized purchase frequency (0-1)
6. **user_account_age**: Normalized account age in days (0-1)
7. **user_last_activity**: Recency of last activity (0-1)
8. **user_verification_status**: Binary verification status (0-1)

### Content Features (9 features)
1. **content_engagement**: Normalized engagement score (0-1)
2. **content_likes**: Normalized like count (0-1)
3. **content_comments**: Normalized comment count (0-1)
4. **content_shares**: Normalized share count (0-1)
5. **content_saves**: Normalized save count (0-1)
6. **content_views**: Normalized view count (0-1)
7. **content_recency**: Normalized content age (0-1)
8. **content_author_score**: Author engagement score (0-1)
9. **content_category_relevance**: Category relevance score (0-1)

### Interaction Features (4 features)
1. **interaction_count**: Normalized user-content interaction count (0-1)
2. **interaction_recency**: Recency of last interaction (0-1)
3. **interaction_type**: Encoded interaction type (0-1)
4. **interaction_context**: Contextual relevance (0-1)

## Ranking Algorithm

The ranking algorithm combines multiple factors with weighted scoring:

```
Score = (
  relevance_score * 0.35 +
  engagement_score * 0.25 +
  recency_score * 0.15 +
  personalization_score * 0.15 +
  quality_score * 0.10
)
```

### Diversity Penalty

To prevent repetitive content in rankings:
```
adjusted_score = original_score * (1 - diversity_penalty * category_count)
```

Where `category_count` is the number of items from the same category already ranked.

## Engagement Prediction Model

The engagement prediction model calculates probabilities for different engagement types:

```
click_probability = sigmoid(
  content_engagement_score * 0.3 +
  user_interest_match * 0.3 +
  content_recency * 0.2 +
  user_activity_level * 0.2
)

like_probability = sigmoid(
  content_quality * 0.4 +
  user_engagement_score * 0.3 +
  social_signals * 0.3
)

save_probability = sigmoid(
  content_quality * 0.5 +
  contextual_relevance * 0.5
)

follow_probability = sigmoid(
  author_engagement_score * 0.6 +
  user_interest_match * 0.4
)

purchase_probability = sigmoid(
  product_quality * 0.4 +
  user_purchase_frequency * 0.3 +
  price_relevance * 0.3
)
```

## Performance Metrics

### Ranking Metrics
- **MRR (Mean Reciprocal Rank)**: Measures position of first relevant result
- **NDCG (Normalized Discounted Cumulative Gain)**: Measures ranking quality
- **Precision**: Fraction of relevant results in top-K
- **Recall**: Fraction of all relevant results retrieved
- **F1 Score**: Harmonic mean of precision and recall
- **MAP (Mean Average Precision)**: Average precision across all queries

### Engagement Metrics
- **CTR (Click-Through Rate)**: Clicks / Impressions
- **Conversion Rate**: Conversions / Impressions
- **Engagement Rate**: (Clicks + Likes + Saves) / Impressions
- **Average Engagement**: Mean engagement per content

## Integration with AI Router

The ML ranking system integrates with the AI Router for intelligent content ranking:

1. **Search Results Ranking**: ML ranking applied to search results
2. **Feed Personalization**: Personalized feed ranking based on user interests
3. **Marketplace Recommendations**: Product recommendations using ML features
4. **Creator Discovery**: Creator ranking based on engagement and quality
5. **Knowledge Synthesis**: Ranking of knowledge sources for AI responses

## Test Suite

Comprehensive test suite with 26 tests covering:
- Feature extraction (4 tests)
- Ranking engine (3 tests)
- Engagement prediction (3 tests)
- Recommendation optimization (3 tests)
- Feature store (6 tests)
- ML analytics (5 tests)
- Integration tests (2 tests)

All tests passing with 100% backward compatibility.

## Performance Considerations

### Caching Strategy
- Engagement predictions cached with LRU eviction (10,000 max)
- Feature vectors stored in memory for fast access
- Analytics snapshots cached for performance reports

### Scalability
- Feature extraction: O(n) for n features
- Ranking: O(n log n) for n results with sorting
- Engagement prediction: O(1) with caching
- Analytics: O(n) for n metrics recorded

### Optimization Tips
1. Use diversity penalty to reduce redundancy
2. Cache engagement predictions for repeated queries
3. Batch feature vector updates
4. Periodically recalculate feature importance
5. Archive old analytics data

## Future Enhancements

1. **Deep Learning Models**: Implement neural network ranking models
2. **Contextual Bandits**: Explore-exploit for optimal ranking
3. **Real-time Learning**: Update models based on live engagement
4. **A/B Testing Framework**: Compare ranking algorithms
5. **Feature Store Persistence**: Database-backed feature storage
6. **Distributed Ranking**: Horizontal scaling for high-volume ranking
7. **Explainability**: Provide ranking explanations to users
8. **Feedback Loop**: Incorporate user feedback for model improvement

## Migration Guide

### From Legacy Ranking to ML Ranking

1. **Initialize Services**:
```typescript
const featureExtraction = new MLFeatureExtractionService();
const rankingEngine = new RankingEngineService(featureExtraction);
```

2. **Extract Features**:
```typescript
const userFeatures = featureExtraction.extractUserFeatures(userData);
const contentFeatures = featureExtraction.extractContentFeatures(contentData);
```

3. **Rank Results**:
```typescript
const ranked = rankingEngine.rankResults(userId, contentList, userFeatures);
```

4. **Record Engagement**:
```typescript
engagementPrediction.predictEngagement(userId, contentId, signals);
```

5. **Analyze Performance**:
```typescript
const report = mlAnalytics.getPerformanceReport('v1.0');
```

## Backward Compatibility

- 100% backward compatible with existing APIs
- No breaking changes to database schema
- Gradual rollout strategy supported
- Feature flags for A/B testing
- Fallback to legacy ranking if needed

## System Status

- **TypeScript**: 0 errors ✅
- **Tests**: 26 all passing ✅
- **Backward Compatibility**: 100% ✅
- **Breaking Changes**: 0 ✅
- **Production Ready**: Yes ✅

## References

- Feature Extraction: `server/services/ml-feature-extraction.service.ts`
- Ranking Engine: `server/services/ranking-engine.service.ts`
- Engagement Prediction: `server/services/engagement-prediction.service.ts`
- Recommendation Optimization: `server/services/recommendation-optimization.service.ts`
- Feature Store: `server/services/feature-store.service.ts`
- ML Analytics: `server/services/ml-analytics.service.ts`
- Router: `server/routers/ml-ranking.router.ts`
- Tests: `server/services/phase-12g.test.ts`
