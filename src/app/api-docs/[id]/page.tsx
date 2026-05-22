'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import ApiParamTable from '@/components/api/ApiParamTable';
import { ApiCodeExamples } from '@/components/api/ApiCodeExamples';

// 定义API参数类型
interface ApiParam {
  name: string;
  type: string;
  required: boolean;
  description: string;
  example: string;
}

// 定义API方法数据类型
interface ApiMethodData {
  params: ApiParam[];
  response: any;
}

// 定义API数据类型
interface ApiInfo {
  id: string;
  name: string;
  name_v2: string;
  description: string;
  status: string;
  visits: string;
  icon: string;
  tags: string[];
  category: string;
  requestUrl: string;
  methods: string[];
}

interface ApiResponse {
  apis: ApiInfo[];
  categories: {
    id: string;
    name: string;
    description: string;
  }[];
}

const ApiDetailPage = () => {
  const params = useParams();
  const apiId = (params && params.id) ? params.id as string : '';
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [currentApi, setCurrentApi] = useState<ApiInfo | null>(null);
  const [apiParams, setApiParams] = useState<any>(null);
  const [availableModels, setAvailableModels] = useState<Array<{id: string, name: string}>>([]);
  const [availableImageModels, setAvailableImageModels] = useState<Array<{id: string, name: string, description: string}>>([]);
  const [activeTab, setActiveTab] = useState('doc');
  const [activeMethod, setActiveMethod] = useState('GET');
  const [testParams, setTestParams] = useState<Record<string, string>>({});
  const [testResponse, setTestResponse] = useState<any>(null);

  useEffect(() => {
    // 加载API数据
    fetch('/api/config/apis')
      .then(response => response.json())
      .then(data => {
        setApiData(data);
        const api = data.apis.find((a: ApiInfo) => a.id === apiId);
        if (api) {
          setCurrentApi(api);
          if (api.methods.length > 0) {
            setActiveMethod(api.methods[0]);
          }
        }
      })
      .catch(error => console.error('Error loading API data:', error));
  }, [apiId]);

  useEffect(() => {
    // 加载API参数
    if (currentApi && currentApi.name_v2) {
      fetch(`/api/config/params?api=${currentApi.name_v2}`)
        .then(response => response.json())
        .then(data => {
          setApiParams(data);
          // 初始化测试参数的默认值
          const defaultParams: Record<string, string> = {};
          if (data.params) {
            data.params.forEach((param: any) => {
              if (param.example) {
                defaultParams[param.name] = param.example;
              }
            });
          }
          setTestParams(defaultParams);
        })
        .catch(error => console.error('Error loading API params:', error));
    }
  }, [apiId, currentApi]);

  // 加载AI模型列表（仅对AI对话API）
  useEffect(() => {
    if (apiId === 'ai-chat') {
      fetch('/api/ai/models')
        .then(response => response.json())
        .then(data => {
          if (data.success && data.data) {
            setAvailableModels(data.data);
          }
        })
        .catch(error => console.error('Error loading AI models:', error));
    }
  }, [apiId]);

  // 加载AI图像模型列表（仅对AI图像API）
  useEffect(() => {
    if (apiId === 'ai-image') {
      fetch('/api/ai/image-models')
        .then(response => response.json())
        .then(data => {
          if (data.success && data.data) {
            setAvailableImageModels(data.data);
          }
        })
        .catch(error => console.error('Error loading AI image models:', error));
    }
  }, [apiId]);

  const getStatusColor = (status: string) => {
    return status === '正常' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
  };

  const handleTestApi = async () => {
    if (!currentApi) return;
    
    try {
      // 使用从 /apis 端点获取的 requestUrl
      let url = currentApi.requestUrl;
      let data;

      if (activeMethod === 'GET' || activeMethod === 'DELETE') {
        // GET和DELETE请求使用查询参数（不进行URL编码，数字类型保持数字格式）
        const params: string[] = [];
        Object.entries(testParams).forEach(([key, value]) => {
          if (key === 'temperature') {
            params.push(`${key}=${parseFloat(value)}`);
          } else if (key === 'max_tokens') {
            params.push(`${key}=${parseInt(value, 10)}`);
          } else {
            params.push(`${key}=${value}`);
          }
        });
        // 添加stream参数
        params.push('stream=false');
        if (params.length > 0) {
          url += '?' + params.join('&');
        }
        
        // 使用XMLHttpRequest避免浏览器自动URL编码
        data = await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open(activeMethod, url, true);
          xhr.setRequestHeader('Content-Type', 'application/json');
          
          xhr.onload = function() {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                resolve(JSON.parse(xhr.responseText));
              } catch {
                resolve({ 
                  error: 'Invalid JSON response',
                  response: xhr.responseText.substring(0, 500) + (xhr.responseText.length > 500 ? '...' : '')
                });
              }
            } else {
              reject(new Error(`HTTP error! status: ${xhr.status}`));
            }
          };
          
          xhr.onerror = function() {
            reject(new Error('Network error'));
          };
          
          xhr.send();
        });
      } else {
        // POST、PUT、PATCH请求使用请求体
        // 转换数字类型的参数
        const processedParams: Record<string, any> = {};
        Object.entries(testParams).forEach(([key, value]) => {
          if (key === 'temperature') {
            processedParams[key] = parseFloat(value);
          } else if (key === 'max_tokens') {
            processedParams[key] = parseInt(value, 10);
          } else {
            processedParams[key] = value;
          }
        });
        // 添加stream参数
        processedParams.stream = false;
        
        const response = await fetch(url, {
          method: activeMethod,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(processedParams)
        });
        
        // 检查响应是否为JSON
        const contentType = response.headers.get('content-type');
        
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          try {
            data = JSON.parse(text);
          } catch {
            data = { 
              error: 'Invalid JSON response',
              response: text.substring(0, 500) + (text.length > 500 ? '...' : '')
            };
          }
        }
      }
      
      setTestResponse(data);
    } catch (error: any) {
      setTestResponse({ error: error.message });
    }
  };

  const handleParamChange = (paramName: string, value: string) => {
    setTestParams(prev => ({
      ...prev,
      [paramName]: value
    }));
  };

  if (!currentApi) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full mx-auto mb-6"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
          <p className="text-xl text-gray-600">加载中...</p>
        </motion.div>
      </div>
    );
  }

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

      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-purple-100 shadow-sm">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <motion.div
              className="flex items-center space-x-3"
              whileHover={{ scale: 1.05 }}
            >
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
                    className={`text-gray-600 hover:text-purple-600 transition-colors relative group ${item === 'API文档' ? 'text-purple-600 font-medium' : ''}`}
                  >
                    {item}
                    <span className={`absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 ${item === 'API文档' ? 'w-full' : 'group-hover:w-full'}`}></span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* 横幅区域 */}
      <section className="relative py-12">
        <div className="container mx-auto px-4 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <Link href="/api-docs" className="inline-flex items-center text-gray-500 hover:text-purple-600 transition-colors mb-6">
              <span className="mr-2">←</span>
              返回API列表
            </Link>
          </motion.div>

          <motion.div
            className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 text-white shadow-lg"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="flex items-center">
              <span className="text-5xl mr-6">{currentApi.icon}</span>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold mb-3">{currentApi.name}</h1>
                <div className="flex flex-wrap items-center gap-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${currentApi.status === '正常' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {currentApi.status}
                  </span>
                  <div className="flex items-center text-white opacity-90">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    积累调用：{currentApi.visits}
                  </div>
                </div>
              </div>
            </div>
            <p className="text-white opacity-95 mt-4 max-w-3xl text-lg leading-relaxed">
              {currentApi.description}
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              {currentApi.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-white/20 backdrop-blur text-white rounded-full text-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 lg:px-8 py-8">
        <motion.div
          className="bg-white rounded-2xl shadow-lg border border-purple-100 overflow-hidden"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          {/* 标签页导航 */}
          <div className="border-b border-purple-100">
            <div className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('doc')}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-all ${
                  activeTab === 'doc'
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                接口文档
              </button>
              <button
                onClick={() => setActiveTab('error')}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-all ${
                  activeTab === 'error'
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                状态码参照
              </button>
              <button
                onClick={() => setActiveTab('code')}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-all ${
                  activeTab === 'code'
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                代码示例
              </button>
            </div>
          </div>

          {/* 标签页内容 */}
          <div className="p-6 md:p-8">
            {activeTab === 'doc' && (
              <div>
                {/* 接口基本信息 */}
                <div className="mb-8">
                  <h3 className="text-xl font-semibold mb-4 text-gray-800">接口信息</h3>
                  <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-purple-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="font-medium text-gray-700">接口地址：</span>
                        <code className="ml-2 text-purple-600 bg-white px-2 py-1 rounded">{currentApi.requestUrl}</code>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">请求方式：</span>
                        <span className="ml-2">{currentApi.methods.join(', ')}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">返回格式：</span>
                        <span className="ml-2">Json</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">接口状态：</span>
                        <span className={`ml-2 px-2 py-1 rounded-full text-xs ${getStatusColor(currentApi.status)}`}>
                          {currentApi.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 请求方法选择 */}
                <div className="mb-8">
                  <h3 className="text-xl font-semibold mb-4 text-gray-800">请求方法</h3>
                  <div className="flex space-x-3 flex-wrap">
                    {currentApi.methods.map(method => (
                      <motion.button
                        key={method}
                        onClick={() => setActiveMethod(method)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className={`px-5 py-2 rounded-full transition-all shadow-sm ${
                          activeMethod === method
                            ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {method}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* 请求参数 */}
                <div className="mb-8">
                  <ApiParamTable 
                    params={apiParams?.params || []}
                    title="请求参数"
                  />
                </div>

                {/* 返回参数 */}
                <div className="mb-8">
                  <ApiParamTable 
                    params={[
                      {
                        name: 'code',
                        type: 'number',
                        required: false,
                        description: '状态码'
                      },
                      {
                        name: 'message',
                        type: 'string',
                        required: false,
                        description: '返回消息'
                      },
                      {
                        name: 'data',
                        type: 'object',
                        required: false,
                        description: '返回数据'
                      }
                    ]}
                    title="返回参数"
                  />
                </div>

                {/* 在线测试 */}
                <div className="mb-8">
                  <h3 className="text-xl font-semibold mb-4 text-gray-800">在线测试</h3>
                  <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-purple-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {apiParams?.params?.map((param: any, index: number) => (
                        <div key={index}>
                          <label className="block text-sm font-medium mb-1.5 text-gray-700">
                            {param.name} 
                            {param.required && <span className="text-red-600"> *</span>}
                          </label>
                          {(param.name === 'model' && apiId === 'ai-chat' && availableModels.length > 0) ? (
                            <select
                              value={testParams[param.name] || ''}
                              onChange={(e) => handleParamChange(param.name, e.target.value)}
                              className="w-full px-4 py-2.5 border border-purple-200 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white shadow-sm"
                            >
                              <option value="">请选择模型</option>
                              {availableModels.map((model: any) => (
                                <option key={model.id} value={model.id}>
                                  {model.name}
                                </option>
                              ))}
                            </select>
                          ) : (param.name === 'model' && apiId === 'ai-image' && availableImageModels.length > 0) ? (
                            <select
                              value={testParams[param.name] || ''}
                              onChange={(e) => handleParamChange(param.name, e.target.value)}
                              className="w-full px-4 py-2.5 border border-purple-200 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white shadow-sm"
                            >
                              <option value="">请选择模型</option>
                              {availableImageModels.map((model: any) => (
                                <option key={model.id} value={model.id}>
                                  {model.name} - {model.description}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={param.type === 'number' ? 'number' : 'text'}
                              value={testParams[param.name] || ''}
                              onChange={(e) => handleParamChange(param.name, e.target.value)}
                              placeholder={param.example || `请输入${param.name}`}
                              className="w-full px-4 py-2.5 border border-purple-200 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white shadow-sm"
                            />
                          )}
                          <p className="text-xs text-gray-500 mt-1">{param.description}</p>
                        </div>
                      ))}
                    </div>
                    <motion.button
                      onClick={handleTestApi}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-7 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-medium rounded-full hover:shadow-lg transition-all shadow-sm"
                    >
                      测试API
                    </motion.button>
                    {testResponse && (
                      <motion.div
                        className="mt-6"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <h4 className="text-md font-semibold mb-3 text-gray-800">响应结果:</h4>
                        {(apiId === 'ai-image' || apiId === '695893af4243696c7294e43e') && testResponse.data?.imageData ? (
                          <div className="space-y-5">
                            <div className="flex justify-center">
                              <img 
                                src={testResponse.data.imageData} 
                                alt="生成的图像" 
                                className="max-w-full h-auto rounded-xl shadow-lg"
                                style={{ maxHeight: '500px' }}
                              />
                            </div>
                            <div className="flex justify-center space-x-4 flex-wrap gap-3">
                              <motion.button 
                                onClick={() => {
                                  if (testResponse.data.imageData) {
                                    const prompt = testResponse.data.prompt || 'image';
                                    const seed = testResponse.data.seed || Date.now();
                                    const filename = `${prompt.substring(0, 10)}_${seed}`;
                                    const link = document.createElement('a');
                                    link.href = testResponse.data.imageData;
                                    link.download = `${filename}.jpg`;
                                    link.click();
                                  }
                                }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-full hover:shadow-lg transition-all"
                              >
                                下载图片 (Base64)
                              </motion.button>
                              {testResponse.data.imageUrl && (
                                <motion.button 
                                  onClick={() => {
                                    if (testResponse.data.imageUrl) {
                                      const prompt = testResponse.data.prompt || 'image';
                                      const seed = testResponse.data.seed || Date.now();
                                      const filename = `${prompt.substring(0, 10)}_${seed}`;
                                      const link = document.createElement('a');
                                      link.href = testResponse.data.imageUrl;
                                      link.download = `${filename}.jpg`;
                                      link.click();
                                    }
                                  }}
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-full hover:shadow-lg transition-all"
                                >
                                  下载图片 (URL)
                                </motion.button>
                              )}
                            </div>
                            {testResponse.data.translatedPrompt && testResponse.data.translatedPrompt !== testResponse.data.prompt && (
                              <div className="bg-blue-50 p-5 rounded-xl border border-blue-100">
                                <p className="text-sm text-gray-700">
                                  <span className="font-medium">原始提示词：</span>{testResponse.data.prompt}
                                </p>
                                <p className="text-sm text-gray-700 mt-2">
                                  <span className="font-medium">翻译后提示词：</span>{testResponse.data.translatedPrompt}
                                </p>
                              </div>
                            )}
                            <details className="bg-gray-900 text-white p-5 rounded-xl">
                              <summary className="cursor-pointer font-medium">查看详细响应</summary>
                              <pre className="mt-3 bg-black text-green-400 p-4 rounded-lg overflow-x-auto text-sm">
                                {JSON.stringify(testResponse, null, 2)}
                              </pre>
                            </details>
                          </div>
                        ) : (
                          <pre className="bg-gray-900 text-green-400 p-5 rounded-xl overflow-x-auto text-sm">
                            {JSON.stringify(testResponse, null, 2)}
                          </pre>
                        )}
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'error' && (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-gray-800">状态码参照</h3>
                <div className="overflow-x-auto rounded-xl border border-purple-100">
                  <table className="min-w-full bg-white">
                    <thead className="bg-gradient-to-r from-indigo-50 to-purple-50">
                      <tr>
                        <th className="py-3 px-6 text-left text-gray-800 font-semibold">状态码</th>
                        <th className="py-3 px-6 text-left text-gray-800 font-semibold">说明</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-6 font-mono text-sm text-purple-600">200</td>
                        <td className="py-3 px-6 text-gray-700">请求成功</td>
                      </tr>
                      <tr className="bg-gray-50 border-b border-purple-100">
                        <td className="py-3 px-6 font-mono text-sm text-purple-600">400</td>
                        <td className="py-3 px-6 text-gray-700">请求参数错误</td>
                      </tr>
                      <tr className="border-b border-purple-100">
                        <td className="py-3 px-6 font-mono text-sm text-purple-600">401</td>
                        <td className="py-3 px-6 text-gray-700">未授权访问</td>
                      </tr>
                      <tr className="bg-gray-50 border-b border-purple-100">
                        <td className="py-3 px-6 font-mono text-sm text-purple-600">404</td>
                        <td className="py-3 px-6 text-gray-700">接口不存在</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-6 font-mono text-sm text-purple-600">500</td>
                        <td className="py-3 px-6 text-gray-700">服务器内部错误</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'code' && (
              <ApiCodeExamples apiUrl={currentApi.requestUrl} method={activeMethod} />
            )}
          </div>
        </motion.div>
      </div>

      <footer className="bg-white border-t border-purple-100 mt-20">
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
};

export default ApiDetailPage;
