/**
 * Admin Business Dashboard
 * Main analytics and business intelligence dashboard
 */

import React, { useState } from 'react';
import { useAuth } from '../_core/hooks/useAuth';
import { trpc } from '../lib/trpc';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { RevenueLineChart } from '../components/charts/RevenueLineChart';
import { SalesBarChart } from '../components/charts/SalesBarChart';
import { InventoryPieChart } from '../components/charts/InventoryPieChart';

export const AdminBusinessDashboard: React.FC = () => {
  const { user } = useAuth();
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    endDate: new Date(),
  });

  // Fetch dashboard data
  const revenueOverview = trpc.businessDashboard.getRevenueOverview.useQuery(dateRange);
  const salesAnalytics = trpc.businessDashboard.getSalesAnalytics.useQuery({
    ...dateRange,
    limit: 10,
  });
  const inventoryAnalytics = trpc.businessDashboard.getInventoryAnalytics.useQuery(undefined);
  const platformMetrics = trpc.businessDashboard.getPlatformMetrics.useQuery(undefined);

  // Check admin access
  if (user?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-gray-600">You do not have permission to access this dashboard.</p>
        </div>
      </div>
    );
  }

  const isLoading =
    revenueOverview.isLoading ||
    salesAnalytics.isLoading ||
    inventoryAnalytics.isLoading ||
    platformMetrics.isLoading;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Business Dashboard</h1>
          <p className="text-gray-600">Platform analytics and performance metrics</p>
        </div>

        {/* Date Range Selector */}
        <div className="mb-6 flex gap-4">
          <input
            type="date"
            value={dateRange.startDate.toISOString().split('T')[0]}
            onChange={(e) =>
              setDateRange({
                ...dateRange,
                startDate: new Date(e.target.value),
              })
            }
            className="px-4 py-2 border rounded-lg"
          />
          <input
            type="date"
            value={dateRange.endDate.toISOString().split('T')[0]}
            onChange={(e) =>
              setDateRange({
                ...dateRange,
                endDate: new Date(e.target.value),
              })
            }
            className="px-4 py-2 border rounded-lg"
          />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-96">
            <Spinner />
          </div>
        ) : (
          <>
            {/* Revenue Overview Cards */}
            {revenueOverview.data && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <Card className="p-6">
                  <p className="text-sm text-gray-600 mb-2">Total Revenue</p>
                  <p className="text-2xl font-bold">
                    {revenueOverview.data.totalRevenue.toFixed(0)} MMK
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Growth: {revenueOverview.data.growth.growthPercentage.toFixed(2)}%
                  </p>
                </Card>

                <Card className="p-6">
                  <p className="text-sm text-gray-600 mb-2">Total Transactions</p>
                  <p className="text-2xl font-bold">{revenueOverview.data.totalTransactions}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    Avg: {revenueOverview.data.averageTransaction.toFixed(0)} MMK
                  </p>
                </Card>

                <Card className="p-6">
                  <p className="text-sm text-gray-600 mb-2">Platform Fees</p>
                  <p className="text-2xl font-bold">
                    {revenueOverview.data.platformFees.toFixed(0)} MMK
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {(
                      (revenueOverview.data.platformFees / revenueOverview.data.totalRevenue) *
                      100
                    ).toFixed(1)}
                    % of revenue
                  </p>
                </Card>

                <Card className="p-6">
                  <p className="text-sm text-gray-600 mb-2">Payment Methods</p>
                  <div className="text-sm space-y-1">
                    <p>Wallet: {revenueOverview.data.breakdown.wallet.toFixed(0)} MMK</p>
                    <p>Card: {revenueOverview.data.breakdown.card.toFixed(0)} MMK</p>
                  </div>
                </Card>
              </div>
            )}

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Revenue Chart */}
              {salesAnalytics.data && (
                <Card className="p-6">
                  <RevenueLineChart
                    data={salesAnalytics.data.dailyRevenue}
                    title="Daily Revenue Trend"
                  />
                </Card>
              )}

              {/* Sales Chart */}
              {salesAnalytics.data && (
                <Card className="p-6">
                  <SalesBarChart
                    data={salesAnalytics.data.topProducts}
                    title="Top Products by Sales"
                  />
                </Card>
              )}
            </div>

            {/* Inventory & Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Inventory Alert */}
              {inventoryAnalytics.data && (
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Inventory Alerts</h3>
                  <div className="space-y-3">
                    <p className="text-sm">
                      <span className="font-semibold">Total Products:</span>{' '}
                      {inventoryAnalytics.data.totalProducts}
                    </p>
                    <p className="text-sm text-red-600">
                      <span className="font-semibold">Low Stock:</span>{' '}
                      {inventoryAnalytics.data.productsLowStock} products
                    </p>
                    <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
                      {inventoryAnalytics.data.lowStockAlerts.slice(0, 5).map((item, idx) => (
                        <div key={idx} className="text-xs p-2 bg-red-50 rounded">
                          <p className="font-semibold">{item.productName}</p>
                          <p>Stock: {item.currentStock} units</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              )}

              {/* Customer Metrics */}
              {platformMetrics.data && (
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Customer Segments</h3>
                  <div className="space-y-3">
                    {platformMetrics.data.customerSegments.map((segment, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="text-sm font-semibold">{segment.segmentName}</span>
                        <span className="text-sm">{segment.customerCount} customers</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {/* Seller Performance */}
            {salesAnalytics.data && (
              <Card className="p-6 mb-8">
                <h3 className="text-lg font-semibold mb-4">Top Sellers</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2">Seller</th>
                        <th className="text-right py-2">Sales</th>
                        <th className="text-right py-2">Revenue</th>
                        <th className="text-right py-2">Avg Order</th>
                        <th className="text-right py-2">Rating</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesAnalytics.data.topSellers.slice(0, 5).map((seller, idx) => (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="py-3">{seller.sellerName}</td>
                          <td className="text-right">{seller.totalSales}</td>
                          <td className="text-right">
                            {seller.totalRevenue.toFixed(0)} MMK
                          </td>
                          <td className="text-right">
                            {seller.averageOrderValue.toFixed(0)} MMK
                          </td>
                          <td className="text-right">⭐ {seller.rating.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
};
