'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import AdComponent from '@/components/AdComponent';
import { motion } from 'framer-motion';
import { FaCalendar, FaUser, FaClock, FaArrowLeft, FaArrowRight, FaTags } from 'react-icons/fa';

interface BlogPost {
  objectId: string;
  title: string;
  content: string;
  excerpt: string;
  category: string;
  tags: string[];
  author: string;
  readTime: string;
  createdAt: string;
  updatedAt: string;
}

const truncateTitle = (title: string, maxLength: number = 10): string => {
  if (!title) return '';
  if (title.length <= maxLength) return title;
  return title.substring(0, maxLength) + '...';
};

export default function BlogPostPage() {
  const params = useParams();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [currentPostIndex, setCurrentPostIndex] = useState<number>(-1);

  useEffect(() => {
    const fetchPost = async () => {
      if (!params?.id) return;
      
      try {
        const response = await fetch(`/api/blog/${params.id}`);
        const data = await response.json();
        
        if (response.ok) {
          setPost(data.post);
        } else {
          setError(data.error || '博客文章不存在');
        }
      } catch (error) {
        setError('网络错误，请稍后重试');
      } finally {
        setLoading(false);
      }
    };

    const fetchAllPosts = async () => {
      try {
        const response = await fetch('/api/blog');
        const data = await response.json();
        
        if (response.ok) {
          const sortedPosts = data.posts.sort((a: BlogPost, b: BlogPost) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setPosts(sortedPosts);
        }
      } catch (error) {
        console.error('获取博客列表失败:', error);
      }
    };

    fetchPost();
    fetchAllPosts();
  }, [params?.id]);

  useEffect(() => {
    if (post && posts.length > 0) {
      const index = posts.findIndex(p => p.objectId === post.objectId);
      setCurrentPostIndex(index);
    }
  }, [post, posts]);

  const getPreviousPost = () => {
    if (currentPostIndex > 0) {
      return posts[currentPostIndex - 1];
    }
    return null;
  };

  const getNextPost = () => {
    if (currentPostIndex < posts.length - 1) {
      return posts[currentPostIndex + 1];
    }
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <motion.div
          className="text-center"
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
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <motion.div
          className="text-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <p className="text-red-500 mb-6 text-lg">{error || '博客文章不存在'}</p>
          <Link href="/blog">
            <motion.button
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:shadow-lg transition-all"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              返回博客列表
            </motion.button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(10)].map((_, i) => (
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

      <section className="relative py-12">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Link href="/blog" className="inline-flex items-center text-gray-500 hover:text-purple-600 transition-colors mb-6">
              <FaArrowLeft className="mr-2" />
              返回博客列表
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4 lg:px-8">
          <AdComponent placementId="blog_header" />
        </div>
      </section>

      <section className="relative py-8">
        <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
          <motion.article
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="bg-white rounded-2xl shadow-lg overflow-hidden border border-purple-100"
          >
            <div className="p-8 md:p-12">
              <motion.div
                className="inline-flex items-center px-4 py-2 rounded-full bg-purple-100 border border-purple-300 text-purple-700 text-sm mb-6"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: 'spring' }}
              >
                {post.category || '未分类'}
              </motion.div>

              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-800 mb-6 leading-tight">
                {post.title}
              </h1>

              <motion.div
                className="flex flex-wrap items-center gap-6 text-gray-500 mb-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <span className="flex items-center gap-2">
                  <FaUser className="text-purple-500" />
                  {post.author}
                </span>
                <span className="flex items-center gap-2">
                  <FaCalendar className="text-purple-500" />
                  {new Date(post.createdAt).toLocaleDateString('zh-CN')}
                </span>
                <span className="flex items-center gap-2">
                  <FaClock className="text-purple-500" />
                  {post.readTime}
                </span>
              </motion.div>

              {post.tags && post.tags.length > 0 && (
                <motion.div
                  className="flex flex-wrap gap-2 mb-8"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <span className="flex items-center gap-1 text-gray-500 text-sm">
                    <FaTags className="text-purple-500" />
                    标签:
                  </span>
                  {post.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full hover:bg-purple-100 hover:text-purple-600 transition-colors cursor-pointer"
                    >
                      #{tag}
                    </span>
                  ))}
                </motion.div>
              )}

              <motion.div
                className="prose prose-lg max-w-none text-gray-700"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                dangerouslySetInnerHTML={{ __html: post.content }}
              />
            </div>
          </motion.article>

          <section className="py-8">
            <div className="container mx-auto px-4 lg:px-8">
              <AdComponent placementId="blog_content" />
            </div>
          </section>

          <motion.div
            className="mt-12 flex flex-col lg:flex-row justify-between items-center gap-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <motion.div
              className="flex-1 w-full"
              whileHover={{ scale: 1.02 }}
            >
              {getPreviousPost() ? (
                <Link href={`/blog/${getPreviousPost()?.objectId}`}>
                  <div className="w-full bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-purple-300 transition-all cursor-pointer">
                    <div className="flex items-center gap-3 text-gray-600">
                      <FaArrowLeft className="text-purple-500" />
                      <div className="text-left">
                        <span className="text-sm text-gray-400">上一篇</span>
                        <p className="font-medium text-gray-800">
                          {truncateTitle(getPreviousPost()?.title || '')}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="w-full bg-gray-100 rounded-xl p-4 text-gray-400">
                  <div className="flex items-center gap-3">
                    <FaArrowLeft />
                    <span>上一篇: 没有了</span>
                  </div>
                </div>
              )}
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link href="/blog">
                <button className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:shadow-lg transition-all">
                  返回博客列表
                </button>
              </Link>
            </motion.div>

            <motion.div
              className="flex-1 w-full"
              whileHover={{ scale: 1.02 }}
            >
              {getNextPost() ? (
                <Link href={`/blog/${getNextPost()?.objectId}`}>
                  <div className="w-full bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-purple-300 transition-all cursor-pointer">
                    <div className="flex items-center gap-3 text-gray-600 justify-end">
                      <div className="text-right">
                        <span className="text-sm text-gray-400">下一篇</span>
                        <p className="font-medium text-gray-800">
                          {truncateTitle(getNextPost()?.title || '')}
                        </p>
                      </div>
                      <FaArrowRight className="text-purple-500" />
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="w-full bg-gray-100 rounded-xl p-4 text-gray-400">
                  <div className="flex items-center gap-3 justify-end">
                    <span>下一篇: 没有了</span>
                    <FaArrowRight />
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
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
    </div>
  );
}
