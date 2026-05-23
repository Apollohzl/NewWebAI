'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

function ActivateContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const email = searchParams?.get('email') || '';
  
  const [step, setStep] = useState<'sending' | 'input' | 'verifying' | 'success'>('sending');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!email) {
      router.push('/register');
      return;
    }

    sendVerificationCode();
  }, [email, router]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const sendVerificationCode = async () => {
    setError('');
    setStep('sending');
    
    try {
      const response = await fetch('/api/email/verify/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      
      if (data.success) {
        setToken(data.token);
        setCountdown(70);
        setStep('input');
      } else {
        setError(data.error || '发送失败');
        setStep('input');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
      setStep('input');
    }
  };

  const handleResend = () => {
    if (countdown === 0) {
      sendVerificationCode();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return;
    
    setError('');
    setStep('verifying');
    
    try {
      const response = await fetch('/api/email/verify/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, code }),
      });
      const data = await response.json();
      
      if (data.success) {
        setStep('success');
        setTimeout(() => router.push('/login'), 3000);
      } else {
        setError(data.error || '验证失败');
        setStep('input');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
      setStep('input');
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
    setCode(value);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl shadow-purple-500/10 p-8 border border-purple-100/30">
          {step === 'sending' && (
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-6 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full animate-pulse opacity-20"></div>
                <svg className="absolute inset-2 animate-spin h-16 w-16 text-purple-600" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">发送验证码中...</h2>
              <p className="text-gray-500">正在向 {email} 发送验证邮件</p>
            </div>
          )}

          {step === 'input' && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-purple-100 to-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-3xl">✉️</span>
                </div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-2">
                  激活账户
                </h2>
                <p className="text-gray-500">请输入 {email} 收到的验证码</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    验证码
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={code}
                      onChange={handleCodeChange}
                      placeholder="输入6位验证码"
                      maxLength={6}
                      className="flex-1 px-4 py-4 text-2xl font-mono text-center tracking-widest rounded-xl border-2 border-gray-200 focus:border-purple-400 focus:ring-2 focus:ring-purple-100 outline-none transition-all"
                      autoComplete="off"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={countdown > 0}
                      className={`px-4 py-4 rounded-xl font-medium transition-all ${
                        countdown > 0
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-purple-100 text-purple-600 hover:bg-purple-200'
                      }`}
                    >
                      {countdown > 0 ? `${countdown}s` : '重发'}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={code.length !== 6}
                  className={`w-full py-4 rounded-xl font-semibold transition-all ${
                    code.length === 6
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:shadow-lg hover:shadow-purple-500/30'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  验证并激活账户
                </button>
              </form>

              <p className="text-center text-sm text-gray-400 mt-6">
                验证码15分钟内有效，请及时查收邮件
              </p>
            </>
          )}

          {step === 'verifying' && (
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-6 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full animate-pulse opacity-20"></div>
                <svg className="absolute inset-2 animate-spin h-16 w-16 text-green-600" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">验证中...</h2>
              <p className="text-gray-500">正在验证您的账户信息</p>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">激活成功！</h2>
              <p className="text-gray-500 mb-4">您的账户已成功激活</p>
              <div className="inline-flex items-center gap-2 text-purple-600">
                <svg className="animate-bounce h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
                <span>正在跳转到登录页面...</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ActivatePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    }>
      <ActivateContent />
    </Suspense>
  );
}
