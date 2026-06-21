/**
 * Sales Bar Chart Component
 * Displays product sales rankings
 */

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface ProductSales {
  productId: string;
  productName: string;
  salesCount: number;
  totalRevenue: number;
  averagePrice: number;
  trend: string;
}

interface SalesBarChartProps {
  data: ProductSales[];
  height?: number;
  title?: string;
}

export const SalesBarChart: React.FC<SalesBarChartProps> = ({
  data,
  height = 300,
  title = 'Top Products by Sales',
}) => {
  const chartData = data.map((item) => ({
    name: item.productName.substring(0, 15),
    sales: item.salesCount,
    revenue: item.totalRevenue,
  }));

  return (
    <div className="w-full">
      {title && <h3 className="text-lg font-semibold mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12 }}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value) => `${(value as number).toFixed(0)}`}
            contentStyle={{
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              border: 'none',
              borderRadius: '4px',
              color: '#fff',
            }}
          />
          <Legend />
          <Bar dataKey="sales" fill="#10b981" name="Sales Count" />
          <Bar dataKey="revenue" fill="#f59e0b" name="Revenue" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
