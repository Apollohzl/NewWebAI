'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import mermaid from 'mermaid';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  model?: string;
  thinking?: string;
  citations?: string[];
}

const processContentWithCitations = (content: string, citations?: string[]): string => {
  if (!citations || citations.length === 0 || !content) return content;
  
  return content.replace(/\[(\d+)\]/g, (match, num) => {
    const citationIndex = parseInt(num) - 1;
    if (citationIndex >= 0 && citationIndex < citations.length) {
      const url = citations[citationIndex].trim().replace(/^['"\s]|['"\s]$/g, '');
      return `[[${num}]](${url})`;
    }
    return match;
  });
};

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
  const [mermaidChartId, setMermaidChartId] = useState(0);
  const [showThinking, setShowThinking] = useState(false);
  const [expandedMessages, setExpandedMessages] = useState<Record<string, boolean>>({});

  const toggleThinking = (messageId: string) => {
    setExpandedMessages(prev => ({
      ...prev,
      [messageId]: !prev[messageId]
    }));
  };
  
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mermaidInitialized = useRef(false);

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

  // 初始化mermaid
  useEffect(() => {
    if (!mermaidInitialized.current) {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'loose',
        fontFamily: 'system-ui, sans-serif',
      });
      mermaidInitialized.current = true;
    }
    
    // 实时监控并删除body内mermaid创建的警告元素
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) {
            // 检查元素本身
            if (node.id && node.id.startsWith('mermaid')) {
              node.remove();
            }
            if (node.className && typeof node.className === 'string' && node.className.includes('mermaid')) {
              node.remove();
            }
            // 检查子元素
            const hasMermaidChild = node.querySelector('[class*="mermaid"], [id^="mermaid"]');
            if (hasMermaidChild) {
              node.remove();
            }
          }
        });
      });
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    return () => observer.disconnect();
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

    cleanupAllMermaidElements();

    setTimeout(() => {
      cleanupAllMermaidElements();
    }, 100);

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
      citations: [],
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
            reasoning_effort: showThinking ? 'medium' : undefined,
          }),
      });

      if (!response.ok) throw new Error('API request failed');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let citations: string[] = [];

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

                // 提取citations
                if (data.citations && Array.isArray(data.citations)) {
                  citations = [...new Set([...citations, ...data.citations])];
                  setMessages(prev => prev.map(m => 
                    m.id === assistantMessageId
                      ? { ...m, citations }
                      : m
                  ));
                }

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
      setTimeout(() => {
        cleanupAllMermaidElements();
      }, 1000);
    }
  };

  // 快捷提示
  const quickPrompts = [
    '帮我写一段Python代码',
    '解释一下什么是机器学习',
    '给我推荐一些好书',
    '写一篇关于AI的文章',
  ];

  // 清理页面上所有旧的mermaid容器
  const cleanupOldMermaidContainers = () => {
    const oldContainers = document.querySelectorAll('div[id^="mermaid-chart-"]');
    oldContainers.forEach(container => {
      if (container.parentElement) {
        container.parentElement.remove();
      }
    });
  };

  // 清理页面内所有mermaid相关的残留元素
  const cleanupAllMermaidElements = () => {
    const containers = document.querySelectorAll('[id^="mermaid-chart-"]');
    containers.forEach(container => {
      const parent = container.parentElement;
      if (parent) {
        parent.remove();
      }
    });
    
    const mermaidElements = document.querySelectorAll('.mermaid-chart');
    mermaidElements.forEach(el => {
      const parent = el.parentElement;
      if (parent) {
        parent.remove();
      }
    });

    const mermaidWrappers = document.querySelectorAll('.mermaid-wrapper');
    mermaidWrappers.forEach(wrapper => {
      wrapper.remove();
    });

    const mermaidErrors = document.querySelectorAll('.mermaid-error-container');
    mermaidErrors.forEach(error => {
      error.remove();
    });

    if (typeof document !== 'undefined') {
      const body = document.body;
      const allChildren = body.querySelectorAll('*');
      allChildren.forEach(child => {
        if (child.id && child.id.startsWith('mermaid-chart-')) {
          child.remove();
        }
        if (child.className && typeof child.className === 'string' && child.className.includes('mermaid')) {
          child.remove();
        }
      });

      const svgElements = body.querySelectorAll('svg');
      svgElements.forEach(svg => {
        const parent = svg.parentElement;
        if (parent && parent.className && typeof parent.className === 'string' && parent.className.includes('mermaid')) {
          parent.remove();
        }
      });

      const foreignObjects = body.querySelectorAll('foreignObject');
      foreignObjects.forEach(fo => {
        const parent = fo.parentElement;
        if (parent && parent.tagName === 'svg') {
          const svgParent = parent.parentElement;
          if (svgParent && svgParent.className && typeof svgParent.className === 'string' && svgParent.className.includes('mermaid')) {
            svgParent.remove();
          }
        }
      });
    }
  };

  // Mermaid图表组件
  const MermaidChart = ({ code }: { code: string }) => {
    const chartRef = useRef<HTMLDivElement>(null);
    const [hasError, setHasError] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [isComplete, setIsComplete] = useState(false);
    const [renderAttempted, setRenderAttempted] = useState(false);
    const chartIdRef = useRef<string>(`mermaid-chart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
    
    useEffect(() => {
      const timer = setTimeout(() => {
        setIsComplete(true);
      }, 500);
      
      return () => clearTimeout(timer);
    }, [code]);
    
    useEffect(() => {
      const renderMermaid = async () => {
        if (chartRef.current && code && isComplete && !renderAttempted) {
          setRenderAttempted(true);
          
          try {
            setHasError(false);
            setErrorMsg('');
            
            if (chartRef.current) {
              chartRef.current.innerHTML = '';
            }
            
            mermaid.initialize({ 
              startOnLoad: false,
              theme: 'dark',
              securityLevel: 'loose'
            });
            
            // 创建一个临时元素用于渲染
            const tempDiv = document.createElement('div');
            tempDiv.id = chartIdRef.current;
            tempDiv.style.display = 'none';
            document.body.appendChild(tempDiv);
            
            try {
              const result = await mermaid.render(chartIdRef.current, code);
              
              if (result.svg.includes('error-icon') || result.svg.includes('Syntax error')) {
                const errorMatch = result.svg.match(/<text[^>]*class="error-text"[^>]*>([^<]*)<\/text>/g);
                let errorText = '语法错误';
                if (errorMatch && errorMatch.length > 0) {
                  const errorTexts = errorMatch.map(match => {
                    const textMatch = match.match(/<text[^>]*class="error-text"[^>]*>([^<]*)<\/text>/);
                    return textMatch ? textMatch[1] : '';
                  }).filter(text => text.trim());
                  if (errorTexts.length > 0) {
                    errorText = errorTexts.join(' - ');
                  }
                }
                setErrorMsg(errorText);
                throw new Error('Mermaid渲染错误: ' + errorText);
              }
              
              if (chartRef.current) {
                chartRef.current.innerHTML = result.svg;
              }
            } finally {
              // 清理临时元素
              if (tempDiv && tempDiv.parentNode) {
                tempDiv.parentNode.removeChild(tempDiv);
              }
            }
          } catch (error) {
            console.error('Mermaid渲染失败:', error);
            setHasError(true);
            if (error instanceof Error) {
              setErrorMsg(error.message);
            }
          }
        }
      };
      
      if (isComplete && !renderAttempted) {
        renderMermaid();
      }
    }, [code, isComplete, renderAttempted]);
    
    if (hasError) {
      return (
        <div className="my-4 mermaid-error-container">
          <div className="p-4 bg-red-900/20 border border-red-800 rounded-md mb-2">
            <p className="text-sm text-red-400">{errorMsg}</p>
          </div>
          <pre className="p-4 bg-slate-800 border border-slate-600 rounded-md overflow-x-auto text-xs text-slate-300 whitespace-pre-wrap">{code}</pre>
        </div>
      );
    }
    
    if (!isComplete) {
      return (
        <div className="my-4 p-4 bg-slate-800 border border-slate-600 rounded-md overflow-x-auto">
          <pre className="text-xs text-slate-400 whitespace-pre-wrap">{code}</pre>
        </div>
      );
    }
    
    return (
      <div className="mermaid-wrapper">
        <div ref={chartRef} id={chartIdRef.current} className="mermaid-chart overflow-auto" />
      </div>
    );
  };

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 主内容区 */}
      <div className="flex flex-col h-full">
        {/* 顶部导航栏 */}
        <header className="bg-slate-800/80 backdrop-blur border-b border-slate-700 px-4 py-3 sticky top-0 z-30">
          <div className="flex items-center justify-between max-w-5xl mx-auto">
            <div className="flex items-center gap-4">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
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
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-700/30 rounded-lg">
                <span className="text-xs text-slate-400">思考</span>
                <button
                  onClick={() => setShowThinking(!showThinking)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    showThinking ? 'bg-blue-600' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      showThinking ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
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
                          {/* Citations 显示 */}
                          {message.citations && message.citations.length > 0 && (
                            <div className="mb-3 p-3 bg-gradient-to-r from-blue-900/30 to-indigo-900/30 rounded-lg border border-blue-700/50">
                              <div className="text-xs text-blue-300 mb-2 font-semibold">参考资料</div>
                              <div className="flex flex-wrap gap-2">
                                {message.citations.map((citation, index) => {
                                  let displayText = citation;
                                  try {
                                    const url = new URL(citation);
                                    displayText = url.hostname + url.pathname;
                                    if (displayText.length > 25) {
                                      displayText = displayText.substring(0, 25) + '...';
                                    }
                                  } catch {}
                                  return (
                                    <a
                                      key={index}
                                      href={citation}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2 py-1 bg-slate-800 rounded-md border border-slate-600 hover:bg-slate-700 transition-colors text-xs text-blue-300 max-w-[150px]"
                                      title={citation}
                                    >
                                      <span className="w-4 h-4 flex items-center justify-center bg-blue-600 text-white rounded-full text-[10px] font-bold flex-shrink-0">{index + 1}</span>
                                      <span className="truncate">{displayText}</span>
                                    </a>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* 思考内容 */}
                          {message.thinking && (
                            <div className="mb-3 border border-slate-600 rounded-lg overflow-hidden">
                              <div className="bg-slate-700/50 border-b border-slate-600 px-3 py-2 flex items-center justify-between">
                                <div className="text-xs text-slate-400 flex items-center gap-1">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707.707M4.636 17.364l-.707.707" />
                                  </svg>
                                  思考过程
                                </div>
                                <button
                                  onClick={() => toggleThinking(message.id)}
                                  className="text-xs text-slate-400 hover:text-slate-300"
                                >
                                  {expandedMessages[message.id] !== false ? '收起' : '展开'}
                                </button>
                              </div>
                              {expandedMessages[message.id] !== false && (
                                <div className="p-3">
                                  <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    rehypePlugins={[rehypeRaw]}
                                    components={{
                                      code({ node, inline, className, children, ...props }: any) {
                                        const match = /language-(\w+)/.exec(className || '');
                                        if (!inline && match && match[1] === 'mermaid') {
                                          const codeContent = String(children).replace(/\n$/, '');
                                          return (
                                            <div className="my-3 rounded-lg overflow-hidden bg-slate-900/80 border border-slate-700">
                                              <div className="p-4 bg-white dark:bg-slate-800">
                                                <MermaidChart code={codeContent} />
                                              </div>
                                            </div>
                                          );
                                        }
                                        return inline ? (
                                          <code className={`px-1 py-0.5 bg-slate-600/50 rounded text-xs font-mono ${className}`} {...props}>{children}</code>
                                        ) : (
                                          <pre className="my-3 p-3 bg-slate-900/50 rounded-lg overflow-x-auto">
                                            <code className={className} {...props}>{children}</code>
                                          </pre>
                                        );
                                      },
                                      pre({ children }: any) {
                                        return <div className="my-3">{children}</div>;
                                      },
                                      p: ({ children }: any) => <p className="mb-2 last:mb-0">{children}</p>,
                                      ul: ({ children }: any) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
                                      ol: ({ children }: any) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
                                      li: ({ children }: any) => <li className="text-xs">{children}</li>,
                                      blockquote: ({ children }: any) => <blockquote className="border-l-2 border-blue-500/50 pl-3 py-1 my-2 bg-blue-500/10 rounded text-xs">{children}</blockquote>,
                                      h1: ({ children }: any) => <h1 className="text-lg font-bold mb-2">{children}</h1>,
                                      h2: ({ children }: any) => <h2 className="text-md font-bold mb-2">{children}</h2>,
                                      h3: ({ children }: any) => <h3 className="text-sm font-bold mb-1">{children}</h3>,
                                      a: ({ href, children }: any) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:text-blue-200 underline text-xs">{children}</a>,
                                    }}
                                  >
                                    {message.thinking}
                                  </ReactMarkdown>
                                </div>
                              )}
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
                                  const codeContent = String(children).replace(/\n$/, '');
                                  
                                  // 处理mermaid图表
                                  if (!inline && match && match[1] === 'mermaid') {
                                    return (
                                      <div className="my-3 rounded-lg overflow-hidden bg-slate-900/80 border border-slate-700">
                                        <div className="flex items-center justify-between px-4 py-2 bg-slate-800/80 border-b border-slate-700">
                                          <span className="text-xs text-slate-400 font-mono">mermaid</span>
                                          <button
                                            onClick={() => navigator.clipboard.writeText(codeContent)}
                                            className="text-xs text-slate-400 hover:text-white"
                                          >
                                            复制
                                          </button>
                                        </div>
                                        <div className="p-4 bg-white dark:bg-slate-800">
                                          <MermaidChart code={codeContent} />
                                        </div>
                                      </div>
                                    );
                                  }
                                  
                                  return !inline && match ? (
                                    <div className="my-3 rounded-lg overflow-hidden bg-slate-900/80 border border-slate-700">
                                      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/80 border-b border-slate-700">
                                        <span className="text-xs text-slate-400 font-mono">{match[1]}</span>
                                        <button
                                          onClick={() => navigator.clipboard.writeText(codeContent)}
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
                              {processContentWithCitations(message.content, message.citations)}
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
