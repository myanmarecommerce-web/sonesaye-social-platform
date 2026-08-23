/**
 * Data Catalog & Lineage Service
 * EPIC 8 Phase 6 - Data Catalog & Lineage
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Data Asset
 */
export interface DataAsset {
  id: string;
  sourceId: string;
  assetName: string;
  assetType: string;
  description?: string;
  owner: string;
  classification: string;
  sensitivity?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

/**
 * Lineage Edge
 */
export interface LineageEdge {
  id: string;
  upstreamAssetId: string;
  downstreamAssetId: string;
  relationshipType: string;
}

/**
 * Data Catalog & Lineage Service
 */
export class DataCatalogLineageService {
  private static assets = new Map<string, DataAsset>();
  private static lineageEdges = new Map<string, LineageEdge>();
  private static upstreamIndex = new Map<string, Set<string>>();
  private static downstreamIndex = new Map<string, Set<string>>();

  /**
   * Register data asset
   */
  static async registerDataAsset(
    sourceId: string,
    assetName: string,
    assetType: string,
    owner: string,
    classification: string
  ): Promise<DataAsset> {
    try {
      const id = uuidv4();

      const asset: DataAsset = {
        id,
        sourceId,
        assetName,
        assetType,
        owner,
        classification,
      };

      this.assets.set(id, asset);

      return asset;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register data asset: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get data asset
   */
  static async getDataAsset(assetId: string): Promise<DataAsset | undefined> {
    try {
      return this.assets.get(assetId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get data asset: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Record lineage
   */
  static async recordLineage(
    upstreamAssetId: string,
    downstreamAssetId: string,
    relationshipType: string
  ): Promise<LineageEdge> {
    try {
      const id = uuidv4();

      const edge: LineageEdge = {
        id,
        upstreamAssetId,
        downstreamAssetId,
        relationshipType,
      };

      this.lineageEdges.set(id, edge);

      // Update indexes
      if (!this.upstreamIndex.has(downstreamAssetId)) {
        this.upstreamIndex.set(downstreamAssetId, new Set());
      }
      this.upstreamIndex.get(downstreamAssetId)!.add(upstreamAssetId);

      if (!this.downstreamIndex.has(upstreamAssetId)) {
        this.downstreamIndex.set(upstreamAssetId, new Set());
      }
      this.downstreamIndex.get(upstreamAssetId)!.add(downstreamAssetId);

      return edge;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to record lineage: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get upstream dependencies
   */
  static async getUpstreamDependencies(assetId: string): Promise<string[]> {
    try {
      const upstream = this.upstreamIndex.get(assetId);

      return upstream ? Array.from(upstream) : [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get upstream dependencies: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get downstream consumers
   */
  static async getDownstreamConsumers(assetId: string): Promise<string[]> {
    try {
      const downstream = this.downstreamIndex.get(assetId);

      return downstream ? Array.from(downstream) : [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get downstream consumers: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get lineage path
   */
  static async getLineagePath(assetId: string, direction: 'upstream' | 'downstream'): Promise<string[]> {
    try {
      const visited = new Set<string>();
      const queue: string[] = [assetId];
      const path: string[] = [];

      while (queue.length > 0) {
        const current = queue.shift()!;

        if (visited.has(current)) continue;

        visited.add(current);
        path.push(current);

        const index = direction === 'upstream' ? this.upstreamIndex : this.downstreamIndex;
        const neighbors = index.get(current);

        if (neighbors) {
          for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
              queue.push(neighbor);
            }
          }
        }
      }

      return path;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get lineage path: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalAssets: number;
    totalLineageEdges: number;
    assetsByType: Record<string, number>;
    assetsByClassification: Record<string, number>;
  } {
    const assetsByType: Record<string, number> = {};
    const assetsByClassification: Record<string, number> = {};

    for (const asset of this.assets.values()) {
      assetsByType[asset.assetType] = (assetsByType[asset.assetType] || 0) + 1;
      assetsByClassification[asset.classification] = (assetsByClassification[asset.classification] || 0) + 1;
    }

    return {
      totalAssets: this.assets.size,
      totalLineageEdges: this.lineageEdges.size,
      assetsByType,
      assetsByClassification,
    };
  }
}

/**
 * Export singleton instance
 */
export const dataCatalogLineageService = DataCatalogLineageService;
