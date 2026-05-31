'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/SimpleAuthContext';
import {
  FaArrowLeft,
  FaChartBar,
  FaEye,
  FaMousePointer,
  FaDesktop,
  FaMobileAlt,
  FaTabletAlt,
  FaClock,
  FaCalendarAlt,
  FaTrophy,
  FaArrowUp,
  FaCopy,
  FaCheck,
  FaExclamationCircle,
  FaLock
} from 'react-icons/fa';

interface AdDetail {
  ad: {
    id: string;
    title: string;
    description?: string;
    link_url: string;
    image_url?: string;
    ad_type: string;
    placement_id?: string;
    is_active: boolean;
    is_premium: boolean;
    created_at: string;
    [key: string]: any;
  };
  summary: {
    totalClicks: number;
    totalViews: number;
    uniqueClicks: number;
    uniqueViews: number;
    avgCTR: string;
  };
  clickStats: any[];
  viewStats: any[];
  clickDevices: any[];
  viewDevices: any[];
  clickByHour: any[];
  viewByHour: any[];
  clickBrowsers: any[];
  clickReferrers: any[];
  recentClicks: any[];
  recentViews: any[];
}

export default function AdDetailPage() {
  const router = useRouter();
  const params = useParams();
  const adId = params?.id as string;
  const { user, loading: authLoading } = useAuth();
  
  const [data, setData] = useState<AdDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'devices' | 'timeline' | 'logs'>('overview');
  const [copied, setCopied] = useState(false);

  // 检查用户权限
  useEffect(() => {
    if (!authLoading) {
      if (!user || user.username !== 'admin') {
        router.push('/');
      }
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.username === 'admin') {
      fetchData();
    }
  }, [adId, user]);

  // 如果正在加载认证状态，显示加载中
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-white text-lg">验证权限中...</p>
        </div>
      </div>
    );
  }

  // 如果没有权限，显示无权限页面
  if (!user || user.username !== 'admin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md p-8 bg-slate-900/50 backdrop-blur rounded-2xl border border-white/10"
        >
          <div className="w-20 h-20 mx-auto mb-6 bg-red-500/20 rounded-full flex items-center justify-center">
            <FaLock className="w-10 h-10 text-red-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">无权限访问</h1>
          <p className="text-slate-400 mb-6">
            只有管理员账户可以访问此页面。
          </p>
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-all mx-auto"
          >
            <FaArrowLeft />
            返回首页
          </button>
        </motion.div>
      </div>
    );
  }

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/ads/${adId}/stats`);
      const stats = await res.json();
      setData(stats);
    } catch (error) {
      console.error('Failed to fetch ad stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString('zh-CN');
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN');
  };

  const formatShortDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-CN');
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case 'mobile': return <FaMobileAlt className="w-5 h-5" />;
      case 'tablet': return <FaTabletAlt className="w-5 h-5" />;
      default: return <FaDesktop className="w-5 h-5" />;
    }
  };

  const getDeviceColor = (deviceType: string) => {
    switch (deviceType) {
      case 'mobile': return 'text-green-500 bg-green-100';
      case 'tablet': return 'text-purple-500 bg-purple-100';
      default: return 'text-blue-500 bg-blue-100';
    }
  };

  const getDeviceName = (deviceType: string) => {
    switch (deviceType) {
      case 'mobile': return '移动端';
      case 'tablet': return '平板';
      default: return '桌面端';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-white text-lg">加载数据中...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <FaExclamationCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-white text-lg">广告不存在</p>
          <button
            onClick={() => router.push('/admin/ads')}
            className="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
          >
            返回广告列表
          </button>
        </div>
      </div>
    );
  }

  const deviceColors = ['#8B5CF6', '#06B6D4', '#10B981'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="bg-slate-800/50 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/admin/ads')}
                className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition"
              >
                <FaArrowLeft />
                <span>返回</span>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white">{data.ad.title}</h1>
                <p className="text-slate-400 text-sm">广告详情 &amp; 数据分析</p>
              </div>
            </div>
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition"
            >
              <FaArrowUp />
              <span>刷新数据</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Ad Preview Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl p-6 border border-white/10">
            <div className="flex flex-col md:flex-row gap-6">
              {data.ad.image_url && (
                <div className="md:w-64 flex-shrink-0">
                  <img
                    src={data.ad.image_url}
                    alt={data.ad.title}
                    className="w-full h-40 object-cover rounded-xl"
                  />
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    data.ad.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {data.ad.is_active ? '投放中' : '已暂停'}
                  </span>
                  {data.ad.is_premium && (
                    <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-semibold">
                      <FaTrophy className="inline mr-1" />
                      高级广告
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-white mb-2">{data.ad.title}</h2>
                {data.ad.description && (
                  <p className="text-slate-300 mb-4">{data.ad.description}</p>
                )}
                <div className="flex items-center gap-2">
                  <a
                    href={data.ad.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-purple-400 hover:text-purple-300 truncate"
                  >
                    {data.ad.link_url}
                  </a>
                  <button
                    onClick={() => copyToClipboard(data.ad.link_url)}
                    className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition"
                    title="复制链接"
                  >
                    {copied ? <FaCheck className="text-green-400" /> : <FaCopy />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-500/20 rounded-xl">
                <FaEye className="w-6 h-6 text-blue-400" />
              </div>
              <FaArrowUp className="text-green-400" />
            </div>
            <p className="text-slate-400 text-sm mb-1">总展示</p>
            <p className="text-3xl font-bold text-white">{formatNumber(data.summary.totalViews)}</p>
            <p className="text-slate-500 text-sm mt-1">独立访客: {formatNumber(data.summary.uniqueViews)}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-500/20 rounded-xl">
                <FaMousePointer className="w-6 h-6 text-purple-400" />
              </div>
              <FaArrowUp className="text-green-400" />
            </div>
            <p className="text-slate-400 text-sm mb-1">总点击</p>
            <p className="text-3xl font-bold text-white">{formatNumber(data.summary.totalClicks)}</p>
            <p className="text-slate-500 text-sm mt-1">独立点击: {formatNumber(data.summary.uniqueClicks)}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-500/20 rounded-xl">
                <FaChartBar className="w-6 h-6 text-green-400" />
              </div>
              <FaArrowUp className="text-green-400" />  
            </div>
            <p className="text-slate-400 text-sm mb-1">点击率 (CTR)</p>
            <p className="text-3xl font-bold text-white">{data.summary.avgCTR}%</p>
            <p className="text-slate-500 text-sm mt-1">点击 / 展示</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-orange-500/20 rounded-xl">
                <FaCalendarAlt className="w-6 h-6 text-orange-400" />
              </div>
            </div>
            <p className="text-slate-400 text-sm mb-1">创建时间</p>
            <p className="text-lg font-semibold text-white">{formatShortDate(data.ad.created_at)}</p>
            <p className="text-slate-500 text-sm mt-1">至今投放</p>
          </motion.div>
        </div>

        {/* Tabs */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
          <div className="flex border-b border-white/10">
            {[
              { id: 'overview', label: '概览', icon: FaChartBar },
              { id: 'devices', label: '设备分布', icon: FaDesktop },
              { id: 'timeline', label: '时间趋势', icon: FaClock },
              { id: 'logs', label: '详细日志', icon: FaEye }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold transition relative ${
                  activeTab === tab.id
                    ? 'text-purple-400 bg-purple-500/10'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500" />
                )}
              </button>
            ))}
          </div>

          <div className="p-6">
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Browser Distribution */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">浏览器分布</h3>
                      <div className="space-y-3">
                        {data.clickBrowsers.length > 0 ? data.clickBrowsers.map((browser, i) => (
                          <div key={i} className="flex items-center gap-3">
                            <div className="w-24 text-sm text-slate-300">{browser.browser}</div>
                            <div className="flex-1 bg-slate-700 rounded-full h-3 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-500"
                                style={{
                                  width: `${(browser.count / data.summary.totalClicks) * 100}%`
                                }}
                              />
                            </div>
                            <div className="w-16 text-right text-sm text-slate-400">
                              {browser.count} 次
                            </div>
                          </div>
                        )) : (
                          <p className="text-slate-500 text-center py-4">暂无数据</p>
                        )}
                      </div>
                    </div>

                    {/* Referrer Distribution */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">来源页面</h3>
                      <div className="space-y-3">
                        {data.clickReferrers.length > 0 ? data.clickReferrers.map((ref, i) => (
                          <div key={i} className="flex items-center gap-3">
                            <div className="flex-1 text-sm text-slate-300 truncate">
                              {ref.referrer}
                            </div>
                            <div className="w-16 text-right text-sm text-slate-400">
                              {ref.count} 次
                            </div>
                          </div>
                        )) : (
                          <p className="text-slate-500 text-center py-4">暂无数据</p>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'devices' && (
                <motion.div
                  key="devices"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* View Devices */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">展示设备分布</h3>
                      <div className="space-y-4">
                        {data.viewDevices.length > 0 ? data.viewDevices.map((device, i) => (
                          <div key={i} className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${getDeviceColor(device.device_type)}`}>
                              {getDeviceIcon(device.device_type)}
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-white font-medium">{getDeviceName(device.device_type)}</span>
                                <span className="text-slate-400 text-sm">
                                  {device.count} 次 ({((device.count / data.summary.totalViews) * 100).toFixed(1)}%)
                                </span>
                              </div>
                              <div className="bg-slate-700 rounded-full h-2 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${(device.count / data.summary.totalViews) * 100}%`,
                                    backgroundColor: deviceColors[i % 3]
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        )) : (
                          <p className="text-slate-500 text-center py-4">暂无数据</p>
                        )}
                      </div>
                    </div>

                    {/* Click Devices */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">点击设备分布</h3>
                      <div className="space-y-4">
                        {data.clickDevices.length > 0 ? data.clickDevices.map((device, i) => (
                          <div key={i} className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${getDeviceColor(device.device_type)}`}>
                              {getDeviceIcon(device.device_type)}
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-white font-medium">{getDeviceName(device.device_type)}</span>
                                <span className="text-slate-400 text-sm">
                                  {device.count} 次 ({((device.count / data.summary.totalClicks) * 100).toFixed(1)}%)
                                </span>
                              </div>
                              <div className="bg-slate-700 rounded-full h-2 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${(device.count / data.summary.totalClicks) * 100}%`,
                                    backgroundColor: deviceColors[i % 3]
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        )) : (
                          <p className="text-slate-500 text-center py-4">暂无数据</p>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'timeline' && (
                <motion.div
                  key="timeline"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Hourly Views */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">24小时展示分布</h3>
                      <div className="h-48 flex items-end gap-1">
                        {Array.from({ length: 24 }, (_, h) => {
                          const hourData = data.viewByHour.find((d) => d.hour === h);
                          const count = hourData?.count || 0;
                          const maxCount = Math.max(...data.viewByHour.map((d) => d.count || 0), 1);
                          return (
                            <div key={h} className="flex-1 flex flex-col items-center gap-1">
                              <div
                                className="w-full bg-gradient-to-t from-purple-500 to-pink-500 rounded-t-lg transition-all duration-300 hover:opacity-80"
                                style={{ height: `${(count / maxCount) * 100}%`, minHeight: '4px' }}
                              />
                              <span className="text-xs text-slate-500">{h}:00</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Hourly Clicks */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">24小时点击分布</h3>
                      <div className="h-48 flex items-end gap-1">
                        {Array.from({ length: 24 }, (_, h) => {
                          const hourData = data.clickByHour.find((d) => d.hour === h);
                          const count = hourData?.count || 0;
                          const maxCount = Math.max(...data.clickByHour.map((d) => d.count || 0), 1);
                          return (
                            <div key={h} className="flex-1 flex flex-col items-center gap-1">
                              <div
                                className="w-full bg-gradient-to-t from-blue-500 to-cyan-500 rounded-t-lg transition-all duration-300 hover:opacity-80"
                                style={{ height: `${(count / maxCount) * 100}%`, minHeight: '4px' }}
                              />
                              <span className="text-xs text-slate-500">{h}:00</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Daily Stats */}
                  <div className="mt-6 bg-slate-900/50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">最近30天数据</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-white/10">
                            <th className="text-left py-3 px-4 text-slate-400 text-sm font-medium">日期</th>
                            <th className="text-right py-3 px-4 text-slate-400 text-sm font-medium">展示</th>
                            <th className="text-right py-3 px-4 text-slate-400 text-sm font-medium">点击</th>
                            <th className="text-right py-3 px-4 text-slate-400 text-sm font-medium">CTR</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.viewStats.slice(0, 30).map((view, i) => {
                            const click = data.clickStats.find((c) => c.click_date === view.view_date);
                            const ctr = view.total_views > 0 
                              ? ((click?.total_clicks || 0) / view.total_views * 100).toFixed(2)
                              : '0.00';
                            return (
                              <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                                <td className="py-3 px-4 text-white">{view.view_date}</td>
                                <td className="py-3 px-4 text-right text-slate-300">
                                  {formatNumber(view.total_views)}
                                </td>
                                <td className="py-3 px-4 text-right text-slate-300">
                                  {formatNumber(click?.total_clicks || 0)}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <span className={`font-medium ${
                                    parseFloat(ctr) >= 2 ? 'text-green-400' :
                                    parseFloat(ctr) >= 1 ? 'text-yellow-400' : 'text-slate-400'
                                  }`}>
                                    {ctr}%
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'logs' && (
                <motion.div
                  key="logs"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Clicks */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">最近点击记录</h3>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {data.recentClicks.length > 0 ? data.recentClicks.map((click, i) => (
                          <div key={i} className="bg-slate-800/50 rounded-lg p-4 border border-white/5">
                            <div className="flex justify-between items-start mb-2">
                              <span className="text-slate-300 text-sm font-mono">{click.ip_address}</span>
                              <span className="text-slate-500 text-xs">{formatDate(click.clicked_at)}</span>
                            </div>
                            {click.referrer && (
                              <p className="text-slate-400 text-xs truncate mb-1">来源: {click.referrer}</p>
                            )}
                            {click.user_agent && (
                              <p className="text-slate-500 text-xs truncate">{click.user_agent}</p>
                            )}
                          </div>
                        )) : (
                          <p className="text-slate-500 text-center py-8">暂无点击记录</p>
                        )}
                      </div>
                    </div>

                    {/* Recent Views */}
                    <div className="bg-slate-900/50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-white mb-4">最近展示记录</h3>
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {data.recentViews.length > 0 ? data.recentViews.map((view, i) => (
                          <div key={i} className="bg-slate-800/50 rounded-lg p-4 border border-white/5">
                            <div className="flex justify-between items-start mb-2">
                              <span className="text-slate-300 text-sm font-mono">{view.ip_address}</span>
                              <span className="text-slate-500 text-xs">{formatDate(view.viewed_at)}</span>
                            </div>
                            {view.page_url && (
                              <p className="text-slate-400 text-xs truncate mb-1">页面: {view.page_url}</p>
                            )}
                            {view.user_agent && (
                              <p className="text-slate-500 text-xs truncate">{view.user_agent}</p>
                            )}
                          </div>
                        )) : (
                          <p className="text-slate-500 text-center py-8">暂无展示记录</p>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
