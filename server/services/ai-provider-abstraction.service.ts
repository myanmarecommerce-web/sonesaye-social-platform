/**
 * Sonesaye AI Provider Abstraction Service
 * EPIC 9 Phase A - AI Operating System Foundation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * AI Provider
 */
export interface AIProvider {
  id: string;
  name: string;
  type: 'llm' | 'embedding' | 'vision' | 'audio' | 'other';
  endpoint?: string;
  apiKey?: string;
  config: Record<string, any>;
  models: string[];
  rateLimit?: number;
  costPerToken?: number;
  isActive: boolean;
}

/**
 * Model Info
 */
export interface ModelInfo {
  name: string;
  provider: string;
  type: string;
  maxTokens: number;
  costPerToken: number;
}

/**
 * AI Provider Abstraction Service
 */
export class AIProviderAbstraction {
  private static providers = new Map<string, AIProvider>();
  private static providersByType = new Map<string, string[]>();
  private static models = new Map<string, ModelInfo>();

  /**
   * Register provider
   */
  static async registerProvider(
    name: string,
    type: 'llm' | 'embedding' | 'vision' | 'audio' | 'other',
    models: string[],
    config: Record<string, any> = {},
    endpoint?: string,
    apiKey?: string
  ): Promise<AIProvider> {
    try {
      // Check if provider already exists
      const existing = Array.from(this.providers.values()).find((p) => p.name === name);

      if (existing) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Provider "${name}" already registered`,
        });
      }

      const id = uuidv4();

      const provider: AIProvider = {
        id,
        name,
        type,
        endpoint,
        apiKey,
        config,
        models,
        isActive: true,
      };

      this.providers.set(id, provider);

      // Index by type
      const typeProviders = this.providersByType.get(type) || [];
      typeProviders.push(id);
      this.providersByType.set(type, typeProviders);

      return provider;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register provider: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get provider
   */
  static async getProvider(providerId: string): Promise<AIProvider | undefined> {
    try {
      return this.providers.get(providerId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get provider: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get provider by name
   */
  static async getProviderByName(name: string): Promise<AIProvider | undefined> {
    try {
      return Array.from(this.providers.values()).find((p) => p.name === name && p.isActive);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get provider by name: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get providers by type
   */
  static async getProvidersByType(type: string): Promise<AIProvider[]> {
    try {
      const providerIds = this.providersByType.get(type) || [];

      return providerIds
        .map((id) => this.providers.get(id))
        .filter((provider): provider is AIProvider => provider !== undefined && provider.isActive);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get providers by type: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all active providers
   */
  static async getAllProviders(): Promise<AIProvider[]> {
    try {
      return Array.from(this.providers.values()).filter((p) => p.isActive);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get all providers: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Register model
   */
  static async registerModel(
    name: string,
    provider: string,
    type: string,
    maxTokens: number,
    costPerToken: number
  ): Promise<ModelInfo> {
    try {
      const model: ModelInfo = {
        name,
        provider,
        type,
        maxTokens,
        costPerToken,
      };

      this.models.set(`${provider}:${name}`, model);

      return model;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register model: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get model
   */
  static async getModel(provider: string, name: string): Promise<ModelInfo | undefined> {
    try {
      return this.models.get(`${provider}:${name}`);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get model: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get models by provider
   */
  static async getModelsByProvider(provider: string): Promise<ModelInfo[]> {
    try {
      const models: ModelInfo[] = [];

      for (const [key, model] of this.models) {
        if (key.startsWith(`${provider}:`)) {
          models.push(model);
        }
      }

      return models;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get models by provider: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Disable provider
   */
  static async disableProvider(providerId: string): Promise<void> {
    try {
      const provider = this.providers.get(providerId);

      if (!provider) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Provider not found',
        });
      }

      provider.isActive = false;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to disable provider: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Enable provider
   */
  static async enableProvider(providerId: string): Promise<void> {
    try {
      const provider = this.providers.get(providerId);

      if (!provider) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Provider not found',
        });
      }

      provider.isActive = true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to enable provider: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalProviders: number;
    activeProviders: number;
    totalModels: number;
    providersByType: Record<string, number>;
  } {
    const providers = Array.from(this.providers.values());

    const providersByType: Record<string, number> = {};

    for (const type of ['llm', 'embedding', 'vision', 'audio', 'other']) {
      providersByType[type] = providers.filter((p) => p.type === type).length;
    }

    return {
      totalProviders: providers.length,
      activeProviders: providers.filter((p) => p.isActive).length,
      totalModels: this.models.size,
      providersByType,
    };
  }
}

/**
 * Export singleton instance
 */
export const aiProviderAbstraction = AIProviderAbstraction;
