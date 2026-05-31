'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import AdComponent from '@/components/AdComponent';
import { motion } from 'framer-motion';
import { FaSearch, FaInfinity, FaPen, FaCalendar, FaUser, FaClock } from 'react-icons/fa';

interface BlogPost {
  objectId: string;
  title: string;
  content: string;
  excerpt: string;
  category: string;
  author: string;
  readTime: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    current: 1,
    total: 0,
    count: 0,
    hasNext: false,
    hasPrev: false
  });

  const fetchPosts = async (page = 1, search = '') => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '6',
        search: search
      });
      
      const response = await fetch(`/api/blog?${params}`);
      const data = await response.json();
      
      if (response.ok) {
        // 在前端按createdAt降序排序
        const sortedPosts = (data.posts || []).sort((a: BlogPost, b: BlogPost) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        setPosts(sortedPosts);
        setPagination(data.pagination || pagination);
      } else {
        setError(data.error || '获取博客数据失败');
      }
    } catch (error) {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts(currentPage, searchTerm);
  }, [currentPage]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchPosts(1, searchTerm);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-purple-400 rounded-full opacity-10"
            initial={{
              x: Math.random() * 100 + '%',
              y: Math.random() * 100 + '%',
            }}
            animate={{
              x: [
                Math.random() * 100 + '%',
                Math.random() * 100 + '%',
                Math.random() * 100 + '%',
              ],
              y: [
                Math.random() * 100 + '%',
                Math.random() * 100 + '%',
                Math.random() * 100 + '%',
              ],
              opacity: [0.05, 0.15, 0.05],
            }}
            transition={{
              duration: Math.random() * 10 + 15,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        ))}
      </div>

      <motion.div
        className="absolute w-96 h-96 bg-purple-300 rounded-full blur-3xl opacity-10"
        style={{ top: '10%', left: '5%' }}
        animate={{
          y: [-30, 30, -30],
          x: [-20, 20, -20],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          delay: 0,
          ease: 'easeInOut',
        }}
      />
      <motion.div
        className="absolute w-80 h-80 bg-blue-300 rounded-full blur-3xl opacity-10"
        style={{ top: '60%', right: '5%' }}
        animate={{
          y: [-30, 30, -30],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          delay: 2,
          ease: 'easeInOut',
        }}
      />

      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-purple-100 shadow-sm">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <motion.div
              className="flex items-center space-x-3"
              whileHover={{ scale: 1.05 }}
            >
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-purple-500">
                <img src="/logo.png" alt="Moxi" className="w-full h-full object-cover" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Moxi
              </span>
            </motion.div>

            <div className="hidden md:flex items-center space-x-8">
              {['首页', 'AI工具', '博客', '产品', 'API文档', '关于'].map((item, i) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Link
                    href={
                      item === '首页' ? '/' :
                      item === 'AI工具' ? '/ai-p' :
                      item === '博客' ? '/blog' :
                      item === '产品' ? '/products' :
                      item === 'API文档' ? '/api-docs' :
                      '/about'
                    }
                    className={`text-gray-600 hover:text-purple-600 transition-colors relative group ${item === '博客' ? 'text-purple-600 font-medium' : ''}`}
                  >
                    {item}
                    <span className={`absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 ${item === '博客' ? 'w-full' : 'group-hover:w-full'}`}></span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <section className="relative pt-20 pb-12">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-6"
          >
            <motion.div
              className="inline-flex items-center px-4 py-2 rounded-full bg-purple-100 border border-purple-300 text-purple-700 text-sm"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: 'spring' }}
            >
              <FaInfinity className="mr-2" />
              探索知识的无限可能
            </motion.div>
          </motion.div>

          <motion.h1
            className="text-5xl md:text-6xl lg:text-7xl font-black mb-6 leading-tight"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
              墨希博客
            </span>
          </motion.h1>

          <motion.p
            className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <span className="text-gray-800 font-medium">墨希の工作室</span> 的技术分享平台
            <br className="hidden md:block" />
            探索人工智能、Web开发和技术创新的最新动态
          </motion.p>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4 lg:px-8">
          <AdComponent placementId="blog_header" />
        </div>
      </section>

      <section className="py-8 relative">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="max-w-2xl mx-auto mb-12"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="relative flex-1">
                <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="搜索博客文章..."
                  className="w-full pl-12 pr-4 py-4 bg-white border border-purple-200 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-lg"
                />
              </div>
              <motion.button
                type="submit"
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:shadow-lg hover:shadow-purple-500/30 transition-all"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                搜索
              </motion.button>
            </form>
          </motion.div>

          {loading && (
            <motion.div
              className="max-w-4xl mx-auto text-center py-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <motion.div
                className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full mx-auto mb-6"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              <p className="text-gray-600 text-lg">加载博客文章中...</p>
            </motion.div>
          )}

          {error && (
            <motion.div
              className="max-w-4xl mx-auto text-center py-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <p className="text-red-500 mb-4 text-lg">{error}</p>
              <motion.button
                onClick={() => fetchPosts(currentPage, searchTerm)}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:shadow-lg transition-all"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                重新加载
              </motion.button>
            </motion.div>
          )}

          {!loading && !error && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              <div className="lg:col-span-3">
                {posts.length === 0 ? (
                  <motion.div
                    className="text-center py-20 bg-white rounded-2xl shadow-lg"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <p className="text-gray-500 text-lg mb-4">暂无博客文章</p>
                    <Link href="/blog/write">
                      <motion.button
                        className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:shadow-lg transition-all"
                        whileHover={{ scale: 1.05 }}
                      >
                        撰写第一篇文章
                      </motion.button>
                    </Link>
                  </motion.div>
                ) : (
                  <div className="space-y-6">
                    {posts.map((post, index) => (
                      <motion.article
                        key={post.objectId}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                        whileHover={{ y: -5 }}
                      >
                        <Link href={`/blog/${post.objectId}`}>
                          <div className="group bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 border border-purple-100">
                            <div className="p-8">
                              <div className="flex flex-wrap justify-between items-center mb-4 gap-2">
                                <div className="flex items-center gap-4 text-sm text-gray-500">
                                  <span className="flex items-center gap-1">
                                    <FaCalendar className="text-purple-500" />
                                    {new Date(post.createdAt).toLocaleDateString('zh-CN')}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <FaUser className="text-purple-500" />
                                    {post.author}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <FaClock className="text-purple-500" />
                                    {post.readTime}
                                  </span>
                                </div>
                                <span className="px-3 py-1 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 text-xs font-medium rounded-full">
                                  {post.category || '未分类'}
                                </span>
                              </div>
                              <h2 className="text-2xl font-bold text-gray-800 mb-4 group-hover:text-purple-600 transition-colors">
                                {post.title}
                              </h2>
                              <p className="text-gray-600 mb-6 line-clamp-2">{post.excerpt}</p>
                              <div className="flex justify-between items-center">
                                <div className="flex gap-2">
                                  {post.tags?.slice(0, 3).map((tag, i) => (
                                    <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                                <span className="text-purple-600 font-medium group-hover:translate-x-2 transition-transform inline-flex items-center gap-1">
                                  阅读更多
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                  </svg>
                                </span>
                              </div>
                            </div>
                          </div>
                        </Link>
                      </motion.article>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-6">
                <AdComponent placementId="blog_sidebar" />
              </div>
            </div>
          )}

          {!loading && !error && posts.length > 0 && (
            <motion.div
              className="flex justify-center mt-12 gap-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {pagination.hasPrev && (
                <motion.button
                  onClick={() => handlePageChange(pagination.current - 1)}
                  className="px-6 py-3 bg-white border border-purple-200 text-purple-600 font-medium rounded-full hover:bg-purple-50 hover:border-purple-400 transition-all shadow-md"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  ← 上一页
                </motion.button>
              )}
              
              {Array.from({ length: pagination.total }, (_, i) => i + 1).map((pageNum) => (
                <motion.button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`w-12 h-12 rounded-full font-medium transition-all shadow-md ${
                    pageNum === pagination.current
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                      : 'bg-white text-purple-600 border border-purple-200 hover:bg-purple-50'
                  }`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {pageNum}
                </motion.button>
              ))}
              
              {pagination.hasNext && (
                <motion.button
                  onClick={() => handlePageChange(pagination.current + 1)}
                  className="px-6 py-3 bg-white border border-purple-200 text-purple-600 font-medium rounded-full hover:bg-purple-50 hover:border-purple-400 transition-all shadow-md"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  下一页 →
                </motion.button>
              )}
            </motion.div>
          )}
        </div>
      </section>

      <footer className="bg-white border-t border-purple-100 mt-20">
        <div className="container mx-auto px-4 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-purple-500">
                  <img src="/logo.png" alt="Moxi" className="w-full h-full object-cover" />
                </div>
                <span className="text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Moxi
                </span>
              </div>
              <p className="text-gray-600 leading-relaxed">
                墨希の工作室打造的智能AI平台，为您的业务提供智能化解决方案。
              </p>
            </div>
            <div>
              <h4 className="text-gray-800 font-semibold mb-4">产品</h4>
              <ul className="space-y-2">
                {['AI对话', 'AI图像生成', 'AI视频生成', '博客'].map((item) => (
                  <li key={item}>
                    <Link href={item === 'AI对话' ? '/new-chat' : item === 'AI图像生成' ? '/ai-ig' : item === 'AI视频生成' ? '/ai-v' : '/blog'} className="text-gray-600 hover:text-purple-600 transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-gray-800 font-semibold mb-4">资源</h4>
              <ul className="space-y-2">
                {['API文档', '使用指南', '技术博客', '社区支持'].map((item) => (
                  <li key={item}>
                    <Link href="/api-docs" className="text-gray-600 hover:text-purple-600 transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-gray-800 font-semibold mb-4">联系方式</h4>
              <ul className="space-y-2 text-gray-600">
                <li>邮箱: 959855534@qq.com</li>
                <li>网址: hzliflow.ken520.top</li>
                <li>公司: 墨希の工作室</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-purple-100 mt-10 pt-8 text-center text-gray-500">
            <p>© 2025 墨希の工作室. 保留所有权利.</p>
          </div>
        </div>
      </footer>

      <Link 
        href="/blog/write" 
        className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full shadow-lg hover:shadow-xl hover:shadow-purple-500/30 transition-all duration-300 flex items-center justify-center z-50 hover:scale-110"
        title="编写博客"
      >
        <FaPen className="text-xl" />
      </Link>
    </div>
  );
}
