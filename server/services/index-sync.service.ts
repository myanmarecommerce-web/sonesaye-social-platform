/**
 * Index Synchronization Service
 *
 * Manages synchronization between content and search index:
 * - Create indexing
 * - Update indexing
 * - Delete indexing
 * - Rebuild indexing
 * - Incremental updates
 */

import { SearchDocument, SearchContentType, SearchIndexService } from "./search-index.service";

export interface SyncOperation {
  id: string;
  type: "create" | "update" | "delete" | "rebuild";
  contentType: SearchContentType;
  contentId?: string;
  timestamp: number;
  status: "pending" | "processing" | "completed" | "failed";
  success?: boolean;
  error?: string;
  duration?: number;
}

export interface SyncStats {
  totalOperations: number;
  completedOperations: number;
  failedOperations: number;
  pendingOperations: number;
  averageDuration: number;
  lastSync: number;
}

/**
 * Index Synchronization Service
 */
export class IndexSyncService {
  private indexService: SearchIndexService;
  private operations: Map<string, SyncOperation> = new Map();
  private operationHistory: SyncOperation[] = [];
  private stats: SyncStats = {
    totalOperations: 0,
    completedOperations: 0,
    failedOperations: 0,
    pendingOperations: 0,
    averageDuration: 0,
    lastSync: 0,
  };

  constructor(indexService: SearchIndexService) {
    this.indexService = indexService;
  }

  /**
   * Create document in index
   */
  async createDocument(document: SearchDocument): Promise<SyncOperation> {
    const operation: SyncOperation = {
      id: `create-${Date.now()}-${Math.random()}`,
      type: "create",
      contentType: document.type,
      contentId: document.id,
      timestamp: Date.now(),
      status: "pending",
      success: false,
    };

    this.operations.set(operation.id, operation);
    this.stats.totalOperations++;
    this.stats.pendingOperations++;

    try {
      operation.status = "processing";
      const startTime = Date.now();

      // Index document
      const result = this.indexService.indexDocument(document);

      if (!result.success) {
        throw new Error(result.error || "Indexing failed");
      }

      operation.status = "completed";
      operation.success = true;
      operation.duration = Date.now() - startTime;
      this.stats.completedOperations++;
      this.stats.pendingOperations--;
      this.stats.lastSync = Date.now();
    } catch (error) {
      operation.status = "failed";
      operation.success = false;
      operation.error = error instanceof Error ? error.message : "Unknown error";
      this.stats.failedOperations++;
      this.stats.pendingOperations--;
    }

    this.operationHistory.push(operation);
    this.updateStats();

    return operation;
  }

  /**
   * Update document in index
   */
  async updateDocument(document: SearchDocument): Promise<SyncOperation> {
    const operation: SyncOperation = {
      id: `update-${Date.now()}-${Math.random()}`,
      type: "update",
      contentType: document.type,
      contentId: document.id,
      timestamp: Date.now(),
      status: "pending",
      success: false,
    };

    this.operations.set(operation.id, operation);
    this.stats.totalOperations++;
    this.stats.pendingOperations++;

    try {
      operation.status = "processing";
      const startTime = Date.now();

      // Update document
      const result = this.indexService.updateDocument(document);

      if (!result.success) {
        throw new Error(result.error || "Update failed");
      }

      operation.status = "completed";
      operation.success = true;
      operation.duration = Date.now() - startTime;
      this.stats.completedOperations++;
      this.stats.pendingOperations--;
      this.stats.lastSync = Date.now();
    } catch (error) {
      operation.status = "failed";
      operation.success = false;
      operation.error = error instanceof Error ? error.message : "Unknown error";
      this.stats.failedOperations++;
      this.stats.pendingOperations--;
    }

    this.operationHistory.push(operation);
    this.updateStats();

    return operation;
  }

  /**
   * Delete document from index
   */
  async deleteDocument(type: SearchContentType, documentId: string): Promise<SyncOperation> {
    const operation: SyncOperation = {
      id: `delete-${Date.now()}-${Math.random()}`,
      type: "delete",
      contentType: type,
      contentId: documentId,
      timestamp: Date.now(),
      status: "pending",
      success: false,
    };

    this.operations.set(operation.id, operation);
    this.stats.totalOperations++;
    this.stats.pendingOperations++;

    try {
      operation.status = "processing";
      const startTime = Date.now();

      // Delete document
      const result = this.indexService.deleteDocument(type, documentId);

      if (!result.success) {
        throw new Error(result.error || "Deletion failed");
      }

      operation.status = "completed";
      operation.success = true;
      operation.duration = Date.now() - startTime;
      this.stats.completedOperations++;
      this.stats.pendingOperations--;
      this.stats.lastSync = Date.now();
    } catch (error) {
      operation.status = "failed";
      operation.success = false;
      operation.error = error instanceof Error ? error.message : "Unknown error";
      this.stats.failedOperations++;
      this.stats.pendingOperations--;
    }

    this.operationHistory.push(operation);
    this.updateStats();

    return operation;
  }

  /**
   * Rebuild index from scratch
   */
  async rebuildIndex(documents: SearchDocument[]): Promise<SyncOperation> {
    const operation: SyncOperation = {
      id: `rebuild-${Date.now()}-${Math.random()}`,
      type: "rebuild",
      contentType: "post", // Generic type for rebuild
      timestamp: Date.now(),
      status: "pending",
      success: false,
    };

    this.operations.set(operation.id, operation);
    this.stats.totalOperations++;
    this.stats.pendingOperations++;

    try {
      operation.status = "processing";
      const startTime = Date.now();

      // Rebuild index
      const result = this.indexService.rebuildIndex(documents);

      if (!result.success) {
        throw new Error(`Rebuild failed: ${result.count}/${documents.length} documents indexed`);
      }

      operation.status = "completed";
      operation.success = true;
      operation.duration = result.duration;
      this.stats.completedOperations++;
      this.stats.pendingOperations--;
      this.stats.lastSync = Date.now();
    } catch (error) {
      operation.status = "failed";
      operation.success = false;
      operation.error = error instanceof Error ? error.message : "Unknown error";
      this.stats.failedOperations++;
      this.stats.pendingOperations--;
    }

    this.operationHistory.push(operation);
    this.updateStats();

    return operation;
  }

  /**
   * Batch create documents
   */
  async batchCreateDocuments(documents: SearchDocument[]): Promise<SyncOperation[]> {
    return Promise.all(documents.map((doc) => this.createDocument(doc)));
  }

  /**
   * Batch update documents
   */
  async batchUpdateDocuments(documents: SearchDocument[]): Promise<SyncOperation[]> {
    return Promise.all(documents.map((doc) => this.updateDocument(doc)));
  }

  /**
   * Batch delete documents
   */
  async batchDeleteDocuments(
    deletions: Array<{ type: SearchContentType; id: string }>
  ): Promise<SyncOperation[]> {
    return Promise.all(deletions.map((d) => this.deleteDocument(d.type, d.id)));
  }

  /**
   * Get operation status
   */
  getOperationStatus(operationId: string): SyncOperation | undefined {
    return this.operations.get(operationId);
  }

  /**
   * Get operation history
   */
  getOperationHistory(limit?: number): SyncOperation[] {
    return limit ? this.operationHistory.slice(-limit) : this.operationHistory;
  }

  /**
   * Get operations by type
   */
  getOperationsByType(type: "create" | "update" | "delete" | "rebuild"): SyncOperation[] {
    return this.operationHistory.filter((op) => op.type === type);
  }

  /**
   * Get operations by status
   */
  getOperationsByStatus(status: "pending" | "processing" | "completed" | "failed"): SyncOperation[] {
    return this.operationHistory.filter((op) => op.status === status);
  }

  /**
   * Get sync statistics
   */
  getStats(): SyncStats {
    return { ...this.stats };
  }

  /**
   * Clear operation history
   */
  clearHistory(): void {
    this.operationHistory = [];
  }

  /**
   * Retry failed operations
   */
  async retryFailedOperations(): Promise<SyncOperation[]> {
    const failedOps = this.getOperationsByStatus("failed");
    const retryResults: SyncOperation[] = [];

    for (const op of failedOps) {
      if (op.type === "create" && op.contentId) {
        // Note: In real implementation, would fetch document from database
        // For now, just mark as requiring manual retry
      } else if (op.type === "update" && op.contentId) {
        // Similar handling
      } else if (op.type === "delete" && op.contentId) {
        // Similar handling
      }
    }

    return retryResults;
  }

  /**
   * Get pending operations count
   */
  getPendingCount(): number {
    return this.stats.pendingOperations;
  }

  /**
   * Get failed operations count
   */
  getFailedCount(): number {
    return this.stats.failedOperations;
  }

  /**
   * Private helper methods
   */

  private updateStats(): void {
    const completed = this.operationHistory.filter((op) => op.status === "completed");
    const failed = this.operationHistory.filter((op) => op.status === "failed");
    const pending = this.operationHistory.filter((op) => op.status === "pending");

    this.stats.completedOperations = completed.length;
    this.stats.failedOperations = failed.length;
    this.stats.pendingOperations = pending.length;

    // Calculate average duration
    const durations = completed
      .filter((op) => op.duration !== undefined)
      .map((op) => op.duration!);
    this.stats.averageDuration =
      durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  }
}

// Export factory function
export function createIndexSyncService(indexService: SearchIndexService): IndexSyncService {
  return new IndexSyncService(indexService);
}
