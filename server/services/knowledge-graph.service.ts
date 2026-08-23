/**
 * Knowledge Graph Service
 * Entity relationships and semantic connections
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Knowledge Graph Relationship
 */
export interface KGRelationship {
  id: string;
  sourceEntityId: string;
  sourceEntityType: string;
  targetEntityId: string;
  targetEntityType: string;
  relationshipType: string;
  strength: number;
}

/**
 * Knowledge Graph Service
 */
export class KnowledgeGraphService {
  private static relationships = new Map<string, KGRelationship>();
  private static entityGraph = new Map<string, Set<string>>(); // entityId -> related entityIds

  /**
   * Create relationship
   */
  static async createRelationship(
    sourceEntityId: string,
    sourceEntityType: string,
    targetEntityId: string,
    targetEntityType: string,
    relationshipType: string,
    strength: number = 1
  ): Promise<KGRelationship> {
    try {
      const id = uuidv4();
      const relationship: KGRelationship = {
        id,
        sourceEntityId,
        sourceEntityType,
        targetEntityId,
        targetEntityType,
        relationshipType,
        strength,
      };

      this.relationships.set(id, relationship);

      // Add to graph
      if (!this.entityGraph.has(sourceEntityId)) {
        this.entityGraph.set(sourceEntityId, new Set());
      }
      this.entityGraph.get(sourceEntityId)!.add(targetEntityId);

      return relationship;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create relationship: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get related entities
   */
  static async getRelatedEntities(entityId: string, limit: number = 20): Promise<KGRelationship[]> {
    try {
      const results: KGRelationship[] = [];

      for (const relationship of this.relationships.values()) {
        if (relationship.sourceEntityId === entityId) {
          results.push(relationship);
        }
      }

      return results
        .sort((a, b) => b.strength - a.strength)
        .slice(0, limit);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get related entities: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get relationship path
   */
  static async getRelationshipPath(
    sourceEntityId: string,
    targetEntityId: string,
    maxDepth: number = 3
  ): Promise<string[]> {
    try {
      const path: string[] = [sourceEntityId];
      const visited = new Set<string>([sourceEntityId]);
      const queue: Array<{ id: string; depth: number }> = [
        { id: sourceEntityId, depth: 0 },
      ];

      while (queue.length > 0) {
        const { id, depth } = queue.shift()!;

        if (id === targetEntityId) {
          return path;
        }

        if (depth >= maxDepth) continue;

        const related = this.entityGraph.get(id) || new Set();
        for (const relatedId of related) {
          if (!visited.has(relatedId)) {
            visited.add(relatedId);
            queue.push({ id: relatedId, depth: depth + 1 });
            path.push(relatedId);
          }
        }
      }

      return [];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get relationship path: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Find common connections
   */
  static async findCommonConnections(
    entityId1: string,
    entityId2: string
  ): Promise<string[]> {
    try {
      const connections1 = this.entityGraph.get(entityId1) || new Set();
      const connections2 = this.entityGraph.get(entityId2) || new Set();

      const common: string[] = [];
      for (const conn of connections1) {
        if (connections2.has(conn)) {
          common.push(conn);
        }
      }

      return common;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to find common connections: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get relationship type distribution
   */
  static async getRelationshipTypeDistribution(): Promise<Record<string, number>> {
    try {
      const distribution: Record<string, number> = {};

      for (const relationship of this.relationships.values()) {
        distribution[relationship.relationshipType] =
          (distribution[relationship.relationshipType] || 0) + 1;
      }

      return distribution;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get relationship type distribution: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRelationships: number;
    totalEntities: number;
    averageConnectionsPerEntity: number;
  } {
    const totalEntities = this.entityGraph.size;
    let totalConnections = 0;

    for (const connections of this.entityGraph.values()) {
      totalConnections += connections.size;
    }

    return {
      totalRelationships: this.relationships.size,
      totalEntities,
      averageConnectionsPerEntity:
        totalEntities > 0 ? totalConnections / totalEntities : 0,
    };
  }
}

/**
 * Export singleton instance
 */
export const knowledgeGraphService = KnowledgeGraphService;
