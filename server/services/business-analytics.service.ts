import { db } from '../db';
import {
  businessMetrics,
  productAnalytics,
  customerAnalytics,
  salesOrders,
  customers,
} from '../../drizzle/schema-business-suite';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export class BusinessAnalyticsService {
  /**
   * Record daily metrics
   */
  static async recordDailyMetrics(userId: string, data: {
    totalRevenue: number;
    totalExpenses: number;
    totalOrders: number;
    totalCustomers: number;
    date?: Date;
  }) {
    const date = data.date || new Date();
    date.setHours(0, 0, 0, 0);

    const averageOrderValue = data.totalOrders > 0 ? data.totalRevenue / data.totalOrders : 0;
    const conversionRate = data.totalCustomers > 0 ? (data.totalOrders / data.totalCustomers) * 100 : 0;

    const metric = await db.insert(businessMetrics).values({
      id: uuidv4(),
      userId,
      date,
      totalRevenue: data.totalRevenue.toString(),
      totalExpenses: data.totalExpenses.toString(),
      totalOrders: data.totalOrders,
      totalCustomers: data.totalCustomers,
      averageOrderValue: averageOrderValue.toString(),
      conversionRate: conversionRate.toString(),
    }).returning();

    return metric[0];
  }

  /**
   * Get metrics for date range
   */
  static async getMetricsForDateRange(userId: string, startDate: Date, endDate: Date) {
    const metrics = await db.select()
      .from(businessMetrics)
      .where(
        and(
          eq(businessMetrics.userId, userId),
          gte(businessMetrics.date, startDate),
          lte(businessMetrics.date, endDate)
        )
      )
      .orderBy(businessMetrics.date);

    return metrics;
  }

  /**
   * Get KPI summary
   */
  static async getKPISummary(userId: string, days = 30) {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

    const metrics = await this.getMetricsForDateRange(userId, startDate, endDate);

    const totalRevenue = metrics.reduce((sum: number, m: any) => sum + parseFloat(m.totalRevenue || '0'), 0);
    const totalExpenses = metrics.reduce((sum: number, m: any) => sum + parseFloat(m.totalExpenses || '0'), 0);
    const totalOrders = metrics.reduce((sum: number, m: any) => sum + (m.totalOrders || 0), 0);
    const totalCustomers = metrics.reduce((sum: number, m: any) => sum + (m.totalCustomers || 0), 0);

    const avgRevenue = metrics.length > 0 ? totalRevenue / metrics.length : 0;
    const avgOrders = metrics.length > 0 ? totalOrders / metrics.length : 0;
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    return {
      period: { days, startDate, endDate },
      revenue: {
        total: totalRevenue,
        average: avgRevenue,
        expenses: totalExpenses,
        netProfit,
        profitMargin,
      },
      orders: {
        total: totalOrders,
        average: avgOrders,
      },
      customers: {
        total: totalCustomers,
      },
      metrics,
    };
  }

  /**
   * Record product analytics
   */
  static async recordProductAnalytics(userId: string, productId: string, data: {
    views: number;
    clicks: number;
    purchases: number;
    revenue: number;
    date?: Date;
  }) {
    const date = data.date || new Date();
    date.setHours(0, 0, 0, 0);

    const analytics = await db.insert(productAnalytics).values({
      id: uuidv4(),
      userId,
      productId,
      date,
      views: data.views,
      clicks: data.clicks,
      purchases: data.purchases,
      revenue: data.revenue.toString(),
    }).returning();

    return analytics[0];
  }

  /**
   * Get product performance
   */
  static async getProductPerformance(userId: string, startDate: Date, endDate: Date) {
    const analytics = await db.select()
      .from(productAnalytics)
      .where(
        and(
          eq(productAnalytics.userId, userId),
          gte(productAnalytics.date, startDate),
          lte(productAnalytics.date, endDate)
        )
      );

    const productMap: Record<string, any> = {};

    analytics.forEach((a: any) => {
      if (!productMap[a.productId]) {
        productMap[a.productId] = {
          productId: a.productId,
          views: 0,
          clicks: 0,
          purchases: 0,
          revenue: 0,
          clickThroughRate: 0,
          conversionRate: 0,
        };
      }

      productMap[a.productId].views += a.views;
      productMap[a.productId].clicks += a.clicks;
      productMap[a.productId].purchases += a.purchases;
      productMap[a.productId].revenue += parseFloat(a.revenue || '0');
    });

    // Calculate rates
    Object.values(productMap).forEach((p: any) => {
      p.clickThroughRate = p.views > 0 ? (p.clicks / p.views) * 100 : 0;
      p.conversionRate = p.clicks > 0 ? (p.purchases / p.clicks) * 100 : 0;
    });

    return Object.values(productMap).sort((a: any, b: any) => b.revenue - a.revenue);
  }

  /**
   * Record customer analytics
   */
  static async recordCustomerAnalytics(userId: string, customerId: string, data: {
    purchases: number;
    revenue: number;
    date?: Date;
  }) {
    const date = data.date || new Date();
    date.setHours(0, 0, 0, 0);

    const analytics = await db.insert(customerAnalytics).values({
      id: uuidv4(),
      userId,
      customerId,
      date,
      purchases: data.purchases,
      revenue: data.revenue.toString(),
      lastPurchaseDate: new Date(),
    }).returning();

    return analytics[0];
  }

  /**
   * Get customer lifetime value
   */
  static async getCustomerLifetimeValue(userId: string) {
    const allCustomers = await db.select()
      .from(customers)
      .where(eq(customers.userId, userId));

    const totalLTV = allCustomers.reduce((sum: number, c: any) => sum + parseFloat(c.totalSpent || '0'), 0);
    const avgLTV = allCustomers.length > 0 ? totalLTV / allCustomers.length : 0;

    const topCustomers = allCustomers
      .sort((a: any, b: any) => parseFloat(b.totalSpent || '0') - parseFloat(a.totalSpent || '0'))
      .slice(0, 10);

    return {
      totalCustomers: allCustomers.length,
      totalLTV,
      averageLTV: avgLTV,
      topCustomers,
    };
  }

  /**
   * Get customer segmentation analytics
   */
  static async getCustomerSegmentationAnalytics(userId: string) {
    const allCustomers = await db.select()
      .from(customers)
      .where(eq(customers.userId, userId));

    const segments: Record<string, any> = {
      vip: { count: 0, revenue: 0, avgSpent: 0 },
      regular: { count: 0, revenue: 0, avgSpent: 0 },
      inactive: { count: 0, revenue: 0, avgSpent: 0 },
    };

    allCustomers.forEach((c: any) => {
      const spent = parseFloat(c.totalSpent || '0');
      const segment = c.segment?.toLowerCase() || 'regular';

      if (segment === 'vip') {
        segments.vip.count++;
        segments.vip.revenue += spent;
      } else if (segment === 'inactive') {
        segments.inactive.count++;
        segments.inactive.revenue += spent;
      } else {
        segments.regular.count++;
        segments.regular.revenue += spent;
      }
    });

    // Calculate averages
    Object.values(segments).forEach((seg: any) => {
      seg.avgSpent = seg.count > 0 ? seg.revenue / seg.count : 0;
    });

    return segments;
  }

  /**
   * Get revenue trends
   */
  static async getRevenueTrends(userId: string, days = 90) {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

    const metrics = await this.getMetricsForDateRange(userId, startDate, endDate);

    const trends = metrics.map((m: any) => ({
      date: m.date,
      revenue: parseFloat(m.totalRevenue || '0'),
      orders: m.totalOrders,
      averageOrderValue: parseFloat(m.averageOrderValue || '0'),
    }));

    return trends;
  }

  /**
   * Get dashboard summary
   */
  static async getDashboardSummary(userId: string) {
    const kpis = await this.getKPISummary(userId, 30);
    const ltv = await this.getCustomerLifetimeValue(userId);
    const segmentation = await this.getCustomerSegmentationAnalytics(userId);

    return {
      kpis,
      customerMetrics: {
        ltv,
        segmentation,
      },
    };
  }
}
