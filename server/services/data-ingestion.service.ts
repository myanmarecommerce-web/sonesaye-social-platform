/**
 * Data Ingestion Service
 * EPIC 8 Phase 4 - Event Ingestion Foundation
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Ingestion Job
 */
export interface IngestionJob {
  id: string;
  sourceId: string;
  status: string;
  recordsProcessed: number;
  recordsFailed: number;
  startedAt?: Date;
  completedAt?: Date;
  errorMessage?: string;
}

/**
 * Data Ingestion Service
 */
export class DataIngestionService {
  private static jobs = new Map<string, IngestionJob>();
  private static failures: Record<string, any>[] = [];
  private static deduplicationCache = new Set<string>();

  /**
   * Create ingestion job
   */
  static async createIngestionJob(sourceId: string): Promise<IngestionJob> {
    try {
      const id = uuidv4();

      const job: IngestionJob = {
        id,
        sourceId,
        status: 'pending',
        recordsProcessed: 0,
        recordsFailed: 0,
      };

      this.jobs.set(id, job);

      return job;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create ingestion job: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Start ingestion job
   */
  static async startIngestionJob(jobId: string): Promise<IngestionJob> {
    try {
      const job = this.jobs.get(jobId);
      if (!job) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Job not found',
        });
      }

      job.status = 'running';
      job.startedAt = new Date();

      return job;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to start ingestion job: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Ingest event with deduplication
   */
  static async ingestEvent(
    jobId: string,
    eventId: string,
    eventData: Record<string, any>
  ): Promise<{ success: boolean; isDuplicate: boolean }> {
    try {
      const job = this.jobs.get(jobId);
      if (!job) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Job not found',
        });
      }

      // Deduplication check
      if (this.deduplicationCache.has(eventId)) {
        return { success: true, isDuplicate: true };
      }

      // Add to deduplication cache
      this.deduplicationCache.add(eventId);
      job.recordsProcessed++;

      return { success: true, isDuplicate: false };
    } catch (error) {
      const job = this.jobs.get(jobId);
      if (job) {
        job.recordsFailed++;
      }

      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to ingest event: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Record ingestion failure
   */
  static async recordFailure(
    jobId: string,
    eventId: string,
    errorCode: string,
    errorMessage: string
  ): Promise<void> {
    try {
      this.failures.push({
        jobId,
        eventId,
        errorCode,
        errorMessage,
        timestamp: new Date(),
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to record failure: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Complete ingestion job
   */
  static async completeIngestionJob(jobId: string): Promise<IngestionJob> {
    try {
      const job = this.jobs.get(jobId);
      if (!job) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Job not found',
        });
      }

      job.status = 'success';
      job.completedAt = new Date();

      return job;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to complete ingestion job: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get job status
   */
  static async getJobStatus(jobId: string): Promise<IngestionJob | undefined> {
    try {
      return this.jobs.get(jobId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get job status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalJobs: number;
    successfulJobs: number;
    totalRecordsProcessed: number;
    totalRecordsFailed: number;
    totalFailures: number;
  } {
    let successfulJobs = 0;
    let totalRecordsProcessed = 0;
    let totalRecordsFailed = 0;

    for (const job of this.jobs.values()) {
      if (job.status === 'success') {
        successfulJobs++;
      }

      totalRecordsProcessed += job.recordsProcessed;
      totalRecordsFailed += job.recordsFailed;
    }

    return {
      totalJobs: this.jobs.size,
      successfulJobs,
      totalRecordsProcessed,
      totalRecordsFailed,
      totalFailures: this.failures.length,
    };
  }
}

/**
 * Export singleton instance
 */
export const dataIngestionService = DataIngestionService;
