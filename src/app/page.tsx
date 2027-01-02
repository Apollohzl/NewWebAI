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
    { name: 'AI工具', href: '/ai-p' },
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

// =====================================================
// OpenAI 兼容图像 API 调用示例（从官方接口文档提取并对接本站端点）
// =====================================================
const API_ORIGIN = 'https://hzliflow.ken520.top';

const CURL_GENERATIONS = String.raw`curl ${API_ORIGIN}/api/v1/images/generations \
  --request POST \
  --header 'Content-Type: application/json' \
  --header 'Authorization: Bearer YOUR_API_KEY' \
  --data '{
    "prompt": "A lighthouse at dawn, cinematic lighting",
    "model": "black-forest-labs/flux.1-schnell",
    "n": 1,
    "size": "1024x1024",
    "aspect_ratio": "16:9",
    "quality": "medium",
    "output_format": "png",
    "frame_count": 2,
    "frame_duration_ms": 20,
    "background": "auto",
    "seed": -1,
    "response_format": "b64_json",
    "user": "user-123",
    "image": "",
    "reference_images": null,
    "reference_videos": null,
    "reference_audios": null,
    "task_type": null,
    "resolution": "1k",
    "safe": ""
  }'`;

const JS_GENERATIONS = String.raw`const res = await fetch("${API_ORIGIN}/api/v1/images/generations", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: "Bearer YOUR_API_KEY"
  },
  body: JSON.stringify({
    prompt: "A lighthouse at dawn, cinematic lighting",
    model: "black-forest-labs/flux.1-schnell",
    n: 1,
    size: "1024x1024",
    quality: "medium",
    output_format: "png",
    response_format: "b64_json"
  })
});
const data = await res.json();
console.log(data.data[0].b64_json);`;

const CURL_EDITS = String.raw`# 方式一：JSON（参考图使用公开 URL，也支持 [{"image_url": "..."}]）
curl ${API_ORIGIN}/api/v1/images/edits \
  --request POST \
  --header 'Content-Type: application/json' \
  --header 'Authorization: Bearer YOUR_API_KEY' \
  --data '{
    "prompt": "Turn this sketch into a watercolor painting",
    "image": "https://your-cdn.example.com/source.png",
    "model": "openai/gpt-image-1-mini",
    "n": 1,
    "size": "1024x1024",
    "quality": "medium",
    "output_format": "png",
    "frame_count": 2,
    "frame_duration_ms": 20,
    "background": "auto",
    "seed": -1,
    "response_format": "b64_json",
    "resolution": "1k",
    "safe": ""
  }'

# 方式二：multipart/form-data（直接上传本地图片文件）
curl ${API_ORIGIN}/api/v1/images/edits \
  --request POST \
  --header 'Authorization: Bearer YOUR_API_KEY' \
  --form 'prompt="Turn this sketch into a watercolor painting"' \
  --form 'model="openai/gpt-image-1-mini"' \
  --form 'response_format="b64_json"' \
  --form 'image=@"./source.png"'`;

const JS_EDITS = String.raw`const form = new FormData();
form.append("prompt", "Turn this sketch into a watercolor painting");
form.append("model", "openai/gpt-image-1-mini");
form.append("response_format", "b64_json");
form.append("image", fileInput.files[0]); // 本地文件
// 也可用公开图片 URL：form.append("image", "https://your-cdn.example.com/source.png");

const res = await fetch("${API_ORIGIN}/api/v1/images/edits", {
  method: "POST",
  headers: { Authorization: "Bearer YOUR_API_KEY" },
  body: form
});
const data = await res.json();
console.log(data.data[0].b64_json);`;

const CURL_UPLOAD = String.raw`# 方式一：multipart/form-data，字段 file
curl -X POST "${API_ORIGIN}/api/v1/upload" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -F "file=@./reference.png"

# 方式二：application/json，base64 数据
curl -X POST "${API_ORIGIN}/api/v1/upload" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "data": "data:image/png;base64,iVBORw0KGgo...",
    "contentType": "image/png",
    "name": "reference.png"
  }'

# 方式三：原始二进制流，指定 MIME 与文件名
curl -X POST "${API_ORIGIN}/api/v1/upload" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: image/png" \
  -H "X-File-Name: reference.png" \
  --data-binary @./reference.png

# 成功响应（url 已改写为本域名 + hash）
# {
#   "id": "<hash>",
#   "url": "${API_ORIGIN}/<hash>",
#   "contentType": "image/png",
#   "size": 12345,
#   "expiresAt": "2027-02-01T00:00:00.000Z"
# }
# 访问 GET ${API_ORIGIN}/<hash> 仅返回图片内容本体，可直接作为 <img src> 使用`;

const JS_UPLOAD = String.raw`const origin = "${API_ORIGIN}";

// 1. 上传图片，拿到公开 URL
const form = new FormData();
form.append("file", fileInput.files[0]);
const up = await fetch(origin + "/api/v1/upload", {
  method: "POST",
  headers: { Authorization: "Bearer YOUR_API_KEY" },
  body: form
});
const { url } = await up.json();
// url 形如 ${API_ORIGIN}/<hash>，可直接用于 <img src={url}>
// 访问该链接时本站仅返回图片内容本体，不暴露其它来源信息

// 2. 把上传得到的 url 作为参考图传给生图模型
const gen = await fetch(origin + "/api/v1/images/generations", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: "Bearer YOUR_API_KEY"
  },
  body: JSON.stringify({
    prompt: "Keep the subject, change the background to a sunset beach",
    model: "black-forest-labs/flux.1-schnell",
    image: url,
    response_format: "b64_json"
  })
});
console.log((await gen.json()).data[0].b64_json);`;

const API_EXAMPLES = [
  {
    key: 'generations',
    label: '生成图片',
    method: 'POST',
    path: '/api/v1/images/generations',
    summary: '文生图接口，参数与 OpenAI 图像生成规范兼容，请求头、请求体、状态码与响应体原样透传。',
    curl: CURL_GENERATIONS,
    js: JS_GENERATIONS,
    params: [
      ['prompt', 'string', '必填', '图像描述文本，最长 32000 字符'],
      ['model', 'string', 'flux.1-schnell', '模型 ID，支持逗号分隔的最多 4 个同类别模型按顺序回退'],
      ['n', 'integer', '1', '生成数量，当前最大 1'],
      ['size', 'string', '1024x1024', '宽x高，或 auto 使用模型默认尺寸'],
      ['aspect_ratio', 'string', '-', '宽高比，如 16:9；size 省略或默认时生效'],
      ['quality', 'string', 'medium', 'low / medium / high / hd / auto'],
      ['output_format', 'string', '-', 'png / webp / gif；GIF 需配合 frame_count 与 frame_duration_ms'],
      ['frame_count', 'integer', '-', 'GIF 帧数，2–16'],
      ['frame_duration_ms', 'integer', '-', 'GIF 每帧毫秒数，20–2000，总时长不超过 10 秒'],
      ['background', 'string', '-', 'auto / opaque / transparent'],
      ['seed', 'integer', '-', '可复现种子，-1 不是随机种子；相同请求会命中缓存'],
      ['response_format', 'string', 'b64_json', '可选 url 或 b64_json（默认 b64_json）；response_format=url 时返回本站域名图片链接'],
      ['image', 'string | array', '-', '参考图 URL，可用 | 或 , 分隔多个；由上传接口获取'],
      ['resolution', 'string', '-', '1k / 2k / 4k 等分辨率档位'],
      ['safe', 'string | boolean', '-', 'privacy,secrets,sexual,violence,shield,true,nsfw'],
      ['user', 'string', '-', '终端用户标识，用于滥用追踪'],
    ],
  },
  {
    key: 'edits',
    label: '编辑图片',
    method: 'POST',
    path: '/api/v1/images/edits',
    summary: '图生图 / 图片编辑接口，支持 JSON 图片 URL 与 multipart/form-data 文件上传，请求与响应全量透传。',
    curl: CURL_EDITS,
    js: JS_EDITS,
    params: [
      ['prompt', 'string', '必填', '对期望编辑结果的文字描述'],
      ['image', 'string | array | file', '必填', '源图 URL、{image_url} 数组或 multipart 文件字段；可重复传 image[]'],
      ['model', 'string', 'gpt-image-1-mini', '需支持 image 输入模态的图片模型'],
      ['n', 'integer', '1', '生成数量，当前最大 1'],
      ['size', 'string', '-', 'WIDTHxHEIGHT 或 auto'],
      ['quality', 'string', 'medium', 'standard / hd / low / medium / high / auto'],
      ['output_format', 'string', '-', 'png / webp / gif'],
      ['background', 'string', '-', 'auto / opaque / transparent'],
      ['seed', 'integer', '-', '可复现种子'],
      ['response_format', 'string', 'b64_json', '可选 url 或 b64_json（默认 b64_json）；response_format=url 时返回本站域名图片链接'],
      ['resolution', 'string', '-', '分辨率档位，如 1k / 2k'],
      ['safe', 'string | boolean', '-', '安全检测开关'],
    ],
  },
  {
    key: 'upload',
    label: '上传转 URL',
    method: 'POST',
    path: '/api/v1/upload',
    summary: '媒体存储上传接口，支持 multipart 文件、Base64 JSON 与原始二进制流；返回的 URL 为本域名 + hash，访问时仅回传图片内容本体，并可直接用于生图参考。',
    curl: CURL_UPLOAD,
    js: JS_UPLOAD,
    params: [
      ['file', 'binary', 'multipart 必填', '上传文件字段，单文件最大 400 MiB'],
      ['data', 'string', 'JSON 必填', 'Base64 文件字节，可带 data: 前缀，解码后最大 25 MiB'],
      ['contentType', 'string', '-', 'JSON 上传时的 MIME 类型，默认 application/octet-stream'],
      ['name', 'string', '-', '下载时使用的文件名'],
      ['id', 'string', '-', '可选自定义文件 ID，区分大小写，最长 128 字符'],
      ['tags', 'string | array', '-', '逗号分隔或字符串数组，发布到公共图库'],
      ['safe', 'string', '-', 'privacy 等安全选项，可剥离图片元数据'],
    ],
  },
] as const;

const ApiCodeShowcase = () => {
  const [activeTab, setActiveTab] = useState<'generations' | 'edits' | 'upload'>('generations');
  const [lang, setLang] = useState<'curl' | 'javascript'>('curl');
  const [copied, setCopied] = useState(false);

  const current = API_EXAMPLES.find((item) => item.key === activeTab) || API_EXAMPLES[0];
  const code = lang === 'curl' ? current.curl : current.js;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="api-examples" className="py-24 relative">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              OpenAI 兼容图像 API
            </span>
          </h2>
          <p className="text-gray-400 text-lg max-w-3xl mx-auto">
            请求头、查询参数与请求体原样转发，响应状态码、响应头与返回内容不改变直接回传；上传图片获得 URL 后即可作为参考图传入生图模型
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-7">
            <Link href="/test/generations" className="px-5 py-3 rounded-xl border-2 border-[#17171a] bg-[#fffdf7] text-[#17171a] font-bold text-sm shadow-[3px_3px_0_#17171a] hover:bg-white transition-transform active:translate-x-[2px] active:translate-y-[2px]">
              生图参数测试 · generations →
            </Link>
            <Link href="/test/edits" className="px-5 py-3 rounded-xl border-2 border-[#17171a] bg-[#fffdf7] text-[#17171a] font-bold text-sm shadow-[3px_3px_0_#17171a] hover:bg-white transition-transform active:translate-x-[2px] active:translate-y-[2px]">
              编辑参数测试 · edits →
            </Link>
            <Link href="/doc" className="px-5 py-3 rounded-xl border-2 border-[#17171a] bg-[#17171a] text-[#fffdf7] font-bold text-sm shadow-[3px_3px_0_#c9c4b8] hover:bg-[#2a2a30] transition-transform active:translate-x-[2px] active:translate-y-[2px]">
              完整接口文档 · 全参数 →
            </Link>
          </div>
        </motion.div>

        <div className="max-w-5xl mx-auto rounded-3xl border border-purple-500/20 bg-gray-900/70 overflow-hidden">
          {/* 端点切换 */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-5 border-b border-gray-800">
            <div className="flex flex-wrap gap-2">
              {API_EXAMPLES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`px-4 py-2 rounded-t-xl text-sm font-medium transition-colors ${
                    activeTab === item.key
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pb-3">
              {(['curl', 'javascript'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLang(item)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                    lang === item
                      ? 'bg-pink-600/80 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  {item === 'curl' ? 'cURL' : 'JavaScript'}
                </button>
              ))}
            </div>
          </div>

          {/* 端点说明 */}
          <div className="px-4 sm:px-6 py-4 border-b border-gray-800/80 flex flex-wrap items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-green-500/15 text-green-400 text-xs font-bold font-mono">
              {current.method}
            </span>
            <code className="text-sm sm:text-base text-purple-300 font-mono break-all">
              {current.path}
            </code>
            <span className="w-full text-sm text-gray-400">{current.summary}</span>
          </div>

          {/* 代码块 */}
          <div className="relative">
            <button
              type="button"
              onClick={handleCopy}
              className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200 border border-gray-700 transition-colors"
            >
              {copied ? '已复制' : '复制代码'}
            </button>
            <pre className="p-4 sm:p-6 overflow-x-auto text-xs sm:text-sm leading-relaxed text-gray-200 bg-gray-950/60">
              <code className="font-mono whitespace-pre">{code}</code>
            </pre>
          </div>

          {/* 参数速查 */}
          <div className="px-4 sm:px-6 pb-6">
            <h3 className="text-sm font-semibold text-white mb-3">核心参数速查</h3>
            <div className="overflow-x-auto rounded-xl border border-gray-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-gray-800/70 text-gray-300">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">参数</th>
                    <th className="px-4 py-2.5 font-medium">类型</th>
                    <th className="px-4 py-2.5 font-medium">默认 / 要求</th>
                    <th className="px-4 py-2.5 font-medium">说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-gray-400">
                  {current.params.map(([name, type, def, desc]) => (
                    <tr key={name} className="hover:bg-gray-800/30">
                      <td className="px-4 py-2 font-mono text-purple-300 whitespace-nowrap">{name}</td>
                      <td className="px-4 py-2 font-mono whitespace-nowrap">{type}</td>
                      <td className="px-4 py-2 whitespace-nowrap">{def}</td>
                      <td className="px-4 py-2">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-gray-500">
              鉴权：所有端点均需客户端在请求头传入 Authorization: Bearer &lt;key&gt;（也支持 ?key=），服务端不再注入任何密钥。
              响应中的上游图片链接会自动转换为本站域名 + hash，访问本域名 hash 即可获取图片内容；两条绘画接口的 response_format 不做限制，可选 url 或 b64_json（默认 b64_json）；具体可用模型与计费取决于密钥权限。
            </p>
          </div>
        </div>
      </div>
    </section>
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
        <ApiCodeShowcase />
        <FinalCTA />
        <div className="container mx-auto px-4 lg:px-8 py-8">
          <AdComponent placementId="home_footer" />
        </div>
      </main>
      <Footer />
    </div>
  );
}
