'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { FaLock, FaArrowLeft } from 'react-icons/fa';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [captcha, setCaptcha] = useState({
    id: '',
    url: '',
    answer: ''
  });
  const [captchaError, setCaptchaError] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('重置密码请求:', email);
    setIsSubmitted(true);
  };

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

  React.useEffect(() => {
    fetchCaptcha();
  }, []);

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

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCaptchaError('');
    setIsLoading(true);

    try {
      const isCaptchaValid = await verifyCaptcha();
      if (!isCaptchaValid) {
        setIsLoading(false);
        return;
      }

      const response = await fetch('/api/auth/request-password-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsSubmitted(true);
      } else {
        setError(data.error || '发送失败，请稍后重试');
        fetchCaptcha();
      }
    } catch {
      setError('网络错误，请稍后重试');
      fetchCaptcha();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      {/* 忘记密码表单区域 */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4 max-w-md">
          <div className="bg-white rounded-3xl shadow-xl shadow-purple-500/10 p-8 border border-purple-100/30">
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-100 to-blue-100 rounded-full flex items-center justify-center">
                  <FaLock className="text-purple-600 text-2xl" />
                </div>
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-2">
                忘记密码
              </h1>
              <p className="text-gray-600">
                {!isSubmitted 
                  ? "请输入您的邮箱地址，我们将向您发送密码重置链接" 
                  : "重置链接已发送"}
              </p>
            </div>

            {!isSubmitted ? (
              <form onSubmit={handleFormSubmit} className="space-y-6">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    邮箱地址
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-100 focus:border-purple-400 outline-none transition-all"
                    placeholder="请输入注册时使用的邮箱地址"
                    required
                  />
                </div>

                {/* 验证码 */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      验证码
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        value={captcha.answer}
                        onChange={(e) => setCaptcha({...captcha, answer: e.target.value})}
                        className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-100 focus:border-purple-400 outline-none transition-all"
                        placeholder="请输入图中文字"
                      />
                      <img 
                        src={captcha.url} 
                        alt="验证码" 
                        className="h-12 w-28 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-purple-300 transition-all"
                        onClick={fetchCaptcha}
                      />
                    </div>
                    {captchaError && (
                      <p className="text-red-500 text-sm mt-1">{captchaError}</p>
                    )}
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? '发送中...' : '发送重置链接'}
                </button>
              </form>
            ) : (
              <div className="text-center space-y-6">
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <p className="text-green-800">
                    密码重置链接已发送至 <strong>{email}</strong>
                  </p>
                </div>
                
                <div className="text-sm text-gray-600">
                  <p>请检查您的邮箱（包括垃圾邮件文件夹），并点击链接重置密码。</p>
                  <p className="mt-2">如果您没有收到邮件，请确认邮箱地址是否正确。</p>
                </div>

                <button
                  onClick={() => {
                    setIsSubmitted(false);
                    setError('');
                    fetchCaptcha();
                  }}
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/30 transition-all"
                >
                  重新发送
                </button>
              </div>
            )}

            <div className="mt-6 text-center">
              <Link 
                href="/login" 
                className="inline-flex items-center text-purple-600 hover:text-purple-700 hover:underline font-medium"
              >
                <FaArrowLeft className="mr-2" />
                返回登录
              </Link>
            </div>

            {!isSubmitted && (
              <div className="mt-8 pt-6 border-t border-gray-100">
                <h3 className="text-sm font-medium text-gray-700 mb-3">其他选择</h3>
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">
                    记起密码了？
                    <Link href="/login" className="text-purple-600 hover:text-purple-700 hover:underline ml-1 font-medium">立即登录</Link>
                  </p>
                  <p className="text-sm text-gray-600">
                    还没有账户？
                    <Link href="/register" className="text-purple-600 hover:text-purple-700 hover:underline ml-1 font-medium">立即注册</Link>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
