'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  model?: string;
  thinking?: string;
}

interface Model {
  name: string;
  description: string;
  aliases?: string[];
  context_length?: number;
  input_modalities?: string[];
  output_modalities?: string[];
}

export default function NewChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [currentModel, setCurrentModel] = useState('openai');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState('2000');
  const [balance, setBalance] = useState<number>(0);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showApiFeatures, setShowApiFeatures] = useState(false);
  
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(event.target as Node)) {
        setIsModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 自动调整textarea高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  }, [input]);

  // 获取模型列表
  useEffect(() => {
    fetch('/api/ai/models')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          setModels(data.data);
        }
      })
      .catch(err => console.error('Failed to load models:', err));
  }, []);

  // 获取余额
  const fetchBalance = async () => {
    try {
      const res = await fetch('https://hzliflow.ken520.top/api/account/balance');
      if (res.ok) {
        const data = await res.json();
        if (data.balance !== undefined) {
          setBalance(data.balance);
        }
      }
    } catch (err) {
      console.error('Failed to fetch balance:', err);
    }
  };

  useEffect(() => {
    fetchBalance();
  }, []);

  // 发送消息
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
      model: currentModel,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    const assistantMessageId = (Date.now() + 1).toString();
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      model: currentModel,
    };
    setMessages([...newMessages, assistantMessage]);

    try {
      const numMaxTokens = parseInt(maxTokens);
      const finalMaxTokens = isNaN(numMaxTokens) || numMaxTokens < 1000 ? 1000 : numMaxTokens;

      const response = await fetch('/api/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: currentModel,
          messages: newMessages.map(m => ({
            role: m.role,
            content: m.content,
          })),
          temperature,
          max_tokens: finalMaxTokens,
          stream: true,
        }),
      });

      if (!response.ok) throw new Error('API request failed');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const jsonStr = line.slice(6).trim();
              if (jsonStr === '[DONE]') continue;

              try {
                const data = JSON.parse(jsonStr);
                const delta = data.choices?.[0]?.delta;

                if (delta?.content) {
                  fullContent += delta.content;
                  setMessages(prev => prev.map(m => 
                    m.id === assistantMessageId
                      ? { ...m, content: fullContent }
                      : m
                  ));
                }

                if (delta?.reasoning_content) {
                  const thinkingContent = (assistantMessage.thinking || '') + delta.reasoning_content;
                  setMessages(prev => prev.map(m => 
                    m.id === assistantMessageId
                      ? { ...m, thinking: thinkingContent }
                      : m
                  ));
                }
              } catch (e) {
                // 忽略解析错误
              }
            }
          }
        }
      }
    } catch (err) {
      console.error('Error:', err);
      setMessages(prev => prev.map(m => 
        m.id === assistantMessageId
          ? { ...m, content: '抱歉，发生了错误，请稍后重试。' }
          : m
      ));
    } finally {
      setIsLoading(false);
      fetchBalance();
    }
  };

  // 快捷提示
  const quickPrompts = [
    '帮我写一段Python代码',
    '解释一下什么是机器学习',
    '给我推荐一些好书',
    '写一篇关于AI的文章',
  ];

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 侧边栏 */}
      <div className={`fixed inset-y-0 left-0 z-40 w-72 bg-slate-800/95 backdrop-blur border-r border-slate-700 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300`}>
        <div className="p-4 border-b border-slate-700">
          <Link href="/" className="flex items-center gap-3 text-white hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <img src="/logo.png" alt="Logo" className="w-8 h-8" />
            </div>
            <div>
              <span className="font-bold text-lg">NewWebAI</span>
              <div className="text-xs text-slate-400">Chat Interface</div>
            </div>
          </Link>
        </div>

        <div className="p-4">
          <button
            onClick={() => {
              setMessages([]);
              setIsSidebarOpen(false);
            }}
            className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新对话
          </button>
        </div>

        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-sm font-medium text-slate-400">快捷功能</span>
          </div>
          <button
            onClick={() => setShowApiFeatures(!showApiFeatures)}
            className="w-full py-2 px-3 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg text-sm flex items-center gap-2 transition-colors"
          >
            <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            API功能演示
          </button>
          <Link
            href="/api-docs/chat-completions"
            className="w-full py-2 px-3 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg text-sm flex items-center gap-2 transition-colors"
          >
            <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            API文档
          </Link>
        </div>

        {/* API功能演示 */}
        {showApiFeatures && (
          <div className="px-4 pb-4">
            <div className="bg-slate-700/30 rounded-xl p-4 space-y-3">
              <h4 className="text-sm font-semibold text-white mb-3">API功能演示</h4>
              <button
                onClick={() => setInput('使用stream参数，给我讲一个故事')}
                className="w-full text-left px-3 py-2 bg-slate-600/30 hover:bg-slate-600/50 text-slate-300 rounded-lg text-sm"
              >
                📡 流式输出
              </button>
              <button
                onClick={() => setInput('使用JSON schema返回格式，给我3个水果的信息')}
                className="w-full text-left px-3 py-2 bg-slate-600/30 hover:bg-slate-600/50 text-slate-300 rounded-lg text-sm"
              >
                📊 结构化输出
              </button>
              <button
                onClick={() => setInput('用reasoning_effort分析一下什么是深度学习')}
                className="w-full text-left px-3 py-2 bg-slate-600/30 hover:bg-slate-600/50 text-slate-300 rounded-lg text-sm"
              >
                🧠 推理模式
              </button>
            </div>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700">
          <div className="bg-gradient-to-r from-green-600/20 to-blue-600/20 rounded-xl p-3 border border-green-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-slate-400">余额</span>
              </div>
              <span className="text-xl font-bold text-green-400">
                {balance.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col md:ml-0">
        {/* 顶部导航栏 */}
        <header className="bg-slate-800/80 backdrop-blur border-b border-slate-700 px-4 py-3 sticky top-0 z-30">
          <div className="flex items-center justify-between max-w-5xl mx-auto">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="md:hidden p-2 hover:bg-slate-700 rounded-lg text-slate-300"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <Link href="/" className="hidden md:flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <img src="/logo.png" alt="Logo" className="w-6 h-6" />
                </div>
                <span className="text-white font-semibold">AI Chat</span>
              </Link>

              {/* 模型选择器 */}
              <div className="relative" ref={modelMenuRef}>
                <button
                  onClick={() => setIsModelMenuOpen(!isModelMenuOpen)}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-700 text-white rounded-xl border border-slate-600 transition-all"
                >
                  <div className="text-left">
                    <div className="text-sm font-medium truncate max-w-[150px]">
                      {currentModel.length > 6 ? currentModel.slice(0, 6) + '...' : currentModel}
                    </div>
                    <div className="text-xs text-slate-400">选择模型</div>
                  </div>
                  <svg className={`w-4 h-4 text-slate-400 transition-transform ${isModelMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isModelMenuOpen && (
                  <div className="absolute top-full left-0 mt-2 w-72 bg-slate-800 border border-slate-600 rounded-xl shadow-2xl overflow-hidden z-50">
                    <div className="p-2 max-h-80 overflow-y-auto">
                      {models.map((model) => (
                        <button
                          key={model.name}
                          onClick={() => {
                            setCurrentModel(model.name);
                            setIsModelMenuOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left rounded-lg transition-all ${
                            currentModel === model.name
                              ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30'
                              : 'hover:bg-slate-700/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm font-medium text-white">{model.name}</div>
                              <div className="text-xs text-slate-400 mt-0.5">{model.description}</div>
                            </div>
                            {currentModel === model.name && (
                              <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-700/30 rounded-lg">
                <span className="text-xs text-slate-400">余额:</span>
                <span className="text-sm font-semibold text-green-400">{balance.toFixed(2)}</span>
              </div>
              <Link
                href="/"
                className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg text-sm transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                返回首页
              </Link>
            </div>
          </div>
        </header>

        {/* 消息区域 */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-4 py-6">
            {messages.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-24 h-24 mx-auto mb-8 bg-gradient-to-br from-blue-500/20 to-purple-600/20 rounded-3xl flex items-center justify-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
                    <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-4l-4 4" />
                    </svg>
                  </div>
                </div>
                <h1 className="text-3xl font-bold text-white mb-4">欢迎使用 AI Chat</h1>
                <p className="text-slate-400 mb-8 max-w-md mx-auto">
                  使用最新的 API v1 接口，体验流畅的 AI 对话服务
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto mb-8">
                  {quickPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => setInput(prompt)}
                      className="px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700 text-white rounded-xl text-left transition-all hover:border-slate-600"
                    >
                      <div className="text-sm">{prompt}</div>
                    </button>
                  ))}
                </div>

                {/* API特性卡片 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
                  <div className="p-4 bg-gradient-to-br from-blue-600/10 to-blue-700/10 border border-blue-500/20 rounded-xl">
                    <div className="text-2xl mb-2">📡</div>
                    <h3 className="text-white font-medium mb-1">流式输出</h3>
                    <p className="text-xs text-slate-400">实时接收 AI 响应内容</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-purple-600/10 to-purple-700/10 border border-purple-500/20 rounded-xl">
                    <div className="text-2xl mb-2">🧠</div>
                    <h3 className="text-white font-medium mb-1">推理模式</h3>
                    <p className="text-xs text-slate-400">查看 AI 的思考过程</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-green-600/10 to-green-700/10 border border-green-500/20 rounded-xl">
                    <div className="text-2xl mb-2">📊</div>
                    <h3 className="text-white font-medium mb-1">多模型支持</h3>
                    <p className="text-xs text-slate-400">多种模型供您选择</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] md:max-w-[75%] ${
                        message.role === 'user'
                          ? 'bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl rounded-tr-sm'
                          : 'bg-slate-800/80 border border-slate-700 rounded-2xl rounded-tl-sm'
                      } p-4 shadow-lg`}
                    >
                      {/* 用户消息 */}
                      {message.role === 'user' && (
                        <div className="text-white whitespace-pre-wrap">{message.content}</div>
                      )}

                      {/* AI消息 */}
                      {message.role === 'assistant' && (
                        <div>
                          {/* 思考内容 */}
                          {message.thinking && (
                            <div className="mb-3 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707.707M4.636 17.364l-.707.707" />
                                </svg>
                                思考中...
                              </div>
                              <div className="text-sm text-slate-300 whitespace-pre-wrap">{message.thinking}</div>
                            </div>
                          )}

                          {/* 主内容 */}
                          <div className="text-slate-100">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              rehypePlugins={[rehypeRaw]}
                              components={{
                                code({ node, inline, className, children, ...props }: any) {
                                  const match = /language-(\w+)/.exec(className || '');
                                  return !inline && match ? (
                                    <div className="my-3 rounded-lg overflow-hidden bg-slate-900/80 border border-slate-700">
                                      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/80 border-b border-slate-700">
                                        <span className="text-xs text-slate-400 font-mono">{match[1]}</span>
                                        <button
                                          onClick={() => navigator.clipboard.writeText(String(children))}
                                          className="text-xs text-slate-400 hover:text-white"
                                        >
                                          复制
                                        </button>
                                      </div>
                                      <pre className="p-4 overflow-x-auto">
                                        <code className={className} {...props}>{children}</code>
                                      </pre>
                                    </div>
                                  ) : (
                                    <code className={`px-1 py-0.5 bg-slate-700/50 rounded text-sm font-mono ${className}`} {...props}>{children}</code>
                                  );
                                },
                                pre({ children }: any) {
                                  return <div className="my-3">{children}</div>;
                                },
                                p: ({ children }: any) => <p className="mb-3 last:mb-0">{children}</p>,
                                ul: ({ children }: any) => <ul className="list-disc list-inside mb-3 space-y-1">{children}</ul>,
                                ol: ({ children }: any) => <ol className="list-decimal list-inside mb-3 space-y-1">{children}</ol>,
                                li: ({ children }: any) => <li className="text-sm">{children}</li>,
                                blockquote: ({ children }: any) => <blockquote className="border-l-2 border-blue-500/50 pl-4 py-1 my-3 bg-blue-500/10 rounded">{children}</blockquote>,
                                h1: ({ children }: any) => <h1 className="text-xl font-bold mb-3">{children}</h1>,
                                h2: ({ children }: any) => <h2 className="text-lg font-bold mb-3">{children}</h2>,
                                h3: ({ children }: any) => <h3 className="text-md font-bold mb-2">{children}</h3>,
                                table: ({ children }: any) => <div className="overflow-x-auto my-3"><table className="w-full border-collapse border border-slate-600 rounded-lg">{children}</table></div>,
                                thead: ({ children }: any) => <thead className="bg-slate-700/50">{children}</thead>,
                                th: ({ children }: any) => <th className="border border-slate-600 px-3 py-2 text-left text-sm">{children}</th>,
                                td: ({ children }: any) => <td className="border border-slate-600 px-3 py-2 text-sm">{children}</td>,
                                a: ({ href, children }: any) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">{children}</a>,
                              }}
                            >
                              {message.content}
                            </ReactMarkdown>
                          </div>

                          {/* 底部信息 */}
                          <div className="mt-3 pt-3 border-t border-slate-700 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span>{message.timestamp.toLocaleTimeString()}</span>
                              {message.model && <span>- {message.model}</span>}
                            </div>
                            <button
                              onClick={() => navigator.clipboard.writeText(message.content)}
                              className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                              复制
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-800/80 border border-slate-700 rounded-2xl rounded-tl-sm p-4 shadow-lg">
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1.5">
                          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                        <span className="text-xs text-slate-400">AI 正在思考...</span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* 底部输入区 */}
        <footer className="bg-slate-800/80 backdrop-blur border-t border-slate-700 px-4 py-4">
          <div className="max-w-5xl mx-auto">
            {/* 参数控制 */}
            <div className="flex flex-wrap items-center gap-4 mb-3 pb-3 border-b border-slate-700/50">
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 w-16">Temperature</label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-32 h-1.5 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <span className="text-xs text-slate-300 w-8">{temperature.toFixed(1)}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 w-12">Max Tokens</label>
                <input
                  type="text"
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(e.target.value)}
                  className="w-20 px-2 py-1 text-sm bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* 输入框 */}
            <div className="flex gap-3 items-end">
              <div className="flex-1 bg-slate-700/50 border border-slate-600 rounded-2xl focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/30 transition-all">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="输入你的消息... (Shift+Enter换行)"
                  className="w-full px-4 py-3 bg-transparent text-white placeholder-slate-400 focus:outline-none resize-none text-sm"
                  rows={1}
                />
              </div>
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
                className={`p-3 rounded-xl text-white transition-all ${
                  !input.trim() || isLoading
                    ? 'bg-slate-600 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 hover:shadow-lg hover:shadow-blue-500/20'
                }`}
              >
                {isLoading ? (
                  <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
