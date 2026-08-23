/**
 * Data Storage Abstraction Service
 * EPIC 8 Phase 10 - Storage Abstraction
 */

import { TRPCError } from '@trpc/server';

/**
 * Storage Zone
 */
export type StorageZone = 'raw' | 'validated' | 'curated' | 'archive';

/**
 * Storage Adapter Interface
 */
export interface StorageAdapter {
  name: string;
  write(zone: StorageZone, key: string, data: Record<string, any>): Promise<void>;
  read(zone: StorageZone, key: string): Promise<Record<string, any> | null>;
  delete(zone: StorageZone, key: string): Promise<void>;
  list(zone: StorageZone): Promise<string[]>;
}

/**
 * In-Memory Storage Adapter
 */
class InMemoryStorageAdapter implements StorageAdapter {
  name = 'in-memory';
  private storage = new Map<string, Record<string, any>>();

  async write(zone: StorageZone, key: string, data: Record<string, any>): Promise<void> {
    this.storage.set(`${zone}:${key}`, data);
  }

  async read(zone: StorageZone, key: string): Promise<Record<string, any> | null> {
    return this.storage.get(`${zone}:${key}`) || null;
  }

  async delete(zone: StorageZone, key: string): Promise<void> {
    this.storage.delete(`${zone}:${key}`);
  }

  async list(zone: StorageZone): Promise<string[]> {
    const keys: string[] = [];

    for (const key of this.storage.keys()) {
      if (key.startsWith(`${zone}:`)) {
        keys.push(key.substring(`${zone}:`.length));
      }
    }

    return keys;
  }
}

/**
 * Data Storage Abstraction Service
 */
export class DataStorageAbstractionService {
  private static adapters = new Map<string, StorageAdapter>();
  private static defaultAdapter: StorageAdapter;

  static {
    const inMemoryAdapter = new InMemoryStorageAdapter();
    this.adapters.set('in-memory', inMemoryAdapter);
    this.defaultAdapter = inMemoryAdapter;
  }

  /**
   * Register storage adapter
   */
  static async registerAdapter(adapter: StorageAdapter): Promise<void> {
    try {
      this.adapters.set(adapter.name, adapter);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to register adapter: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Write data
   */
  static async writeData(
    zone: StorageZone,
    key: string,
    data: Record<string, any>,
    adapterName?: string
  ): Promise<void> {
    try {
      const adapter = adapterName ? this.adapters.get(adapterName) : this.defaultAdapter;

      if (!adapter) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Adapter not found: ${adapterName}`,
        });
      }

      await adapter.write(zone, key, data);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to write data: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Read data
   */
  static async readData(
    zone: StorageZone,
    key: string,
    adapterName?: string
  ): Promise<Record<string, any> | null> {
    try {
      const adapter = adapterName ? this.adapters.get(adapterName) : this.defaultAdapter;

      if (!adapter) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Adapter not found: ${adapterName}`,
        });
      }

      return await adapter.read(zone, key);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to read data: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Delete data
   */
  static async deleteData(zone: StorageZone, key: string, adapterName?: string): Promise<void> {
    try {
      const adapter = adapterName ? this.adapters.get(adapterName) : this.defaultAdapter;

      if (!adapter) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Adapter not found: ${adapterName}`,
        });
      }

      await adapter.delete(zone, key);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to delete data: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * List data in zone
   */
  static async listData(zone: StorageZone, adapterName?: string): Promise<string[]> {
    try {
      const adapter = adapterName ? this.adapters.get(adapterName) : this.defaultAdapter;

      if (!adapter) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Adapter not found: ${adapterName}`,
        });
      }

      return await adapter.list(zone);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to list data: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get available adapters
   */
  static getAvailableAdapters(): string[] {
    return Array.from(this.adapters.keys());
  }
}

/**
 * Export singleton instance
 */
export const dataStorageAbstractionService = DataStorageAbstractionService;
