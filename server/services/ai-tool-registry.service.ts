/**
 * Sonesaye AI Tool Registry Service
 * EPIC 9 Phase A - AI Operating System Foundation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * AI Tool
 */
export interface AITool {
  id: string;
  name: string;
  description?: string;
  category: string;
  status: 'available' | 'unavailable' | 'deprecated' | 'beta';
  schema: Record<string, any>;
  permissions: Record<string, any>;
  rateLimit?: number;
  timeout: number;
  retryPolicy?: Record<string, any>;
  metadata?: Record<string, any>;
}

/**
 * AI Tool Registry Service
 */
export class AIToolRegistry {
  private static tools = new Map<string, AITool>();
  private static toolsByCategory = new Map<string, string[]>();

  /**
   * Register tool
   */
  static async registerTool(
    name: string,
    category: string,
    schema: Record<string, any>,
    description?: string,
    permissions?: Record<string, any>
  ): Promise<AITool> {
    try {
      // Check if tool already exists
      const existing = Array.from(this.tools.values()).find((t) => t.name === name);

      if (existing) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Tool "${name}" already registered`,
        });
      }

      const id = uuidv4();

      const tool: AITool = {
        id,
        name,
        description,
        category,
        status: 'available',
        schema,
        permissions: permissions || {},
        timeout: 30000,
      };

      this.tools.set(id, tool);

      // Index by category
      const categoryTools = this.toolsByCategory.get(category) || [];
      categoryTools.push(id);
      this.toolsByCategory.set(category, categoryTools);

      return tool;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register tool: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get tool
   */
  static async getTool(toolId: string): Promise<AITool | undefined> {
    try {
      return this.tools.get(toolId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get tool: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get tool by name
   */
  static async getToolByName(name: string): Promise<AITool | undefined> {
    try {
      return Array.from(this.tools.values()).find((t) => t.name === name);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get tool by name: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get tools by category
   */
  static async getToolsByCategory(category: string): Promise<AITool[]> {
    try {
      const toolIds = this.toolsByCategory.get(category) || [];

      return toolIds
        .map((id) => this.tools.get(id))
        .filter((tool): tool is AITool => tool !== undefined)
        .filter((tool) => tool.status === 'available');
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get tools by category: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get all tools
   */
  static async getAllTools(): Promise<AITool[]> {
    try {
      return Array.from(this.tools.values()).filter((t) => t.status === 'available');
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get all tools: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update tool status
   */
  static async updateToolStatus(
    toolId: string,
    status: 'available' | 'unavailable' | 'deprecated' | 'beta'
  ): Promise<void> {
    try {
      const tool = this.tools.get(toolId);

      if (!tool) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Tool not found',
        });
      }

      tool.status = status;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to update tool status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Unregister tool
   */
  static async unregisterTool(toolId: string): Promise<void> {
    try {
      const tool = this.tools.get(toolId);

      if (!tool) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Tool not found',
        });
      }

      this.tools.delete(toolId);

      // Remove from category index
      const categoryTools = this.toolsByCategory.get(tool.category) || [];
      const index = categoryTools.indexOf(toolId);

      if (index > -1) {
        categoryTools.splice(index, 1);
      }
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to unregister tool: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalTools: number;
    availableTools: number;
    unavailableTools: number;
    betaTools: number;
    categories: number;
  } {
    const tools = Array.from(this.tools.values());

    return {
      totalTools: tools.length,
      availableTools: tools.filter((t) => t.status === 'available').length,
      unavailableTools: tools.filter((t) => t.status === 'unavailable').length,
      betaTools: tools.filter((t) => t.status === 'beta').length,
      categories: this.toolsByCategory.size,
    };
  }
}

/**
 * Export singleton instance
 */
export const aiToolRegistry = AIToolRegistry;
