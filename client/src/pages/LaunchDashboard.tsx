import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { trpc } from '@/lib/trpc';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface DashboardMetrics {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  retentionRate: number;
  totalRevenue: number;
  creatorCount: number;
  marketplaceTransactions: number;
  avgSessionDuration: number;
  aiAssistantUsage: number;
  businessSuiteUsers: number;
}

interface TimeSeriesData {
  date: string;
  users: number;
  revenue: number;
  transactions: number;
  retention: number;
}

export default function LaunchDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState<'stage1' | 'stage2' | 'stage3' | 'stage4'>('stage1');

  const { data: dashboardData, isLoading } = trpc.betaProgram.getDashboardMetrics.useQuery();
  const { data: timeSeriesMetrics } = trpc.betaProgram.getTimeSeriesMetrics.useQuery({ stage: selectedStage });

  useEffect(() => {
    if (dashboardData) {
      setMetrics({
        totalUsers: dashboardData.metrics?.totalApplications || 0,
        activeUsers: dashboardData.metrics?.activeTesters || 0,
        newUsersToday: 0,
        retentionRate: 0,
        totalRevenue: 0,
        creatorCount: 0,
        marketplaceTransactions: 0,
        avgSessionDuration: 0,
        aiAssistantUsage: 0,
        businessSuiteUsers: 0,
      });
      setTimeSeriesData(dashboardData.timeSeries || []);
      setLoading(false);
    }
  }, [dashboardData]);

  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Spinner />
      </div>
    );
  }

  if (!metrics) {
    return (
      <Alert variant="destructive">
        <AlertDescription>Failed to load dashboard metrics</AlertDescription>
      </Alert>
    );
  }

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  const retentionData = [
    { name: 'Retained', value: metrics.retentionRate },
    { name: 'Churned', value: 100 - metrics.retentionRate },
  ];

  const revenueBreakdown = [
    { name: 'Marketplace', value: metrics.marketplaceTransactions * 0.4 },
    { name: 'Creator Economy', value: metrics.creatorCount * 100 },
    { name: 'Premium Features', value: metrics.businessSuiteUsers * 50 },
    { name: 'Other', value: metrics.totalRevenue * 0.1 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Launch Dashboard</h1>
          <p className="text-lg text-slate-600">Real-time metrics for Sonesaye Beta Launch</p>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{metrics.totalUsers.toLocaleString()}</div>
              <p className="text-xs text-green-600 mt-1">+{metrics.newUsersToday} today</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Active Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{metrics.activeUsers.toLocaleString()}</div>
              <p className="text-xs text-slate-500 mt-1">{((metrics.activeUsers / metrics.totalUsers) * 100).toFixed(1)}% of total</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">${(metrics.totalRevenue / 1000).toFixed(1)}K</div>
              <p className="text-xs text-slate-500 mt-1">Across all streams</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Retention Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{metrics.retentionRate.toFixed(1)}%</div>
              <p className="text-xs text-slate-500 mt-1">D7 retention</p>
            </CardContent>
          </Card>
        </div>

        {/* Stage Selection */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Beta Launch Stages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              {(['stage1', 'stage2', 'stage3', 'stage4'] as const).map((stage) => (
                <Button
                  key={stage}
                  variant={selectedStage === stage ? 'default' : 'outline'}
                  onClick={() => setSelectedStage(stage)}
                  className="capitalize"
                >
                  {stage === 'stage1' && '100 Users'}
                  {stage === 'stage2' && '1K Users'}
                  {stage === 'stage3' && '10K Users'}
                  {stage === 'stage4' && 'Public'}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Charts */}
        <Tabs defaultValue="growth" className="mb-8">
          <TabsList>
            <TabsTrigger value="growth">Growth</TabsTrigger>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="engagement">Engagement</TabsTrigger>
            <TabsTrigger value="features">Feature Usage</TabsTrigger>
          </TabsList>

          <TabsContent value="growth">
            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="revenue">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="revenue" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="engagement">
            <Card>
              <CardHeader>
                <CardTitle>Retention & Engagement</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="retention" stroke="#f59e0b" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="features">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Feature Adoption</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">Marketplace</span>
                        <span className="text-sm text-slate-600">{((metrics.marketplaceTransactions / metrics.activeUsers) * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${((metrics.marketplaceTransactions / metrics.activeUsers) * 100).toFixed(0)}%` }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">Creator Economy</span>
                        <span className="text-sm text-slate-600">{((metrics.creatorCount / metrics.activeUsers) * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: `${((metrics.creatorCount / metrics.activeUsers) * 100).toFixed(0)}%` }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">AI Assistant</span>
                        <span className="text-sm text-slate-600">{((metrics.aiAssistantUsage / metrics.activeUsers) * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${((metrics.aiAssistantUsage / metrics.activeUsers) * 100).toFixed(0)}%` }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">Business Suite</span>
                        <span className="text-sm text-slate-600">{((metrics.businessSuiteUsers / metrics.activeUsers) * 100).toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${((metrics.businessSuiteUsers / metrics.activeUsers) * 100).toFixed(0)}%` }}></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Revenue Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={revenueBreakdown}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: $${value.toFixed(0)}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {revenueBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Additional Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Creator Economy</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Active Creators</span>
                  <span className="font-semibold">{metrics.creatorCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Creator Revenue</span>
                  <span className="font-semibold">${(metrics.totalRevenue * 0.3).toFixed(0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Avg Creator Earnings</span>
                  <span className="font-semibold">${metrics.creatorCount > 0 ? (metrics.totalRevenue * 0.3 / metrics.creatorCount).toFixed(0) : 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Marketplace</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Transactions</span>
                  <span className="font-semibold">{metrics.marketplaceTransactions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Marketplace Revenue</span>
                  <span className="font-semibold">${(metrics.totalRevenue * 0.4).toFixed(0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Avg Order Value</span>
                  <span className="font-semibold">${metrics.marketplaceTransactions > 0 ? (metrics.totalRevenue * 0.4 / metrics.marketplaceTransactions).toFixed(0) : 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Engagement</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Avg Session Duration</span>
                  <span className="font-semibold">{metrics.avgSessionDuration}m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">AI Assistant Usage</span>
                  <span className="font-semibold">{metrics.aiAssistantUsage}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Business Suite Users</span>
                  <span className="font-semibold">{metrics.businessSuiteUsers}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
