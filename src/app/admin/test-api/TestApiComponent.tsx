'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  objectId: string;
  username: string;
  email: string;
  name?: string;
}

interface TestResult {
  id: number;
  name: string;
  success: boolean;
  message: string;
  data?: any;
  timestamp: string;
}

export default function TestApiComponent() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [testResults, setTestResults] = useState<TestResult[]>([]);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch('/api/auth/check-status', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      
      if (data.authenticated && data.user) {
        if (data.user.email === '959855534@qq.com') {
          setUser(data.user);
        } else {
          router.push('/');
        }
      } else {
        router.push('/');
      }
    } catch (error) {
      console.error('检查登录状态失败:', error);
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const addTestResult = (name: string, success: boolean, message: string, data?: any) => {
    const result: TestResult = {
      id: Date.now(),
      name,
      success,
      message,
      data,
      timestamp: new Date().toLocaleTimeString()
    };
    setTestResults(prev => [result, ...prev]);
  };

  const testSQLPubConfig = async () => {
    addTestResult('检查环境变量', true, '开始检查环境变量...');
    
    try {
      const envCheck = await fetch('/api/test-env');
      const envData = await envCheck.json();
      addTestResult('环境变量检查', envCheck.ok, envCheck.ok ? '环境变量正常' : '环境变量检查失败', envData);
    } catch (error) {
      addTestResult('环境变量检查', false, `错误: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  };

  const testUserQuery = async () => {
    addTestResult('用户数据查询测试', true, '开始测试用户数据查询...');
    
    try {
      const token = localStorage.getItem('token');
      addTestResult('测试1: 调用我们的API', true, '开始调用我们的API...');
      try {
        const response = await fetch('/api/admin/dashboard-data', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        const text = await response.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch {
          data = { rawText: text };
        }
        addTestResult('测试1结果', response.ok, `状态码: ${response.status}, 内容长度: ${text.length}`, data);
      } catch (error) {
        addTestResult('测试1结果', false, `错误: ${error instanceof Error ? error.message : '未知错误'}`);
      }

      addTestResult('测试2: 测试SQLPub连接', true, '开始测试SQLPub连接...');
      try {
        const response = await fetch('/api/test-sql-connection');
        const data = await response.json();
        addTestResult('测试2结果', response.ok, `状态码: ${response.status}`, data);
      } catch (error) {
        addTestResult('测试2结果', false, `错误: ${error instanceof Error ? error.message : '未知错误'}`);
      }

    } catch (error) {
      addTestResult('用户数据查询测试', false, `错误: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  };

  const testDirectFetch = async () => {
    addTestResult('直接Fetch测试', true, '开始直接Fetch测试...');
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/dashboard-data', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = { rawText: text };
      }
      
      addTestResult('直接Fetch结果', response.ok, `状态码: ${response.status}, 内容长度: ${text.length}`, data);
    } catch (error) {
      addTestResult('直接Fetch测试', false, `错误: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">API 测试</h2>
          <p className="text-gray-400 mt-1">用于调试 SQLPub API 连接问题</p>
        </div>
        <button
          onClick={clearResults}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-colors"
        >
          清除结果
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={testSQLPubConfig}
          className="px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all text-left"
        >
          <div className="text-lg font-semibold">测试环境变量</div>
          <div className="text-sm text-blue-100 mt-1">检查环境变量配置</div>
        </button>
        <button
          onClick={testUserQuery}
          className="px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-xl font-medium transition-all text-left"
        >
          <div className="text-lg font-semibold">测试用户查询</div>
          <div className="text-sm text-green-100 mt-1">测试数据库查询</div>
        </button>
        <button
          onClick={testDirectFetch}
          className="px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl font-medium transition-all text-left"
        >
          <div className="text-lg font-semibold">直接 Fetch 测试</div>
          <div className="text-sm text-purple-100 mt-1">直接 API 调用测试</div>
        </button>
      </div>

      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">测试结果</h3>
        {testResults.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            点击上方按钮开始测试
          </div>
        ) : (
          <div className="space-y-3">
            {testResults.map((result) => (
              <div
                key={result.id}
                className={`p-4 rounded-xl border ${
                  result.success
                    ? 'bg-green-500/10 border-green-500/30'
                    : 'bg-red-500/10 border-red-500/30'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className={`text-2xl ${result.success ? 'text-green-400' : 'text-red-400'}`}>
                      {result.success ? '✓' : '✗'}
                    </span>
                    <h4 className="font-semibold text-white">{result.name}</h4>
                  </div>
                  <span className="text-sm text-gray-400">{result.timestamp}</span>
                </div>
                <p className={`text-sm mb-2 ${result.success ? 'text-green-300' : 'text-red-300'}`}>
                  {result.message}
                </p>
                {result.data && (
                  <div className="mt-2">
                    <details className="cursor-pointer">
                      <summary className="text-sm text-blue-400 hover:text-blue-300">
                        查看详细数据
                      </summary>
                      <pre className="mt-2 p-3 bg-gray-900/50 rounded-lg text-xs text-gray-300 overflow-x-auto max-h-60 overflow-y-auto">
                        {JSON.stringify(result.data, null, 2)}
                      </pre>
                    </details>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
