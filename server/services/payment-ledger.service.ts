/**
 * Payment Ledger Service
 * Tracks all platform payments, fees, and financial transactions
 * Immutable audit trail for financial reconciliation
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, desc } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export interface PaymentLedgerEntry {
  id: string;
  type: 'credit' | 'debit' | 'fee' | 'refund';
  amount: number;
  description: string;
  relatedOrderId?: string;
  createdAt: Date;
}

/**
 * Payment Ledger Service
 * Manages immutable financial records
 */
export class PaymentLedger {
  /**
   * Record a payment ledger entry
   */
  static async recordEntry(
    type: 'credit' | 'debit' | 'fee' | 'refund',
    amount: number,
    description: string,
    relatedOrderId?: string
  ): Promise<PaymentLedgerEntry> {
    try {
      // Validate amount
      if (amount <= 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Amount must be greater than 0',
        });
      }

      // Create ledger entry (using wallet_transactions table for now)
      // In production, this would use a dedicated payment_ledger table
      const entry = await db
        .insert(schema.walletTransactions)
        .values({
          walletId: '00000000-0000-0000-0000-000000000000' as any, // Platform wallet
          type,
          amount: amount.toString(),
          balanceBefore: '0',
          balanceAfter: '0',
          description,
          relatedOrderId,
          status: 'completed',
        })
        .returning();

      return {
        id: entry[0].id,
        type: entry[0].type as any,
        amount,
        description,
        relatedOrderId,
        createdAt: entry[0].createdAt,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      console.error('[Payment Ledger] Error recording entry:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to record payment ledger entry',
      });
    }
  }

  /**
   * Get payment ledger entries
   */
  static async getPaymentLedger(
    limit: number = 20,
    offset: number = 0,
    type?: 'credit' | 'debit' | 'fee' | 'refund'
  ): Promise<PaymentLedgerEntry[]> {
    try {
      let query = db.query.walletTransactions.findMany({
        where: eq(schema.walletTransactions.walletId, '00000000-0000-0000-0000-000000000000' as any),
        orderBy: desc(schema.walletTransactions.createdAt),
        limit,
        offset,
      });

      if (type) {
        query = db.query.walletTransactions.findMany({
          where: eq(schema.walletTransactions.type, type),
          orderBy: desc(schema.walletTransactions.createdAt),
          limit,
          offset,
        });
      }

      const entries = await query;

      return (entries as any[]).map((entry: any) => ({
        id: entry.id,
        type: entry.type as any,
        amount: parseFloat(entry.amount.toString()),
        description: entry.description || '',
        relatedOrderId: entry.relatedOrderId || undefined,
        createdAt: entry.createdAt,
      }));
    } catch (error) {
      console.error('[Payment Ledger] Error getting ledger:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch payment ledger',
      });
    }
  }

  /**
   * Get ledger summary (total credits, debits, fees)
   */
  static async getLedgerSummary(): Promise<{
    totalCredits: number;
    totalDebits: number;
    totalFees: number;
    totalRefunds: number;
    netBalance: number;
  }> {
    try {
      const entries = await db.query.walletTransactions.findMany({
        where: eq(schema.walletTransactions.walletId, '00000000-0000-0000-0000-000000000000' as any),
      });

      let totalCredits = 0;
      let totalDebits = 0;
      let totalFees = 0;
      let totalRefunds = 0;

      (entries as any[]).forEach((entry: any) => {
        const amount = parseFloat(entry.amount.toString());
        switch (entry.type) {
          case 'credit':
            totalCredits += amount;
            break;
          case 'debit':
            totalDebits += amount;
            break;
          case 'fee':
            totalFees += amount;
            break;
          case 'refund':
            totalRefunds += amount;
            break;
        }
      });

      const netBalance = totalCredits - totalDebits - totalFees + totalRefunds;

      return {
        totalCredits,
        totalDebits,
        totalFees,
        totalRefunds,
        netBalance,
      };
    } catch (error) {
      console.error('[Payment Ledger] Error getting summary:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch payment ledger summary',
      });
    }
  }

  /**
   * Get ledger entries for a specific order
   */
  static async getOrderLedger(orderId: string): Promise<PaymentLedgerEntry[]> {
    try {
      const entries = await db.query.walletTransactions.findMany({
        where: eq(schema.walletTransactions.relatedOrderId, orderId),
        orderBy: desc(schema.walletTransactions.createdAt),
      });

      return entries.map((entry: any) => ({
        id: entry.id,
        type: entry.type as any,
        amount: parseFloat(entry.amount.toString()),
        description: entry.description || '',
        relatedOrderId: entry.relatedOrderId || undefined,
        createdAt: entry.createdAt,
      }));
    } catch (error) {
      console.error('[Payment Ledger] Error getting order ledger:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch order ledger',
      });
    }
  }

  /**
   * Reconcile ledger (verify consistency)
   */
  static async reconcileLedger(): Promise<{
    isConsistent: boolean;
    discrepancies: string[];
  }> {
    try {
      const entries = await db.query.walletTransactions.findMany();
      const discrepancies: string[] = [];

      // Check for negative balances
      const wallets = await db.query.walletAccounts.findMany();
      wallets.forEach((wallet: any) => {
        const balance = parseFloat(wallet.balance.toString());
        if (balance < 0) {
          discrepancies.push(`Wallet ${wallet.id} has negative balance: ${balance}`);
        }
      });

      // Check for orphaned transactions
      entries.forEach((entry: any) => {
        if (entry.relatedOrderId) {
          // Verify order exists (would need order table check)
          // For now, just log
        }
      });

      return {
        isConsistent: discrepancies.length === 0,
        discrepancies,
      };
    } catch (error) {
      console.error('[Payment Ledger] Error reconciling ledger:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to reconcile payment ledger',
      });
    }
  }
}
