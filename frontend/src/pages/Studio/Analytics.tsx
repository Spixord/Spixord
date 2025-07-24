import React, { useState, useEffect } from 'react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Eye, Heart, Download, ShoppingCart, DollarSign, Search, Target, Calendar, Filter, ChevronDown, ChevronRight } from 'lucide-react';

// Mock GraphQL query function - replace with your actual query implementation
type DailyMetric = {
  metricDate: string;
  views: number;
  likes: number;
  downloads: number;
  purchases: number;
  revenue: string;
  searchImpressions: number;
  conversionRate: string;
};

type AssetAnalytics = {
  totalViews: number;
  totalLikes: number;
  totalDownloads: number;
  totalPurchases: number;
  totalRevenue: number;
  performanceScore: number;
  dailyMetrics: DailyMetric[];
};

type AssetBreakdown = {
  name: string;
  views: number;
  revenue: number;
  color: string;
};

type CombinedAnalytics = AssetAnalytics & {
  assetBreakdown: AssetBreakdown[];
};

type AnalyticsData = {
  assetAnalytics?: AssetAnalytics;
  combinedAnalytics?: CombinedAnalytics;
} | null;

const useAnalyticsQuery = (assetId: string | null = null) => {
  const [data, setData] = useState<AnalyticsData>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Simulate API call delay
    const timer = setTimeout(() => {
      if (assetId) {
        // Individual asset analytics
        setData({
          assetAnalytics: {
            totalViews: 12450,
            totalLikes: 890,
            totalDownloads: 234,
            totalPurchases: 45,
            totalRevenue: 2250.50,
            performanceScore: 8.7,
            dailyMetrics: generateDailyMetrics(30)
          }
        });
      } else {
        // Combined analytics for all assets
        setData({
          combinedAnalytics: {
            totalViews: 45780,
            totalLikes: 3240,
            totalDownloads: 1280,
            totalPurchases: 189,
            totalRevenue: 9450.75,
            performanceScore: 7.8,
            dailyMetrics: generateDailyMetrics(30),
            assetBreakdown: generateAssetBreakdown()
          }
        });
      }
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, [assetId]);

  return { data, loading, error };
};

// Mock function to get user's published assets
type MyAsset = {
  assetId: string;
  title: string;
  status: string;
  totalViews: number;
  totalRevenue: number;
};

type MyAssetsQueryData = {
  myAssets: MyAsset[];
};

const useMyAssetsQuery = () => {
  const [data, setData] = useState<MyAssetsQueryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setData({
        myAssets: [
          { assetId: '1', title: 'Sci-Fi Robot Character', status: 'published', totalViews: 12450, totalRevenue: 2250.50 },
          { assetId: '2', title: 'Medieval Castle Environment', status: 'published', totalViews: 8920, totalRevenue: 1780.25 },
          { assetId: '3', title: 'Modern Car Pack', status: 'published', totalViews: 15670, totalRevenue: 3120.00 },
          { assetId: '4', title: 'Fantasy Weapon Set', status: 'published', totalViews: 6890, totalRevenue: 1380.00 },
          { assetId: '5', title: 'Nature Tree Collection', status: 'published', totalViews: 9850, totalRevenue: 970.00 }
        ]
      });
      setLoading(false);
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  return { data, loading };
};

const generateDailyMetrics = (days: number) => {
  const metrics = [];
  const today = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    metrics.push({
      metricDate: date.toISOString().split('T')[0],
      views: Math.floor(Math.random() * 500) + 100,
      likes: Math.floor(Math.random() * 50) + 10,
      downloads: Math.floor(Math.random() * 20) + 2,
      purchases: Math.floor(Math.random() * 5) + 1,
      revenue: (Math.random() * 200 + 50).toFixed(2),
      searchImpressions: Math.floor(Math.random() * 1000) + 200,
      conversionRate: (Math.random() * 10 + 2).toFixed(1)
    });
  }
  
  return metrics;
};

const generateAssetBreakdown = () => [
  { name: 'Sci-Fi Robot Character', views: 12450, revenue: 2250.50, color: '#8B5CF6' },
  { name: 'Medieval Castle Environment', views: 8920, revenue: 1780.25, color: '#06B6D4' },
  { name: 'Modern Car Pack', views: 15670, revenue: 3120.00, color: '#10B981' },
  { name: 'Fantasy Weapon Set', views: 6890, revenue: 1380.00, color: '#F59E0B' },
  { name: 'Nature Tree Collection', views: 9850, revenue: 970.00, color: '#EF4444' }
];

type MetricCardProps = {
  title: string;
  value: string | number;
  change: number;
  icon: React.ElementType;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red';
};

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, icon: Icon, color = 'blue' }) => {
  const isPositive = change >= 0;
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-900',
    green: 'bg-green-50 border-green-200 text-green-900',
    purple: 'bg-purple-50 border-purple-200 text-purple-900',
    orange: 'bg-orange-50 border-orange-200 text-orange-900',
    red: 'bg-red-50 border-red-200 text-red-900'
  };

  return (
    <div className={`p-6 rounded-xl border-2 ${colorClasses[color]}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium opacity-70">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          <div className={`flex items-center mt-2 text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {isPositive ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
            <span>{Math.abs(change)}% vs last month</span>
          </div>
        </div>
        <Icon className="w-8 h-8 opacity-70" />
      </div>
    </div>
  );
};

type SectionKey = 'overview' | 'performance' | 'breakdown';

const AnalyticsDashboard = () => {
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState('30d');
  const [expandedSections, setExpandedSections] = useState<Record<SectionKey, boolean>>({
    overview: true,
    performance: true,
    breakdown: true
  });

  const { data: assetsData, loading: assetsLoading } = useMyAssetsQuery();
  const { data: analyticsData, loading: analyticsLoading } = useAnalyticsQuery(selectedAsset);

  const toggleSection = (section: SectionKey) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  if (analyticsLoading || assetsLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/4 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-300 rounded-xl"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-96 bg-gray-300 rounded-xl"></div>
              <div className="h-96 bg-gray-300 rounded-xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const analytics = selectedAsset ? analyticsData?.assetAnalytics : analyticsData?.combinedAnalytics;
  const publishedAssets = assetsData?.myAssets?.filter(asset => asset.status === 'published') || [];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {selectedAsset ? 'Asset Analytics' : 'Studio Analytics'}
            </h1>
            <p className="text-gray-600">
              {selectedAsset 
                ? `Performance insights for ${publishedAssets.find(a => a.assetId === selectedAsset)?.title}`
                : 'Overview of all your published assets performance'
              }
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-4 lg:mt-0">
            {/* Asset Selector */}
            <div className="relative">
              <select 
                className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 text-sm font-medium text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={selectedAsset || ''}
                onChange={(e) => setSelectedAsset(e.target.value || null)}
              >
                <option value="">All Assets Combined</option>
                {publishedAssets.map(asset => (
                  <option key={asset.assetId} value={asset.assetId}>
                    {asset.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {/* Date Range Selector */}
            <div className="relative">
              <select 
                className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 text-sm font-medium text-gray-700 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last year</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Overview Metrics */}
        <div className="mb-8">
          <div className="flex items-center mb-6">
            <button
              onClick={() => toggleSection('overview')}
              className="flex items-center text-xl font-semibold text-gray-900 hover:text-blue-600 transition-colors"
            >
              {expandedSections.overview ? <ChevronDown className="w-5 h-5 mr-2" /> : <ChevronRight className="w-5 h-5 mr-2" />}
              Key Metrics
            </button>
          </div>
          
          {expandedSections.overview && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              <MetricCard 
                title="Total Views" 
                value={analytics?.totalViews?.toLocaleString() || '0'} 
                change={12.5} 
                icon={Eye} 
                color="blue" 
              />
              <MetricCard 
                title="Total Likes" 
                value={analytics?.totalLikes?.toLocaleString() || '0'} 
                change={8.3} 
                icon={Heart} 
                color="red" 
              />
              <MetricCard 
                title="Downloads" 
                value={analytics?.totalDownloads?.toLocaleString() || '0'} 
                change={15.7} 
                icon={Download} 
                color="green" 
              />
              <MetricCard 
                title="Purchases" 
                value={analytics?.totalPurchases?.toLocaleString() || '0'} 
                change={-2.1} 
                icon={ShoppingCart} 
                color="orange" 
              />
              <MetricCard 
                title="Revenue" 
                value={`$${analytics?.totalRevenue?.toLocaleString() || '0'}`} 
                change={22.8} 
                icon={DollarSign} 
                color="purple" 
              />
            </div>
          )}
        </div>

        {/* Performance Charts */}
        <div className="mb-8">
          <div className="flex items-center mb-6">
            <button
              onClick={() => toggleSection('performance')}
              className="flex items-center text-xl font-semibold text-gray-900 hover:text-blue-600 transition-colors"
            >
              {expandedSections.performance ? <ChevronDown className="w-5 h-5 mr-2" /> : <ChevronRight className="w-5 h-5 mr-2" />}
              Performance Trends
            </button>
          </div>

          {expandedSections.performance && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Views & Engagement Over Time */}
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Views & Engagement</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analytics?.dailyMetrics || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="metricDate" 
                      stroke="#6b7280"
                      fontSize={12}
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis stroke="#6b7280" fontSize={12} />
                    <Tooltip 
                      labelFormatter={(date) => new Date(date).toLocaleDateString()}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                    />
                    <Area type="monotone" dataKey="views" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                    <Area type="monotone" dataKey="likes" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Revenue & Purchases */}
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue & Sales</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics?.dailyMetrics || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="metricDate" 
                      stroke="#6b7280"
                      fontSize={12}
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis yAxisId="left" stroke="#6b7280" fontSize={12} />
                    <YAxis yAxisId="right" orientation="right" stroke="#6b7280" fontSize={12} />
                    <Tooltip 
                      labelFormatter={(date) => new Date(date).toLocaleDateString()}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                    />
                    <Bar yAxisId="left" dataKey="purchases" fill="#10b981" radius={4} />
                    <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6', strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Conversion Funnel */}
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Conversion Funnel</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Search Impressions</span>
                    <span className="text-sm font-bold text-gray-900">{analytics?.dailyMetrics?.reduce((sum, m) => sum + m.searchImpressions, 0)?.toLocaleString() || '0'}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '100%' }}></div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Views</span>
                    <span className="text-sm font-bold text-gray-900">{analytics?.totalViews?.toLocaleString() || '0'}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '75%' }}></div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Downloads</span>
                    <span className="text-sm font-bold text-gray-900">{analytics?.totalDownloads?.toLocaleString() || '0'}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-yellow-500 h-2 rounded-full" style={{ width: '25%' }}></div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Purchases</span>
                    <span className="text-sm font-bold text-gray-900">{analytics?.totalPurchases?.toLocaleString() || '0'}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-purple-500 h-2 rounded-full" style={{ width: '8%' }}></div>
                  </div>
                </div>
              </div>

              {/* Performance Score */}
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Score</h3>
                <div className="flex items-center justify-center">
                  <div className="relative w-32 h-32">
                    <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="54" fill="none" stroke="#e5e7eb" strokeWidth="8"></circle>
                      <circle 
                        cx="60" 
                        cy="60" 
                        r="54" 
                        fill="none" 
                        stroke="#3b82f6" 
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${(analytics?.performanceScore || 0) * 33.93} 339.3`}
                      ></circle>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-bold text-gray-900">{analytics?.performanceScore || 0}/10</span>
                    </div>
                  </div>
                </div>
                <p className="text-center text-sm text-gray-600 mt-4">
                  Based on views, engagement, and conversion rates
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Asset Breakdown (only for combined view) */}
        {!selectedAsset && (
          <div className="mb-8">
            <div className="flex items-center mb-6">
              <button
                onClick={() => toggleSection('breakdown')}
                className="flex items-center text-xl font-semibold text-gray-900 hover:text-blue-600 transition-colors"
              >
                {expandedSections.breakdown ? <ChevronDown className="w-5 h-5 mr-2" /> : <ChevronRight className="w-5 h-5 mr-2" />}
                Asset Performance Breakdown
              </button>
            </div>

            {expandedSections.breakdown && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Distribution */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Distribution</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={analyticsData?.combinedAnalytics?.assetBreakdown || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={120}
                        paddingAngle={5}
                        dataKey="revenue"
                      >
                        {(analyticsData?.combinedAnalytics?.assetBreakdown || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `$${value}`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Top Performing Assets */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Assets</h3>
                  <div className="space-y-4">
                    {publishedAssets.slice(0, 5).map((asset, index) => (
                      <div key={asset.assetId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                            <span className="text-sm font-bold text-blue-600">#{index + 1}</span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{asset.title}</p>
                            <p className="text-sm text-gray-600">{asset.totalViews.toLocaleString()} views</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">${asset.totalRevenue}</p>
                          <button 
                            onClick={() => setSelectedAsset(asset.assetId)}
                            className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;