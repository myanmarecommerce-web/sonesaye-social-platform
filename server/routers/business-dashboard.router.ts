/**
 * Business Dashboard Router
 * tRPC endpoints for business analytics and metrics
 */

import { router, protectedProcedure, adminProcedure } from '../_core/trpc';
import { z } from 'zod';
import { AnalyticsService } from '../services/analytics.service';
import { ReportingService } from '../services/reporting.service';
import { TRPCError } from '@trpc/server';

export const businessDashboardRouter = router({
  /**
   * Get revenue overview for admin dashboard
   */
  getRevenueOverview: adminProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input }) => {
      try {
        const [summary, breakdown, growth] = await Promise.all([
          AnalyticsService.getTotalRevenueSummary(input.startDate, input.endDate),
          AnalyticsService.getRevenueBreakdown(input.startDate, input.endDate),
          AnalyticsService.getGrowthMetrics(
            input.startDate,
            input.endDate,
            new Date(input.startDate.getTime() - (input.endDate.getTime() - input.startDate.getTime())),
            input.startDate
          ),
        ]);

        return {
          totalRevenue: summary.totalRevenue,
          totalTransactions: summary.totalTransactions,
          averageTransaction: summary.averageTransaction,
          platformFees: summary.platformFees,
          breakdown,
          growth,
        };
      } catch (error) {
        console.error('[BusinessDashboard] Error getting revenue overview:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch revenue overview',
        });
      }
    }),

  /**
   * Get sales analytics
   */
  getSalesAnalytics: adminProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        limit: z.number().optional().default(10),
      })
    )
    .query(async ({ input }) => {
      try {
        const [dailyRevenue, topProducts, topSellers] = await Promise.all([
          AnalyticsService.getDailyRevenue(input.startDate, input.endDate),
          AnalyticsService.getProductSalesRanking(input.limit),
          AnalyticsService.getSellerPerformance(),
        ]);

        return {
          dailyRevenue,
          topProducts,
          topSellers: topSellers.slice(0, input.limit),
        };
      } catch (error) {
        console.error('[BusinessDashboard] Error getting sales analytics:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch sales analytics',
        });
      }
    }),

  /**
   * Get inventory analytics
   */
  getInventoryAnalytics: adminProcedure.query(async () => {
    try {
      const [inventory, lowStockAlerts] = await Promise.all([
        AnalyticsService.getInventoryMetrics(),
        AnalyticsService.getLowStockAlerts(10),
      ]);

      return {
        inventory,
        lowStockAlerts,
        totalProducts: inventory.length,
        productsLowStock: lowStockAlerts.length,
      };
    } catch (error) {
      console.error('[BusinessDashboard] Error getting inventory analytics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch inventory analytics',
      });
    }
  }),

  /**
   * Get top products
   */
  getTopProducts: adminProcedure
    .input(
      z.object({
        limit: z.number().optional().default(10),
      })
    )
    .query(async ({ input }) => {
      try {
        return await AnalyticsService.getProductSalesRanking(input.limit);
      } catch (error) {
        console.error('[BusinessDashboard] Error getting top products:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch top products',
        });
      }
    }),

  /**
   * Get seller performance
   */
  getSellerPerformance: adminProcedure.query(async () => {
    try {
      return await AnalyticsService.getSellerPerformance();
    } catch (error) {
      console.error('[BusinessDashboard] Error getting seller performance:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch seller performance',
      });
    }
  }),

  /**
   * Get platform metrics
   */
  getPlatformMetrics: adminProcedure.query(async () => {
    try {
      const [segments, topCustomers] = await Promise.all([
        AnalyticsService.getCustomerSegments(),
        AnalyticsService.getTopCustomers(10),
      ]);

      return {
        customerSegments: segments,
        topCustomers,
      };
    } catch (error) {
      console.error('[BusinessDashboard] Error getting platform metrics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch platform metrics',
      });
    }
  }),

  /**
   * Export revenue report (CSV)
   */
  exportRevenueReportCSV: adminProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input }) => {
      try {
        const csvBuffer = await ReportingService.generateRevenueReportCSV(
          input.startDate,
          input.endDate
        );

        return {
          data: csvBuffer.toString('base64'),
          filename: `revenue-report-${input.startDate.toISOString().split('T')[0]}.csv`,
          mimeType: 'text/csv',
        };
      } catch (error) {
        console.error('[BusinessDashboard] Error exporting revenue report:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to export revenue report',
        });
      }
    }),

  /**
   * Export seller performance report (CSV)
   */
  exportSellerPerformanceReportCSV: adminProcedure.query(async () => {
    try {
      const csvBuffer = await ReportingService.generateSellerPerformanceReportCSV();

      return {
        data: csvBuffer.toString('base64'),
        filename: `seller-performance-${new Date().toISOString().split('T')[0]}.csv`,
        mimeType: 'text/csv',
      };
    } catch (error) {
      console.error('[BusinessDashboard] Error exporting seller report:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to export seller report',
      });
    }
  }),

  /**
   * Export tax report (CSV)
   */
  exportTaxReportCSV: adminProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input }) => {
      try {
        const csvBuffer = await ReportingService.generateTaxReportCSV(
          input.startDate,
          input.endDate
        );

        return {
          data: csvBuffer.toString('base64'),
          filename: `tax-report-${input.startDate.toISOString().split('T')[0]}.csv`,
          mimeType: 'text/csv',
        };
      } catch (error) {
        console.error('[BusinessDashboard] Error exporting tax report:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to export tax report',
        });
      }
    }),

  /**
   * Export revenue report as markdown (for PDF conversion)
   */
  exportRevenueReportMarkdown: adminProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input }) => {
      try {
        const markdown = await ReportingService.generateRevenueReportMarkdown(
          input.startDate,
          input.endDate
        );

        return {
          data: markdown,
          filename: `revenue-report-${input.startDate.toISOString().split('T')[0]}.md`,
          mimeType: 'text/markdown',
        };
      } catch (error) {
        console.error('[BusinessDashboard] Error exporting markdown report:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to export markdown report',
        });
      }
    }),
});
