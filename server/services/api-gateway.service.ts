/**
 * API Gateway Service
 * Enterprise gateway for all platform services
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Gateway Service
 */
export interface GatewayService {
  id: string;
  name: string;
  displayName?: string;
  description?: string;
  baseUrl: string;
  status: string;
  version: string;
  region: string;
  priority: number;
  isPublic: boolean;
  metadata: Record<string, any>;
  registeredAt: Date;
  lastHealthCheck?: Date;
}

/**
 * Gateway Route
 */
export interface GatewayRoute {
  id: string;
  path: string;
  routeType: string;
  serviceId: string;
  method: string;
  version?: string;
  region?: string;
  language?: string;
  priority: number;
  isActive: boolean;
}

/**
 * API Gateway Service
 */
export class APIGatewayService {
  private static services = new Map<string, GatewayService>();
  private static routes = new Map<string, GatewayRoute>();
  private static requestContext = new Map<string, any>();

  /**
   * Register service
   */
  static async registerService(
    name: string,
    baseUrl: string,
    version: string = '1.0.0',
    region: string = 'global',
    isPublic: boolean = false,
    metadata: Record<string, any> = {}
  ): Promise<GatewayService> {
    try {
      const id = uuidv4();
      const service: GatewayService = {
        id,
        name,
        baseUrl,
        status: 'offline',
        version,
        region,
        priority: 100,
        isPublic,
        metadata,
        registeredAt: new Date(),
      };

      this.services.set(id, service);

      return service;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register service: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Register route
   */
  static async registerRoute(
    path: string,
    serviceId: string,
    method: string = '*',
    routeType: string = 'static',
    priority: number = 100
  ): Promise<GatewayRoute> {
    try {
      const id = uuidv4();
      const route: GatewayRoute = {
        id,
        path,
        routeType,
        serviceId,
        method,
        priority,
        isActive: true,
      };

      this.routes.set(id, route);

      return route;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register route: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
  ): Promise<GatewayService | undefined> {
    try {
      // Find matching route
      let bestMatch: GatewayRoute | undefined;
      let bestScore = -1;

      for (const route of this.routes.values()) {
        if (!route.isActive) continue;
        if (!this.pathMatches(path, route.path)) continue;
        if (method !== '*' && route.method !== '*' && route.method !== method) continue;

        let score = route.priority;

        if (version && route.version === version) score += 1000;
        if (region && route.region === region) score += 500;
        if (language && route.language === language) score += 250;

        if (score > bestScore) {
          bestScore = score;
          bestMatch = route;
        }
      }

      if (!bestMatch) {
        return undefined;
      }

      const service = this.services.get(bestMatch.serviceId);
      return service;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to route request: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get service
   */
  static async getService(serviceId: string): Promise<GatewayService | undefined> {
    try {
      return this.services.get(serviceId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get service: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all services
   */
  static async getAllServices(): Promise<GatewayService[]> {
    try {
      return Array.from(this.services.values());
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get services: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update service status
   */
  static async updateServiceStatus(serviceId: string, status: string): Promise<GatewayService | undefined> {
    try {
      const service = this.services.get(serviceId);
      if (!service) return undefined;

      service.status = status;
      service.lastHealthCheck = new Date();

      return service;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update service status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Path matches
   */
  private static pathMatches(requestPath: string, routePath: string): boolean {
    // Simple path matching - in production use more sophisticated matching
    if (routePath === '*') return true;
    if (routePath === requestPath) return true;

    // Handle wildcard patterns
    const routePattern = routePath.replace(/\*/g, '.*');
    const regex = new RegExp(`^${routePattern}$`);

    return regex.test(requestPath);
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalServices: number;
    healthyServices: number;
    totalRoutes: number;
    activeRoutes: number;
  } {
    let healthyServices = 0;
    for (const service of this.services.values()) {
      if (service.status === 'healthy') healthyServices++;
    }

    let activeRoutes = 0;
    for (const route of this.routes.values()) {
      if (route.isActive) activeRoutes++;
    }

    return {
      totalServices: this.services.size,
      healthyServices,
      totalRoutes: this.routes.size,
      activeRoutes,
    };
  }
}

/**
 * Export singleton instance
 */
export const apiGatewayService = APIGatewayService;
