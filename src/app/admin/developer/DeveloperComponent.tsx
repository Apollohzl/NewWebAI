'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  objectId: string;
  username: string;
  email: string;
  name?: string;
}

interface DashboardData {
  blogPosts: any[];
  products: any[];
  apis: any[];
  stats: {
    totalBlogPosts: number;
    totalProducts: number;
    totalApis: number;
    todayNewUsers: number;
  };
}

export default function DeveloperComponent() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [updateInput, setUpdateInput] = useState('');
  const [updateResult, setUpdateResult] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch('/api/auth/check-status', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      
      if (data.authenticated && data.user) {
        if (data.user.email === '959855534@qq.com') {
          setUser(data.user);
        } else {
          router.push('/');
        }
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

  const loadDashboardData = async () => {
    setLoadingData(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/dashboard-data', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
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
  };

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
        headers: {
          'Content-Type': 'application/json',
        },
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
      () => {
        alert('已复制到剪贴板');
      },
      (err) => {
        console.error('复制失败: ', err);
        alert('复制失败');
      }
    );
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('确定要删除这篇博客文章吗？')) {
      return;
    }

    try {
      const response = await fetch('/api/blog/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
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
    
    if (!confirm(`确定要将此API状态改为${newStatus}吗？`)) {
      return;
    }

    try {
      const response = await fetch('/api/api/update-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: apiId,
          status: newStatus,
        }),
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
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const stats = dashboardData?.stats || { totalBlogPosts: 0, totalProducts: 0, totalApis: 0, todayNewUsers: 0 };

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
          <p className="text-3xl font-bold text-purple-400">{stats.todayNewUsers}</p>
          <p className="text-gray-400 mt-1">今日新增用户</p>
        </div>
        <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
          <p className="text-3xl font-bold text-pink-400">{stats.totalBlogPosts}</p>
          <p className="text-gray-400 mt-1">博客文章</p>
        </div>
        <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
          <p className="text-3xl font-bold text-blue-400">{stats.totalProducts}</p>
          <p className="text-gray-400 mt-1">产品数量</p>
        </div>
        <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
          <p className="text-3xl font-bold text-green-400">{stats.totalApis}</p>
          <p className="text-gray-400 mt-1">API配置</p>
        </div>
      </div>

      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">项目信息</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: '项目名称', value: 'NewWebAI' },
            { label: '框架', value: 'Next.js 14' },
            { label: '架构', value: 'SSR + SSG' },
            { label: '公司', value: '墨希の工作室' },
            { label: '前端服务', value: '运行中', status: 'success' },
            { label: '数据库连接', value: '正常', status: 'success' }
          ].map((item, index) => (
            <div key={index}>
              <p className="text-sm text-gray-400">{item.label}</p>
              <div className="flex items-center gap-2">
                <p className="font-medium text-white">{item.value}</p>
                {item.status === 'success' && (
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">系统状态</h3>
        <div className="space-y-3">
          {[
            { label: '前端服务', status: '正常', color: 'text-green-400' },
            { label: '数据库连接', status: '正常', color: 'text-green-400' },
            { label: 'API服务', status: '正常', color: 'text-green-400' },
            { label: 'AI模型', status: '在线', color: 'text-green-400' }
          ].map((item, index) => (
            <div key={index} className="flex items-center justify-between p-3 rounded-xl bg-gray-700/30">
              <span className="text-gray-300">{item.label}</span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 ${item.color}`}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderBlogs = () => {
    const posts = dashboardData?.blogPosts || [];
    return (
      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">博客文章</h3>
          <span className="text-sm text-gray-400">共 {posts.length} 篇文章</span>
        </div>

        {loadingData ? (
          <div className="text-center py-12 text-gray-500">加载中...</div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">暂无博客文章</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">标题</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">作者</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">分类</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">状态</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">创建时间</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">操作</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post: any, index: number) => (
                  <tr key={post.objectId || index} className="border-b border-gray-700/30 hover:bg-gray-700/20">
                    <td className="py-3 px-4 text-sm text-white">{post.title}</td>
                    <td className="py-3 px-4 text-sm text-gray-300">{post.author}</td>
                    <td className="py-3 px-4 text-sm text-gray-300">{post.category}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                        {post.status || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-300">
                      {post.createdAt ? new Date(post.createdAt).toLocaleDateString('zh-CN') : '-'}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleDeletePost(post.objectId)}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  const renderProducts = () => {
    const products = dashboardData?.products || [];
    return (
      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">产品管理</h3>
          <span className="text-sm text-gray-400">共 {products.length} 个产品</span>
        </div>

        {loadingData ? (
          <div className="text-center py-12 text-gray-500">加载中...</div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 text-gray-500">暂无产品</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product: any, index: number) => (
              <div
                key={product.objectId || index}
                className="p-4 rounded-xl bg-gray-700/30 border border-gray-600/30"
              >
                <h4 className="font-medium text-white mb-2">{product.name}</h4>
                <p className="text-2xl font-bold text-purple-400 mb-2">¥{product.price}</p>
                <p className="text-sm text-gray-400">{product.category}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderApis = () => {
    const apis = dashboardData?.apis || [];
    return (
      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">API配置列表</h3>
          <span className="text-sm text-gray-400">共 {apis.length} 个API</span>
        </div>

        {loadingData ? (
          <div className="text-center py-12 text-gray-500">加载中...</div>
        ) : apis.length === 0 ? (
          <div className="text-center py-12 text-gray-500">暂无API配置</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">名称</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">请求链接</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">状态</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">创建时间</th>
                </tr>
              </thead>
              <tbody>
                {apis.map((api: any, index: number) => (
                  <tr
                    key={api.objectId || index}
                    className="border-b border-gray-700/30 hover:bg-gray-700/20 cursor-pointer"
                  >
                    <td className="py-3 px-4 text-sm text-white">{api.name}</td>
                    <td className="py-3 px-4 text-sm text-gray-300 font-mono">{api.endpoint}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApiStatusChange(api.objectId, api.status);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-medium ${
                          api.status === '正常'
                            ? 'bg-green-600 hover:bg-green-700 text-white'
                            : 'bg-red-600 hover:bg-red-700 text-white'
                        }`}
                      >
                        {api.status || '-'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-300">
                      {api.createdAt ? new Date(api.createdAt).toLocaleDateString('zh-CN') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  const renderTools = () => (
    <div className="space-y-6">
      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">更新信息</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              输入更新内容
            </label>
            <textarea
              value={updateInput}
              onChange={(e) => setUpdateInput(e.target.value)}
              placeholder="请输入本次更新的主要功能..."
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none"
              rows={4}
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={generateUpdateMessage}
              disabled={isGenerating}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? '生成中...' : '生成'}
            </button>
            <button
              onClick={loadDashboardData}
              disabled={loadingData}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingData ? '刷新中...' : '刷新数据'}
            </button>
          </div>
          {updateResult && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-300">
                  生成结果
                </label>
                <button
                  onClick={copyToClipboard}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
                >
                  复制
                </button>
              </div>
              <div
                className="w-full p-4 bg-gray-700/50 border border-gray-600 rounded-xl text-white whitespace-pre-wrap break-words max-h-60 overflow-y-auto"
              >
                {updateResult}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">开发者工具</h3>
        <div className="space-y-3">
          {[
            { title: '查看工作日志', description: 'changelog.log', status: '待实现' },
            { title: '最后一次用户提示词', description: 'lastq.log', status: '待实现' },
            { title: '项目快照', description: 'project_snapshot.txt', status: '待实现' },
            { title: 'Git操作', description: '提交、推送代码到GitHub', status: '待实现' },
            { title: 'SQLPub管理', description: '管理数据库和数据表', status: '待实现' }
          ].map((item, index) => (
            <div key={index} className="flex items-center justify-between p-3 rounded-xl bg-gray-700/30">
              <div>
                <h4 className="font-medium text-white">{item.title}</h4>
                <p className="text-sm text-gray-400">{item.description}</p>
              </div>
              <span className="text-gray-500">{item.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const tabs = [
    { id: 'overview', label: '概览' },
    { id: 'blogs', label: '博客文章' },
    { id: 'products', label: '产品管理' },
    { id: 'apis', label: 'API配置' },
    { id: 'tools', label: '开发工具' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">开发者控制台</h2>
          <p className="text-gray-400 mt-1">欢迎，{user?.username}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg text-sm">
            开发者模式
          </div>
          <button
            onClick={loadDashboardData}
            disabled={loadingData}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            {loadingData ? '刷新中...' : '刷新数据'}
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-700 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-3 font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'text-purple-400 border-b-2 border-purple-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'blogs' && renderBlogs()}
      {activeTab === 'products' && renderProducts()}
      {activeTab === 'apis' && renderApis()}
      {activeTab === 'tools' && renderTools()}
    </div>
  );
}
