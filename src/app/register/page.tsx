'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaRobot, FaEye, FaEyeSlash, FaCheck, FaExclamationTriangle, FaEnvelope, FaLock, FaUser, FaShieldAlt, FaArrowRight } from 'react-icons/fa';
import { useAuth } from '@/context/SimpleAuthContext';
import { useRouter } from 'next/navigation';

export default function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [message, setMessage] = useState('');
  const [captcha, setCaptcha] = useState({
    id: '',
    url: '',
    answer: ''
  });
  const [captchaError, setCaptchaError] = useState('');

  const { register, user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (formData.password) {
      let strength = 0;
      if (formData.password.length >= 8) strength++;
      if (/[a-z]/.test(formData.password)) strength++;
      if (/[A-Z]/.test(formData.password)) strength++;
      if (/[0-9]/.test(formData.password)) strength++;
      if (/[^a-zA-Z0-9]/.test(formData.password)) strength++;
      setPasswordStrength(strength);
    } else {
      setPasswordStrength(0);
    }
  }, [formData.password]);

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
    } catch (error) {
      setCaptchaError('获取验证码失败');
    }
  };

  useEffect(() => {
    fetchCaptcha();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <motion.div
          className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    );
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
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
    } catch (error) {
      setCaptchaError('验证码验证失败');
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setCaptchaError('');

    if (!formData.username || !formData.email) {
      setError('请填写用户名和邮箱地址');
      return;
    }

    if (!formData.password || !formData.confirmPassword) {
      setError('请输入密码和确认密码');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }

    if (formData.password.length < 6) {
      setError('密码长度至少为6位');
      return;
    }

    if (!formData.agreeTerms) {
      setError('请同意服务条款和隐私政策');
      return;
    }

    const isCaptchaValid = await verifyCaptcha();
    if (!isCaptchaValid) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(data.message);
        if (data.needEmailVerification) {
          setTimeout(() => {
            router.push('/login');
          }, 3000);
        }
      } else {
        setError(data.error || '注册失败，请稍后重试');
      }
    } catch (err) {
      setError('注册失败，请稍后重试');
    } finally {
      setLoading(false);
      fetchCaptcha();
    }
  };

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
              x: [Math.random() * 100 + '%', Math.random() * 100 + '%', Math.random() * 100 + '%'],
              y: [Math.random() * 100 + '%', Math.random() * 100 + '%', Math.random() * 100 + '%'],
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
        animate={{ y: [-30, 30, -30], x: [-20, 20, -20], scale: [1, 1.1, 1] }}
        transition={{ duration: 8, repeat: Infinity, delay: 0, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute w-80 h-80 bg-blue-300 rounded-full blur-3xl opacity-10"
        style={{ top: '60%', right: '5%' }}
        animate={{ y: [-30, 30, -30], scale: [1, 1.1, 1] }}
        transition={{ duration: 8, repeat: Infinity, delay: 2, ease: 'easeInOut' }}
      />

      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-purple-100 shadow-sm">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <motion.div className="flex items-center space-x-3" whileHover={{ scale: 1.05 }}>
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
                      item === 'AI工具' ? '/ai-tools' :
                      item === '博客' ? '/blog' :
                      item === '产品' ? '/products' :
                      item === 'API文档' ? '/api-docs' :
                      '/about'
                    }
                    className="text-gray-600 hover:text-purple-600 transition-colors relative group"
                  >
                    {item}
                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 group-hover:w-full"></span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      <section className="py-16">
        <div className="container mx-auto px-4 lg:px-8 max-w-md">
          <motion.div
            className="bg-white rounded-2xl shadow-xl p-8 border border-purple-100"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-center mb-8">
              <motion.div
                className="flex justify-center mb-4"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
              >
                <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                  <FaRobot className="text-white text-3xl" />
                </div>
              </motion.div>
              <h1 className="text-3xl font-bold mb-2">
                <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">创建账户</span>
              </h1>
              <p className="text-gray-600">加入 Moxi，开启智能AI之旅</p>
            </div>

            {error && (
              <motion.div
                className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start space-x-3"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <FaExclamationTriangle className="text-red-500 mt-0.5" />
                <p>{error}</p>
              </motion.div>
            )}

            {message && (
              <motion.div
                className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm flex items-start space-x-3"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <FaCheck className="text-green-500 mt-0.5" />
                <p>{message}</p>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="username" className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <FaUser className="mr-2 text-gray-400" />
                  用户名
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-purple-200 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm"
                  placeholder="请输入用户名"
                  required
                />
              </div>

              <div>
                <label htmlFor="email" className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <FaEnvelope className="mr-2 text-gray-400" />
                  邮箱地址
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-purple-200 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm"
                  placeholder="请输入邮箱地址"
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <FaLock className="mr-2 text-gray-400" />
                  密码
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full px-4 py-3 pr-12 border border-purple-200 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm"
                    placeholder="请输入密码"
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <FaEyeSlash className="text-gray-400 hover:text-gray-600" />
                    ) : (
                      <FaEye className="text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
                {formData.password && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500">密码强度</span>
                      <span className={`text-xs font-medium ${
                        passwordStrength <= 2 ? 'text-red-500' :
                        passwordStrength <= 3 ? 'text-yellow-500' :
                        'text-green-500'
                      }`}>
                        {passwordStrength <= 2 ? '弱' : passwordStrength <= 3 ? '中' : '强'}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          passwordStrength <= 2 ? 'bg-red-500' :
                          passwordStrength <= 3 ? 'bg-yellow-500' :
                          'bg-green-500'
                        }`}
                        style={{ width: `${(passwordStrength / 5) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <FaLock className="mr-2 text-gray-400" />
                  确认密码
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full px-4 py-3 pr-12 border border-purple-200 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm"
                    placeholder="请再次输入密码"
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <FaEyeSlash className="text-gray-400 hover:text-gray-600" />
                    ) : (
                      <FaEye className="text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
                {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">两次输入的密码不一致</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  验证码
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={captcha.answer}
                    onChange={(e) => setCaptcha({...captcha, answer: e.target.value})}
                    className="flex-1 px-4 py-3 border border-purple-200 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm"
                    placeholder="请输入图中文字"
                  />
                  <img
                    src={captcha.url}
                    alt="验证码"
                    className="h-12 w-24 border border-purple-200 rounded-full cursor-pointer"
                    onClick={fetchCaptcha}
                  />
                </div>
                {captchaError && (
                  <p className="text-red-500 text-sm mt-1">{captchaError}</p>
                )}
              </div>

              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="agreeTerms"
                  name="agreeTerms"
                  checked={formData.agreeTerms}
                  onChange={handleChange}
                  className="mt-1 w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                  required
                />
                <label htmlFor="agreeTerms" className="text-sm text-gray-600">
                  我已阅读并同意
                  <Link href="/terms" className="text-purple-600 hover:text-purple-700 font-medium ml-1">服务条款</Link>
                  和
                  <Link href="/privacy" className="text-purple-600 hover:text-purple-700 font-medium ml-1">隐私政策</Link>
                </label>
              </div>

              <motion.button
                type="submit"
                disabled={loading || (!!formData.confirmPassword && formData.password !== formData.confirmPassword)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium rounded-full hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    注册中...
                  </span>
                ) : (
                  '注册账户'
                )}
              </motion.button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600">
                已有账户？
                <Link href="/login" className="text-purple-600 hover:text-purple-700 font-medium ml-1">立即登录</Link>
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <footer className="bg-white border-t border-purple-100">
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
                <li>邮箱：959855534@qq.com</li>
                <li>网址：hzliflow.ken520.top</li>
                <li>公司：墨希の工作室</li>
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
