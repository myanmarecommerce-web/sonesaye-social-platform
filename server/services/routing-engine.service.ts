/**
 * Intelligent Routing Engine
 * Route requests to appropriate services
 */

import { TRPCError } from '@trpc/server';

/**
 * Route Rule
 */
export interface RouteRule {
  path: string;
  serviceId: string;
  priority: number;
  version?: string;
  region?: string;
  language?: string;
  fallback?: string;
}

/**
 * Routing Engine
 */
export class RoutingEngine {
  private static rules: RouteRule[] = [];

  /**
   * Add route rule
   */
  static async addRouteRule(rule: RouteRule): Promise<void> {
    try {
      this.rules.push(rule);
      this.rules.sort((a, b) => b.priority - a.priority);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to add route rule: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Route request
   */
  static async routeRequest(
    path: string,
    method: string = 'GET',
    version?: string,
    region?: string,
    language?: string
  ): Promise<string | undefined> {
    try {
      for (const rule of this.rules) {
        if (!this.pathMatches(path, rule.path)) continue;

        // Check version
        if (version && rule.version && rule.version !== version) continue;

        // Check region
        if (region && rule.region && rule.region !== region) continue;

        // Check language
        if (language && rule.language && rule.language !== language) continue;

        return rule.serviceId;
      }

      return undefined;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to route request: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get fallback service
   */
  static async getFallbackService(path: string): Promise<string | undefined> {
    try {
      for (const rule of this.rules) {
        if (!this.pathMatches(path, rule.path)) continue;
        if (!rule.fallback) continue;

        return rule.fallback;
      }

      return undefined;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get fallback service: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Path matches
   */
  private static pathMatches(requestPath: string, rulePath: string): boolean {
    if (rulePath === '*') return true;
    if (rulePath === requestPath) return true;

    const routePattern = rulePath.replace(/\*/g, '.*');
    const regex = new RegExp(`^${routePattern}$`);

    return regex.test(requestPath);
  }

  /**
   * Get all rules
   */
  static async getAllRules(): Promise<RouteRule[]> {
    try {
      return [...this.rules];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get rules: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Clear rules
   */
  static async clearRules(): Promise<void> {
    try {
      this.rules = [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to clear rules: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRules: number;
    versionRules: number;
    regionRules: number;
    languageRules: number;
  } {
    let versionRules = 0;
    let regionRules = 0;
    let languageRules = 0;

    for (const rule of this.rules) {
      if (rule.version) versionRules++;
      if (rule.region) regionRules++;
      if (rule.language) languageRules++;
    }

    return {
      totalRules: this.rules.length,
      versionRules,
      regionRules,
      languageRules,
    };
  }
}

/**
 * Export singleton instance
 */
export const routingEngine = RoutingEngine;
