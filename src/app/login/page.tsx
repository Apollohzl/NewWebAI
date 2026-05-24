'use client';

import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaRobot, FaEye, FaEyeSlash, FaArrowRight } from 'react-icons/fa';
import { useAuth } from '@/context/SimpleAuthContext';
import { useRouter } from 'next/navigation';

const ParticleBackground = () => {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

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
      <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-purple-950/20 to-gray-950" />
      
      <motion.div 
        className="absolute w-96 h-96 rounded-full bg-purple-600/20 blur-3xl"
        animate={{ x: mouse.x * 0.5, y: mouse.y * 0.5 }}
        transition={{ type: 'spring', stiffness: 20, damping: 30 }}
      />
      <motion.div 
        className="absolute w-80 h-80 rounded-full bg-pink-600/15 blur-3xl"
        animate={{ x: mouse.x * 0.3 + 20, y: mouse.y * 0.3 - 10 }}
        transition={{ type: 'spring', stiffness: 15, damping: 25 }}
      />

      {[...Array(30)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            width: Math.random() * 4 + 1,
            height: Math.random() * 4 + 1,
            backgroundColor: Math.random() > 0.5 ? '#a855f7' : '#ec4899'
          }}
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.2, 0.6, 0.2]
          }}
          transition={{
            duration: 3 + Math.random() * 2,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: Math.random() * 2
          }}
        />
      ))}

      <div className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `
            linear-gradient(rgba(168, 85, 247, 0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(168, 85, 247, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px'
        }}
      />
    </div>
  );
};

export default function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [captcha, setCaptcha] = useState({
    id: '',
    url: '',
    answer: ''
  });
  const [captchaError, setCaptchaError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const { login, user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  const fetchCaptcha = async () => {
    try {
      const response = await fetch('https://v2.xxapi.cn/api/chineseCaptcha');
      const data = await response.json();
      if (data.code === 200) {
        setCaptcha({
          id: data.data.id,
          url: data.data.url,
          answer: ''
        });
        setCaptchaError('');
      } else {
        setCaptchaError('获取验证码失败');
      }
    } catch {
      setCaptchaError('获取验证码失败');
    }
  };

  useEffect(() => {
    fetchCaptcha();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <motion.div
          className="w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    );
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const verifyCaptcha = async () => {
    try {
      const response = await fetch(`https://v2.xxapi.cn/api/chineseCaptcha?type=verify&id=${captcha.id}&answer=${captcha.answer}`);
      const data = await response.json();
      if (data.code === 200) {
        return true;
      } else {
        setCaptchaError('验证码错误');
        return false;
      }
    } catch {
      setCaptchaError('验证码验证失败');
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCaptchaError('');
    setLoading(true);

    const isCaptchaValid = await verifyCaptcha();
    if (!isCaptchaValid) {
      setLoading(false);
      return;
    }

    try {
      const success = await login(formData.email, formData.password);
      if (success) {
        router.push('/');
      } else {
        setError('邮箱或密码错误');
      }
    } catch {
      setError('登录失败，请稍后重试');
    } finally {
      setLoading(false);
      if (!user) {
        fetchCaptcha();
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white relative overflow-hidden">
      <ParticleBackground />

      <nav className="relative z-10 sticky top-0 bg-gray-950/80 backdrop-blur-xl border-b border-purple-500/10">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link href="/" className="flex items-center space-x-3 group">
              <motion.div 
                className="relative w-10 h-10"
                whileHover={{ scale: 1.1, rotate: 10 }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full blur-md opacity-50 group-hover:opacity-80 transition-opacity" />
                <div className="relative w-full h-full bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                  <FaRobot className="text-white text-sm" />
                </div>
              </motion.div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Moxi
              </span>
            </Link>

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
                    className="text-gray-300 hover:text-white transition-colors text-sm font-medium group relative"
                  >
                    {item}
                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 group-hover:w-full transition-all duration-300" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <section className="relative z-10 py-16 md:py-24">
        <div className="container mx-auto px-4 lg:px-8 max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-10"
          >
            <motion.div
              className="flex justify-center mb-6"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            >
              <div className="w-24 h-24 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-purple-500/20">
                <FaRobot className="text-white text-4xl" />
              </div>
            </motion.div>
            <h1 className="text-4xl md:text-5xl font-bold mb-3">
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                欢迎回来
              </span>
            </h1>
            <p className="text-gray-400 text-lg">
              登录您的 Moxi 账户
            </p>
          </motion.div>

          <motion.div
            className="relative"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <AnimatePresence>
              {error && (
                <motion.div
                  className="mb-6 p-4 bg-red-500/10 border border-red-500/20 backdrop-blur-sm rounded-xl text-red-400 text-sm"
                  initial={{ opacity: 0, y: -10, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -10, height: 0 }}
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="email" className="block text-sm font-medium text-gray-300">
                  邮箱地址
                </label>
                <div className="relative">
                  <motion.div
                    className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full opacity-0"
                    animate={{ opacity: focusedField === 'email' ? 0.5 : 0 }}
                    transition={{ duration: 0.2 }}
                  />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    className="relative w-full px-5 py-4 bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-full focus:outline-none text-white placeholder-gray-500 transition-all"
                    placeholder="请输入邮箱地址"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm font-medium text-gray-300">
                  密码
                </label>
                <div className="relative">
                  <motion.div
                    className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full opacity-0"
                    animate={{ opacity: focusedField === 'password' ? 0.5 : 0 }}
                    transition={{ duration: 0.2 }}
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    className="relative w-full px-5 py-4 bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-full focus:outline-none text-white placeholder-gray-500 transition-all pr-14"
                    placeholder="请输入密码"
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-4 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <FaEyeSlash className="text-gray-400 hover:text-white transition-colors" />
                    ) : (
                      <FaEye className="text-gray-400 hover:text-white transition-colors" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">
                  验证码
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <motion.div
                      className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full opacity-0"
                      animate={{ opacity: focusedField === 'captcha' ? 0.5 : 0 }}
                      transition={{ duration: 0.2 }}
                    />
                    <input
                      type="text"
                      value={captcha.answer}
                      onChange={(e) => setCaptcha({...captcha, answer: e.target.value})}
                      onFocus={() => setFocusedField('captcha')}
                      onBlur={() => setFocusedField(null)}
                      className="relative w-full px-5 py-4 bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-full focus:outline-none text-white placeholder-gray-500 transition-all"
                      placeholder="请输入图中文字"
                    />
                  </div>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={fetchCaptcha}
                    className="h-14 w-28 border-2 border-purple-500/50 rounded-full overflow-hidden hover:border-purple-400 transition-all flex-shrink-0"
                  >
                    {captcha.url ? (
                      <img
                        src={captcha.url}
                        alt="验证码"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-800 animate-pulse" />
                    )}
                  </motion.button>
                </div>
                <AnimatePresence>
                  {captchaError && (
                    <motion.p 
                      className="text-red-400 text-sm"
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                    >
                      {captchaError}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <motion.div
                className="flex justify-end"
                whileHover={{ x: 5 }}
              >
                <Link 
                  href="/forgot-password" 
                  className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
                >
                  忘记密码？
                </Link>
              </motion.div>

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02, boxShadow: '0 0 30px rgba(168, 85, 247, 0.3)' }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-full font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <motion.div
                      className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    />
                    登录中...
                  </>
                ) : (
                  <>
                    登录
                    <FaArrowRight />
                  </>
                )}
              </motion.button>
            </form>

            <motion.div
              className="mt-8 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <p className="text-gray-400">
                还没有账户？
                <Link href="/register" className="text-purple-400 hover:text-purple-300 ml-1 font-medium transition-colors">
                  立即注册
                </Link>
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <footer className="relative z-10 bg-gray-950 border-t border-purple-500/10">
        <div className="container mx-auto px-4 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                  <FaRobot className="text-white text-sm" />
                </div>
                <span className="text-lg font-bold text-white">Moxi</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                墨希の工作室打造的智能AI平台，为您的业务提供智能化解决方案。
              </p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">产品</h4>
              <ul className="space-y-3">
                {['AI对话', 'AI图像生成', 'AI视频生成', '博客'].map((item) => (
                  <li key={item}>
                    <Link href={item === 'AI对话' ? '/new-chat' : item === 'AI图像生成' ? '/ai-ig' : item === 'AI视频生成' ? '/ai-v' : '/blog'} className="text-gray-400 hover:text-purple-400 transition-colors">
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
                <li>邮箱：959855534@qq.com</li>
                <li>网址：hzliflow.ken520.top</li>
                <li>公司：墨希の工作室</li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800/50 mt-10 pt-8 text-center text-gray-500 text-sm">
            <p>© 2025 墨希の工作室. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
