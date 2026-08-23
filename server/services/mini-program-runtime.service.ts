/**
 * Mini Program Runtime Service
 * Application lifecycle, manifest, and configuration management
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Application Manifest
 */
export interface ApplicationManifest {
  id: string;
  name: string;
  version: string;
  description?: string;
  icon?: string;
  permissions: string[];
  capabilities: string[];
  entryPoint: string;
  metadata?: Record<string, any>;
}

/**
 * Mini Program Runtime
 */
export interface MiniProgramRuntime {
  id: string;
  miniProgramId: string;
  manifest: ApplicationManifest;
  status: string;
  version: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Mini Program Runtime Service
 */
export class MiniProgramRuntimeService {
  private static runtimes = new Map<string, MiniProgramRuntime>();
  private static manifests = new Map<string, ApplicationManifest>();

  /**
   * Create runtime
   */
  static async createRuntime(
    miniProgramId: string,
    manifest: ApplicationManifest,
    version: string
  ): Promise<MiniProgramRuntime> {
    try {
      const id = uuidv4();
      const now = new Date();

      const runtime: MiniProgramRuntime = {
        id,
        miniProgramId,
        manifest,
        status: 'created',
        version,
        createdAt: now,
        updatedAt: now,
      };

      this.runtimes.set(id, runtime);
      this.manifests.set(manifest.id, manifest);

      return runtime;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create runtime: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get runtime
   */
  static async getRuntime(id: string): Promise<MiniProgramRuntime | undefined> {
    try {
      return this.runtimes.get(id);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get runtime: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get runtime by mini program
   */
  static async getRuntimeByMiniProgram(miniProgramId: string): Promise<MiniProgramRuntime | undefined> {
    try {
      for (const runtime of this.runtimes.values()) {
        if (runtime.miniProgramId === miniProgramId) {
          return runtime;
        }
      }

      return undefined;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get runtime: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Initialize runtime
   */
  static async initializeRuntime(id: string): Promise<MiniProgramRuntime | undefined> {
    try {
      const runtime = this.runtimes.get(id);
      if (!runtime) return undefined;

      runtime.status = 'initialized';
      runtime.updatedAt = new Date();

      return runtime;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to initialize runtime: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Start runtime
   */
  static async startRuntime(id: string): Promise<MiniProgramRuntime | undefined> {
    try {
      const runtime = this.runtimes.get(id);
      if (!runtime) return undefined;

      runtime.status = 'running';
      runtime.updatedAt = new Date();

      return runtime;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to start runtime: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Stop runtime
   */
  static async stopRuntime(id: string): Promise<MiniProgramRuntime | undefined> {
    try {
      const runtime = this.runtimes.get(id);
      if (!runtime) return undefined;

      runtime.status = 'stopped';
      runtime.updatedAt = new Date();

      return runtime;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to stop runtime: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Validate manifest
   */
  static async validateManifest(manifest: ApplicationManifest): Promise<boolean> {
    try {
      if (!manifest.name || !manifest.version || !manifest.entryPoint) {
        return false;
      }

      return true;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to validate manifest: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalRuntimes: number;
    runningRuntimes: number;
    stoppedRuntimes: number;
  } {
    let runningRuntimes = 0;
    let stoppedRuntimes = 0;

    for (const runtime of this.runtimes.values()) {
      if (runtime.status === 'running') runningRuntimes++;
      if (runtime.status === 'stopped') stoppedRuntimes++;
    }

    return {
      totalRuntimes: this.runtimes.size,
      runningRuntimes,
      stoppedRuntimes,
    };
  }
}

/**
 * Export singleton instance
 */
export const miniProgramRuntimeService = MiniProgramRuntimeService;
