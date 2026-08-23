/**
 * Service Registry
 * Dynamic service discovery and registration
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Service Registration
 */
export interface ServiceRegistration {
  id: string;
  name: string;
  baseUrl: string;
  status: string;
  version: string;
  region: string;
  metadata: Record<string, any>;
  registeredAt: Date;
  lastHeartbeat?: Date;
}

/**
 * Service Registry
 */
export class ServiceRegistry {
  private static registry = new Map<string, ServiceRegistration>();
  private static servicesByName = new Map<string, string>();

  /**
   * Register service
   */
  static async registerService(
    name: string,
    baseUrl: string,
    version: string,
    region: string,
    metadata: Record<string, any> = {}
  ): Promise<ServiceRegistration> {
    try {
      const id = uuidv4();
      const registration: ServiceRegistration = {
        id,
        name,
        baseUrl,
        status: 'healthy',
        version,
        region,
        metadata,
        registeredAt: new Date(),
      };

      this.registry.set(id, registration);
      this.servicesByName.set(name, id);

      return registration;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register service: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Deregister service
   */
  static async deregisterService(serviceId: string): Promise<void> {
    try {
      const registration = this.registry.get(serviceId);
      if (registration) {
        this.servicesByName.delete(registration.name);
      }

      this.registry.delete(serviceId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to deregister service: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get service by name
   */
  static async getServiceByName(name: string): Promise<ServiceRegistration | undefined> {
    try {
      const id = this.servicesByName.get(name);
      if (!id) return undefined;

      return this.registry.get(id);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get service: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get service by ID
   */
  static async getServiceById(serviceId: string): Promise<ServiceRegistration | undefined> {
    try {
      return this.registry.get(serviceId);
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
  static async getAllServices(): Promise<ServiceRegistration[]> {
    try {
      return Array.from(this.registry.values());
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get services: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get services by region
   */
  static async getServicesByRegion(region: string): Promise<ServiceRegistration[]> {
    try {
      return Array.from(this.registry.values()).filter((s) => s.region === region);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get services by region: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update service status
   */
  static async updateServiceStatus(serviceId: string, status: string): Promise<ServiceRegistration | undefined> {
    try {
      const registration = this.registry.get(serviceId);
      if (!registration) return undefined;

      registration.status = status;
      registration.lastHeartbeat = new Date();

      return registration;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update service status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalServices: number;
    healthyServices: number;
    regions: number;
  } {
    let healthyServices = 0;
    const regions = new Set<string>();

    for (const service of this.registry.values()) {
      if (service.status === 'healthy') healthyServices++;
      regions.add(service.region);
    }

    return {
      totalServices: this.registry.size,
      healthyServices,
      regions: regions.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const serviceRegistry = ServiceRegistry;
