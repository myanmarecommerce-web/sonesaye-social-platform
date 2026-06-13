import { SalesService } from './sales.service';
import { AccountingService } from './accounting.service';
import { InventoryService } from './inventory.service';
import { BusinessAnalyticsService } from './business-analytics.service';
import { CRMService } from './crm.service';

export class ReportGeneratorService {
  /**
   * Generate sales report
   */
  static async generateSalesReport(userId: string, startDate: Date, endDate: Date) {
    const salesData = await SalesService.getSalesByDateRange(userId, startDate, endDate);
    const metrics = await SalesService.getSalesMetrics(userId);

    return {
      type: 'sales_report',
      period: { startDate, endDate },
      summary: {
        totalRevenue: salesData.totalRevenue,
        totalOrders: salesData.totalOrders,
        averageOrderValue: salesData.averageOrderValue,
        completedOrders: metrics.completedOrders,
        pendingOrders: metrics.pendingOrders,
        cancelledOrders: metrics.cancelledOrders,
        completionRate: metrics.completionRate,
      },
      orders: salesData.orders,
      generatedAt: new Date(),
    };
  }

  /**
   * Generate revenue report
   */
  static async generateRevenueReport(userId: string, startDate: Date, endDate: Date) {
    const salesData = await SalesService.getSalesByDateRange(userId, startDate, endDate);
    const kpis = await BusinessAnalyticsService.getKPISummary(userId, 30);

    return {
      type: 'revenue_report',
      period: { startDate, endDate },
      summary: {
        totalRevenue: salesData.totalRevenue,
        netProfit: kpis.revenue.netProfit,
        profitMargin: kpis.revenue.profitMargin,
        totalExpenses: kpis.revenue.expenses,
      },
      trends: await BusinessAnalyticsService.getRevenueTrends(userId, 30),
      generatedAt: new Date(),
    };
  }

  /**
   * Generate inventory report
   */
  static async generateInventoryReport(userId: string) {
    const summary = await InventoryService.getInventorySummary(userId);
    const lowStockItems = await InventoryService.getLowStockItems(userId);
    const valuation = await InventoryService.getInventoryValuation(userId);

    return {
      type: 'inventory_report',
      summary,
      lowStockItems,
      valuation,
      generatedAt: new Date(),
    };
  }

  /**
   * Generate customer report
   */
  static async generateCustomerReport(userId: string) {
    const analytics = await CRMService.getCustomerAnalytics(userId);
    const segments = await CRMService.getCustomerSegments(userId);
    const ltv = await BusinessAnalyticsService.getCustomerLifetimeValue(userId);

    return {
      type: 'customer_report',
      summary: analytics,
      segments,
      ltv,
      generatedAt: new Date(),
    };
  }

  /**
   * Generate financial report (P&L)
   */
  static async generateFinancialReport(userId: string, startDate: Date, endDate: Date) {
    const profitAndLoss = await AccountingService.generateProfitAndLoss(userId, startDate, endDate);
    const balanceSheet = await AccountingService.generateBalanceSheet(userId);
    const trialBalance = await AccountingService.getTrialBalance(userId);

    return {
      type: 'financial_report',
      period: { startDate, endDate },
      profitAndLoss,
      balanceSheet,
      trialBalance,
      generatedAt: new Date(),
    };
  }

  /**
   * Generate product report
   */
  static async generateProductReport(userId: string, startDate: Date, endDate: Date) {
    const productPerformance = await BusinessAnalyticsService.getProductPerformance(userId, startDate, endDate);

    return {
      type: 'product_report',
      period: { startDate, endDate },
      products: productPerformance,
      generatedAt: new Date(),
    };
  }

  /**
   * Export report to JSON
   */
  static exportToJSON(report: any): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Export report to CSV
   */
  static exportToCSV(report: any): string {
    let csv = '';

    if (report.type === 'sales_report') {
      csv = 'Order ID,Customer ID,Total Amount,Tax,Discount,Status,Date\n';
      report.orders.forEach((order: any) => {
        csv += `${order.id},${order.customerId},${order.totalAmount},${order.taxAmount},${order.discountAmount},${order.status},${order.orderDate}\n`;
      });
    } else if (report.type === 'customer_report') {
      csv = 'Customer ID,Name,Email,Total Spent,Total Purchases,Status\n';
      report.summary.topCustomers.forEach((customer: any) => {
        csv += `${customer.id},${customer.name},${customer.email},${customer.totalSpent},${customer.totalPurchases},${customer.status}\n`;
      });
    } else if (report.type === 'inventory_report') {
      csv = 'Product ID,Quantity,Status,Reorder Level\n';
      report.lowStockItems.forEach((item: any) => {
        csv += `${item.productId},${item.quantity},${item.status},${item.reorderLevel}\n`;
      });
    }

    return csv;
  }

  /**
   * Export report to Excel-ready format
   */
  static exportToExcelFormat(report: any): any {
    const sheets: Record<string, any[]> = {};

    if (report.type === 'sales_report') {
      sheets['Summary'] = [
        ['Metric', 'Value'],
        ['Total Revenue', report.summary.totalRevenue],
        ['Total Orders', report.summary.totalOrders],
        ['Average Order Value', report.summary.averageOrderValue],
        ['Completion Rate', `${report.summary.completionRate}%`],
      ];

      sheets['Orders'] = [
        ['Order ID', 'Customer ID', 'Total Amount', 'Status', 'Date'],
        ...report.orders.map((o: any) => [
          o.id,
          o.customerId,
          o.totalAmount,
          o.status,
          o.orderDate,
        ]),
      ];
    } else if (report.type === 'financial_report') {
      sheets['P&L'] = [
        ['Account', 'Amount'],
        ['Total Revenue', report.profitAndLoss.revenue.total],
        ['Total Expenses', report.profitAndLoss.expenses.total],
        ['Net Income', report.profitAndLoss.netIncome],
      ];

      sheets['Balance Sheet'] = [
        ['Account', 'Amount'],
        ['Total Assets', report.balanceSheet.assets.total],
        ['Total Liabilities', report.balanceSheet.liabilities.total],
        ['Total Equity', report.balanceSheet.equity.total],
      ];
    }

    return sheets;
  }

  /**
   * Export report to PDF-ready format
   */
  static exportToPDFFormat(report: any): any {
    const pdfData = {
      title: `${report.type.replace('_', ' ').toUpperCase()}`,
      generatedAt: report.generatedAt,
      sections: [] as any[],
    };

    if (report.type === 'sales_report') {
      pdfData.sections.push({
        title: 'Sales Summary',
        content: [
          { label: 'Period', value: `${report.period.startDate} to ${report.period.endDate}` },
          { label: 'Total Revenue', value: `$${report.summary.totalRevenue.toFixed(2)}` },
          { label: 'Total Orders', value: report.summary.totalOrders },
          { label: 'Average Order Value', value: `$${report.summary.averageOrderValue.toFixed(2)}` },
          { label: 'Completion Rate', value: `${report.summary.completionRate.toFixed(2)}%` },
        ],
      });
    } else if (report.type === 'financial_report') {
      pdfData.sections.push({
        title: 'Profit & Loss',
        content: [
          { label: 'Total Revenue', value: `$${report.profitAndLoss.revenue.total.toFixed(2)}` },
          { label: 'Total Expenses', value: `$${report.profitAndLoss.expenses.total.toFixed(2)}` },
          { label: 'Net Income', value: `$${report.profitAndLoss.netIncome.toFixed(2)}` },
        ],
      });

      pdfData.sections.push({
        title: 'Balance Sheet',
        content: [
          { label: 'Total Assets', value: `$${report.balanceSheet.assets.total.toFixed(2)}` },
          { label: 'Total Liabilities', value: `$${report.balanceSheet.liabilities.total.toFixed(2)}` },
          { label: 'Total Equity', value: `$${report.balanceSheet.equity.total.toFixed(2)}` },
        ],
      });
    }

    return pdfData;
  }

  /**
   * Generate comprehensive business report
   */
  static async generateComprehensiveReport(userId: string, startDate: Date, endDate: Date) {
    const [
      salesReport,
      revenueReport,
      inventoryReport,
      customerReport,
      financialReport,
    ] = await Promise.all([
      this.generateSalesReport(userId, startDate, endDate),
      this.generateRevenueReport(userId, startDate, endDate),
      this.generateInventoryReport(userId),
      this.generateCustomerReport(userId),
      this.generateFinancialReport(userId, startDate, endDate),
    ]);

    return {
      type: 'comprehensive_report',
      period: { startDate, endDate },
      reports: {
        sales: salesReport,
        revenue: revenueReport,
        inventory: inventoryReport,
        customer: customerReport,
        financial: financialReport,
      },
      generatedAt: new Date(),
    };
  }
}
