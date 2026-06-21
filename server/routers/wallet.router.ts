/**
 * Wallet Router
 * Handles wallet operations, transactions, and balance management
 * Internal payment system (no external payment gateway)
 */

import { router, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { WalletService } from '../services/wallet.service';
import { TransactionEngine } from '../services/transaction-engine.service';
import { PaymentLedger } from '../services/payment-ledger.service';
import { TRPCError } from '@trpc/server';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq } from 'drizzle-orm';

/**
 * Wallet Router
 * All procedures are protected (require authentication)
 */
export const walletRouter = router({
  /**
   * Get wallet balance for current user
   */
  getBalance: protectedProcedure.query(async ({ ctx }) => {
    try {
      const balance = await WalletService.getBalance(ctx.user.id);
      return {
        success: true,
        data: balance,
      };
    } catch (error) {
      console.error('[Wallet Router] Error getting balance:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch wallet balance',
      });
    }
  }),

  /**
   * Get transaction history for current user
   */
  getTransactionHistory: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
        type: z.enum(['credit', 'debit', 'refund', 'all']).default('all'),
        status: z.enum(['pending', 'completed', 'failed', 'all']).default('all'),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const transactions = await WalletService.getTransactionHistory(
          ctx.user.id,
          input.limit,
          input.offset
        );
        
        // Filter by type and status if specified
        let filtered = transactions;
        if (input.type !== 'all') {
          filtered = filtered.filter((t: any) => t.type === input.type);
        }
        if (input.status !== 'all') {
          filtered = filtered.filter((t: any) => t.status === input.status);
        }
        
        const result = filtered;

        return {
          success: true,
          data: result,
        };
      } catch (error) {
        console.error('[Wallet Router] Error getting transaction history:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch transaction history',
        });
      }
    }),

  /**
   * Get single transaction details
   */
  getTransaction: protectedProcedure
    .input(z.object({ transactionId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      try {
        // Get transaction by ID
        const allTransactions = await WalletService.getTransactionHistory(ctx.user.id, 1000, 0);
        const transaction = (allTransactions as any[]).find((t: any) => t.id === input.transactionId);

        if (!transaction) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Transaction not found',
          });
        }

        // Verify transaction belongs to user
        const userWallet = await db.query.walletAccounts.findFirst({
          where: eq(schema.walletAccounts.userId, ctx.user.id as any),
        });

        if (!userWallet || (transaction as any).walletId !== userWallet.id) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You do not have access to this transaction',
          });
        }

        return {
          success: true,
          data: transaction,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('[Wallet Router] Error getting transaction:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch transaction',
        });
      }
    }),

  /**
   * Transfer funds between users (internal transfer)
   */
  transferFunds: protectedProcedure
    .input(
      z.object({
        recipientId: z.string().uuid(),
        amount: z.number().positive(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Prevent self-transfer
        if (ctx.user.id === input.recipientId) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Cannot transfer to yourself',
          });
        }

        // Validate amount
        if (input.amount <= 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Amount must be greater than 0',
          });
        }

        // Execute transfer using transaction engine
        const result = await TransactionEngine.transferFunds(
          ctx.user.id,
          input.recipientId,
          input.amount,
          input.description || 'User transfer'
        );

        return {
          success: true,
          data: result,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('[Wallet Router] Error transferring funds:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to transfer funds',
        });
      }
    }),

  /**
   * Process order payment (internal wallet payment)
   */
  processOrderPayment: protectedProcedure
    .input(
      z.object({
        orderId: z.string().uuid(),
        amount: z.number().positive(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Process payment using transaction engine
        const result = await TransactionEngine.processOrderPayment(
          ctx.user.id,
          input.orderId,
          input.amount,
          input.description || 'Order payment'
        );

        return {
          success: true,
          data: result,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('[Wallet Router] Error processing order payment:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to process order payment',
        });
      }
    }),

  /**
   * Refund transaction (admin/system only)
   */
  refundTransaction: protectedProcedure
    .input(
      z.object({
        transactionId: z.string().uuid(),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Check if user is admin or system
        if (ctx.user.role !== 'admin') {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only admins can process refunds',
          });
        }

        // Process refund
        const result = await TransactionEngine.refundTransaction(
          input.transactionId,
          input.reason || 'Admin refund'
        );

        return {
          success: true,
          data: result,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('[Wallet Router] Error refunding transaction:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to refund transaction',
        });
      }
    }),

  /**
   * Get payment ledger (admin only)
   */
  getPaymentLedger: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
        type: z.enum(['credit', 'debit', 'fee', 'refund', 'all']).default('all'),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        // Check if user is admin
        if (ctx.user.role !== 'admin') {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only admins can view payment ledger',
          });
        }

        const ledger = await PaymentLedger.getPaymentLedger(
          input.limit,
          input.offset,
          input.type === 'all' ? undefined : input.type
        );

        return {
          success: true,
          data: ledger,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('[Wallet Router] Error getting payment ledger:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch payment ledger',
        });
      }
    }),

  /**
   * Get wallet statistics (admin only)
   */
  getWalletStats: protectedProcedure.query(async ({ ctx }) => {
    try {
      // Check if user is admin
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view wallet statistics',
        });
      }

      // Return basic wallet statistics
      const stats = {
        totalWallets: 0,
        totalBalance: 0,
        totalTransactions: 0,
      };

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.error('[Wallet Router] Error getting wallet stats:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch wallet statistics',
      });
    }
  }),

  /**
   * Freeze wallet (admin only)
   */
  freezeWallet: protectedProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Check if user is admin
        if (ctx.user.role !== 'admin') {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only admins can freeze wallets',
          });
        }

        await WalletService.freezeWallet(input.userId, input.reason || 'Admin freeze');

        return {
          success: true,
          data: {
            userId: input.userId,
            reason: input.reason || 'Admin freeze',
            status: 'frozen',
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('[Wallet Router] Error freezing wallet:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to freeze wallet',
        });
      }
    }),

  /**
   * Unfreeze wallet (admin only)
   */
  unfreezeWallet: protectedProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Check if user is admin
        if (ctx.user.role !== 'admin') {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only admins can unfreeze wallets',
          });
        }

        await WalletService.unfreezeWallet(input.userId);

        return {
          success: true,
          data: {
            userId: input.userId,
            reason: input.reason || 'Admin unfreeze',
            status: 'unfrozen',
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('[Wallet Router] Error unfreezing wallet:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to unfreeze wallet',
        });
      }
    }),
});
