import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface RetentionData {
  cohort: string;
  d1: number;
  d7: number;
  d30: number;
}

interface PerformanceData {
  endpoint: string;
  avgTime: number;
  p95Time: number;
  p99Time: number;
}

interface CreatorMetrics {
  date: string;
  followers: number;
  engagement: number;
  revenue: number;
}

interface LiveShoppingSession {
  date: string;
  viewers: number;
  purchases: number;
  revenue: number;
  conversionRate: number;
}

export function GrowthRetentionDashboard() {
  const { user } = useAuth();
  const [selectedCohort, setSelectedCohort] = useState('2026-06');
  const [selectedCreator, setSelectedCreator] = useState(user?.id || '');

  // Fetch retention cohort analysis
  const retentionQuery = trpc.growthRetention.getRetentionCohortAnalysis.useQuery(
    { cohort: selectedCohort },
    { enabled: !!selectedCohort }
  );

  // Fetch performance stats
  const performanceQuery = trpc.growthRetention.getPerformanceStats.useQuery(
    { type: 'api_latency', hours: 24 },
    { enabled: true }
  );

  // Fetch creator growth trend
  const creatorTrendQuery = trpc.growthRetention.getCreatorGrowthTrend.useQuery(
    { creatorId: selectedCreator, days: 30 },
    { enabled: !!selectedCreator && user?.role === 'admin' }
  );

  // Fetch live shopping stats
  const liveShoppingQuery = trpc.growthRetention.getLiveShoppingStats.useQuery(
    { hostId: selectedCreator, days: 30 },
    { enabled: !!selectedCreator && user?.role === 'admin' }
  );

  // Referral stats
  const referralQuery = trpc.growthRetention.getReferralStats.useQuery(
    undefined,
    { enabled: !!user }
  );

  if (!user) {
    return (
      <Alert>
        <AlertDescription>Please log in to view growth & retention analytics.</AlertDescription>
      </Alert>
    );
  }

  const retentionData: RetentionData[] = retentionQuery.data?.analysis
    ? [
        {
          cohort: retentionQuery.data.analysis.cohort,
          d1: Math.round(retentionQuery.data.analysis.d1Retention),
          d7: Math.round(retentionQuery.data.analysis.d7Retention),
          d30: Math.round(retentionQuery.data.analysis.d30Retention),
        },
      ]
    : [];

  const performanceData: PerformanceData[] = performanceQuery.data?.stats
    ? [
        {
          endpoint: 'API Latency',
          avgTime: performanceQuery.data.stats.avg,
          p95Time: performanceQuery.data.stats.p95,
          p99Time: performanceQuery.data.stats.p99,
        },
      ]
    : [];

  const creatorMetricsData: CreatorMetrics[] = creatorTrendQuery.data?.trend
    ? creatorTrendQuery.data.trend.map((m: any) => ({
        date: m.date,
        followers: m.followers,
        engagement: m.engagementRate,
        revenue: m.revenue,
      }))
    : [];

  const liveShoppingData: LiveShoppingSession[] = liveShoppingQuery.data?.stats
    ? [
        {
          date: new Date().toISOString().split('T')[0],
          viewers: liveShoppingQuery.data.stats.totalViewers,
          purchases: liveShoppingQuery.data.stats.totalPurchases,
          revenue: liveShoppingQuery.data.stats.totalRevenue,
          conversionRate: liveShoppingQuery.data.stats.avgConversionRate,
        },
      ]
    : [];

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'];

  return (
    <div className="w-full space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Growth & Retention Analytics</h1>
          <p className="text-gray-600 mt-2">Monitor user acquisition, retention, and platform performance</p>
        </div>
      </div>

      <Tabs defaultValue="retention" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="retention">Retention</TabsTrigger>
          <TabsTrigger value="referrals">Referrals</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="creators">Creators</TabsTrigger>
          <TabsTrigger value="live-shopping">Live Shopping</TabsTrigger>
        </TabsList>

        {/* RETENTION TAB */}
        <TabsContent value="retention" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Retention by Cohort</CardTitle>
              <CardDescription>Percentage of users retained at D1, D7, and D30</CardDescription>
            </CardHeader>
            <CardContent>
              {retentionQuery.isLoading ? (
                <div className="flex justify-center p-8">
                  <Spinner />
                </div>
              ) : retentionData.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-blue-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">D1 Retention</p>
                          <p className="text-3xl font-bold text-blue-600">{retentionData[0].d1}%</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-purple-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">D7 Retention</p>
                          <p className="text-3xl font-bold text-purple-600">{retentionData[0].d7}%</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-pink-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">D30 Retention</p>
                          <p className="text-3xl font-bold text-pink-600">{retentionData[0].d30}%</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={retentionData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="cohort" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="d1" fill="#3b82f6" name="D1 Retention %" />
                      <Bar dataKey="d7" fill="#8b5cf6" name="D7 Retention %" />
                      <Bar dataKey="d30" fill="#ec4899" name="D30 Retention %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-gray-500">No retention data available for this cohort</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* REFERRALS TAB */}
        <TabsContent value="referrals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Referral Program</CardTitle>
              <CardDescription>Track your referral conversions and rewards</CardDescription>
            </CardHeader>
            <CardContent>
              {referralQuery.isLoading ? (
                <div className="flex justify-center p-8">
                  <Spinner />
                </div>
              ) : referralQuery.data?.stats ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-green-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">Total Referrals</p>
                          <p className="text-3xl font-bold text-green-600">
                            {referralQuery.data.stats.stats.totalReferrals}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-blue-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">Successful Referrals</p>
                          <p className="text-3xl font-bold text-blue-600">
                            {referralQuery.data.stats.stats.successfulReferrals}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-yellow-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">Total Rewards</p>
                          <p className="text-3xl font-bold text-yellow-600">
                            ${referralQuery.data.stats.stats.totalRewards.toFixed(2)}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {referralQuery.data.stats.program && (
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm font-semibold text-gray-700">Your Referral Link:</p>
                      <p className="text-xs text-gray-600 break-all mt-1">
                        {referralQuery.data.stats.program.referralLink}
                      </p>
                      <Button
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                          navigator.clipboard.writeText(referralQuery.data?.stats?.program?.referralLink || '');
                        }}
                      >
                        Copy Link
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">No referral data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* PERFORMANCE TAB */}
        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Platform Performance</CardTitle>
              <CardDescription>API latency and response time metrics (last 24 hours)</CardDescription>
            </CardHeader>
            <CardContent>
              {performanceQuery.isLoading ? (
                <div className="flex justify-center p-8">
                  <Spinner />
                </div>
              ) : performanceData.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-green-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">Average Response Time</p>
                          <p className="text-3xl font-bold text-green-600">
                            {performanceData[0].avgTime.toFixed(0)}ms
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-blue-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">P95 Response Time</p>
                          <p className="text-3xl font-bold text-blue-600">
                            {performanceData[0].p95Time.toFixed(0)}ms
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-purple-50">
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-gray-600 text-sm">P99 Response Time</p>
                          <p className="text-3xl font-bold text-purple-600">
                            {performanceData[0].p99Time.toFixed(0)}ms
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="endpoint" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="avgTime" fill="#3b82f6" name="Average (ms)" />
                      <Bar dataKey="p95Time" fill="#f59e0b" name="P95 (ms)" />
                      <Bar dataKey="p99Time" fill="#ef4444" name="P99 (ms)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-gray-500">No performance data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* CREATORS TAB */}
        <TabsContent value="creators" className="space-y-4">
          {user?.role === 'admin' && (
            <Card>
              <CardHeader>
                <CardTitle>Creator Growth Metrics</CardTitle>
                <CardDescription>Track creator performance and growth trends (30 days)</CardDescription>
              </CardHeader>
              <CardContent>
                {creatorTrendQuery.isLoading ? (
                  <div className="flex justify-center p-8">
                    <Spinner />
                  </div>
                ) : creatorMetricsData.length > 0 ? (
                  <div className="space-y-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={creatorMetricsData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis yAxisId="left" />
                        <YAxis yAxisId="right" orientation="right" />
                        <Tooltip />
                        <Legend />
                        <Line yAxisId="left" type="monotone" dataKey="followers" stroke="#3b82f6" name="Followers" />
                        <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="#10b981" name="Revenue ($)" />
                      </LineChart>
                    </ResponsiveContainer>

                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={creatorMetricsData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="engagement" stroke="#8b5cf6" name="Engagement Rate" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-gray-500">No creator growth data available</p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* LIVE SHOPPING TAB */}
        <TabsContent value="live-shopping" className="space-y-4">
          {user?.role === 'admin' && (
            <Card>
              <CardHeader>
                <CardTitle>Live Shopping Performance</CardTitle>
                <CardDescription>Track live shopping session metrics and revenue (30 days)</CardDescription>
              </CardHeader>
              <CardContent>
                {liveShoppingQuery.isLoading ? (
                  <div className="flex justify-center p-8">
                    <Spinner />
                  </div>
                ) : liveShoppingData.length > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-4 gap-4">
                      <Card className="bg-blue-50">
                        <CardContent className="pt-6">
                          <div className="text-center">
                            <p className="text-gray-600 text-sm">Total Sessions</p>
                            <p className="text-3xl font-bold text-blue-600">
                              {liveShoppingQuery.data?.stats?.totalSessions || 0}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="bg-green-50">
                        <CardContent className="pt-6">
                          <div className="text-center">
                            <p className="text-gray-600 text-sm">Total Viewers</p>
                            <p className="text-3xl font-bold text-green-600">
                              {(liveShoppingQuery.data?.stats?.totalViewers || 0).toLocaleString()}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="bg-purple-50">
                        <CardContent className="pt-6">
                          <div className="text-center">
                            <p className="text-gray-600 text-sm">Total Purchases</p>
                            <p className="text-3xl font-bold text-purple-600">
                              {liveShoppingQuery.data?.stats?.totalPurchases || 0}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="bg-yellow-50">
                        <CardContent className="pt-6">
                          <div className="text-center">
                            <p className="text-gray-600 text-sm">Total Revenue</p>
                            <p className="text-3xl font-bold text-yellow-600">
                              ${(liveShoppingQuery.data?.stats?.totalRevenue || 0).toFixed(2)}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Card className="bg-pink-50">
                        <CardContent className="pt-6">
                          <div className="text-center">
                            <p className="text-gray-600 text-sm">Avg Conversion Rate</p>
                            <p className="text-3xl font-bold text-pink-600">
                              {(liveShoppingQuery.data?.stats?.avgConversionRate || 0).toFixed(2)}%
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="bg-indigo-50">
                        <CardContent className="pt-6">
                          <div className="text-center">
                            <p className="text-gray-600 text-sm">Avg Order Value</p>
                            <p className="text-3xl font-bold text-indigo-600">
                              ${(liveShoppingQuery.data?.stats?.avgOrderValue || 0).toFixed(2)}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500">No live shopping data available</p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
