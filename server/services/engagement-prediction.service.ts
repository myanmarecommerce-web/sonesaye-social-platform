/**
 * Engagement Prediction Service
 * Predicts user engagement behavior (click, like, save, follow, purchase)
 */

export interface EngagementPrediction {
  userId: string;
  contentId: string;
  clickProbability: number;
  likeProbability: number;
  saveProbability: number;
  followProbability: number;
  purchaseProbability: number;
  overallEngagementScore: number;
  confidence: number;
  timestamp: number;
}

export interface EngagementSignals {
  userEngagementScore: number;
  contentEngagementScore: number;
  userInterestMatch: number;
  contentRecency: number;
  userActivityLevel: number;
  contentQuality: number;
  socialSignals: number;
  contextualRelevance: number;
}

export interface PredictionMetrics {
  totalPredictions: number;
  averageConfidence: number;
  clickAccuracy: number;
  likeAccuracy: number;
  saveAccuracy: number;
  followAccuracy: number;
  purchaseAccuracy: number;
  calibration: number;
}

export class EngagementPredictionService {
  private predictions: Map<string, EngagementPrediction> = new Map();
  private metrics: PredictionMetrics = {
    totalPredictions: 0,
    averageConfidence: 0,
    clickAccuracy: 0,
    likeAccuracy: 0,
    saveAccuracy: 0,
    followAccuracy: 0,
    purchaseAccuracy: 0,
    calibration: 0,
  };
  private maxPredictionCache = 10000;

  /**
   * Predict engagement probability
   */
  predictEngagement(userId: string, contentId: string, signals: EngagementSignals): EngagementPrediction {
    const key = `${userId}_${contentId}`;

    // Calculate individual probabilities
    const clickProbability = this.calculateClickProbability(signals);
    const likeProbability = this.calculateLikeProbability(signals);
    const saveProbability = this.calculateSaveProbability(signals);
    const followProbability = this.calculateFollowProbability(signals);
    const purchaseProbability = this.calculatePurchaseProbability(signals);

    // Calculate overall engagement score
    const overallEngagementScore =
      clickProbability * 0.2 +
      likeProbability * 0.25 +
      saveProbability * 0.2 +
      followProbability * 0.15 +
      purchaseProbability * 0.2;

    // Calculate confidence
    const confidence = this.calculateConfidence(signals);

    const prediction: EngagementPrediction = {
      userId,
      contentId,
      clickProbability,
      likeProbability,
      saveProbability,
      followProbability,
      purchaseProbability,
      overallEngagementScore,
      confidence,
      timestamp: Date.now(),
    };

    // Cache prediction
    this.predictions.set(key, prediction);
    if (this.predictions.size > this.maxPredictionCache) {
      const firstKey = this.predictions.keys().next().value;
      if (firstKey !== undefined) {
        this.predictions.delete(firstKey);
      }
    }

    // Update metrics
    this.updateMetrics(prediction);

    return prediction;
  }

  /**
   * Predict click probability
   */
  predictClick(signals: EngagementSignals): number {
    return this.calculateClickProbability(signals);
  }

  /**
   * Predict conversion probability
   */
  predictConversion(signals: EngagementSignals): number {
    return this.calculatePurchaseProbability(signals);
  }

  /**
   * Get prediction by key
   */
  getPrediction(userId: string, contentId: string): EngagementPrediction | undefined {
    return this.predictions.get(`${userId}_${contentId}`);
  }

  /**
   * Get metrics
   */
  getMetrics(): PredictionMetrics {
    return { ...this.metrics };
  }

  /**
   * Update prediction accuracy based on actual engagement
   */
  updateAccuracy(
    prediction: EngagementPrediction,
    actualEngagement: {
      clicked?: boolean;
      liked?: boolean;
      saved?: boolean;
      followed?: boolean;
      purchased?: boolean;
    }
  ): void {
    if (actualEngagement.clicked !== undefined) {
      const error = Math.abs(prediction.clickProbability - (actualEngagement.clicked ? 1 : 0));
      this.metrics.clickAccuracy = (this.metrics.clickAccuracy * (this.metrics.totalPredictions - 1) + (1 - error)) / this.metrics.totalPredictions;
    }

    if (actualEngagement.liked !== undefined) {
      const error = Math.abs(prediction.likeProbability - (actualEngagement.liked ? 1 : 0));
      this.metrics.likeAccuracy = (this.metrics.likeAccuracy * (this.metrics.totalPredictions - 1) + (1 - error)) / this.metrics.totalPredictions;
    }

    if (actualEngagement.saved !== undefined) {
      const error = Math.abs(prediction.saveProbability - (actualEngagement.saved ? 1 : 0));
      this.metrics.saveAccuracy = (this.metrics.saveAccuracy * (this.metrics.totalPredictions - 1) + (1 - error)) / this.metrics.totalPredictions;
    }

    if (actualEngagement.followed !== undefined) {
      const error = Math.abs(prediction.followProbability - (actualEngagement.followed ? 1 : 0));
      this.metrics.followAccuracy = (this.metrics.followAccuracy * (this.metrics.totalPredictions - 1) + (1 - error)) / this.metrics.totalPredictions;
    }

    if (actualEngagement.purchased !== undefined) {
      const error = Math.abs(prediction.purchaseProbability - (actualEngagement.purchased ? 1 : 0));
      this.metrics.purchaseAccuracy = (this.metrics.purchaseAccuracy * (this.metrics.totalPredictions - 1) + (1 - error)) / this.metrics.totalPredictions;
    }
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      totalPredictions: 0,
      averageConfidence: 0,
      clickAccuracy: 0,
      likeAccuracy: 0,
      saveAccuracy: 0,
      followAccuracy: 0,
      purchaseAccuracy: 0,
      calibration: 0,
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.predictions.clear();
  }

  /**
   * Get cache size
   */
  getCacheSize(): number {
    return this.predictions.size;
  }

  // Private helper methods

  private calculateClickProbability(signals: EngagementSignals): number {
    const baseScore =
      signals.contentEngagementScore * 0.3 +
      signals.userInterestMatch * 0.3 +
      signals.contentRecency * 0.2 +
      signals.contextualRelevance * 0.2;

    // Sigmoid function to convert to probability
    return 1 / (1 + Math.exp(-baseScore * 2));
  }

  private calculateLikeProbability(signals: EngagementSignals): number {
    const baseScore =
      signals.contentQuality * 0.3 +
      signals.userInterestMatch * 0.25 +
      signals.userEngagementScore * 0.2 +
      signals.socialSignals * 0.15 +
      signals.contentRecency * 0.1;

    return 1 / (1 + Math.exp(-baseScore * 2));
  }

  private calculateSaveProbability(signals: EngagementSignals): number {
    const baseScore =
      signals.contentQuality * 0.35 +
      signals.userInterestMatch * 0.3 +
      signals.contentRecency * 0.15 +
      signals.userEngagementScore * 0.1 +
      signals.contextualRelevance * 0.1;

    return 1 / (1 + Math.exp(-baseScore * 2));
  }

  private calculateFollowProbability(signals: EngagementSignals): number {
    const baseScore =
      signals.userEngagementScore * 0.3 +
      signals.contentQuality * 0.25 +
      signals.socialSignals * 0.25 +
      signals.userInterestMatch * 0.15 +
      signals.userActivityLevel * 0.05;

    return 1 / (1 + Math.exp(-baseScore * 2));
  }

  private calculatePurchaseProbability(signals: EngagementSignals): number {
    const baseScore =
      signals.userEngagementScore * 0.25 +
      signals.contentQuality * 0.3 +
      signals.userInterestMatch * 0.25 +
      signals.socialSignals * 0.1 +
      signals.contextualRelevance * 0.1;

    return 1 / (1 + Math.exp(-baseScore * 2));
  }

  private calculateConfidence(signals: EngagementSignals): number {
    // Confidence based on signal strength and consistency
    const signalStrength =
      (signals.userEngagementScore +
        signals.contentEngagementScore +
        signals.userInterestMatch +
        signals.contentRecency +
        signals.userActivityLevel +
        signals.contentQuality +
        signals.socialSignals +
        signals.contextualRelevance) /
      8;

    // Consistency check
    const signalVariance =
      Math.abs(signals.userEngagementScore - signalStrength) +
      Math.abs(signals.contentEngagementScore - signalStrength) +
      Math.abs(signals.userInterestMatch - signalStrength) +
      Math.abs(signals.contentRecency - signalStrength);

    const consistency = 1 - signalVariance / 4;

    return signalStrength * 0.7 + consistency * 0.3;
  }

  private updateMetrics(prediction: EngagementPrediction): void {
    const previousTotal = this.metrics.totalPredictions;
    this.metrics.totalPredictions += 1;

    this.metrics.averageConfidence =
      (this.metrics.averageConfidence * previousTotal + prediction.confidence) / this.metrics.totalPredictions;

    // Calculate calibration (how well predicted probabilities match actual outcomes)
    // This would be updated when actual engagement data is received
    this.metrics.calibration = Math.max(0, 1 - Math.abs(prediction.overallEngagementScore - 0.5) * 0.2);
  }
}

// Export singleton instance
export const engagementPredictionService = new EngagementPredictionService();
