import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { CRMService } from '../services/crm.service';
import { InventoryService } from '../services/inventory.service';
import { AccountingService } from '../services/accounting.service';
import { SalesService } from '../services/sales.service';
import { BusinessAnalyticsService } from '../services/business-analytics.service';
import { ReportGeneratorService } from '../services/report-generator.service';

export const businessSuiteRouter = router({
  // CRM Procedures
  createCustomer: protectedProcedure
    .input(z.object({
      name: z.string(),
      email: z.string().email().optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      country: z.string().optional(),
      postalCode: z.string().optional(),
      segment: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      return CRMService.createCustomer(ctx.user.id, input);
    }),

  getCustomers: protectedProcedure
    .input(z.object({
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ ctx, input }) => {
      return CRMService.getCustomers(ctx.user.id, input.limit, input.offset);
    }),

  searchCustomers: protectedProcedure
    .input(z.object({
      query: z.string(),
      limit: z.number().default(20),
      offset: z.number().default(0),
    }))
    .query(async ({ ctx, input }) => {
      return CRMService.searchCustomers(ctx.user.id, input.query, input.limit, input.offset);
    }),

  getCustomerAnalytics: protectedProcedure
    .query(async ({ ctx }) => {
      return CRMService.getCustomerAnalytics(ctx.user.id);
    }),

  // Inventory Procedures
  createInventoryItem: protectedProcedure
    .input(z.object({
      productId: z.string(),
      warehouseId: z.string().optional(),
      quantity: z.number(),
      reorderLevel: z.number().optional(),
      reorderQuantity: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      return InventoryService.createInventoryItem(ctx.user.id, input);
    }),

  getInventorySummary: protectedProcedure
    .query(async ({ ctx }) => {
      return InventoryService.getInventorySummary(ctx.user.id);
    }),

  getLowStockItems: protectedProcedure
    .query(async ({ ctx }) => {
      return InventoryService.getLowStockItems(ctx.user.id);
    }),

  // Sales Procedures
  createOrder: protectedProcedure
    .input(z.object({
      customerId: z.string().optional(),
      items: z.array(z.object({
        productId: z.string(),
        quantity: z.number(),
        unitPrice: z.number(),
      })),
      taxAmount: z.number().optional(),
      discountAmount: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      return SalesService.createOrder(ctx.user.id, input);
    }),

  getOrders: protectedProcedure
    .input(z.object({
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ ctx, input }) => {
      return SalesService.getOrders(ctx.user.id, input.limit, input.offset);
    }),

  getSalesMetrics: protectedProcedure
    .query(async ({ ctx }) => {
      return SalesService.getSalesMetrics(ctx.user.id);
    }),

  // Analytics Procedures
  getDashboardSummary: protectedProcedure
    .query(async ({ ctx }) => {
      return BusinessAnalyticsService.getDashboardSummary(ctx.user.id);
    }),

  getKPISummary: protectedProcedure
    .input(z.object({
      days: z.number().default(30),
    }))
    .query(async ({ ctx, input }) => {
      return BusinessAnalyticsService.getKPISummary(ctx.user.id, input.days);
    }),

  getRevenueTrends: protectedProcedure
    .input(z.object({
      days: z.number().default(90),
    }))
    .query(async ({ ctx, input }) => {
      return BusinessAnalyticsService.getRevenueTrends(ctx.user.id, input.days);
    }),

  getCustomerLifetimeValue: protectedProcedure
    .query(async ({ ctx }) => {
      return BusinessAnalyticsService.getCustomerLifetimeValue(ctx.user.id);
    }),

  // Report Procedures
  generateSalesReport: protectedProcedure
    .input(z.object({
      startDate: z.date(),
      endDate: z.date(),
    }))
    .query(async ({ ctx, input }) => {
      return ReportGeneratorService.generateSalesReport(ctx.user.id, input.startDate, input.endDate);
    }),

  generateRevenueReport: protectedProcedure
    .input(z.object({
      startDate: z.date(),
      endDate: z.date(),
    }))
    .query(async ({ ctx, input }) => {
      return ReportGeneratorService.generateRevenueReport(ctx.user.id, input.startDate, input.endDate);
    }),

  generateFinancialReport: protectedProcedure
    .input(z.object({
      startDate: z.date(),
      endDate: z.date(),
    }))
    .query(async ({ ctx, input }) => {
      return ReportGeneratorService.generateFinancialReport(ctx.user.id, input.startDate, input.endDate);
    }),

  generateCustomerReport: protectedProcedure
    .query(async ({ ctx }) => {
      return ReportGeneratorService.generateCustomerReport(ctx.user.id);
    }),

  generateInventoryReport: protectedProcedure
    .query(async ({ ctx }) => {
      return ReportGeneratorService.generateInventoryReport(ctx.user.id);
    }),

  exportReportAsJSON: protectedProcedure
    .input(z.object({
      reportType: z.enum(['sales', 'revenue', 'financial', 'customer', 'inventory']),
      startDate: z.date().optional(),
      endDate: z.date().optional(),
    }))
    .query(async ({ ctx, input }) => {
      let report: any;

      switch (input.reportType) {
        case 'sales':
          report = await ReportGeneratorService.generateSalesReport(
            ctx.user.id,
            input.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            input.endDate || new Date()
          );
          break;
        case 'revenue':
          report = await ReportGeneratorService.generateRevenueReport(
            ctx.user.id,
            input.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            input.endDate || new Date()
          );
          break;
        case 'financial':
          report = await ReportGeneratorService.generateFinancialReport(
            ctx.user.id,
            input.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            input.endDate || new Date()
          );
          break;
        case 'customer':
          report = await ReportGeneratorService.generateCustomerReport(ctx.user.id);
          break;
        case 'inventory':
          report = await ReportGeneratorService.generateInventoryReport(ctx.user.id);
          break;
      }

      return {
        data: ReportGeneratorService.exportToJSON(report),
        filename: `${input.reportType}-report-${new Date().toISOString().split('T')[0]}.json`,
      };
    }),

  exportReportAsCSV: protectedProcedure
    .input(z.object({
      reportType: z.enum(['sales', 'revenue', 'financial', 'customer', 'inventory']),
      startDate: z.date().optional(),
      endDate: z.date().optional(),
    }))
    .query(async ({ ctx, input }) => {
      let report: any;

      switch (input.reportType) {
        case 'sales':
          report = await ReportGeneratorService.generateSalesReport(
            ctx.user.id,
            input.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            input.endDate || new Date()
          );
          break;
        case 'customer':
          report = await ReportGeneratorService.generateCustomerReport(ctx.user.id);
          break;
        case 'inventory':
          report = await ReportGeneratorService.generateInventoryReport(ctx.user.id);
          break;
        default:
          throw new Error('CSV export not supported for this report type');
      }

      return {
        data: ReportGeneratorService.exportToCSV(report),
        filename: `${input.reportType}-report-${new Date().toISOString().split('T')[0]}.csv`,
      };
    }),
});
