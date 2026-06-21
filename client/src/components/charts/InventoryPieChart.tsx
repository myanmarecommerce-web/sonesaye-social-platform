/**
 * Inventory Pie Chart Component
 * Displays inventory distribution by status
 */

import React from 'react';
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';

interface InventoryData {
  name: string;
  value: number;
  color: string;
}

interface InventoryPieChartProps {
  data: InventoryData[];
  height?: number;
  title?: string;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const InventoryPieChart: React.FC<InventoryPieChartProps> = ({
  data,
  height = 300,
  title = 'Inventory Distribution',
}) => {
  return (
    <div className="w-full">
      {title && <h3 className="text-lg font-semibold mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, value }) => `${name}: ${value}`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => `${value} units`} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};
