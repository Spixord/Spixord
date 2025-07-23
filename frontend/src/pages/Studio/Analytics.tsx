// frontend/pages/Analytics.tsx
import React, { useState, useMemo } from 'react';
import { useLazyLoadQuery } from 'react-relay/hooks';
import { AnalyticsQuery } from '@graphql/queries/AnalyticsQuery';
import { AnalyticsQuery as AnalyticsQueryType } from '@graphql/queries/__generated__/AnalyticsQuery.graphql';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { useParams } from 'react-router-dom';
import { TrendingUp, TrendingDown, Eye, Heart, Download, DollarSign, Activity, Calendar, Filter } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: number | string;
  change: number;
  icon: React.ElementType;
  color: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, icon: Icon, color }) => {
  const isPositive = change > 0;
  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div className={`flex items-center text-sm font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
          {isPositive ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
          {Math.abs(change)}%
        </div>
      </div>
      <div>
        <h3 className="text-2xl font-bold text-gray-800 mb-1">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </h3>
        <p className="text-gray-500 text-sm font-medium">{title}</p>
      </div>
    </div>
  );
};

interface PerformanceGaugeProps {
  score: number;
}

const PerformanceGauge: React.FC<PerformanceGaugeProps> = ({ score }) => {
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (score / 100) * circumference;
  const getScoreColor = (val: number) => (val >= 80 ? '#10B981' : val >= 60 ? '#F59E0B' : '#EF4444');

  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">Performance Score</h3>
      <div className="flex items-center justify-center">
        <div className="relative">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" stroke="#E5E7EB" strokeWidth="8" fill="none" />
            <circle
              cx="50"
              cy="50"
              r="45"
              stroke={getScoreColor(score)}
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-1000 ease-in-out"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-800">{score}</div>
              <div className="text-xs text-gray-500">/ 100</div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 text-center">
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
          score >= 80 ? 'bg-green-100 text-green-800' : score >= 60 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
        }`}>
          {score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : 'Needs Improvement'}
        </span>
      </div>
    </div>
  );
};

const Analytics: React.FC = () => {
  const { assetId } = useParams<{ assetId: string }>();
  if (!assetId) return <div className="text-red-500">Asset ID is required in URL</div>;

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [selectedMetric, setSelectedMetric] = useState<'views' | 'likes' | 'downloads'>('views');
  const data = useLazyLoadQuery<AnalyticsQueryType>(AnalyticsQuery, { assetId });
  const analytics = data.assetAnalytics!;
  const daily = analytics.dailyMetrics ?? [];

  const metricTrends = useMemo(() =>
    daily.map((item: NonNullable<typeof analytics.dailyMetrics>[0]) => ({
      date: item?.metricDate,
      views: item?.views || 0,
      likes: item?.likes || 0,
      downloads: item?.downloads || 0,
      purchases: item?.purchases || 0,
      revenue: item?.revenue || 0,
    })),
    [daily]
  );

  const conversionData = useMemo(() => ([
    { name: 'Views', value: analytics.totalViews || 0, color: '#3B82F6' },
    { name: 'Likes', value: analytics.totalLikes || 0, color: '#EF4444' },
    { name: 'Downloads', value: analytics.totalDownloads || 0, color: '#10B981' },
    { name: 'Purchases', value: analytics.totalPurchases || 0, color: '#8B5CF6' },
  ]), [analytics]);

  const revenueData = useMemo(() =>
    daily.map((item: NonNullable<typeof analytics.dailyMetrics>[0]) => ({ date: item?.metricDate, revenue: item?.revenue || 0, purchases: item?.purchases || 0 })),
    [daily]
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics Dashboard</h1>
            <p className="text-gray-600">Track your 3D asset performance and engagement metrics</p>
          </div>
          <div className="flex items-center space-x-4">
            <Calendar className="w-5 h-5 text-gray-400" />
            <select value={timeRange} onChange={e => setTimeRange(e.target.value as any)} className="bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard title="Total Views" value={analytics.totalViews || 0} change={0} icon={Eye} color="bg-blue-500" />
          <MetricCard title="Total Likes" value={analytics.totalLikes || 0} change={0} icon={Heart} color="bg-red-500" />
          <MetricCard title="Downloads" value={analytics.totalDownloads || 0} change={0} icon={Download} color="bg-green-500" />
          <MetricCard title="Revenue" value={`₹${(analytics.totalRevenue || 0).toFixed(2)}`} change={0} icon={DollarSign} color="bg-purple-500" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-1">
            <PerformanceGauge score={analytics.performanceScore || 0} />
          </div>
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-6">Engagement Funnel</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={conversionData} cx="50%" cy="50%" outerRadius={100} innerRadius={60} dataKey="value" startAngle={90} endAngle={450}>
                  {conversionData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(val, name) => [val.toLocaleString(), name]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-4 mt-4">
              {conversionData.map((item, idx) => (
                <div key={idx} className="flex items-center">
                  <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }} />
                  <span className="text-sm text-gray-600">{item.name}: {item.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Engagement Trends</h3>
              <select value={selectedMetric} onChange={e => setSelectedMetric(e.target.value as any)} className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="views">Views</option>
                <option value="likes">Likes</option>
                <option value="downloads">Downloads</option>
              </select>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={metricTrends}>
                <defs>
                  <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey={selectedMetric} stroke="#3B82F6" strokeWidth={2} fill="url(#colorMetric)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-6">Revenue & Purchases</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis yAxisId="revenue" orientation="left" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis yAxisId="purchases" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <Tooltip formatter={(val, key) => key === 'revenue' ? [`₹${(val as number).toFixed(2)}`, 'Revenue'] : [val, 'Purchases']} />
                <Bar yAxisId="revenue" dataKey="revenue" radius={[4,4,0,0]} />
                <Line yAxisId="purchases" type="monotone" dataKey="purchases" stroke="#10B981" strokeWidth={2} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="flex items-center mb-4"><Activity className="w-5 h-5 text-blue-500 mr-2" /><h4 className="font-semibold text-gray-800">Conversion Rate</h4></div>
            <div className="text-2xl font-bold text-gray-900 mb-1">{analytics.totalViews ? ((analytics.totalPurchases! / analytics.totalViews!) * 100).toFixed(2) : '0'}%</div>
            <p className="text-sm text-gray-500">Views to purchases</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="flex items-center mb-4"><Heart className="w-5 h-5 text-red-500 mr-2" /><h4 className="font-semibold text-gray-800">Engagement Rate</h4></div>
            <div className="text-2xl font-bold text-gray-900 mb-1">{analytics.totalViews ? ((analytics.totalLikes! / analytics.totalViews!) * 100).toFixed(2) : '0'}%</div>
            <p className="text-sm text-gray-500">Views to likes</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="flex items-center mb-4"><DollarSign className="w-5 h-5 text-green-500 mr-2" /><h4 className="font-semibold text-gray-800">Avg. Revenue/Purchase</h4></div>
            <div className="text-2xl font-bold text-gray-900 mb-1">{analytics.totalPurchases ? `₹${(analytics.totalRevenue! / analytics.totalPurchases!).toFixed(2)}` : '₹0'}</div>
            <p className="text-sm text-gray-500">Per transaction</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
