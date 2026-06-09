/**
 * Feature Store Service
 * Centralized storage and retrieval of ML features for ranking and personalization
 */

export interface Feature {
  name: string;
  value: number;
  type: "numeric" | "categorical" | "boolean";
  timestamp: number;
  source: string;
}

export interface FeatureVector {
  entityId: string;
  entityType: "user" | "content" | "interaction";
  features: Record<string, Feature>;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface FeatureStatistics {
  name: string;
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  count: number;
  lastUpdated: number;
}

export interface FeatureCorrelation {
  feature1: string;
  feature2: string;
  correlation: number;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
  rank: number;
}

export class FeatureStoreService {
  private featureVectors: Map<string, FeatureVector> = new Map();
  private featureStatistics: Map<string, FeatureStatistics> = new Map();
  private featureCorrelations: FeatureCorrelation[] = [];
  private featureImportance: Map<string, FeatureImportance> = new Map();
  private vectorVersion: number = 0;

  /**
   * Store feature vector
   */
  storeFeatureVector(
    entityId: string,
    entityType: "user" | "content" | "interaction",
    features: Record<string, number | string | boolean>
  ): FeatureVector {
    const featureRecord: Record<string, Feature> = {};

    for (const [name, value] of Object.entries(features)) {
      let type: "numeric" | "categorical" | "boolean" = "numeric";
      let numValue = 0;

      if (typeof value === "boolean") {
        type = "boolean";
        numValue = value ? 1 : 0;
      } else if (typeof value === "string") {
        type = "categorical";
        numValue = this.hashString(value);
      } else {
        numValue = value;
      }

      featureRecord[name] = {
        name,
        value: numValue,
        type,
        timestamp: Date.now(),
        source: entityType,
      };

      // Update statistics
      this.updateStatistics(name, numValue);
    }

    const key = `${entityType}:${entityId}`;
    const vector: FeatureVector = {
      entityId,
      entityType,
      features: featureRecord,
      version: ++this.vectorVersion,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.featureVectors.set(key, vector);
    return vector;
  }

  /**
   * Get feature vector
   */
  getFeatureVector(entityId: string, entityType: "user" | "content" | "interaction"): FeatureVector | undefined {
    const key = `${entityType}:${entityId}`;
    return this.featureVectors.get(key);
  }

  /**
   * Get multiple feature vectors
   */
  getFeatureVectors(
    entityIds: string[],
    entityType: "user" | "content" | "interaction"
  ): FeatureVector[] {
    return entityIds
      .map((id) => this.getFeatureVector(id, entityType))
      .filter((v): v is FeatureVector => v !== undefined);
  }

  /**
   * Update feature in vector
   */
  updateFeature(
    entityId: string,
    entityType: "user" | "content" | "interaction",
    featureName: string,
    value: number | string | boolean
  ): FeatureVector | undefined {
    const key = `${entityType}:${entityId}`;
    const vector = this.featureVectors.get(key);

    if (!vector) return undefined;

    let type: "numeric" | "categorical" | "boolean" = "numeric";
    let numValue = 0;

    if (typeof value === "boolean") {
      type = "boolean";
      numValue = value ? 1 : 0;
    } else if (typeof value === "string") {
      type = "categorical";
      numValue = this.hashString(value);
    } else {
      numValue = value;
    }

    vector.features[featureName] = {
      name: featureName,
      value: numValue,
      type,
      timestamp: Date.now(),
      source: entityType,
    };

    vector.updatedAt = Date.now();
    this.updateStatistics(featureName, numValue);

    return vector;
  }

  /**
   * Delete feature vector
   */
  deleteFeatureVector(entityId: string, entityType: "user" | "content" | "interaction"): boolean {
    const key = `${entityType}:${entityId}`;
    return this.featureVectors.delete(key);
  }

  /**
   * Get feature statistics
   */
  getFeatureStatistics(featureName: string): FeatureStatistics | undefined {
    return this.featureStatistics.get(featureName);
  }

  /**
   * Get all feature statistics
   */
  getAllFeatureStatistics(): Record<string, FeatureStatistics> {
    const stats: Record<string, FeatureStatistics> = {};
    for (const [name, stat] of this.featureStatistics) {
      stats[name] = stat;
    }
    return stats;
  }

  /**
   * Calculate feature correlations
   */
  calculateCorrelations(): FeatureCorrelation[] {
    const featureNames = Array.from(this.featureStatistics.keys());
    const correlations: FeatureCorrelation[] = [];

    // Collect all feature values
    const featureValues: Record<string, number[]> = {};
    for (const name of featureNames) {
      featureValues[name] = [];
    }

    for (const vector of this.featureVectors.values()) {
      for (const name of featureNames) {
        const feature = vector.features[name];
        if (feature) {
          featureValues[name].push(feature.value);
        }
      }
    }

    // Calculate correlations between all pairs
    for (let i = 0; i < featureNames.length; i++) {
      for (let j = i + 1; j < featureNames.length; j++) {
        const name1 = featureNames[i];
        const name2 = featureNames[j];
        const values1 = featureValues[name1];
        const values2 = featureValues[name2];

        if (values1.length > 0 && values2.length > 0) {
          const correlation = this.calculatePearsonCorrelation(values1, values2);
          correlations.push({
            feature1: name1,
            feature2: name2,
            correlation,
          });
        }
      }
    }

    this.featureCorrelations = correlations;
    return correlations;
  }

  /**
   * Get feature correlations
   */
  getCorrelations(): FeatureCorrelation[] {
    return this.featureCorrelations;
  }

  /**
   * Calculate feature importance using variance
   */
  calculateImportance(): FeatureImportance[] {
    const importances: FeatureImportance[] = [];

    for (const [name, stats] of this.featureStatistics) {
      const importance = stats.stdDev > 0 ? stats.stdDev : 0;
      importances.push({
        feature: name,
        importance,
        rank: 0,
      });
    }

    // Sort by importance and assign ranks
    importances.sort((a, b) => b.importance - a.importance);
    importances.forEach((imp, idx) => {
      imp.rank = idx + 1;
    });

    for (const imp of importances) {
      this.featureImportance.set(imp.feature, imp);
    }

    return importances;
  }

  /**
   * Get feature importance
   */
  getImportance(featureName: string): FeatureImportance | undefined {
    return this.featureImportance.get(featureName);
  }

  /**
   * Get all feature importance
   */
  getAllImportance(): FeatureImportance[] {
    const importances: FeatureImportance[] = [];
    for (const imp of this.featureImportance.values()) {
      importances.push(imp);
    }
    return importances.sort((a, b) => a.rank - b.rank);
  }

  /**
   * Normalize feature vector to 0-1 range
   */
  normalizeFeatureVector(vector: FeatureVector): Record<string, number> {
    const normalized: Record<string, number> = {};

    for (const [name, feature] of Object.entries(vector.features)) {
      const stats = this.featureStatistics.get(name);
      if (stats && stats.stdDev > 0) {
        normalized[name] = (feature.value - stats.mean) / stats.stdDev;
        // Clip to [-3, 3] range
        normalized[name] = Math.max(-3, Math.min(3, normalized[name]));
        // Scale to [0, 1]
        normalized[name] = (normalized[name] + 3) / 6;
      } else {
        normalized[name] = 0.5;
      }
    }

    return normalized;
  }

  /**
   * Get store statistics
   */
  getStatistics(): {
    totalVectors: number;
    totalFeatures: number;
    vectorsByType: Record<string, number>;
    averageFeatureCount: number;
  } {
    const vectorsByType: Record<string, number> = {
      user: 0,
      content: 0,
      interaction: 0,
    };

    let totalFeatures = 0;

    for (const vector of this.featureVectors.values()) {
      vectorsByType[vector.entityType]++;
      totalFeatures += Object.keys(vector.features).length;
    }

    return {
      totalVectors: this.featureVectors.size,
      totalFeatures: this.featureStatistics.size,
      vectorsByType,
      averageFeatureCount: this.featureVectors.size > 0 ? totalFeatures / this.featureVectors.size : 0,
    };
  }

  /**
   * Clear store
   */
  clearStore(): void {
    this.featureVectors.clear();
    this.featureStatistics.clear();
    this.featureCorrelations = [];
    this.featureImportance.clear();
    this.vectorVersion = 0;
  }

  // Private helper methods

  private updateStatistics(featureName: string, value: number): void {
    let stats = this.featureStatistics.get(featureName);

    if (!stats) {
      stats = {
        name: featureName,
        mean: value,
        stdDev: 0,
        min: value,
        max: value,
        count: 1,
        lastUpdated: Date.now(),
      };
    } else {
      const oldMean = stats.mean;
      const newCount = stats.count + 1;
      const newMean = (oldMean * stats.count + value) / newCount;

      // Update variance using Welford's algorithm
      const oldVariance = stats.stdDev * stats.stdDev;
      const newVariance = ((stats.count - 1) * oldVariance + (value - oldMean) * (value - newMean)) / stats.count;

      stats.mean = newMean;
      stats.stdDev = Math.sqrt(Math.max(0, newVariance));
      stats.min = Math.min(stats.min, value);
      stats.max = Math.max(stats.max, value);
      stats.count = newCount;
      stats.lastUpdated = Date.now();
    }

    this.featureStatistics.set(featureName, stats);
  }

  private calculatePearsonCorrelation(values1: number[], values2: number[]): number {
    const n = Math.min(values1.length, values2.length);
    if (n === 0) return 0;

    let sum1 = 0,
      sum2 = 0,
      sum1Sq = 0,
      sum2Sq = 0,
      sumProduct = 0;

    for (let i = 0; i < n; i++) {
      sum1 += values1[i];
      sum2 += values2[i];
      sum1Sq += values1[i] * values1[i];
      sum2Sq += values2[i] * values2[i];
      sumProduct += values1[i] * values2[i];
    }

    const numerator = n * sumProduct - sum1 * sum2;
    const denominator = Math.sqrt((n * sum1Sq - sum1 * sum1) * (n * sum2Sq - sum2 * sum2));

    return denominator === 0 ? 0 : numerator / denominator;
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }
}

// Export singleton instance
export const featureStoreService = new FeatureStoreService();
