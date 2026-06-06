'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { IconType } from 'react-icons';
import AdComponent from '@/components/AdComponent';
import { 
  FaInfinity,
  FaMicrochip,
  FaMagic,
  FaRobot,
  FaImage,
  FaVideo,
  FaComment,
  FaEdit,
  FaArrowRight,
  FaBars,
  FaTimes,
  FaUser,
  FaChevronDown,
  FaShieldAlt,
  FaBolt,
  FaPalette,
  FaShare,
  FaRocket,
  FaMusic
} from 'react-icons/fa';

// 粒子背景组件
const ParticleBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: { x: number; y: number; vx: number; vy: number; radius: number; opacity: number }[] = [];
    const particleCount = 30;

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 2 + 1,
        opacity: Math.random() * 0.5 + 0.2
      });
    }

    let animationId: number;

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((particle, index) => {
        particle.x += particle.vx;
        particle.y += particle.vy;

        if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1;
        if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1;

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(168, 85, 247, ${particle.opacity})`;
        ctx.fill();

        particles.slice(index + 1).forEach((otherParticle) => {
          const dx = particle.x - otherParticle.x;
          const dy = particle.y - otherParticle.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 150) {
            ctx.beginPath();
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(otherParticle.x, otherParticle.y);
            ctx.strokeStyle = `rgba(168, 85, 247, ${0.1 * (1 - distance / 150)})`;
            ctx.stroke();
          }
        });
      });

      animationId = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-full z-0 pointer-events-none"
    />
  );
};

// 浮动光晕装饰
const FloatingGlow = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    <div className="absolute top-20 left-10 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
    <div className="absolute bottom-20 right-10 w-96 h-96 bg-pink-500/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
  </div>
);

// 工具卡片组件
interface ToolCardProps {
  icon: IconType;
  title: string;
  description: string;
  gradient: string;
  delay: number;
  href: string;
}

const ToolCard = ({ icon: Icon, title, description, gradient, delay, href }: ToolCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay }}
    >
      <Link href={href} className="group">
        <div className="relative overflow-hidden rounded-3xl p-8 h-full transition-all duration-300 bg-gradient-to-br from-white/80 to-purple-50/60 backdrop-blur-sm border border-purple-100/30 hover:border-purple-300/50 hover:shadow-xl hover:shadow-purple-500/10 hover:-translate-y-2">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-400/5 to-pink-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          <div className="relative">
            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-2xl mb-6 group-hover:scale-110 transition-transform duration-300`}>
              <Icon className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-purple-600 transition-colors">
              {title}
            </h3>
            <p className="text-gray-600 leading-relaxed">
              {description}
            </p>
          </div>
            <div className="mt-6 flex items-center text-purple-500 font-semibold group-hover:translate-x-2 transition-transform">
              <span>立即体验</span>
              <FaArrowRight className="w-5 h-5 ml-2" />
            </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default function AIPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 设置页面标题
  useEffect(() => {
    document.title = '墨希AI工具平台 - 免费AI对话/图像/视频/音频生成 | 无限制多模型AI API';
  }, []);

  const tools = [
    {
      icon: FaRobot,
      title: 'AI 对话',
      description: '与 AI 进行自然流畅的对话，获取答案、灵感和创造力，支持推理、分析、翻译、写作等多种能力',
      gradient: 'from-purple-500 to-pink-500',
      href: '/new-chat'
    },
    {
      icon: FaMagic,
      title: '图像生成',
      description: '用文字描述生成惊艳的图像，支持多种风格和尺寸，一键生成',
      gradient: 'from-blue-500 to-cyan-500',
      href: '/ai-ig'
    },
    {
      icon: FaEdit,
      title: '图像编辑',
      description: '编辑、修改、增强你的图片，AI 智能修图，支持多种编辑功能',
      gradient: 'from-green-500 to-emerald-500',
      href: '/ai-ie'
    },
    {
      icon: FaVideo,
      title: '视频生成',
      description: '生成视频，文字生成视频，支持多种风格和时长',
      gradient: 'from-orange-500 to-red-500',
      href: '/ai-v'
    },
    {
      icon: FaMusic,
      title: 'AI 音频',
      description: '文字转语音、音乐生成、语音识别，多模型支持，高质量音频输出，让文字发声，让音乐自由',
      gradient: 'from-indigo-500 to-purple-500',
      href: '/ai-a'
    }
  ];

  const features = [
    {
      icon: FaBolt,
      title: '快速响应',
      description: '毫秒级响应速度，让创意不等待'
    },
    {
      icon: FaPalette,
      title: '丰富风格',
      description: '多种风格和风格'
    },
    {
      icon: FaShare,
      title: '简单易用',
      description: '界面简洁，操作简单，人人会用'
    },
    {
      icon: FaShieldAlt,
      title: '安全',
      description: '无版权，放心使用，数据加密，放心分享'
    }
  ];

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <ParticleBackground />
      <FloatingGlow />

      {/* 导航栏 */}
      <nav className="relative z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg">
              M
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Moxi
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            <Link href="/" className="text-gray-600 hover:text-purple-600 transition-colors">首页</Link>
            <Link href="/ai-p" className="text-gray-600 hover:text-purple-600 transition-colors">AI 工具</Link>
            <Link href="/blog" className="text-gray-600 hover:text-purple-600 transition-colors">博客</Link>
            <Link href="/products" className="text-gray-600 hover:text-purple-600 transition-colors">产品</Link>
            <Link href="/api-docs" className="text-gray-600 hover:text-purple-600 transition-colors">API</Link>
            <Link href="/about" className="text-gray-600 hover:text-purple-600 transition-colors">关于</Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/login" className="text-gray-600 hover:text-purple-600 transition-colors">
              登录
            </Link>
            <Link
              href="/register"
              className="px-5 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full hover:shadow-lg hover:shadow-purple-500/30 transition-all hover:scale-105"
            >
              注册
            </Link>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden text-gray-700"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>
        </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white/90 backdrop-blur-lg rounded-2xl mt-4 p-4 space-y-3"
          >
            <Link href="/" className="block text-gray-700 py-2 hover:text-purple-600" onClick={() => setMobileMenuOpen(false)}>首页</Link>
            <Link href="/ai-tools" className="block text-gray-700 py-2 hover:text-purple-600" onClick={() => setMobileMenuOpen(false)}>AI 工具</Link>
            <Link href="/blog" className="block text-gray-700 py-2 hover:text-purple-600" onClick={() => setMobileMenuOpen(false)}>博客</Link>
            <Link href="/products" className="block text-gray-700 py-2 hover:text-purple-600" onClick={() => setMobileMenuOpen(false)}>产品</Link>
            <Link href="/api-docs" className="block text-gray-700 py-2 hover:text-purple-600" onClick={() => setMobileMenuOpen(false)}>API</Link>
            <Link href="/about" className="block text-gray-700 py-2 hover:text-purple-600" onClick={() => setMobileMenuOpen(false)}>关于</Link>
          </motion.div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 relative px-6 py-20">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100/50 rounded-full text-purple-600 text-sm mb-8">
              <FaInfinity className="w-4 h-4" />
              <span>AI 创意工具</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6">
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Moxi
              </span>
              <br />
              强大的 AI 工具平台
            </h1>
            
            <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
              释放你的创造力，让 AI 成为你的创意伙伴
            </p>
          </motion.div>
        </div>
      </section>

      {/* Ad Section */}
      <section className="relative z-10 px-6 pb-8">
        <div className="max-w-6xl mx-auto">
          <AdComponent placementId="ai_tools_header" />
        </div>
      </section>

      {/* Tools Grid */}
      <section className="relative z-10 px-6 pb-20">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8">
            {tools.map((tool, index) => (
              <ToolCard
                key={tool.title}
                icon={tool.icon}
                title={tool.title}
                description={tool.description}
                gradient={tool.gradient}
                delay={index * 0.1}
                href={tool.href}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 px-6 pb-20">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">为什么选择 Moxi</h2>
            <p className="text-xl text-gray-600">强大、快速、简单易用</p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center p-6 bg-white/70 backdrop-blur-sm rounded-2xl border border-purple-100/30"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4">
                  <feature.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-6 py-12 border-t border-purple-100/50">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                  M
                </div>
                <span className="text-xl font-bold text-gray-900">Moxi</span>
              </div>
              <p className="text-gray-600">墨希的工作室，创意 AI 平台</p>
            </div>
            
            <div>
              <h4 className="font-bold text-gray-900 mb-4">快速链接</h4>
              <div className="space-y-2">
                <Link href="/" className="block text-gray-600 hover:text-purple-600 transition-colors">首页</Link>
                <Link href="/ai-tools" className="block text-gray-600 hover:text-purple-600 transition-colors">AI 工具</Link>
                <Link href="/blog" className="block text-gray-600 hover:text-purple-600 transition-colors">博客</Link>
                <Link href="/products" className="block text-gray-600 hover:text-purple-600 transition-colors">产品</Link>
              </div>
            </div>
            
            <div>
              <h4 className="font-bold text-gray-900 mb-4">法律信息</h4>
              <div className="space-y-2">
                <Link href="/terms" className="block text-gray-600 hover:text-purple-600 transition-colors">服务条款</Link>
                <Link href="/privacy" className="block text-gray-600 hover:text-purple-600 transition-colors">隐私政策</Link>
                <Link href="/disclaimer" className="block text-gray-600 hover:text-purple-600 transition-colors">免责声明</Link>
              </div>
            </div>
            
            <div>
              <h4 className="font-bold text-gray-900 mb-4">联系我们</h4>
              <div className="space-y-2">
                <a href="mailto:959855534@qq.com" className="block text-gray-600 hover:text-purple-600 transition-colors">959855534@qq.com</a>
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t border-purple-100/30 text-center text-gray-600">
            <p>&copy; 2026 墨希的工作室. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
