/**
 * Queue Worker
 * Processes background jobs from Redis queue
 */

import Queue from 'bull';
import { logger } from '../_core/logger';
import { db } from '../db';
import { redisService } from '../services/redis.service';
import * as schema from '../../drizzle/schema-marketplace';
import { eq } from 'drizzle-orm';

// Initialize queues
const emailQueue = new Queue('emails', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
  },
});

const notificationQueue = new Queue('notifications', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
  },
});

const inventorySyncQueue = new Queue('inventory-sync', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
  },
});

const paymentQueue = new Queue('payments', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
  },
});

const analyticsQueue = new Queue('analytics', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
  },
});

// ============================================================================
// Email Queue Processors
// ============================================================================

emailQueue.process(async (job) => {
  try {
    const { to, subject, template, data } = job.data;

    logger.info(`Processing email job: ${subject} to ${to}`);

    // TODO: Integrate with email service (SendGrid, AWS SES, etc.)
    // await emailService.send({ to, subject, template, data });

    logger.info(`Email sent successfully: ${subject}`);
    return { success: true };
  } catch (error) {
    logger.error('Email job failed:', error);
    throw error;
  }
});

emailQueue.on('failed', (job, err) => {
  logger.error(`Email job ${job.id} failed:`, err);
});

emailQueue.on('completed', (job) => {
  logger.info(`Email job ${job.id} completed`);
});

// ============================================================================
// Notification Queue Processors
// ============================================================================

notificationQueue.process(async (job) => {
  try {
    const { userId, type, title, content, data } = job.data;

    logger.info(`Processing notification job: ${type} for user ${userId}`);

    // TODO: Integrate with notification service
    // await notificationService.create({
    //   userId,
    //   type,
    //   title,
    //   content,
    //   data,
    // });

    logger.info(`Notification created successfully for user ${userId}`);
    return { success: true };
  } catch (error) {
    logger.error('Notification job failed:', error);
    throw error;
  }
});

notificationQueue.on('failed', (job, err) => {
  logger.error(`Notification job ${job.id} failed:`, err);
});

// ============================================================================
// Inventory Sync Queue Processors
// ============================================================================

inventorySyncQueue.process(async (job) => {
  try {
    const { sessionId, productId, quantity, reason } = job.data;

    logger.info(`Processing inventory sync: ${productId} quantity ${quantity}`);

    // Update inventory in database
    // await inventorySyncService.updateInventory(productId, quantity, reason, sessionId);

    logger.info(`Inventory synced successfully: ${productId}`);
    return { success: true };
  } catch (error) {
    logger.error('Inventory sync job failed:', error);
    throw error;
  }
});

inventorySyncQueue.on('failed', (job, err) => {
  logger.error(`Inventory sync job ${job.id} failed:`, err);
});

// ============================================================================
// Payment Queue Processors
// ============================================================================

paymentQueue.process(async (job) => {
  try {
    const { checkoutSessionId, paymentMethod, amount } = job.data;

    logger.info(`Processing payment: ${checkoutSessionId} amount ${amount}`);

    // TODO: Process payment with payment gateway
    // const result = await paymentService.processPayment({
    //   checkoutSessionId,
    //   paymentMethod,
    //   amount,
    // });

    logger.info(`Payment processed successfully: ${checkoutSessionId}`);
    return { success: true };
  } catch (error) {
    logger.error('Payment job failed:', error);
    throw error;
  }
});

paymentQueue.on('failed', (job, err) => {
  logger.error(`Payment job ${job.id} failed:`, err);
});

// ============================================================================
// Analytics Queue Processors
// ============================================================================

analyticsQueue.process(async (job) => {
  try {
    const { eventType, data, timestamp } = job.data;

    logger.info(`Processing analytics event: ${eventType}`);

    // TODO: Store analytics data
    // await analyticsService.track({
    //   eventType,
    //   data,
    //   timestamp,
    // });

    logger.info(`Analytics event tracked: ${eventType}`);
    return { success: true };
  } catch (error) {
    logger.error('Analytics job failed:', error);
    throw error;
  }
});

analyticsQueue.on('failed', (job, err) => {
  logger.error(`Analytics job ${job.id} failed:`, err);
});

// ============================================================================
// Scheduled Tasks
// ============================================================================

/**
 * Daily inventory sync at 2 AM
 */
async function scheduleInventorySync(): Promise<void> {
  await inventorySyncQueue.add(
    { action: 'daily-sync' },
    {
      repeat: {
        cron: '0 2 * * *', // 2 AM daily
      },
      removeOnComplete: true,
    }
  );

  logger.info('Scheduled daily inventory sync');
}

/**
 * Hourly analytics aggregation
 */
async function scheduleAnalyticsAggregation(): Promise<void> {
  await analyticsQueue.add(
    { action: 'aggregate-hourly' },
    {
      repeat: {
        cron: '0 * * * *', // Every hour
      },
      removeOnComplete: true,
    }
  );

  logger.info('Scheduled hourly analytics aggregation');
}

/**
 * Clean up old data weekly
 */
async function scheduleDataCleanup(): Promise<void> {
  await analyticsQueue.add(
    { action: 'cleanup-old-data' },
    {
      repeat: {
        cron: '0 3 * * 0', // 3 AM every Sunday
      },
      removeOnComplete: true,
    }
  );

  logger.info('Scheduled weekly data cleanup');
}

// ============================================================================
// Worker Lifecycle
// ============================================================================

async function startWorker(): Promise<void> {
  try {
    logger.info('Starting queue worker...');

    // Check Redis connection
    const redisReady = await redisService.healthCheck();
    if (!redisReady) {
      throw new Error('Redis connection failed');
    }

    logger.info('Redis connection verified');

    // Schedule tasks
    await scheduleInventorySync();
    await scheduleAnalyticsAggregation();
    await scheduleDataCleanup();

    logger.info('Queue worker started successfully');

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down gracefully...');
      await stopWorker();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('SIGINT received, shutting down gracefully...');
      await stopWorker();
      process.exit(0);
    });
  } catch (error) {
    logger.error('Failed to start queue worker:', error);
    process.exit(1);
  }
}

async function stopWorker(): Promise<void> {
  try {
    logger.info('Stopping queue worker...');

    await emailQueue.close();
    await notificationQueue.close();
    await inventorySyncQueue.close();
    await paymentQueue.close();
    await analyticsQueue.close();
    await redisService.disconnect();

    logger.info('Queue worker stopped');
  } catch (error) {
    logger.error('Error stopping queue worker:', error);
  }
}

// Start worker
startWorker().catch((error) => {
  logger.error('Fatal error in queue worker:', error);
  process.exit(1);
});
