/**
 * Sonesaye AI Policy Engine Service
 * EPIC 9 Phase A - AI Operating System Foundation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Policy Rule
 */
export interface PolicyRule {
  id: string;
  type: 'permission' | 'privacy' | 'content' | 'trust' | 'business' | 'safety';
  name: string;
  description?: string;
  condition: Record<string, any>;
  action: 'allow' | 'deny' | 'require_approval';
  priority: number;
  isActive: boolean;
}

/**
 * Policy Decision
 */
export interface PolicyDecision {
  allowed: boolean;
  reason: string;
  riskScore: number;
  requiresApproval: boolean;
  appliedRules: string[];
}

/**
 * AI Policy Engine Service
 */
export class AIPolicyEngine {
  private static rules = new Map<string, PolicyRule>();
  private static rulesByType = new Map<string, string[]>();

  /**
   * Add policy rule
   */
  static async addRule(
    type: 'permission' | 'privacy' | 'content' | 'trust' | 'business' | 'safety',
    name: string,
    condition: Record<string, any>,
    action: 'allow' | 'deny' | 'require_approval',
    priority: number = 0,
    description?: string
  ): Promise<PolicyRule> {
    try {
      const id = uuidv4();

      const rule: PolicyRule = {
        id,
        type,
        name,
        description,
        condition,
        action,
        priority,
        isActive: true,
      };

      this.rules.set(id, rule);

      // Index by type
      const typeRules = this.rulesByType.get(type) || [];
      typeRules.push(id);
      typeRules.sort((a, b) => {
        const ruleA = this.rules.get(a);
        const ruleB = this.rules.get(b);

        return (ruleB?.priority || 0) - (ruleA?.priority || 0);
      });
      this.rulesByType.set(type, typeRules);

      return rule;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to add policy rule: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Evaluate policy
   */
  static async evaluatePolicy(context: Record<string, any>): Promise<PolicyDecision> {
    try {
      const appliedRules: string[] = [];
      let allowed = true;
      let requiresApproval = false;
      let riskScore = 0;
      let reason = 'No policies applied';

      // Check all active rules
      const allRules = Array.from(this.rules.values())
        .filter((r) => r.isActive)
        .sort((a, b) => b.priority - a.priority);

      for (const rule of allRules) {
        if (this.matchesCondition(rule.condition, context)) {
          appliedRules.push(rule.id);

          if (rule.action === 'deny') {
            allowed = false;
            reason = `Policy denied: ${rule.name}`;
            riskScore += 100;
            break;
          } else if (rule.action === 'require_approval') {
            requiresApproval = true;
            reason = `Policy requires approval: ${rule.name}`;
            riskScore += 50;
          } else if (rule.action === 'allow') {
            reason = `Policy allowed: ${rule.name}`;
            riskScore = Math.max(0, riskScore - 10);
          }
        }
      }

      // Normalize risk score
      riskScore = Math.min(100, Math.max(0, riskScore));

      return {
        allowed,
        reason,
        riskScore,
        requiresApproval,
        appliedRules,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to evaluate policy: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get rules by type
   */
  static async getRulesByType(type: string): Promise<PolicyRule[]> {
    try {
      const ruleIds = this.rulesByType.get(type) || [];

      return ruleIds
        .map((id) => this.rules.get(id))
        .filter((rule): rule is PolicyRule => rule !== undefined);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get rules by type: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Disable rule
   */
  static async disableRule(ruleId: string): Promise<void> {
    try {
      const rule = this.rules.get(ruleId);

      if (!rule) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Rule not found',
        });
      }

      rule.isActive = false;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to disable rule: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Enable rule
   */
  static async enableRule(ruleId: string): Promise<void> {
    try {
      const rule = this.rules.get(ruleId);

      if (!rule) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Rule not found',
        });
      }

      rule.isActive = true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to enable rule: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Delete rule
   */
  static async deleteRule(ruleId: string): Promise<void> {
    try {
      const rule = this.rules.get(ruleId);

      if (!rule) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Rule not found',
        });
      }

      this.rules.delete(ruleId);

      // Remove from type index
      const typeRules = this.rulesByType.get(rule.type) || [];
      const index = typeRules.indexOf(ruleId);

      if (index > -1) {
        typeRules.splice(index, 1);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to delete rule: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Match condition
   */
  private static matchesCondition(condition: Record<string, any>, context: Record<string, any>): boolean {
    // Simple condition matching logic
    for (const [key, value] of Object.entries(condition)) {
      if (context[key] !== value) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRules: number;
    activeRules: number;
    rulesByType: Record<string, number>;
  } {
    const rules = Array.from(this.rules.values());

    const rulesByType: Record<string, number> = {};

    for (const type of ['permission', 'privacy', 'content', 'trust', 'business', 'safety']) {
      rulesByType[type] = rules.filter((r) => r.type === type).length;
    }

    return {
      totalRules: rules.length,
      activeRules: rules.filter((r) => r.isActive).length,
      rulesByType,
    };
  }
}

/**
 * Export singleton instance
 */
export const aiPolicyEngine = AIPolicyEngine;
