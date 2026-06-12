/**
 * Wallet Service
 * Manages user wallet accounts and transactions
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, desc } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export interface WalletBalance {
  balance: number;
  currency: string;
  status: string;
}

export interface WalletTransaction {
  id: string;
  type: 'credit' | 'debit' | 'refund';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description?: string;
  relatedOrderId?: string;
  status: string;
  createdAt: Date;
}

/**
 * Wallet Service
 */
export class WalletService {
  /**
   * Initialize wallet for new user
   */
  static async initializeWallet(userId: string, initialBalance: number = 0): Promise<any> {
    try {
      // Check if wallet already exists
      const existingWallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (existingWallet) {
        return existingWallet;
      }

      // Create new wallet
      const wallet = await db
        .insert(schema.walletAccounts)
        .values({
          userId: userId as any,
          balance: initialBalance.toString(),
          currency: 'MMK',
          status: 'active',
        })
        .returning();

      return wallet[0];
    } catch (error) {
      console.error('[Wallet] Error initializing wallet:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to initialize wallet',
      });
    }
  }

  /**
   * Get wallet balance
   */
  static async getBalance(userId: string): Promise<WalletBalance> {
    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        // Auto-initialize if not exists
        const newWallet = await this.initializeWallet(userId);
        return {
          balance: parseFloat(newWallet.balance.toString()),
          currency: newWallet.currency,
          status: newWallet.status,
        };
      }

      return {
        balance: parseFloat(wallet.balance.toString()),
        currency: wallet.currency,
        status: wallet.status,
      };
    } catch (error) {
      console.error('[Wallet] Error getting balance:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch wallet balance',
      });
    }
  }

  /**
   * Add credit to wallet (top-up, refund, etc)
   */
  static async addCredit(
    userId: string,
    amount: number,
    description: string,
    relatedOrderId?: string
  ): Promise<WalletTransaction> {
    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Wallet not found',
        });
      }

      if (wallet.status !== 'active') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Wallet is not active',
        });
      }

      const balanceBefore = parseFloat(wallet.balance.toString());
      const balanceAfter = balanceBefore + amount;

      // Update balance
      await db
        .update(schema.walletAccounts)
        .set({
          balance: balanceAfter.toString(),
          updatedAt: new Date(),
        })
        .where(eq(schema.walletAccounts.id, wallet.id));

      // Record transaction
      const transaction = await db
        .insert(schema.walletTransactions)
        .values({
          walletId: wallet.id,
          type: 'credit',
          amount: amount.toString(),
          balanceBefore: balanceBefore.toString(),
          balanceAfter: balanceAfter.toString(),
          description,
          relatedOrderId,
          status: 'completed',
        })
        .returning();

      return this.formatTransaction(transaction[0]);
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      console.error('[Wallet] Error adding credit:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add credit',
      });
    }
  }

  /**
   * Deduct from wallet (payment)
   */
  static async deduct(
    userId: string,
    amount: number,
    description: string,
    relatedOrderId?: string
  ): Promise<WalletTransaction> {
    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Wallet not found',
        });
      }

      if (wallet.status !== 'active') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Wallet is not active',
        });
      }

      const balanceBefore = parseFloat(wallet.balance.toString());

      if (balanceBefore < amount) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Insufficient wallet balance',
        });
      }

      const balanceAfter = balanceBefore - amount;

      // Update balance
      await db
        .update(schema.walletAccounts)
        .set({
          balance: balanceAfter.toString(),
          updatedAt: new Date(),
        })
        .where(eq(schema.walletAccounts.id, wallet.id));

      // Record transaction
      const transaction = await db
        .insert(schema.walletTransactions)
        .values({
          walletId: wallet.id,
          type: 'debit',
          amount: amount.toString(),
          balanceBefore: balanceBefore.toString(),
          balanceAfter: balanceAfter.toString(),
          description,
          relatedOrderId,
          status: 'completed',
        })
        .returning();

      return this.formatTransaction(transaction[0]);
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      console.error('[Wallet] Error deducting from wallet:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to deduct from wallet',
      });
    }
  }

  /**
   * Process refund
   */
  static async processRefund(
    userId: string,
    amount: number,
    reason: string,
    relatedOrderId?: string
  ): Promise<WalletTransaction> {
    return this.addCredit(userId, amount, `Refund: ${reason}`, relatedOrderId);
  }

  /**
   * Get transaction history
   */
  static async getTransactionHistory(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<WalletTransaction[]> {
    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        return [];
      }

      const transactions = await db.query.walletTransactions.findMany({
        where: eq(schema.walletTransactions.walletId, wallet.id),
        orderBy: desc(schema.walletTransactions.createdAt),
        limit,
        offset,
      });

      return transactions.map((t: any) => this.formatTransaction(t));
    } catch (error) {
      console.error('[Wallet] Error fetching transaction history:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch transaction history',
      });
    }
  }

  /**
   * Get wallet statistics
   */
  static async getStatistics(userId: string) {
    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        return {
          balance: 0,
          totalTransactions: 0,
          totalCredit: 0,
          totalDebit: 0,
          lastTransactionAt: null,
        };
      }

      const transactions = await db.query.walletTransactions.findMany({
        where: eq(schema.walletTransactions.walletId, wallet.id),
      });

      const totalCredit = transactions
        .filter((t: any) => t.type === 'credit' || t.type === 'refund')
        .reduce((sum: number, t: any) => sum + parseFloat((t as any).amount?.toString() || '0'), 0);

      const totalDebit = transactions
        .filter((t: any) => t.type === 'debit')
        .reduce((sum: number, t: any) => sum + parseFloat((t as any).amount?.toString() || '0'), 0);

      const lastTransaction = transactions.length > 0 ? transactions[0] : null;

      return {
        balance: parseFloat(wallet.balance.toString()),
        totalTransactions: transactions.length,
        totalCredit,
        totalDebit,
        lastTransactionAt: lastTransaction?.createdAt || null,
      };
    } catch (error) {
      console.error('[Wallet] Error getting statistics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch wallet statistics',
      });
    }
  }

  /**
   * Freeze wallet
   */
  static async freezeWallet(userId: string, reason: string): Promise<void> {
    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Wallet not found',
        });
      }

      await db
        .update(schema.walletAccounts)
        .set({
          status: 'frozen',
          updatedAt: new Date(),
        })
        .where(eq(schema.walletAccounts.id, wallet.id));

      console.log(`[Wallet] Wallet frozen for user ${userId}: ${reason}`);
    } catch (error) {
      console.error('[Wallet] Error freezing wallet:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to freeze wallet',
      });
    }
  }

  /**
   * Unfreeze wallet
   */
  static async unfreezeWallet(userId: string): Promise<void> {
    try {
      const wallet = await db.query.walletAccounts.findFirst({
        where: eq(schema.walletAccounts.userId, userId as any),
      });

      if (!wallet) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Wallet not found',
        });
      }

      await db
        .update(schema.walletAccounts)
        .set({
          status: 'active',
          updatedAt: new Date(),
        })
        .where(eq(schema.walletAccounts.id, wallet.id));

      console.log(`[Wallet] Wallet unfrozen for user ${userId}`);
    } catch (error) {
      console.error('[Wallet] Error unfreezing wallet:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to unfreeze wallet',
      });
    }
  }

  /**
   * Format transaction for API response
   */
  private static formatTransaction(transaction: any): WalletTransaction {
    return {
      id: transaction.id,
      type: transaction.type,
      amount: parseFloat(transaction.amount.toString()),
      balanceBefore: parseFloat(transaction.balanceBefore.toString()),
      balanceAfter: parseFloat(transaction.balanceAfter.toString()),
      description: transaction.description,
      relatedOrderId: transaction.relatedOrderId,
      status: transaction.status,
      createdAt: transaction.createdAt,
    };
  }
}
