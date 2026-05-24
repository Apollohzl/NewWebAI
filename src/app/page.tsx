'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import AuthButtons from '@/components/AuthButtons';
import AdComponent from '@/components/AdComponent';
import { FaRobot, FaMagic, FaRocket, FaShieldAlt, FaBrain, FaCloud, FaMicrochip, FaInfinity, FaChartBar, FaComments, FaPalette, FaVideo, FaCode } from 'react-icons/fa';
import { motion, AnimatePresence, useInView } from 'framer-motion';

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}

interface Product {
  icon: React.ReactNode;
  title: string;
  description: string;
  href: string;
  color: string;
}

interface Stat {
  number: string;
  label: string;
  suffix: string;
}

const features: Feature[] = [
  { icon: <FaBrain className="text-4xl" />, title: 'AI智能对话', description: '支持多模型切换，流畅对话体验，智能上下文理解', color: 'from-purple-500 to-pink-500' },
  { icon: <FaPalette className="text-4xl" />, title: 'AI图像生成', description: '文字转图像，多种风格选择，高清画质输出', color: 'from-blue-500 to-cyan-500' },
  { icon: <FaVideo className="text-4xl" />, title: 'AI视频生成', description: '文生视频技术，支持多种时长和比例', color: 'from-orange-500 to-red-500' },
  { icon: <FaComments className="text-4xl" />, title: 'AI博客创作', description: '自动生成高质量内容，个性化推荐算法', color: 'from-green-500 to-emerald-500' },
  { icon: <FaCode className="text-4xl" />, title: 'API接口服务', description: '稳定高效的API服务，支持自定义集成', color: 'from-indigo-500 to-blue-500' },
  { icon: <FaShieldAlt className="text-4xl" />, title: '数据安全', description: '企业级安全保障，保护用户隐私数据', color: 'from-teal-500 to-blue-500' },
];

const products: Product[] = [
  { icon: <FaRobot />, title: 'AI对话助手', description: '与智能AI进行深度对话，支持多轮交互和上下文记忆', href: '/new-chat', color: 'from-purple-500 to-pink-500' },
  { icon: <FaMagic />, title: 'AI图像生成', description: '输入描述即可生成精美图片，支持多种艺术风格', href: '/ai-ig', color: 'from-blue-500 to-cyan-500' },
  { icon: <FaRocket />, title: 'AI视频生成', description: '文字描述快速生成视频，支持多种时长和尺寸', href: '/ai-v', color: 'from-orange-500 to-red-500' },
];

const stats: Stat[] = [
  { number: '100', label: '活跃用户', suffix: '+' },
  { number: '50', label: 'AI模型', suffix: '+' },
  { number: '10', label: '日均请求', suffix: 'K+' },
  { number: '99.9', label: '服务可用性', suffix: '%' },
];

const ParticleBackground = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(50)].map((_, i) => (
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
  );
};

const FloatingOrb = ({ color, size, top, left, delay }: { color: string; size: string; top: string; left: string; delay: number }) => (
  <motion.div
    className={`absolute ${size} ${color} rounded-full blur-3xl opacity-20`}
    style={{ top, left }}
    animate={{
      y: [-30, 30, -30],
      x: [-20, 20, -20],
      scale: [1, 1.1, 1],
    }}
    transition={{
      duration: 8,
      repeat: Infinity,
      delay,
      ease: 'easeInOut',
    }}
  />
);

const AnimatedCounter = ({ value, suffix }: { value: string; suffix: string }) => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  useEffect(() => {
    if (isInView) {
      const numericValue = parseFloat(value);
      let start = 0;
      const duration = 2000;
      const increment = numericValue / (duration / 16);

      const timer = setInterval(() => {
        start += increment;
        if (start >= numericValue) {
          setCount(numericValue);
          clearInterval(timer);
        } else {
          setCount(start);
        }
      }, 16);

      return () => clearInterval(timer);
    }
  }, [isInView, value]);

  return (
    <div ref={ref} className="text-4xl md:text-5xl font-bold text-white">
      {count.toFixed(value.includes('.') ? 1 : 0)}{suffix}
    </div>
  );
};

const FeatureCard = ({ feature, index }: { feature: Feature; index: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ y: -10, scale: 1.02 }}
      className="relative group"
    >
      <div className="absolute inset-0 bg-gradient-to-br ${feature.color} rounded-2xl blur-xl opacity-0 group-hover:opacity-30 transition-opacity duration-500"></div>
      <div className="relative bg-gray-900/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-8 hover:border-purple-500/50 transition-all duration-300">
        <motion.div
          className={`w-16 h-16 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-white mb-6`}
          whileHover={{ rotate: 360 }}
          transition={{ duration: 0.5 }}
        >
          {feature.icon}
        </motion.div>
        <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
        <p className="text-gray-400 leading-relaxed">{feature.description}</p>
      </div>
    </motion.div>
  );
};

const ProductCard = ({ product, index }: { product: Product; index: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={isInView ? { opacity: 1, scale: 1 } : {}}
      transition={{ duration: 0.5, delay: index * 0.15 }}
      whileHover={{ y: -5 }}
    >
      <Link href={product.href}>
        <div className="group relative bg-gray-900/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl overflow-hidden hover:border-purple-500/50 transition-all duration-300">
          <div className={`absolute inset-0 bg-gradient-to-br ${product.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
          <div className="p-8">
            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${product.color} flex items-center justify-center text-white text-2xl mb-5`}>
              {product.icon}
            </div>
            <h3 className="text-xl font-bold text-white mb-3 group-hover:text-purple-400 transition-colors">{product.title}</h3>
            <p className="text-gray-400 mb-4">{product.description}</p>
            <span className="text-purple-400 font-medium group-hover:translate-x-2 transition-transform inline-block">
              立即体验 →
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 text-white overflow-x-hidden">
      <ParticleBackground />
      <FloatingOrb color="bg-purple-600" size="w-96 h-96" top="10%" left="5%" delay={0} />
      <FloatingOrb color="bg-blue-600" size="w-80 h-80" top="60%" left="80%" delay={2} />
      <FloatingOrb color="bg-pink-600" size="w-72 h-72" top="30%" left="60%" delay={4} />

      <motion.nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? 'bg-gray-950/90 backdrop-blur-xl border-b border-gray-800/50' : 'bg-transparent'
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
      >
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
                </motion.div>
              ))}
            </div>

            <div className="hidden md:block">
              <AuthButtons />
            </div>

            <div className="flex items-center gap-3 md:hidden">
              <AuthButtons />
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="text-white p-2"
              >
                <div className="w-6 h-5 flex flex-col justify-between">
                  <motion.span
                    animate={mobileMenuOpen ? { rotate: 45, y: 9 } : { rotate: 0, y: 0 }}
                    className="w-full h-0.5 bg-white origin-center"
                  />
                  <motion.span
                    animate={mobileMenuOpen ? { opacity: 0 } : { opacity: 1 }}
                    className="w-full h-0.5 bg-white"
                  />
                  <motion.span
                    animate={mobileMenuOpen ? { rotate: -45, y: -9 } : { rotate: 0, y: 0 }}
                    className="w-full h-0.5 bg-white origin-center"
                  />
                </div>
              </button>
            </div>
          </div>
        </div>

        <motion.div
          initial={false}
          animate={mobileMenuOpen ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="md:hidden overflow-hidden bg-gray-900/95 backdrop-blur-xl border-t border-gray-800"
        >
          <div className="container mx-auto px-4 py-4 space-y-3">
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
                className="block text-gray-300 hover:text-white py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item}
              </Link>
            ))}
            <div className="pt-3 border-t border-gray-800">
              <AuthButtons />
            </div>
          </div>
        </motion.div>
      </motion.nav>

      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center pt-20">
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
              transition={{ delay: 0.5, type: 'spring' }}
            >
              <FaInfinity className="mr-2" />
              探索AI的无限可能
            </motion.div>
          </motion.div>

          <motion.h1
            className="text-5xl md:text-7xl lg:text-8xl font-black mb-6 leading-tight"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <span className="bg-gradient-to-r from-white via-gray-200 to-white bg-clip-text text-transparent">
              墨希
            </span>
            <br />
            <span className="bg-gradient-to-r from-purple-400 via-pink-500 to-purple-400 bg-clip-text text-transparent">
              工作室
            </span>
          </motion.h1>

          <motion.p
            className="text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <span className="text-white">墨希の工作室</span> 打造的智能平台
            <br className="hidden md:block" />
            融合前沿AI技术，为您提供卓越的智能体验
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row justify-center gap-4"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
          >
            <Link href="/ai-chat">
              <motion.button
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:shadow-2xl hover:shadow-purple-500/30 transition-all"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="flex items-center gap-2">
                  <FaRocket />
                  立即体验
                </span>
              </motion.button>
            </Link>
            <Link href="/ai-tools">
              <motion.button
                className="px-8 py-4 bg-gray-800/80 backdrop-blur text-white font-semibold rounded-full border border-gray-700 hover:border-purple-500 transition-all"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                探索AI工具
              </motion.button>
            </Link>
          </motion.div>

          <motion.div
            className="mt-20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
          >
            <div className="flex justify-center gap-8 text-gray-500 text-sm">
              <span>✨ 无需排队</span>
              <span>🔒 安全可靠</span>
              <span>⚡ 极速响应</span>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="absolute bottom-10 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 rounded-full border-2 border-gray-600 flex justify-center pt-2">
            <motion.div
              className="w-1.5 h-3 bg-purple-500 rounded-full"
              animate={{ y: [0, 12, 0], opacity: [1, 0.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        </motion.div>
      </section>

      <section className="py-20 relative">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-8"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <AnimatedCounter value={stat.number} suffix={stat.suffix} />
                <div className="text-gray-400 mt-2">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-20 relative">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                强大AI能力
              </span>
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              多种AI能力深度整合，为您的业务注入智能动力
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <FeatureCard key={index} feature={feature} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4 lg:px-8">
          <AdComponent placementId="home_header" />
        </div>
      </section>

      <section className="py-20 relative">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                精选产品
              </span>
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              探索我们的核心产品，开启智能体验之旅
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {products.map((product, index) => (
                  <ProductCard key={index} product={product} index={index} />
                ))}
              </div>
            </div>
            <div className="space-y-6">
              <AdComponent placementId="home_sidebar" />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 relative">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            className="relative bg-gradient-to-br from-purple-900/50 to-pink-900/50 rounded-3xl p-12 text-center overflow-hidden"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-30"></div>
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
                准备好开始了吗？
              </h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                加入我们，体验前沿AI技术带来的无限可能
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Link href="/register">
                  <motion.button
                    className="px-8 py-4 bg-white text-purple-900 font-semibold rounded-full hover:bg-gray-100 transition-all"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    立即注册
                  </motion.button>
                </Link>
                <Link href="/ai-chat">
                  <motion.button
                    className="px-8 py-4 bg-transparent text-white font-semibold rounded-full border-2 border-white/30 hover:border-white/60 transition-all"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    免费试用
                  </motion.button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4 lg:px-8">
          <AdComponent placementId="home_footer" />
        </div>
      </section>

      <footer className="bg-gray-900/50 border-t border-gray-800">
        <div className="container mx-auto px-4 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-purple-500">
                  <img src="/logo.png" alt="Moxi" className="w-full h-full object-cover" />
                </div>
                <span className="text-xl font-bold">Moxi</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                墨希の工作室打造的智能AI平台，为您的业务提供智能化解决方案。
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">产品</h4>
              <ul className="space-y-3">
                {['AI对话', 'AI图像生成', 'AI视频生成', 'AI博客'].map((item) => (
                  <li key={item}>
                    <Link href="/ai-tools" className="text-gray-400 hover:text-purple-400 transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">资源</h4>
              <ul className="space-y-3">
                {['API文档', '使用指南', '技术博客', '社区支持'].map((item) => (
                  <li key={item}>
                    <Link href="/api-docs" className="text-gray-400 hover:text-purple-400 transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">联系方式</h4>
              <ul className="space-y-3 text-gray-400">
                <li>邮箱: 959855534@qq.com</li>
                <li>网址: hzliflow.ken520.top</li>
                <li>公司: 墨希の工作室</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-500">
            <p>© 2025 墨希の工作室. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
