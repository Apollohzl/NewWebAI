'use client';

import Link from 'next/link';
import { useState, useEffect, useRef, useCallback } from 'react';
import AuthButtons from '@/components/AuthButtons';
import AdComponent from '@/components/AdComponent';
import { 
  FaRobot, FaMagic, FaRocket, FaShieldAlt, FaBrain, 
  FaPalette, FaVideo, FaCode, FaInfinity, 
  FaChevronDown, FaArrowRight, FaStar 
} from 'react-icons/fa';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';

// 粒子背景组件
const ParticleBackground = () => {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [particles, setParticles] = useState<{ id: number; x: number; y: number; size: number; speed: number; color: string }[]>([]);

  useEffect(() => {
    // 初始化粒子
    const newParticles = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 4 + 1,
      speed: Math.random() * 0.5 + 0.1,
      color: Math.random() > 0.5 ? '#a855f7' : '#ec4899'
    }));
    setParticles(newParticles);

    // 动画循环
    let animationId: number;
    const animate = () => {
      setParticles(prev => prev.map(p => ({
        ...p,
        y: (p.y + p.speed * 0.1) % 100,
        x: (p.x + Math.sin(p.y * 0.1) * 0.05) % 100
      })));
      animationId = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animationId);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    setMouse({
      x: (e.clientX / window.innerWidth) * 100,
      y: (e.clientY / window.innerHeight) * 100
    });
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* 背景渐变 */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-purple-950/20 to-gray-950" />
      
      {/* 光晕效果 */}
      <motion.div 
        className="absolute w-96 h-96 rounded-full bg-purple-600/20 blur-3xl"
        animate={{
          x: mouse.x * 1,
          y: mouse.y * 1,
        }}
        transition={{ type: 'spring', stiffness: 20, damping: 30 }}
      />
      <motion.div 
        className="absolute w-80 h-80 rounded-full bg-pink-600/15 blur-3xl"
        animate={{
          x: mouse.x * 0.8 + 10,
          y: mouse.y * 0.8 - 5,
        }}
        transition={{ type: 'spring', stiffness: 15, damping: 25 }}
      />

      {/* 粒子 */}
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute rounded-full"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            opacity: 0.6
          }}
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.3, 0.8, 0.3],
          }}
          transition={{
            duration: 3 + Math.random() * 2,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: Math.random() * 2
          }}
        />
      ))}

      {/* 网格线 */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `
            linear-gradient(rgba(168, 85, 247, 0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(168, 85, 247, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }}
      />
    </div>
  );
};

// 导航栏组件
const Navigation = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: '首页', href: '/' },
    { name: 'AI工具', href: '/ai-tools' },
    { name: '博客', href: '/blog' },
    { name: '产品', href: '/products' },
    { name: 'API文档', href: '/api-docs' },
    { name: '关于', href: '/about' }
  ];

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled 
          ? 'bg-gray-950/80 backdrop-blur-2xl border-b border-purple-500/10' 
          : 'bg-transparent'
      }`}
    >
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3 group">
            <motion.div 
              className="relative w-10 h-10"
              whileHover={{ rotate: 10, scale: 1.1 }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full blur-md opacity-50 group-hover:opacity-80 transition-opacity" />
              <div className="relative w-full h-full bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                <FaStar className="text-white text-sm" />
              </div>
            </motion.div>
            <span className="text-xl font-bold tracking-tight">
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Moxi
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link, index) => (
              <motion.div
                key={link.name}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link 
                  href={link.href}
                  className="relative text-gray-300 hover:text-white transition-colors text-sm font-medium group"
                >
                  {link.name}
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 group-hover:w-full transition-all duration-300" />
                </Link>
              </motion.div>
            ))}
          </div>

          {/* Auth Buttons */}
          <div className="hidden md:block">
            <AuthButtons />
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center space-x-4 md:hidden">
            <AuthButtons />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="relative w-10 h-10 flex items-center justify-center"
            >
              <div className="space-y-1.5">
                <motion.span
                  className="block w-6 h-0.5 bg-white origin-center"
                  animate={{ 
                    rotate: mobileMenuOpen ? 45 : 0,
                    y: mobileMenuOpen ? 6 : 0
                  }}
                />
                <motion.span
                  className="block w-6 h-0.5 bg-white"
                  animate={{ 
                    opacity: mobileMenuOpen ? 0 : 1
                  }}
                />
                <motion.span
                  className="block w-6 h-0.5 bg-white origin-center"
                  animate={{ 
                    rotate: mobileMenuOpen ? -45 : 0,
                    y: mobileMenuOpen ? -6 : 0
                  }}
                />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden bg-gray-950/95 backdrop-blur-2xl border-t border-purple-500/10"
          >
            <div className="container mx-auto px-4 py-6 space-y-4">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-3 text-lg text-gray-300 hover:text-white transition-colors"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

// Hero 区域
const Hero = () => {
  const scrollY = useMotionValue(0);
  const y1 = useSpring(scrollY, { stiffness: 100, damping: 30 });
  const y2 = useSpring(scrollY, { stiffness: 80, damping: 30 });

  useEffect(() => {
    const handleScroll = () => {
      scrollY.set(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [scrollY]);

  const scrollToNext = () => {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <ParticleBackground />
      
      <motion.div
        className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 cursor-pointer"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        onClick={scrollToNext}
      >
        <FaChevronDown className="text-purple-400 text-2xl" />
      </motion.div>

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 mb-8"
          >
            <FaInfinity className="text-purple-400" />
            <span className="text-purple-300 text-sm font-medium">探索 AI 的无限可能</span>
          </motion.div>

          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            style={{ y: y1 }}
          >
            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight mb-6">
              <span className="block text-white mb-2">墨希</span>
              <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
                工作室
              </span>
            </h1>
          </motion.div>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            style={{ y: y2 }}
            className="text-lg sm:text-xl md:text-2xl text-gray-400 leading-relaxed max-w-2xl mx-auto mb-10"
          >
            <span className="text-white">墨希の工作室</span> 打造的智能平台，
            <br className="hidden sm:block" />
            融合前沿 AI 技术，为您提供卓越的智能体验。
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/ai-chat">
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(168, 85, 247, 0.4)' }}
                whileTap={{ scale: 0.98 }}
                className="group relative px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-2">
                  立即体验
                  <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-pink-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.button>
            </Link>
            <Link href="/ai-tools">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
                className="px-8 py-4 bg-gray-800/50 backdrop-blur text-white font-semibold rounded-full border border-gray-700 hover:border-purple-500/50 transition-all"
              >
                探索 AI 工具
              </motion.button>
            </Link>
          </motion.div>

          {/* Trust Indicators */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="mt-16 flex flex-wrap items-center justify-center gap-8 text-gray-500 text-sm"
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>无需排队</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>安全可靠</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>极速响应</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

// 统计数据组件
const Stats = () => {
  const stats = [
    { number: '100', label: '活跃用户', suffix: '+' },
    { number: '50', label: 'AI 模型', suffix: '+' },
    { number: '10', label: '日均请求', suffix: 'K+' },
    { number: '99.9', label: '服务可用性', suffix: '%' }
  ];

  return (
    <section className="py-20 relative">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="text-center"
            >
              <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
                {stat.number}{stat.suffix}
              </div>
              <div className="text-gray-400 text-sm md:text-base">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// AI 能力展示组件（无卡片设计）
const Features = () => {
  const features = [
    { icon: FaBrain, title: 'AI 智能对话', description: '支持多模型切换，流畅对话体验，智能上下文理解' },
    { icon: FaPalette, title: 'AI 图像生成', description: '文字转图像，多种风格选择，高清画质输出' },
    { icon: FaVideo, title: 'AI 视频生成', description: '文生视频技术，支持多种时长和比例' },
    { icon: FaRobot, title: 'AI 博客创作', description: '自动生成高质量内容，个性化推荐算法' },
    { icon: FaCode, title: 'API 接口服务', description: '稳定高效的 API 服务，支持自定义集成' },
    { icon: FaShieldAlt, title: '数据安全', description: '企业级安全保障，保护用户隐私数据' }
  ];

  return (
    <section id="features" className="py-24 relative">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              强大 AI 能力
            </span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            多种 AI 能力深度整合，为您的业务注入智能动力
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-16">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group"
            >
              <div className="flex items-start gap-6">
                <motion.div
                  whileHover={{ rotate: 360, scale: 1.1 }}
                  transition={{ duration: 0.5 }}
                  className="flex-shrink-0 w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gradient-to-br from-purple-600/20 to-pink-600/20 border border-purple-500/20 flex items-center justify-center"
                >
                  <feature.icon className="text-purple-400 text-2xl md:text-2xl group-hover:text-white transition-colors" />
                </motion.div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-purple-400 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-gray-400 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// 产品展示组件
const Products = () => {
  const products = [
    { icon: FaRobot, title: 'AI 对话助手', description: '与智能 AI 进行深度对话，支持多轮交互和上下文记忆', href: '/new-chat' },
    { icon: FaMagic, title: 'AI 图像生成', description: '输入描述即可生成精美图片，支持多种艺术风格', href: '/ai-ig' },
    { icon: FaRocket, title: 'AI 视频生成', description: '文字描述快速生成视频，支持多种时长和尺寸', href: '/ai-v' }
  ];

  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              精选产品
            </span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            探索我们的核心产品，开启智能体验之旅
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {products.map((product, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
            >
              <Link href={product.href} className="group block">
                <div className="relative h-64 md:h-80 rounded-3xl overflow-hidden bg-gradient-to-br from-gray-900 to-gray-800 border border-gray-700/50 group-hover:border-purple-500/30 transition-all duration-500">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 to-pink-600/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="absolute inset-0 p-8 flex flex-col justify-between">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.15 + 0.2 }}
                      className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center"
                    >
                      <product.icon className="text-white text-2xl" />
                    </motion.div>
                    <div>
                      <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-purple-400 transition-colors">
                        {product.title}
                      </h3>
                      <p className="text-gray-400 mb-4">
                        {product.description}
                      </p>
                      <div className="flex items-center gap-2 text-purple-400 font-medium">
                        <span>立即体验</span>
                        <FaArrowRight className="group-hover:translate-x-2 transition-transform" />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* 广告组件 */}
        <div className="mt-12">
          <AdComponent placementId="home_sidebar" />
        </div>
      </div>
    </section>
  );
};

// 最终 CTA 区域
const FinalCTA = () => {
  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-900/50 via-pink-900/30 to-purple-900/50 border border-purple-500/20"
        >
          <div className="absolute inset-0 opacity-30"
            style={{
              backgroundImage: `
                linear-gradient(rgba(168, 85, 247, 0.1) 1px, transparent 1px),
                linear-gradient(90deg, rgba(168, 85, 247, 0.1) 1px, transparent 1px)
              `,
              backgroundSize: '30px 30px'
            }}
          />
          
          <div className="relative p-12 md:p-16 lg:p-20 text-center">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6">
              准备好开始了吗？
            </h2>
            <p className="text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
              加入我们，体验前沿 AI 技术带来的无限可能
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/register">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-8 py-4 bg-white text-purple-900 font-semibold rounded-full hover:bg-gray-100 transition-all"
                >
                  立即注册
                </motion.button>
              </Link>
              <Link href="/ai-chat">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-8 py-4 bg-transparent text-white font-semibold rounded-full border-2 border-white/30 hover:border-white/60 transition-all"
                >
                  免费试用
                </motion.button>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

// Footer 组件
const Footer = () => {
  return (
    <footer className="bg-gray-950 border-t border-gray-800/50">
      <div className="container mx-auto px-4 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                <FaStar className="text-white text-sm" />
              </div>
              <span className="text-xl font-bold text-white">Moxi</span>
            </div>
            <p className="text-gray-400 leading-relaxed">
              墨希の工作室打造的智能 AI 平台，为您的业务提供智能化解决方案。
            </p>
          </div>

          {/* Products */}
          <div>
            <h4 className="text-white font-semibold mb-6">产品</h4>
            <ul className="space-y-4">
              {['AI 对话', 'AI 图像生成', 'AI 视频生成', 'AI 博客'].map((item) => (
                <li key={item}>
                  <Link href="/ai-tools" className="text-gray-400 hover:text-purple-400 transition-colors">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="text-white font-semibold mb-6">资源</h4>
            <ul className="space-y-4">
              {['API 文档', '使用指南', '技术博客', '社区支持'].map((item) => (
                <li key={item}>
                  <Link href="/api-docs" className="text-gray-400 hover:text-purple-400 transition-colors">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-semibold mb-6">联系方式</h4>
            <ul className="space-y-4 text-gray-400">
              <li>邮箱：959855534@qq.com</li>
              <li>网址：hzliflow.ken520.top</li>
              <li>公司：墨希の工作室</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800/50 mt-16 pt-8 text-center text-gray-500 text-sm">
          <p>© 2025 墨希の工作室. 保留所有权利.</p>
        </div>
      </div>
    </footer>
  );
};

// 主首页组件
export default function Home() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navigation />
      <main>
        <Hero />
        <Stats />
        <div className="container mx-auto px-4 lg:px-8 py-8">
          <AdComponent placementId="home_header" />
        </div>
        <Features />
        <Products />
        <FinalCTA />
        <div className="container mx-auto px-4 lg:px-8 py-8">
          <AdComponent placementId="home_footer" />
        </div>
      </main>
      <Footer />
    </div>
  );
}
