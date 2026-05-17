'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { FaMagic, FaEdit, FaVideo, FaInfinity, FaRobot } from 'react-icons/fa';

export default function AIPPage() {
  const router = useRouter();

  const tools = [
    {
      icon: <FaRobot className="text-4xl" />,
      title: 'AI对话助手',
      description: '与智能AI进行深度对话，支持多模型切换',
      href: '/new-chat',
      color: 'from-purple-500 to-pink-500',
      emoji: '💬'
    },
    {
      icon: <FaMagic className="text-4xl" />,
      title: '图像生成',
      description: '用文字描述生成精美图片',
      href: '/ai-ig',
      color: 'from-blue-500 to-cyan-500',
      emoji: '🖼️'
    },
    {
      icon: <FaEdit className="text-4xl" />,
      title: '图像编辑',
      description: '上传图片并进行智能修改',
      href: '/ai-ie',
      color: 'from-green-500 to-emerald-500',
      emoji: '✏️'
    },
    {
      icon: <FaVideo className="text-4xl" />,
      title: '视频生成',
      description: '文字描述快速生成视频',
      href: '/ai-v',
      color: 'from-orange-500 to-red-500',
      emoji: '🎬'
    },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white overflow-x-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-purple-400 rounded-full opacity-20"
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
              opacity: [0.1, 0.3, 0.1],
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
        className="absolute w-96 h-96 bg-purple-600 rounded-full blur-3xl opacity-20"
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
        className="absolute w-80 h-80 bg-blue-600 rounded-full blur-3xl opacity-20"
        style={{ top: '60%', left: '80%' }}
        animate={{
          y: [-30, 30, -30],
          x: [-20, 20, -20],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          delay: 2,
          ease: 'easeInOut',
        }}
      />
      <motion.div
        className="absolute w-72 h-72 bg-pink-600 rounded-full blur-3xl opacity-20"
        style={{ top: '30%', left: '60%' }}
        animate={{
          y: [-30, 30, -30],
          x: [-20, 20, -20],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          delay: 4,
          ease: 'easeInOut',
        }}
      />

      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-950/90 backdrop-blur-xl border-b border-gray-800/50">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <motion.div
              className="flex items-center space-x-3"
              whileHover={{ scale: 1.05 }}
            >
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-purple-500">
                <img src="/logo.png" alt="Moxi" className="w-full h-full object-cover" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Moxi
              </span>
            </motion.div>

            <div className="hidden md:flex items-center space-x-8">
              {['首页', 'AI工具', '博客', '产品', 'API文档', '关于'].map((item) => (
                <Link
                  key={item}
                  href={
                    item === '首页' ? '/' :
                    item === 'AI工具' ? '/ai-tools' :
                    item === '博客' ? '/blog' :
                    item === '产品' ? '/products' :
                    item === 'API文档' ? '/api-docs' :
                    '/about'
                  }
                  className="text-gray-300 hover:text-white transition-colors relative group"
                >
                  {item}
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 group-hover:w-full transition-all duration-300"></span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <section className="relative pt-32 pb-20">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-6"
          >
            <motion.div
              className="inline-flex items-center px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-sm"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: 'spring' }}
            >
              <FaInfinity className="mr-2" />
              探索AI的无限可能
            </motion.div>
          </motion.div>

          <motion.h1
            className="text-5xl md:text-6xl lg:text-7xl font-black mb-6 leading-tight"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <span className="bg-gradient-to-r from-white via-gray-200 to-white bg-clip-text text-transparent">
              AI创作工具
            </span>
          </motion.h1>

          <motion.p
            className="text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <span className="text-white">墨希の工作室</span> 打造的AI创作平台
            <br className="hidden md:block" />
            选择您需要的创作工具，开启智能创作之旅
          </motion.p>
        </div>
      </section>

      <section className="py-20 relative">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {tools.map((tool, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                whileHover={{ y: -5 }}
              >
                <button
                  onClick={() => router.push(tool.href)}
                  className="group relative w-full bg-gray-900/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl overflow-hidden hover:border-purple-500/50 transition-all duration-300"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${tool.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                  <div className="p-8 text-center">
                    <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center text-white mx-auto mb-5`}>
                      {tool.icon}
                    </div>
                    <h3 className="text-xl font-bold text-white mb-3 group-hover:text-purple-400 transition-colors">{tool.title}</h3>
                    <p className="text-gray-400 mb-4">{tool.description}</p>
                    <span className="text-purple-400 font-medium group-hover:translate-x-2 transition-transform inline-block">
                      立即使用 →
                    </span>
                  </div>
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 relative">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <Link href="/ai-tools">
            <motion.button
              className="px-8 py-4 bg-gray-800/80 backdrop-blur text-white font-semibold rounded-full border border-gray-700 hover:border-purple-500 transition-all"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              查看所有AI工具
            </motion.button>
          </Link>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center text-gray-400 hover:text-white transition-colors"
          >
            <span className="mr-2">←</span>
            返回首页
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900/50 border-t border-gray-800">
        <div className="container mx-auto px-4 lg:px-8 py-8">
          <div className="text-center text-gray-500">
            <p>© 2025 墨希の工作室. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
