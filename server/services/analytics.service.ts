/**
 * Analytics Service
 * Comprehensive business analytics and reporting
 * Data source: wallet_transactions (source of truth)
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, gte, lte, desc, sql } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export interface DailyRevenue {
  date: string;
  revenue: number;
  transactions: number;
  averageTransaction: number;
}

export interface SellerPerformance {
  sellerId: string;
  sellerName: string;
  totalSales: number;
  totalRevenue: number;
  averageOrderValue: number;
  productCount: number;
  rating: number;
}

export interface ProductSalesRanking {
  productId: string;
  productName: string;
  salesCount: number;
  totalRevenue: number;
  averagePrice: number;
  trend: 'up' | 'down' | 'stable';
}

export interface RevenueBreakdown {
  wallet: number;
  card: number;
  bank: number;
  other: number;
}

export interface InventoryMetrics {
  productId: string;
  productName: string;
  currentStock: number;
  soldCount: number;
  stockTurnover: number;
  daysToStockout: number;
  reorderLevel: number;
}

export interface CustomerSegment {
  segmentName: string;
  customerCount: number;
  totalSpent: number;
  averageOrderValue: number;
  purchaseFrequency: number;
}

export class AnalyticsService {
  /**
   * Get daily revenue for date range
   */
  static async getDailyRevenue(
    startDate: Date,
    endDate: Date
  ): Promise<DailyRevenue[]> {
    try {
      const results = await db.query.walletTransactions.findMany({
        where: (t: any) => ({
          ...eq(t.type, 'debit'),
          ...gte(t.createdAt, startDate),
          ...lte(t.createdAt, endDate),
        }),
      });

      // Group by date
      const grouped = new Map<string, { revenue: number; count: number }>();

      (results as any[]).forEach((tx) => {
        const date = new Date(tx.createdAt).toISOString().split('T')[0];
        const existing = grouped.get(date) || { revenue: 0, count: 0 };
        existing.revenue += parseFloat(tx.amount.toString());
        existing.count += 1;
        grouped.set(date, existing);
      });

      // Convert to array
      return Array.from(grouped.entries()).map(([date, data]) => ({
        date,
        revenue: data.revenue,
        transactions: data.count,
        averageTransaction: data.revenue / data.count,
      }));
    } catch (error) {
      console.error('[Analytics] Error getting daily revenue:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch daily revenue',
      });
    }
  }

  /**
   * Get seller performance metrics
   */
  static async getSellerPerformance(): Promise<SellerPerformance[]> {
    try {
      // This would require joining with orders and sellers table
      // For now, return mock data structure
      const sellers: SellerPerformance[] = [];

      // In production, this would aggregate from:
      // - wallet_transactions (revenue)
      // - orders (sales count)
      // - marketplace_products (product count)
      // - user_profiles (seller info, rating)

      return sellers;
    } catch (error) {
      console.error('[Analytics] Error getting seller performance:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch seller performance',
      });
    }
  }

  /**
   * Get product sales ranking
   */
  static async getProductSalesRanking(limit: number = 10): Promise<ProductSalesRanking[]> {
    try {
      // This would require joining with orders and products table
      const products: ProductSalesRanking[] = [];

      // In production, this would aggregate from:
      // - orders (sales count, revenue)
      // - marketplace_products (product info, price)

      return products;
    } catch (error) {
      console.error('[Analytics] Error getting product sales ranking:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch product sales ranking',
      });
    }
  }

  /**
   * Get revenue breakdown by payment method
   */
  static async getRevenueBreakdown(
    startDate: Date,
    endDate: Date
  ): Promise<RevenueBreakdown> {
    try {
      const transactions = await db.query.walletTransactions.findMany({
        where: (t: any) => ({
          ...eq(t.type, 'debit'),
          ...gte(t.createdAt, startDate),
          ...lte(t.createdAt, endDate),
        }),
      });

      const breakdown: RevenueBreakdown = {
        wallet: 0,
        card: 0,
        bank: 0,
        other: 0,
      };

      // Aggregate by payment method (would need additional metadata)
      (transactions as any[]).forEach((tx) => {
        const amount = parseFloat(tx.amount.toString());
        // Default to wallet for now
        breakdown.wallet += amount;
      });

      return breakdown;
    } catch (error) {
      console.error('[Analytics] Error getting revenue breakdown:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch revenue breakdown',
      });
    }
  }

  /**
   * Get inventory metrics
   */
  static async getInventoryMetrics(): Promise<InventoryMetrics[]> {
    try {
      // This would require joining with products and orders
      const metrics: InventoryMetrics[] = [];

      // In production, this would calculate:
      // - currentStock (from inventory)
      // - soldCount (from orders)
      // - stockTurnover (sold / average stock)
      // - daysToStockout (current stock / daily sales rate)
      // - reorderLevel (average daily sales * lead time)

      return metrics;
    } catch (error) {
      console.error('[Analytics] Error getting inventory metrics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch inventory metrics',
      });
    }
  }

  /**
   * Get customer segments
   */
  static async getCustomerSegments(): Promise<CustomerSegment[]> {
    try {
      // This would require analyzing purchase patterns
      const segments: CustomerSegment[] = [
        {
          segmentName: 'High Value',
          customerCount: 0,
          totalSpent: 0,
          averageOrderValue: 0,
          purchaseFrequency: 0,
        },
        {
          segmentName: 'Regular',
          customerCount: 0,
          totalSpent: 0,
          averageOrderValue: 0,
          purchaseFrequency: 0,
        },
        {
          segmentName: 'Occasional',
          customerCount: 0,
          totalSpent: 0,
          averageOrderValue: 0,
          purchaseFrequency: 0,
        },
      ];

      return segments;
    } catch (error) {
      console.error('[Analytics] Error getting customer segments:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch customer segments',
      });
    }
  }

  /**
   * Get total revenue summary
   */
  static async getTotalRevenueSummary(
    startDate: Date,
    endDate: Date
  ): Promise<{
    totalRevenue: number;
    totalTransactions: number;
    averageTransaction: number;
    platformFees: number;
  }> {
    try {
      const transactions = await db.query.walletTransactions.findMany({
        where: (t: any) => ({
          ...gte(t.createdAt, startDate),
          ...lte(t.createdAt, endDate),
        }),
      });

      let totalRevenue = 0;
      let totalFees = 0;
      let debitCount = 0;

      (transactions as any[]).forEach((tx) => {
        const amount = parseFloat(tx.amount.toString());
        if (tx.type === 'debit') {
          totalRevenue += amount;
          debitCount += 1;
        } else if (tx.type === 'fee') {
          totalFees += amount;
        }
      });

      return {
        totalRevenue,
        totalTransactions: debitCount,
        averageTransaction: debitCount > 0 ? totalRevenue / debitCount : 0,
        platformFees: totalFees,
      };
    } catch (error) {
      console.error('[Analytics] Error getting revenue summary:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch revenue summary',
      });
    }
  }

  /**
   * Get growth metrics (month-over-month)
   */
  static async getGrowthMetrics(
    currentStart: Date,
    currentEnd: Date,
    previousStart: Date,
    previousEnd: Date
  ): Promise<{
    currentRevenue: number;
    previousRevenue: number;
    growthPercentage: number;
    growthTrend: 'up' | 'down' | 'stable';
  }> {
    try {
      const currentSummary = await this.getTotalRevenueSummary(currentStart, currentEnd);
      const previousSummary = await this.getTotalRevenueSummary(previousStart, previousEnd);

      const growthPercentage =
        previousSummary.totalRevenue > 0
          ? ((currentSummary.totalRevenue - previousSummary.totalRevenue) /
              previousSummary.totalRevenue) *
            100
          : 0;

      let growthTrend: 'up' | 'down' | 'stable' = 'stable';
      if (growthPercentage > 5) growthTrend = 'up';
      else if (growthPercentage < -5) growthTrend = 'down';

      return {
        currentRevenue: currentSummary.totalRevenue,
        previousRevenue: previousSummary.totalRevenue,
        growthPercentage,
        growthTrend,
      };
    } catch (error) {
      console.error('[Analytics] Error getting growth metrics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch growth metrics',
      });
    }
  }

  /**
   * Get top customers
   */
  static async getTopCustomers(limit: number = 10): Promise<
    Array<{
      userId: string;
      userName: string;
      totalSpent: number;
      orderCount: number;
      lastOrderDate: Date;
    }>
  > {
    try {
      // This would require joining with users and orders
      return [];
    } catch (error) {
      console.error('[Analytics] Error getting top customers:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch top customers',
      });
    }
  }

  /**
   * Get low stock alerts
   */
  static async getLowStockAlerts(threshold: number = 10): Promise<
    Array<{
      productId: string;
      productName: string;
      currentStock: number;
      threshold: number;
      reorderQuantity: number;
    }>
  > {
    try {
      // This would require checking inventory levels
      return [];
    } catch (error) {
      console.error('[Analytics] Error getting low stock alerts:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch low stock alerts',
      });
    }
  }
}
