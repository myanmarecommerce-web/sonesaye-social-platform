/**
 * Data Quality Framework Service
 * EPIC 8 Phase 7 - Data Quality Framework
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Quality Rule
 */
export interface QualityRule {
  id: string;
  sourceId: string;
  ruleName: string;
  ruleType: string;
  ruleDefinition: Record<string, any>;
  severity: string;
  isBlocking: boolean;
  active: boolean;
}

/**
 * Quality Result
 */
export interface QualityResult {
  id: string;
  ruleId: string;
  eventId?: string;
  passed: boolean;
  qualityScore: number;
  issues: string[];
}

/**
 * Data Quality Service
 */
export class DataQualityService {
  private static rules = new Map<string, QualityRule>();
  private static results: QualityResult[] = [];

  /**
   * Create quality rule
   */
  static async createQualityRule(
    sourceId: string,
    ruleName: string,
    ruleType: string,
    ruleDefinition: Record<string, any>,
    severity: string,
    isBlocking: boolean
  ): Promise<QualityRule> {
    try {
      const id = uuidv4();

      const rule: QualityRule = {
        id,
        sourceId,
        ruleName,
        ruleType,
        ruleDefinition,
        severity,
        isBlocking,
        active: true,
      };

      this.rules.set(id, rule);

      return rule;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create quality rule: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate data against rules
   */
  static async validateData(eventData: Record<string, any>): Promise<QualityResult> {
    try {
      const id = uuidv4();
      const issues: string[] = [];
      let passed = true;

      // Required field checks
      if (!eventData.eventName) {
        issues.push('Missing required field: eventName');
        passed = false;
      }

      if (!eventData.sourceService) {
        issues.push('Missing required field: sourceService');
        passed = false;
      }

      // Type validation
      if (eventData.eventVersion && typeof eventData.eventVersion !== 'number') {
        issues.push('Invalid type for eventVersion: expected number');
        passed = false;
      }

      // Calculate quality score
      const qualityScore = passed ? 100 : Math.max(0, 100 - issues.length * 20);

      const result: QualityResult = {
        id,
        ruleId: 'default',
        passed,
        qualityScore,
        issues,
      };

      this.results.push(result);

      return result;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to validate data: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get quality results
   */
  static async getQualityResults(limit: number = 100): Promise<QualityResult[]> {
    try {
      return this.results.slice(-limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get quality results: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get quality score
   */
  static async getQualityScore(): Promise<number> {
    try {
      if (this.results.length === 0) return 0;

      const sum = this.results.reduce((acc, result) => acc + result.qualityScore, 0);

      return Math.round(sum / this.results.length);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get quality score: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRules: number;
    activeRules: number;
    totalResults: number;
    passedResults: number;
    failedResults: number;
    averageQualityScore: number;
  } {
    let activeRules = 0;
    let passedResults = 0;
    let failedResults = 0;
    let totalQualityScore = 0;

    for (const rule of this.rules.values()) {
      if (rule.active) activeRules++;
    }

    for (const result of this.results) {
      if (result.passed) {
        passedResults++;
      } else {
        failedResults++;
      }

      totalQualityScore += result.qualityScore;
    }

    const averageQualityScore = this.results.length > 0 ? Math.round(totalQualityScore / this.results.length) : 0;

    return {
      totalRules: this.rules.size,
      activeRules,
      totalResults: this.results.length,
      passedResults,
      failedResults,
      averageQualityScore,
    };
  }
}

/**
 * Export singleton instance
 */
export const dataQualityService = DataQualityService;
