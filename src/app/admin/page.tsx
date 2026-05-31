'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/SimpleAuthContext';
import {
  FaHome,
  FaBlog,
  FaAd,
  FaCode,
  FaTools,
  FaCog,
  FaBars,
  FaTimes,
  FaStar,
  FaRobot,
  FaChartBar,
  FaCheckCircle,
  FaExclamationTriangle,
  FaLock,
  FaArrowLeft,
  FaDatabase
} from 'react-icons/fa';

// 引入各个功能组件
import AutoBlogComponent from './auto-blog/AutoBlogComponent';
import AdsComponent from './ads/AdsComponent';
import DeveloperComponent from './developer/DeveloperComponent';
import TestApiComponent from './test-api/TestApiComponent';
import dynamic from 'next/dynamic';

// 动态导入 SQL 管理器组件（避免 SSR 问题）
const SQLManager = dynamic(() => import('./sql/page'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent mx-auto mb-4"></div>
        <p className="text-white text-lg">加载数据库管理器...</p>
      </div>
    </div>
  )
});

// 导航项配置
const navigationItems = [
  { id: 'dashboard', label: '仪表板', icon: FaHome },
  { id: 'sql', label: 'SQL 管理', icon: FaDatabase },
  { id: 'auto-blog', label: '自动博客', icon: FaBlog },
  { id: 'ads', label: '广告管理', icon: FaAd },
  { id: 'developer', label: '开发者控制台', icon: FaCode },
  { id: 'test-api', label: 'API测试', icon: FaTools },
  { id: 'settings', label: '设置', icon: FaCog }
];

// 仪表板组件
const Dashboard = () => {
  const [stats, setStats] = useState({
    totalPosts: 0,
    activeAds: 0,
    apiRequests: 0,
    uptime: '99.9%',
    loading: true
  });
  const [recentPosts, setRecentPosts] = useState<any[]>([]);
  const [recentAds, setRecentAds] = useState<any[]>([]);
  const [dbStatus, setDbStatus] = useState('正常');

  useEffect(() => {
    // 从 API 获取真实数据
    const fetchDashboardData = async () => {
      try {
        const response = await fetch('/api/admin/dashboard');
        const data = await response.json();
        
        if (data.success) {
          setStats({
            totalPosts: data.data.totalPosts || 0,
            activeAds: data.data.activeAds || 0,
            apiRequests: data.data.totalTables || 0,
            uptime: data.data.uptime || '99.9%',
            loading: false
          });
          setRecentPosts(data.data.recentPosts || []);
          setRecentAds(data.data.recentAds || []);
          setDbStatus(data.data.dbStatus || '正常');
        } else {
          setStats({
            totalPosts: 0,
            activeAds: 0,
            apiRequests: 0,
            uptime: '0%',
            loading: false
          });
        }
      } catch (error) {
        console.error('获取仪表盘数据失败:', error);
        setStats({
          totalPosts: 0,
          activeAds: 0,
          apiRequests: 0,
          uptime: '0%',
          loading: false
        });
      }
    };

    fetchDashboardData();
  }, []);

  const statCards = [
    { label: '博客文章', value: stats.loading ? '...' : stats.totalPosts, icon: FaBlog, color: 'from-purple-500 to-pink-500' },
    { label: '活跃广告', value: stats.loading ? '...' : stats.activeAds, icon: FaAd, color: 'from-blue-500 to-cyan-500' },
    { label: '数据库表', value: stats.loading ? '...' : stats.apiRequests, icon: FaDatabase, color: 'from-green-500 to-emerald-500' },
    { label: '系统可用性', value: stats.loading ? '...' : stats.uptime, icon: FaCheckCircle, color: 'from-orange-500 to-amber-500' }
  ];

  return (
    <div className="space-y-8">
      {/* 欢迎区域 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900/50 via-pink-900/30 to-gray-900 border border-purple-500/20 p-8"
      >
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: `
            linear-gradient(rgba(168, 85, 247, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(168, 85, 247, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '30px 30px'
        }} />
        
        <div className="relative z-10">
          <h2 className="text-3xl font-bold text-white mb-2">欢迎回来！</h2>
          <p className="text-gray-300">管理您的 墨希 平台，一切尽在掌控。</p>
        </div>
      </motion.div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group"
          >
            <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-300">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center mb-4`}>
                <card.icon className="text-white text-xl" />
              </div>
              <p className="text-3xl font-bold text-white mb-1">{card.value}</p>
              <p className="text-gray-400 text-sm">{card.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* 快捷操作 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-4">快捷操作</h3>
          <div className="space-y-3">
            {[
              { label: '生成新博客', href: '#', icon: FaRobot, color: 'text-purple-400' },
              { label: '添加新广告', href: '#', icon: FaAd, color: 'text-blue-400' },
              { label: '查看统计', href: '#', icon: FaChartBar, color: 'text-green-400' }
            ].map((action, index) => (
              <Link
                key={action.label}
                href={action.href}
                className="flex items-center gap-4 p-4 rounded-xl bg-gray-700/30 hover:bg-gray-700/50 transition-colors group"
              >
                <action.icon className={`${action.color} text-xl group-hover:scale-110 transition-transform`} />
                <span className="text-white font-medium">{action.label}</span>
              </Link>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-4">系统状态</h3>
          <div className="space-y-4">
            {[
              { label: '前端服务', status: '正常', icon: FaCheckCircle, color: 'text-green-400' },
              { label: '数据库连接', status: dbStatus, icon: dbStatus === '正常' ? FaCheckCircle : FaExclamationTriangle, color: dbStatus === '正常' ? 'text-green-400' : 'text-red-400' },
              { label: '活跃广告', status: `${stats.activeAds} 个`, icon: FaAd, color: 'text-blue-400' },
              { label: '博客文章', status: `${stats.totalPosts} 篇`, icon: FaBlog, color: 'text-purple-400' }
            ].map((item, index) => (
              <div key={item.label} className="flex items-center justify-between p-3 rounded-lg bg-gray-700/30">
                <div className="flex items-center gap-3">
                  <item.icon className={item.color} />
                  <span className="text-gray-300">{item.label}</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  item.status === '正常' ? 'bg-green-500/20 text-green-400' : 
                  item.status === '警告' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-red-500/20 text-red-400'
                }`}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 最近博客文章 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-4">最近博客文章</h3>
          {recentPosts.length > 0 ? (
            <div className="space-y-3">
              {recentPosts.map((post, index) => (
                <div key={post.id || index} className="p-3 rounded-lg bg-gray-700/30 hover:bg-gray-700/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-medium truncate">{post.title || '无标题'}</h4>
                      <p className="text-gray-400 text-xs mt-1">
                        {post.created_at ? new Date(post.created_at).toLocaleString('zh-CN') : '未知时间'}
                      </p>
                    </div>
                    <span className="text-purple-400 text-xs ml-2">#{post.id || index + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">
              {stats.loading ? '加载中...' : '暂无博客文章'}
            </p>
          )}
        </motion.div>

        {/* 最近广告 */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-4">最近广告</h3>
          {recentAds.length > 0 ? (
            <div className="space-y-3">
              {recentAds.map((ad, index) => (
                <div key={ad.id || index} className="p-3 rounded-lg bg-gray-700/30 hover:bg-gray-700/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-medium truncate">{ad.title || '无标题'}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          ad.is_active ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                        }`}>
                          {ad.is_active ? '活跃' : '停用'}
                        </span>
                        <span className="text-gray-400 text-xs">
                          {ad.created_at ? new Date(ad.created_at).toLocaleString('zh-CN') : '未知时间'}
                        </span>
                      </div>
                    </div>
                    <span className="text-blue-400 text-xs ml-2">#{ad.id || index + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">
              {stats.loading ? '加载中...' : '暂无广告'}
            </p>
          )}
        </motion.div>
      </div>
    </div>
  );
};

// 设置页面组件
const Settings = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">设置</h2>
      <p className="text-gray-400">功能开发中...</p>
    </div>
  );
};

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // 检查用户权限
  useEffect(() => {
    if (!authLoading) {
      if (!user || user.username !== 'admin') {
        // 用户未登录或不是admin，跳转到首页
        router.push('/');
      }
    }
  }, [user, authLoading, router]);

  // 检测屏幕尺寸
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // 如果正在加载认证状态，显示加载中
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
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
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md p-8 bg-gray-900 rounded-2xl border border-gray-800"
        >
          <div className="w-20 h-20 mx-auto mb-6 bg-red-500/20 rounded-full flex items-center justify-center">
            <FaLock className="w-10 h-10 text-red-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">无权限访问</h1>
          <p className="text-gray-400 mb-6">
            只有管理员账户可以访问此页面。
          </p>
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors mx-auto"
          >
            <FaArrowLeft />
            返回首页
          </button>
        </motion.div>
      </div>
    );
  }

  // 渲染当前活动的组件
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'sql':
        return <SQLManager />;
      case 'auto-blog':
        return <AutoBlogComponent />;
      case 'ads':
        return <AdsComponent />;
      case 'developer':
        return <DeveloperComponent />;
      case 'test-api':
        return <TestApiComponent />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* 移动端侧边栏遮罩 */}
      <AnimatePresence>
        {sidebarOpen && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-40"
          />
        )}
      </AnimatePresence>

      <div className="flex h-screen overflow-hidden">
        {/* 侧边栏 */}
        <motion.aside
          initial={false}
          animate={{
            x: isMobile ? (sidebarOpen ? 0 : -300) : 0,
            width: sidebarOpen ? 300 : 80
          }}
          className={`fixed md:relative z-50 h-full bg-gray-900 border-r border-gray-800 flex flex-col ${
            sidebarOpen ? '' : 'items-center'
          }`}
        >
          {/* Logo区域 */}
          <div className={`p-6 border-b border-gray-800 ${sidebarOpen ? '' : 'justify-center'}`}>
            <Link href="/" className="flex items-center gap-3">
              <motion.div
                whileHover={{ rotate: 10, scale: 1.1 }}
                className="relative w-10 h-10 flex-shrink-0"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full blur-md opacity-50" />
                <div className="relative w-full h-full bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                  <FaStar className="text-white text-sm" />
                </div>
              </motion.div>
              {sidebarOpen && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xl font-bold"
                >
                  <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Moxi
                  </span>
                  <span className="text-white"> Admin</span>
                </motion.span>
              )}
            </Link>
          </div>

          {/* 导航 */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              return (
                <motion.button
                  key={item.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (isMobile) setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  } ${sidebarOpen ? '' : 'justify-center px-0'}`}
                >
                  <Icon className={`text-lg ${isActive ? '' : ''}`} />
                  {sidebarOpen && (
                    <span className="font-medium">{item.label}</span>
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* 底部区域 */}
          <div className={`p-4 border-t border-gray-800 ${sidebarOpen ? '' : 'justify-center'}`}>
            <Link
              href="/"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-white hover:bg-gray-800 transition-all ${
                sidebarOpen ? '' : 'justify-center px-0'
              }`}
            >
              <FaHome className="text-lg" />
              {sidebarOpen && <span className="font-medium">返回首页</span>}
            </Link>
          </div>
        </motion.aside>

        {/* 主内容区域 */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* 顶部栏 */}
          <header className="h-16 bg-gray-900/80 backdrop-blur border-b border-gray-800 flex items-center justify-between px-6">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
            >
              {sidebarOpen ? <FaTimes /> : <FaBars />}
            </button>

            <div className="flex items-center gap-4">
              <span className="text-gray-400 text-sm">
                {navigationItems.find(item => item.id === activeTab)?.label}
              </span>
            </div>
          </header>

          {/* 内容区域 */}
          <main className="flex-1 overflow-y-auto p-6 md:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
