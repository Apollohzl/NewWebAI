'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaTerminal,
  FaDatabase,
  FaChartBar,
  FaCog,
  FaSync,
  FaCheckCircle,
  FaExclamationTriangle,
  FaGlobe,
  FaUsers,
  FaFileAlt,
  FaServer,
  FaBolt,
  FaTrash,
  FaWrench,
  FaSearch,
  FaArrowLeft,
  FaCopy,
  FaShieldAlt,
  FaBox,
  FaPlug,
  FaTachometerAlt,
  FaMicrochip,
  FaStar,
  FaRobot
} from 'react-icons/fa';

interface User {
  objectId: string;
  username: string;
  email: string;
  name?: string;
}

interface BlogPost {
  objectId: string;
  title: string;
  author: string;
  category: string;
  status: string;
  createdAt: string;
  views?: number;
}

interface Product {
  objectId: string;
  name: string;
  price: number;
  category: string;
  description?: string;
  originalPrice?: number;
  features?: string[];
  tags?: string[];
  rating?: number;
  image?: string;
}

interface ApiConfig {
  objectId: string;
  name: string;
  endpoint: string;
  status: string;
  createdAt: string;
}

interface DashboardData {
  blogPosts: BlogPost[];
  products: Product[];
  apis: ApiConfig[];
  stats: {
    totalBlogPosts: number;
    totalProducts: number;
    totalApis: number;
    todayNewUsers: number;
  };
}

type TabType = 'overview' | 'blogs' | 'products' | 'apis' | 'tools';

const StatusBadge = ({ status }: { status: string }) => {
  const isActive = status === '正常' || status === 'active';
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
      isActive 
        ? 'bg-green-500/20 text-green-400' 
        : 'bg-red-500/20 text-red-400'
    }`}>
      {status}
    </span>
  );
};

const StatCard = ({ 
  title, 
  value, 
  icon: Icon, 
  gradient, 
  trend 
}: { 
  title: string;
  value: number | string;
  icon: any;
  gradient: string;
  trend?: string;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-gray-800/80 to-gray-900/80 border border-gray-700/50 backdrop-blur-sm"
  >
    <div className="absolute inset-0 opacity-10" style={{ background: gradient }} />
    <div className="relative">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-400 text-sm mb-1">{title}</p>
          <motion.p 
            key={value}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-3xl font-bold text-white"
          >
            {value}
          </motion.p>
        </div>
        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: gradient }}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 flex items-center text-sm text-gray-400">
          <FaStar className="w-4 h-4 mr-1 text-yellow-400" />
          {trend}
        </div>
      )}
    </div>
  </motion.div>
);

const SystemStatusItem = ({ 
  label, 
  status, 
  icon: Icon 
}: { 
  label: string;
  status: '正常' | '异常' | '在线';
  icon: any;
}) => (
  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-800/50 border border-gray-700/50">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
        <Icon className="w-5 h-5 text-blue-400" />
      </div>
      <span className="text-gray-200 font-medium">{label}</span>
    </div>
    <div className="flex items-center gap-2">
      <div className={`w-2.5 h-2.5 rounded-full animate-pulse ${
        status === '正常' || status === '在线' ? 'bg-green-500' : 'bg-red-500'
      }`} />
      <span className={`text-sm font-medium ${
        status === '正常' || status === '在线' ? 'text-green-400' : 'text-red-400'
      }`}>
        {status}
      </span>
    </div>
  </div>
);

const QuickAction = ({ 
  href, 
  icon: Icon, 
  title, 
  description 
}: { 
  href: string;
  icon: any;
  title: string;
  description: string;
}) => (
  <a href={href} className="block">
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="p-4 rounded-xl bg-gray-800/50 border border-gray-700/50 hover:border-purple-500/50 transition-all cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <p className="font-medium text-white">{title}</p>
          <p className="text-xs text-gray-400 mt-1">{description}</p>
        </div>
      </div>
    </motion.div>
  </a>
);

const Skeleton = () => (
  <div className="animate-pulse space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="h-32 bg-gray-800 rounded-2xl" />
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="h-64 bg-gray-800 rounded-2xl" />
      <div className="h-64 bg-gray-800 rounded-2xl" />
    </div>
  </div>
);

export default function DeveloperComponent() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [updateInput, setUpdateInput] = useState('');
  const [updateResult, setUpdateResult] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch('/api/auth/check-status', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();

      if (data.authenticated && data.user && data.user.email === '959855534@qq.com') {
        setUser(data.user);
        loadDashboardData();
      } else {
        router.push('/');
      }
    } catch (error) {
      console.error('检查登录状态失败:', error);
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/dashboard-data', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok) {
        setDashboardData(data);
      }
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoadingData(false);
    }
  }, []);

  const generateUpdateMessage = async () => {
    if (!updateInput.trim()) {
      alert('请输入更新内容');
      return;
    }

    setIsGenerating(true);
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const dateStr = now.toLocaleDateString('zh-CN').replace(/\//g, '/');
      const formattedTime = `${dateStr} ${timeStr}`;

      const prompt = `你现在是一个智能网站更新提示小助手，你的任务是每次为用户提供一段不超过60字的更新语言提示，用户会提供给你更新的主要功能以及对应网址，要求你用可爱的俏皮一点童真一点的语气回话，输出格式是这样的（全部都是纯文本，不要使用md格式输出任何其他的无关信息）：【快去试一下新功能啦 - NewWebAI - 小黄の数字宇宙工作室】（换行）您好用户，早上/下午/晚上 好（换行）网站新推出了一个功能哟~快来体验叭：https://hzliflow.ken520.top/blog（换行）新功能介绍：（换行）- 新加了新的数据库（换行）- 添加了一个新功能->博客系统（换行）- 用户登录后可以访问https://hzliflow.ken520.top/blog，点击右下角的按钮进行编写文章哟！（换行）logData ${formattedTime}。好的，现在我将发送给你关于这次的更新信息：。目前时间：${formattedTime}；${updateInput}`;

      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: prompt }],
          model: 'deepseek',
          temperature: 0.7,
          max_tokens: 1000
        })
      });

      const data = await response.json();
      if (data.success && data.data) {
        setUpdateResult(data.data.message || '生成失败');
      } else {
        throw new Error(data.error?.message || '请求失败');
      }
    } catch (error: any) {
      console.error('生成更新信息失败:', error);
      setUpdateResult(`生成失败：${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(updateResult).then(
      () => alert('已复制到剪贴板'),
      (err) => {
        console.error('复制失败: ', err);
        alert('复制失败');
      }
    );
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('确定要删除这篇博客文章吗？')) return;
    try {
      const response = await fetch('/api/blog/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: postId }),
      });
      if (response.ok) {
        alert('删除成功');
        loadDashboardData();
      } else {
        alert('删除失败');
      }
    } catch (error) {
      console.error('Delete Error:', error);
      alert('删除失败');
    }
  };

  const handleApiStatusChange = async (apiId: string, currentStatus: string) => {
    const newStatus = currentStatus === '正常' ? '关闭' : '正常';
    if (!confirm(`确定要将此API状态改为${newStatus}吗？`)) return;
    try {
      const response = await fetch('/api/api/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: apiId, status: newStatus }),
      });
      if (response.ok) {
        loadDashboardData();
      } else {
        alert('状态更新失败');
      }
    } catch (error) {
      console.error('Update Status Error:', error);
      alert('状态更新失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-purple-500 border-t-transparent mx-auto mb-4" />
          <p className="text-gray-400">加载中...</p>
        </div>
      </div>
    );
  }

  const stats = dashboardData?.stats || { totalBlogPosts: 0, totalProducts: 0, totalApis: 0, todayNewUsers: 0 };
  const filteredPosts = (dashboardData?.blogPosts || []).filter(post =>
    post.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.author?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tabs = [
    { id: 'overview' as TabType, label: '概览', icon: FaTachometerAlt },
    { id: 'blogs' as TabType, label: '博客文章', icon: FaFileAlt },
    { id: 'products' as TabType, label: '产品管理', icon: FaBox },
    { id: 'apis' as TabType, label: 'API配置', icon: FaPlug },
    { id: 'tools' as TabType, label: '开发工具', icon: FaWrench },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/admin')}
              className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
            >
              <FaArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
                墨希 · 开发者控制台
              </h1>
              <p className="text-gray-400 text-sm mt-1">欢迎回来，{user?.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 rounded-lg border border-green-500/20">
              <FaShieldAlt className="w-4 h-4 text-green-400" />
              <span className="text-sm text-green-400 font-medium">开发者模式</span>
            </div>
            <button
              onClick={loadDashboardData}
              disabled={loadingData}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors disabled:opacity-50"
            >
              <FaSync className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">刷新</span>
            </button>
          </div>
        </motion.div>

        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25'
                    : 'bg-gray-800/50 text-gray-400 hover:text-white hover:bg-gray-800 border border-gray-700/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {loadingData && activeTab === 'overview' ? (
              <Skeleton />
            ) : activeTab === 'overview' ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard
                    title="今日新增用户"
                    value={stats.todayNewUsers}
                    icon={FaUsers}
                    gradient="linear-gradient(135deg, #6366f1, #8b5cf6)"
                    trend="实时更新"
                  />
                  <StatCard
                    title="博客文章"
                    value={stats.totalBlogPosts}
                    icon={FaFileAlt}
                    gradient="linear-gradient(135deg, #ec4899, #f472b6)"
                    trend={`共 ${stats.totalBlogPosts} 篇`}
                  />
                  <StatCard
                    title="产品数量"
                    value={stats.totalProducts}
                    icon={FaBox}
                    gradient="linear-gradient(135deg, #3b82f6, #60a5fa)"
                    trend={`共 ${stats.totalProducts} 个`}
                  />
                  <StatCard
                    title="API配置"
                    value={stats.totalApis}
                    icon={FaPlug}
                    gradient="linear-gradient(135deg, #22c55e, #4ade80)"
                    trend={`共 ${stats.totalApis} 项`}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <FaChartBar className="w-5 h-5 text-blue-400" />
                      系统状态
                    </h3>
                    <div className="space-y-3">
                      <SystemStatusItem label="前端服务" status="正常" icon={FaGlobe} />
                      <SystemStatusItem label="数据库连接" status="正常" icon={FaDatabase} />
                      <SystemStatusItem label="API服务" status="正常" icon={FaServer} />
                      <SystemStatusItem label="AI模型" status="在线" icon={FaMicrochip} />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <FaBolt className="w-5 h-5 text-yellow-400" />
                      快捷操作
                    </h3>
                    <div className="space-y-3">
                      <QuickAction href="/admin/sql" icon={FaTerminal} title="SQL管理" description="执行SQL查询" />
                      <QuickAction href="/admin/auto-blog" icon={FaRobot} title="自动博客" description="AI生成文章" />
                      <QuickAction href="/admin/ads" icon={FaGlobe} title="广告管理" description="管理广告配置" />
                    </div>
                  </div>
                </div>
              </div>
            ) : activeTab === 'blogs' ? (
              <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <FaFileAlt className="w-5 h-5 text-purple-400" />
                    博客文章
                  </h3>
                  <div className="relative w-full sm:w-64">
                    <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="搜索文章..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700 text-left">
                        <th className="pb-4 pr-6 text-sm font-medium text-gray-400">标题</th>
                        <th className="pb-4 pr-6 text-sm font-medium text-gray-400 hidden sm:table-cell">作者</th>
                        <th className="pb-4 pr-6 text-sm font-medium text-gray-400 hidden md:table-cell">分类</th>
                        <th className="pb-4 pr-6 text-sm font-medium text-gray-400">状态</th>
                        <th className="pb-4 pr-6 text-sm font-medium text-gray-400 hidden lg:table-cell">创建时间</th>
                        <th className="pb-4 text-sm font-medium text-gray-400 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {filteredPosts.map((post) => (
                        <tr key={post.objectId} className="hover:bg-gray-800/50 transition-colors">
                          <td className="py-4 pr-6">
                            <p className="text-white font-medium truncate max-w-xs">{post.title}</p>
                          </td>
                          <td className="py-4 pr-6 text-gray-400 hidden sm:table-cell">{post.author}</td>
                          <td className="py-4 pr-6 text-gray-400 hidden md:table-cell">{post.category}</td>
                          <td className="py-4 pr-6">
                            <StatusBadge status={post.status} />
                          </td>
                          <td className="py-4 pr-6 text-gray-400 hidden lg:table-cell">
                            {post.createdAt ? new Date(post.createdAt).toLocaleDateString('zh-CN') : '-'}
                          </td>
                          <td className="py-4 text-right">
                            <button
                              onClick={() => handleDeletePost(post.objectId)}
                              className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                            >
                              <FaTrash className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredPosts.length === 0 && (
                  <div className="text-center py-12 text-gray-400">
                    {searchTerm ? '没有找到匹配的文章' : '暂无博客文章'}
                  </div>
                )}
              </div>
            ) : activeTab === 'products' ? (
              <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6">
                <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <FaBox className="w-5 h-5 text-blue-400" />
                  产品管理
                </h3>

                {(dashboardData?.products || []).length === 0 ? (
                  <div className="text-center py-12 text-gray-400">暂无产品</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(dashboardData?.products || []).map((product) => (
                      <motion.div
                        key={product.objectId}
                        whileHover={{ scale: 1.02 }}
                        onClick={() => setSelectedProduct(product)}
                        className="p-5 rounded-xl bg-gray-800/50 border border-gray-700/50 cursor-pointer hover:border-purple-500/50 transition-all"
                      >
                        <h4 className="font-medium text-white mb-2">{product.name}</h4>
                        <p className="text-2xl font-bold text-purple-400 mb-2">¥{product.price}</p>
                        <p className="text-sm text-gray-400">{product.category}</p>
                      </motion.div>
                    ))}
                  </div>
                )}

                <AnimatePresence>
                  {selectedProduct && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setSelectedProduct(null)}>
                      <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-2xl rounded-2xl bg-gray-900 border border-gray-800 p-6"
                      >
                        <div className="flex items-start justify-between mb-6">
                          <h3 className="text-xl font-bold text-white">{selectedProduct.name}</h3>
                          <button onClick={() => setSelectedProduct(null)} className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-2xl">
                            ×
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="aspect-square rounded-xl bg-gray-800 flex items-center justify-center">
                            {selectedProduct.image ? (
                              <img src={selectedProduct.image} alt={selectedProduct.name} className="w-full h-full object-cover rounded-xl" />
                            ) : (
                              <FaBox className="w-16 h-16 text-gray-600" />
                            )}
                          </div>
                          <div className="space-y-4">
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-bold text-red-500">¥{selectedProduct.price}</span>
                              {selectedProduct.originalPrice && (
                                <span className="text-lg text-gray-500 line-through">¥{selectedProduct.originalPrice}</span>
                              )}
                            </div>
                            <p className="text-gray-300">{selectedProduct.description}</p>
                            <span className="inline-block px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm">{selectedProduct.category}</span>
                            {selectedProduct.features && (
                              <div className="space-y-2">
                                {selectedProduct.features.map((feature, idx) => (
                                  <div key={idx} className="flex items-center text-sm text-gray-300">
                                    <FaCheckCircle className="w-4 h-4 text-green-400 mr-2" />
                                    {feature}
                                  </div>
                                ))}
                              </div>
                            )}
                            {selectedProduct.tags && (
                              <div className="flex flex-wrap gap-2">
                                {selectedProduct.tags.map((tag, idx) => (
                                  <span key={idx} className="px-2 py-1 bg-gray-800 text-gray-300 rounded text-xs">{tag}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            ) : activeTab === 'apis' ? (
              <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6">
                <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <FaPlug className="w-5 h-5 text-green-400" />
                  API配置
                </h3>

                {(dashboardData?.apis || []).length === 0 ? (
                  <div className="text-center py-12 text-gray-400">暂无API配置</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-700 text-left">
                          <th className="pb-4 pr-6 text-sm font-medium text-gray-400">名称</th>
                          <th className="pb-4 pr-6 text-sm font-medium text-gray-400">端点</th>
                          <th className="pb-4 pr-6 text-sm font-medium text-gray-400">状态</th>
                          <th className="pb-4 text-sm font-medium text-gray-400 hidden sm:table-cell">创建时间</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800">
                        {(dashboardData?.apis || []).map((api) => (
                          <tr key={api.objectId} className="hover:bg-gray-800/50 transition-colors">
                            <td className="py-4 pr-6">
                              <p className="text-white font-medium">{api.name}</p>
                            </td>
                            <td className="py-4 pr-6">
                              <code className="text-sm text-gray-400 font-mono bg-gray-800 px-2 py-1 rounded">{api.endpoint}</code>
                            </td>
                            <td className="py-4 pr-6">
                              <button
                                onClick={() => handleApiStatusChange(api.objectId, api.status)}
                                className="cursor-pointer"
                              >
                                <StatusBadge status={api.status} />
                              </button>
                            </td>
                            <td className="py-4 text-gray-400 hidden sm:table-cell">
                              {api.createdAt ? new Date(api.createdAt).toLocaleDateString('zh-CN') : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6">
                  <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                    <FaStar className="w-5 h-5 text-purple-400" />
                    AI更新信息生成器
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">输入更新内容</label>
                      <textarea
                        value={updateInput}
                        onChange={(e) => setUpdateInput(e.target.value)}
                        placeholder="请输入本次更新的主要功能..."
                        className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none"
                        rows={4}
                      />
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={generateUpdateMessage}
                        disabled={isGenerating}
                        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl font-medium transition-all disabled:opacity-50"
                      >
                        {isGenerating ? <FaSync className="w-4 h-4 animate-spin" /> : <FaStar className="w-4 h-4" />}
                        {isGenerating ? '生成中...' : '生成更新信息'}
                      </button>
                    </div>
                    {updateResult && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-sm font-medium text-gray-300">生成结果</label>
                          <button
                            onClick={copyToClipboard}
                            className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
                          >
                            <FaCopy className="w-3.5 h-3.5" />
                            复制
                          </button>
                        </div>
                        <div className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl text-white whitespace-pre-wrap break-words max-h-64 overflow-y-auto font-mono text-sm">
                          {updateResult}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6">
                  <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                    <FaWrench className="w-5 h-5 text-orange-400" />
                    开发工具
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { title: '查看工作日志', desc: 'changelog.log' },
                      { title: '最后一次用户提示词', desc: 'lastq.log' },
                      { title: '项目快照', desc: 'project_snapshot.txt' },
                      { title: 'Git操作', desc: '提交、推送代码' },
                    ].map((tool, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-gray-800/50 border border-gray-700/50">
                        <div>
                          <p className="font-medium text-white">{tool.title}</p>
                          <p className="text-xs text-gray-400 mt-1">{tool.desc}</p>
                        </div>
                        <span className="text-gray-500 text-sm">待实现</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
