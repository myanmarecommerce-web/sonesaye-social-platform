/**
 * Backup & Recovery Service
 * Automated database backups and restore procedures
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import { logger } from '../_core/logger';

const execAsync = promisify(exec);

export interface BackupConfig {
  backupDir: string;
  retentionDays: number;
  schedule: string; // cron format
}

export interface BackupInfo {
  filename: string;
  timestamp: string;
  size: number;
  database: string;
}

class BackupService {
  private config: BackupConfig;

  constructor() {
    this.config = {
      backupDir: process.env.BACKUP_DIR || '/backups',
      retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30'),
      schedule: process.env.BACKUP_SCHEDULE || '0 2 * * *', // 2 AM daily
    };
  }

  /**
   * Create database backup
   */
  async createBackup(): Promise<BackupInfo> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backup-${timestamp}.sql.gz`;
      const filepath = path.join(this.config.backupDir, filename);

      // Ensure backup directory exists
      await fs.mkdir(this.config.backupDir, { recursive: true });

      const dbUrl = process.env.DATABASE_URL;
      if (!dbUrl) {
        throw new Error('DATABASE_URL not set');
      }

      logger.info(`Creating database backup: ${filename}`);

      // Extract connection details from DATABASE_URL
      // Format: postgresql://user:password@host:port/database
      const match = dbUrl.match(
        /postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/
      );
      if (!match) {
        throw new Error('Invalid DATABASE_URL format');
      }

      const [, user, password, host, port, database] = match;

      // Create backup using pg_dump
      const command = `PGPASSWORD="${password}" pg_dump -U ${user} -h ${host} -p ${port} ${database} | gzip > ${filepath}`;

      await execAsync(command);

      const stats = await fs.stat(filepath);

      logger.info(`Backup created successfully: ${filename} (${stats.size} bytes)`);

      return {
        filename,
        timestamp,
        size: stats.size,
        database,
      };
    } catch (error) {
      logger.error('Backup creation failed:', error);
      throw error;
    }
  }

  /**
   * List available backups
   */
  async listBackups(): Promise<BackupInfo[]> {
    try {
      const files = await fs.readdir(this.config.backupDir);
      const backups: BackupInfo[] = [];

      for (const file of files) {
        if (file.startsWith('backup-') && file.endsWith('.sql.gz')) {
          const filepath = path.join(this.config.backupDir, file);
          const stats = await fs.stat(filepath);
          const timestamp = file.replace('backup-', '').replace('.sql.gz', '');

          backups.push({
            filename: file,
            timestamp,
            size: stats.size,
            database: process.env.DB_NAME || 'myanmarecommerce',
          });
        }
      }

      return backups.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      logger.error('Failed to list backups:', error);
      return [];
    }
  }

  /**
   * Restore database from backup
   */
  async restoreBackup(filename: string): Promise<void> {
    try {
      const filepath = path.join(this.config.backupDir, filename);

      // Check if backup file exists
      await fs.access(filepath);

      const dbUrl = process.env.DATABASE_URL;
      if (!dbUrl) {
        throw new Error('DATABASE_URL not set');
      }

      // Extract connection details
      const match = dbUrl.match(
        /postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/
      );
      if (!match) {
        throw new Error('Invalid DATABASE_URL format');
      }

      const [, user, password, host, port, database] = match;

      logger.warn(`Restoring database from backup: ${filename}`);

      // Drop existing database and recreate
      const dropCommand = `PGPASSWORD="${password}" psql -U ${user} -h ${host} -p ${port} -c "DROP DATABASE IF EXISTS ${database};"`;
      const createCommand = `PGPASSWORD="${password}" psql -U ${user} -h ${host} -p ${port} -c "CREATE DATABASE ${database};"`;

      await execAsync(dropCommand);
      await execAsync(createCommand);

      // Restore from backup
      const restoreCommand = `gunzip -c ${filepath} | PGPASSWORD="${password}" psql -U ${user} -h ${host} -p ${port} ${database}`;

      await execAsync(restoreCommand);

      logger.info(`Database restored successfully from: ${filename}`);
    } catch (error) {
      logger.error('Database restore failed:', error);
      throw error;
    }
  }

  /**
   * Clean up old backups
   */
  async cleanupOldBackups(): Promise<void> {
    try {
      const backups = await this.listBackups();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

      for (const backup of backups) {
        const backupDate = new Date(backup.timestamp);
        if (backupDate < cutoffDate) {
          const filepath = path.join(this.config.backupDir, backup.filename);
          await fs.unlink(filepath);
          logger.info(`Deleted old backup: ${backup.filename}`);
        }
      }
    } catch (error) {
      logger.error('Backup cleanup failed:', error);
    }
  }

  /**
   * Get backup statistics
   */
  async getBackupStats(): Promise<Record<string, any>> {
    try {
      const backups = await this.listBackups();
      const totalSize = backups.reduce((sum, backup) => sum + backup.size, 0);

      return {
        totalBackups: backups.length,
        totalSize: `${(totalSize / 1024 / 1024).toFixed(2)} MB`,
        latestBackup: backups[0]?.filename || null,
        oldestBackup: backups[backups.length - 1]?.filename || null,
        retentionDays: this.config.retentionDays,
      };
    } catch (error) {
      logger.error('Failed to get backup stats:', error);
      return { error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
}

export const backupService = new BackupService();
