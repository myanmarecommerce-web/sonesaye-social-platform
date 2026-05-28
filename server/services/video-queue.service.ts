import Queue from 'bull';
import { getDb } from '../db';
import { videoProcessingJobs, reels } from '../../drizzle/schema-reels';
import { eq, and } from 'drizzle-orm';
import {
  transcodeVideoToHLS,
  generateThumbnail,
  compressVideo,
  extractVideoMetadata,
  validateVideoFile,
} from './video-transcoding.service';
import { storagePut } from '../storage';
import * as fs from 'fs/promises';

// ============================================================================
// QUEUE SETUP
// ============================================================================

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const videoTranscodeQueue = new Queue('video-transcode', redisUrl);
export const videoThumbnailQueue = new Queue('video-thumbnail', redisUrl);
export const videoCompressQueue = new Queue('video-compress', redisUrl);

// ============================================================================
// QUEUE CONFIGURATION
// ============================================================================

// Transcode queue
videoTranscodeQueue.process(5, async (job: any) => {
  return processTranscodeJob(job);
});

videoTranscodeQueue.on('completed', (job: any) => {
  console.log(`✅ Transcode job ${job.id} completed`);
});

videoTranscodeQueue.on('failed', (job: any, err: any) => {
  console.error(`❌ Transcode job ${job.id} failed:`, err.message);
});

videoTranscodeQueue.on('progress', (job: any, progress: any) => {
  console.log(`📊 Transcode job ${job.id} progress: ${progress}%`);
});

// Thumbnail queue
videoThumbnailQueue.process(10, async (job: any) => {
  return processThumbnailJob(job);
});

videoThumbnailQueue.on('completed', (job: any) => {
  console.log(`✅ Thumbnail job ${job.id} completed`);
});

videoThumbnailQueue.on('failed', (job: any, err: any) => {
  console.error(`❌ Thumbnail job ${job.id} failed:`, err.message);
});

// Compress queue
videoCompressQueue.process(3, async (job: any) => {
  return processCompressJob(job);
});

videoCompressQueue.on('completed', (job: any) => {
  console.log(`✅ Compress job ${job.id} completed`);
});

videoCompressQueue.on('failed', (job: any, err: any) => {
  console.error(`❌ Compress job ${job.id} failed:`, err.message);
});

// ============================================================================
// JOB PROCESSORS
// ============================================================================

/**
 * Process video transcoding job
 */
async function processTranscodeJob(job: any) {
  const { reelId, inputPath } = job.data;
  const db = await getDb();

  if (!db) throw new Error('Database connection failed');

  try {
    // Update job status
    await updateJobStatus(db, reelId, 'transcode', 'processing');

    // Validate video
    const validation = await validateVideoFile(inputPath);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    // Transcode to HLS
    const results = await transcodeVideoToHLS(inputPath, reelId, (progress) => {
      job.progress(progress);
    });

    // Get master playlist URL (first result's URL without quality suffix)
    const masterUrl = results[0].playlistUrl.replace(/\/360p\//, '/');

    // Update reel with video URL
    await db
      .update(reels)
      .set({
        videoUrl: masterUrl,
        status: 'ready',
      })
      .where(eq(reels.id, reelId));

    // Update job status
    await updateJobStatus(db, reelId, 'transcode', 'completed');

    return { success: true, masterUrl };
  } catch (error) {
    console.error('Transcode job error:', error);
    await updateJobStatus(db, reelId, 'transcode', 'failed', String(error));
    throw error;
  }
}

/**
 * Process thumbnail generation job
 */
async function processThumbnailJob(job: any) {
  const { reelId, inputPath } = job.data;
  const db = await getDb();

  if (!db) throw new Error('Database connection failed');

  try {
    // Update job status
    await updateJobStatus(db, reelId, 'thumbnail', 'processing');

    // Generate thumbnail
    const thumbnailBuffer = await generateThumbnail(inputPath, 0, 320, 180);

    // Upload to storage
    const { url: thumbnailUrl } = await storagePut(
      `reels/${reelId}/thumbnail.jpg`,
      thumbnailBuffer,
      'image/jpeg',
    );

    // Update reel with thumbnail URL
    await db
      .update(reels)
      .set({
        thumbnailUrl,
      })
      .where(eq(reels.id, reelId));

    // Update job status
    await updateJobStatus(db, reelId, 'thumbnail', 'completed');

    return { success: true, thumbnailUrl };
  } catch (error) {
    console.error('Thumbnail job error:', error);
    await updateJobStatus(db, reelId, 'thumbnail', 'failed', String(error));
    throw error;
  }
}

/**
 * Process video compression job
 */
async function processCompressJob(job: any) {
  const { reelId, inputPath, quality = 'medium' } = job.data;
  const db = await getDb();

  if (!db) throw new Error('Database connection failed');

  try {
    // Update job status
    await updateJobStatus(db, reelId, 'compress', 'processing');

    // Compress video
    const outputPath = `/tmp/${reelId}-compressed.mp4`;
    const result = await compressVideo(inputPath, outputPath, quality, (progress) => {
      job.progress(progress);
    });

    // Upload compressed video
    const compressedBuffer = await fs.readFile(outputPath);
    const { url: compressedUrl } = await storagePut(
      `reels/${reelId}/compressed.mp4`,
      compressedBuffer,
      'video/mp4',
    );

    // Update reel with compressed video URL
    await db
      .update(reels)
      .set({
        originalVideoUrl: compressedUrl,
      })
      .where(eq(reels.id, reelId));

    // Clean up
    await fs.unlink(outputPath).catch(() => {});

    // Update job status
    await updateJobStatus(db, reelId, 'compress', 'completed');

    return { success: true, compressedUrl };
  } catch (error) {
    console.error('Compress job error:', error);
    await updateJobStatus(db, reelId, 'compress', 'failed', String(error));
    throw error;
  }
}

// ============================================================================
// JOB MANAGEMENT
// ============================================================================

/**
 * Add transcode job to queue
 */
export async function addTranscodeJob(reelId: string, inputPath: string, priority: number = 0) {
  try {
    const job = await videoTranscodeQueue.add(
      { reelId, inputPath },
      {
        priority,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    console.log(`✅ Transcode job added: ${job.id}`);
    return job.id;
  } catch (error) {
    console.error('Error adding transcode job:', error);
    throw error;
  }
}

/**
 * Add thumbnail job to queue
 */
export async function addThumbnailJob(reelId: string, inputPath: string, priority: number = 0) {
  try {
    const job = await videoThumbnailQueue.add(
      { reelId, inputPath },
      {
        priority,
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    console.log(`✅ Thumbnail job added: ${job.id}`);
    return job.id;
  } catch (error) {
    console.error('Error adding thumbnail job:', error);
    throw error;
  }
}

/**
 * Add compress job to queue
 */
export async function addCompressJob(
  reelId: string,
  inputPath: string,
  quality: 'low' | 'medium' | 'high' = 'medium',
  priority: number = 0,
) {
  try {
    const job = await videoCompressQueue.add(
      { reelId, inputPath, quality },
      {
        priority,
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    console.log(`✅ Compress job added: ${job.id}`);
    return job.id;
  } catch (error) {
    console.error('Error adding compress job:', error);
    throw error;
  }
}

/**
 * Get job status
 */
export async function getJobStatus(jobId: string, queueType: 'transcode' | 'thumbnail' | 'compress') {
  try {
    const queue =
      queueType === 'transcode'
        ? videoTranscodeQueue
        : queueType === 'thumbnail'
          ? videoThumbnailQueue
          : videoCompressQueue;

    const job = await queue.getJob(jobId);
    if (!job) return null;

    return {
      id: job.id,
      status: await job.getState(),
      progress: job.progress(),
      attempts: job.attemptsMade,
      failedReason: job.failedReason,
    };
  } catch (error) {
    console.error('Error getting job status:', error);
    return null;
  }
}

/**
 * Cancel job
 */
export async function cancelJob(jobId: string, queueType: 'transcode' | 'thumbnail' | 'compress') {
  try {
    const queue =
      queueType === 'transcode'
        ? videoTranscodeQueue
        : queueType === 'thumbnail'
          ? videoThumbnailQueue
          : videoCompressQueue;

    const job = await queue.getJob(jobId);
    if (job) {
      await job.remove();
      console.log(`✅ Job ${jobId} cancelled`);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error cancelling job:', error);
    return false;
  }
}

// ============================================================================
// QUEUE STATISTICS
// ============================================================================

/**
 * Get queue statistics
 */
export async function getQueueStats() {
  try {
    const transcodeStats = await videoTranscodeQueue.getJobCounts();
    const thumbnailStats = await videoThumbnailQueue.getJobCounts();
    const compressStats = await videoCompressQueue.getJobCounts();

    return {
      transcode: transcodeStats,
      thumbnail: thumbnailStats,
      compress: compressStats,
    };
  } catch (error) {
    console.error('Error getting queue stats:', error);
    return null;
  }
}

/**
 * Clear queue
 */
export async function clearQueue(queueType: 'transcode' | 'thumbnail' | 'compress' | 'all') {
  try {
    if (queueType === 'all') {
      await videoTranscodeQueue.clean(0);
      await videoThumbnailQueue.clean(0);
      await videoCompressQueue.clean(0);
    } else {
      const queue =
        queueType === 'transcode'
          ? videoTranscodeQueue
          : queueType === 'thumbnail'
            ? videoThumbnailQueue
            : videoCompressQueue;
      await queue.clean(0);
    }
    console.log(`✅ Queue cleared: ${queueType}`);
  } catch (error) {
    console.error('Error clearing queue:', error);
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Update job status in database
 */
async function updateJobStatus(
  db: any,
  reelId: string,
  jobType: string,
  status: string,
  errorMessage?: string,
) {
  try {
    const progress = status === 'completed' ? 100 : status === 'processing' ? 50 : 0;

    await db
      .update(videoProcessingJobs)
      .set({
        status,
        progress,
        errorMessage,
        startedAt: status === 'processing' ? new Date() : undefined,
        completedAt: status === 'completed' ? new Date() : undefined,
      })
      .where(
        and(
          eq(videoProcessingJobs.reelId, reelId),
          eq(videoProcessingJobs.jobType, jobType),
        ),
      );
  } catch (error) {
    console.error('Error updating job status:', error);
  }
}

/**
 * Process all jobs for a reel
 */
export async function processReelJobs(reelId: string, inputPath: string) {
  try {
    // Add jobs in sequence
    const transcodeJobId = await addTranscodeJob(reelId, inputPath, 10);
    const thumbnailJobId = await addThumbnailJob(reelId, inputPath, 5);
    const compressJobId = await addCompressJob(reelId, inputPath, 'medium', 1);

    return {
      transcodeJobId,
      thumbnailJobId,
      compressJobId,
    };
  } catch (error) {
    console.error('Error processing reel jobs:', error);
    throw error;
  }
}

/**
 * Wait for job completion
 */
export async function waitForJobCompletion(
  jobId: string,
  queueType: 'transcode' | 'thumbnail' | 'compress',
  timeout: number = 3600000, // 1 hour
): Promise<boolean> {
  try {
    const queue =
      queueType === 'transcode'
        ? videoTranscodeQueue
        : queueType === 'thumbnail'
          ? videoThumbnailQueue
          : videoCompressQueue;

    const job = await queue.getJob(jobId);
    if (!job) return false;

    await job.finished();
    return true;
  } catch (error) {
    console.error('Error waiting for job completion:', error);
    return false;
  }
}

// ============================================================================
// CLEANUP
// ============================================================================

/**
 * Close all queues
 */
export async function closeQueues() {
  try {
    await videoTranscodeQueue.close();
    await videoThumbnailQueue.close();
    await videoCompressQueue.close();
    console.log('✅ All queues closed');
  } catch (error) {
    console.error('Error closing queues:', error);
  }
}
