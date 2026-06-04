/**
 * Verification Status Router
 * Provides tRPC procedures for checking verification status
 * Used by badge visibility service for efficient lookups
 */

import { z } from 'zod';
import { publicProcedure, router } from '../_core/trpc';
import * as db from '../db';

export const verificationStatusRouter = router({
  /**
   * Get verification status for a single user
   */
  getStatus: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        accountType: z.enum(['user', 'business']).optional().default('user'),
      }),
    )
    .query(async ({ input }: any) => {
      try {
        // For now, return default status
        // In production, this would query the verification_requests table
        return {
          isVerified: false,
          isSuspended: false,
          accountType: input.accountType,
        };
      } catch (error) {
        console.error('Error fetching verification status:', error);
        return {
          isVerified: false,
          isSuspended: false,
          accountType: input.accountType,
        };
      }
    }),

  /**
   * Batch get verification status for multiple users
   * More efficient than individual queries
   */
  getStatusBatch: publicProcedure
    .input(
      z.object({
        userIds: z.array(z.string()),
        accountType: z.enum(['user', 'business']).optional().default('user'),
      }),
    )
    .query(async ({ input }: any) => {
      try {
        // Build result map
        const result: Record<
          string,
          {
            isVerified: boolean;
            isSuspended: boolean;
            accountType: string;
          }
        > = {};

        // Build result for each user ID
        for (const userId of input.userIds) {
          result[userId] = {
            isVerified: false,
            isSuspended: false,
            accountType: input.accountType,
          };
        }

        return result;
      } catch (error) {
        console.error('Error fetching batch verification status:', error);

        // Return default status for all users
        const result: Record<
          string,
          {
            isVerified: boolean;
            isSuspended: boolean;
            accountType: string;
          }
        > = {};

        for (const userId of input.userIds) {
          result[userId] = {
            isVerified: false,
            isSuspended: false,
            accountType: input.accountType,
          };
        }

        return result;
      }
    }),

  /**
   * Check if user should display verified badge
   * Convenience procedure combining visibility logic
   */
  shouldShowBadge: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        accountType: z.enum(['user', 'business']).optional().default('user'),
      }),
    )
    .query(async ({ input }: any) => {
      try {
        // For now, return false
        // In production, this would query the verification_requests table
        return false;
      } catch (error) {
        console.error('Error checking badge visibility:', error);
        return false;
      }
    }),

  /**
   * Batch check if users should display verified badges
   */
  shouldShowBadgeBatch: publicProcedure
    .input(
      z.object({
        userIds: z.array(z.string()),
        accountType: z.enum(['user', 'business']).optional().default('user'),
      }),
    )
    .query(async ({ input }: any) => {
      try {
        // Build result map
        const result: Record<string, boolean> = {};

        // Build result for each user ID
        for (const userId of input.userIds) {
          result[userId] = false;
        }

        return result;
      } catch (error) {
        console.error('Error checking batch badge visibility:', error);

        // Return false for all users
        const result: Record<string, boolean> = {};
        for (const userId of input.userIds) {
          result[userId] = false;
        }

        return result;
      }
    }),
});
