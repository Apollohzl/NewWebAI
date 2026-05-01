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
  isComplete?: boolean;
}

async function generateHash(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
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

// DrawCommandParser 组件 - 处理绘图和视频生成命令
const DrawCommandParser = ({ content, citations }: { content: string, citations?: string[] }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [imageData, setImageData] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; details?: string } | null>(null);
  const [showFullImage, setShowFullImage] = useState(false);
  const [isVideo, setIsVideo] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [rawCommand, setRawCommand] = useState<string>('');
  const processedHashesRef = useRef<Set<string>>(new Set());
  const isProcessingRef = useRef<boolean>(false);
  const commandProcessedRef = useRef<boolean>(false);

  useEffect(() => {
    const processDrawCommand = async () => {
      if (isProcessingRef.current || commandProcessedRef.current) {
        return;
      }

      const drawMatch = content.match(/<draw>([\s\S]*?)<\/draw>/);
      const videoMatch = content.match(/<v>([\s\S]*?)<\/v>/);

      if (!drawMatch && !videoMatch) {
        return;
      }

      setTimeout(async () => {
        if (commandProcessedRef.current) return;
        
        isProcessingRef.current = true;

        if (drawMatch) {
          const drawCommand = drawMatch[1].trim();
          const fullCommand = `<draw>${drawCommand}</draw>`;
          setRawCommand(fullCommand);
          const commandHash = await generateHash(drawCommand);
          
          if (processedHashesRef.current.has(commandHash)) {
            isProcessingRef.current = false;
            return;
          }
          processedHashesRef.current.add(commandHash);
          commandProcessedRef.current = true;

          const params: any = { seed: -1 };
          const lines = drawCommand.split(',');
          lines.forEach(line => {
            const trimmedLine = line.trim();
            if (trimmedLine) {
              const colonIndex = trimmedLine.indexOf(':');
              if (colonIndex > 0) {
                const key = trimmedLine.substring(0, colonIndex).trim();
                let value = trimmedLine.substring(colonIndex + 1).trim();
                value = value.replace(/^["']|["']$/g, '');
                value = value.replace(/["']*$/, '');
                if (key !== 'seed') params[key] = value;
              }
            }
          });

          if (!params.prompt) params.prompt = '';
          if (!params.model) params.model = 'zimage';
          if (!params.style) params.style = '';
          if (!params.width) params.width = '512';
          if (!params.height) params.height = '512';

          params.seed = -1;
          setIsVideo(false);
          await generateMedia(params);
        } else if (videoMatch) {
          const videoCommand = videoMatch[1].trim();
          const fullCommand = `<v>${videoCommand}</v>`;
          setRawCommand(fullCommand);
          const commandHash = await generateHash(videoCommand);
          
          if (processedHashesRef.current.has(commandHash)) {
            isProcessingRef.current = false;
            return;
          }
          processedHashesRef.current.add(commandHash);
          commandProcessedRef.current = true;

          const params: any = { seed: -1, model: 'ltx-2', audio: true };
          const lines = videoCommand.split(',');
          lines.forEach(line => {
            const trimmedLine = line.trim();
            if (trimmedLine) {
              const colonIndex = trimmedLine.indexOf(':');
              if (colonIndex > 0) {
                const key = trimmedLine.substring(0, colonIndex).trim();
                let value = trimmedLine.substring(colonIndex + 1).trim();
                value = value.replace(/^["']|["']$/g, '');
                value = value.replace(/["']*$/, '');
                if (key !== 'seed' && key !== 'model' && key !== 'audio') params[key] = value;
              }
            }
          });

          if (!params.prompt) params.prompt = '';
          if (!params.width) params.width = '1280';
          if (!params.height) params.height = '720';
          if (!params.duration) params.duration = '4';

          params.seed = -1;
          setIsVideo(true);
          await generateMedia(params);
        }

        isProcessingRef.current = false;
      }, 1000);
    };

    processDrawCommand();
  }, [content]);

  const generateMedia = async (params: any) => {
    setIsLoading(true);
    setError(null);

    try {
      const url = new URL('https://hzliflow.ken520.top/api/ai-image');
      url.searchParams.append('prompt', params.prompt || '');
      url.searchParams.append('model', params.model || 'zimage');
      url.searchParams.append('style', params.style || '');
      if (params.model === 'zimage') {
        url.searchParams.append('width', params.width || '512');
        url.searchParams.append('height', params.height || '512');
      }
      url.searchParams.append('seed', '-1');
      
      // 视频特定参数
      if (params.model === 'ltx-2') {
        url.searchParams.append('audio', 'true');
        url.searchParams.append('width', params.width || '1280');
        url.searchParams.append('height', params.height || '720');
        if (params.duration) {
          url.searchParams.append('duration', params.duration);
        }
      }

      const response = await fetch(url.toString());
      const data = await response.json();

      if (data.success && data.data) {
        setImageData(data.data.imageData || null);
        setImageUrl(data.data.imageUrl || null);
      } else {
        setError({
          message: (isVideo ? '视频' : '图像') + '生成失败: ' + (data.error?.message || '未知错误'),
          details: data.error?.details || ''
        });
      }
    } catch (err) {
      console.error((isVideo ? '视频' : '图像') + '生成失败:', err);
      setError({
        message: (isVideo ? '视频' : '图像') + '生成失败: 网络错误',
        details: (err as Error).message || ''
      });
    } finally {
      setIsLoading(false);
      isProcessingRef.current = false;
    }
  };

  const downloadMedia = () => {
    if (imageData) {
      const link = document.createElement('a');
      link.href = imageData;
      link.download = (isVideo ? 'video' : 'image') + '_' + Date.now() + (isVideo ? '.mp4' : '.jpg');
      link.click();
    } else if (imageUrl) {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = (isVideo ? 'video' : 'image') + '_' + Date.now() + (isVideo ? '.mp4' : '.jpg');
      link.click();
    }
  };

  const hasDrawCommand = content.includes('<draw>');
  const hasVideoCommand = content.includes('<v>');

  if (!hasDrawCommand && !hasVideoCommand) {
    return (
      <div className="markdown-content">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]}
          components={{
            h1: ({node, ...props}) => <h1 className="text-xl font-bold text-white mb-3 mt-4" {...props} />,
            h2: ({node, ...props}) => <h2 className="text-lg font-bold text-white mb-3 mt-4" {...props} />,
            h3: ({node, ...props}) => <h3 className="text-base font-bold text-white mb-2 mt-3" {...props} />,
            p: ({node, ...props}) => <p className="text-sm text-slate-200 mb-2 leading-relaxed" {...props} />,
            strong: ({node, ...props}) => <strong className="font-bold text-white" {...props} />,
            em: ({node, ...props}) => <em className="italic" {...props} />,
            ul: ({node, ...props}) => <ul className="list-disc list-inside mb-2 space-y-1" {...props} />,
            ol: ({node, ...props}) => <ol className="list-decimal list-inside mb-2 space-y-1" {...props} />,
            li: ({node, ...props}) => <li className="text-sm text-slate-300" {...props} />,
            blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-blue-500/50 pl-4 py-2 my-2 bg-blue-500/10 rounded text-sm text-slate-300" {...props} />,
            code: ({node, className, children, ...props}) => {
              const match = /language-(\w+)/.exec(className || '');
              if (match && match[1] === 'mermaid') {
                return <pre className="my-3 p-3 bg-slate-800 rounded-lg overflow-x-auto text-xs"><code>{String(children).replace(/^\n|\n$/g, '')}</code></pre>;
              }
              return <code className="bg-slate-700/50 px-1 py-0.5 rounded text-xs font-mono break-all" {...props}>{children}</code>;
            },
            pre: ({node, children, ...props}) => {
              return <pre className="overflow-x-auto bg-slate-800 text-slate-200 p-4 rounded-lg my-3 text-xs" {...props}>{children}</pre>;
            },
            table: ({node, ...props}) => <table className="min-w-full border border-slate-600 my-3 text-xs" {...props} />,
            thead: ({node, ...props}) => <thead className="bg-slate-700/50" {...props} />,
            tbody: ({node, ...props}) => <tbody {...props} />,
            tr: ({node, ...props}) => <tr className="border-b border-slate-600" {...props} />,
            th: ({node, ...props}) => <th className="px-2 py-1 border border-slate-600 text-left font-semibold text-white" {...props} />,
            td: ({node, ...props}) => <td className="px-2 py-1 border border-slate-600 break-words text-slate-300" {...props} />,
            a: ({node, ...props}) => <a className="text-blue-400 hover:text-blue-300 underline" target="_blank" rel="noopener noreferrer" {...props} />,
            hr: ({node, ...props}) => <hr className="border-slate-600 my-4" {...props} />,
          }}
        >
          {processContentWithCitations(content, citations)}
        </ReactMarkdown>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="hidden">{content}</div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-8 space-y-4">
          <div className="relative w-48 h-3 bg-slate-700 rounded-full overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-pink-500 via-red-500 via-orange-500 via-yellow-500 via-green-500 via-cyan-500 via-blue-500 to-purple-500 animate-liquid"></div>
          </div>
          <div className="text-sm text-slate-400 relative">
            <span className="animate-pulse">正在生成{isVideo ? '视频' : '图片'}</span>
            <span className="animate-bounce inline-block ml-1">...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-900/20 rounded-lg overflow-hidden border border-red-800">
          <div className="flex border-b border-red-800">
            <button
              onClick={() => setShowPrompt(false)}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                !showPrompt ? 'bg-red-900/30 text-red-400' : 'text-red-500 hover:bg-red-900/30'
              }`}
            >
              报错内容
            </button>
            <button
              onClick={() => setShowPrompt(true)}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                showPrompt ? 'bg-red-900/30 text-red-400' : 'text-red-500 hover:bg-red-900/30'
              }`}
            >
              请求提示词内容
            </button>
          </div>
          <div className="p-4">
            {showPrompt ? (
              <div className="space-y-3">
                <div className="bg-slate-900 text-slate-100 p-3 rounded-md font-mono text-xs whitespace-pre-wrap break-all">
                  {rawCommand}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(rawCommand).then(() => {
                      alert('命令已复制到剪贴板');
                    });
                  }}
                  className="w-full py-2 bg-slate-700 text-white rounded-md hover:bg-slate-600 transition-colors text-sm"
                >
                  复制命令
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-red-400">{error.message}</p>
                {error.details && (
                  <p className="text-xs text-red-500">{error.details}</p>
                )}
              </div>
            )}
          </div>
          <div className="p-4 border-t border-red-800">
            <button
              onClick={() => {
                setError(null);
                setImageData(null);
                setImageUrl(null);
                commandProcessedRef.current = false;
                processedHashesRef.current.clear();
              }}
              className="w-full py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
            >
              重新请求
            </button>
          </div>
        </div>
      )}

      {(imageData || imageUrl) && (
        <div className="space-y-4">
          {imageUrl && (
            <div className="space-y-2">
              <div className="flex justify-center">
                <div
                  className="cursor-pointer"
                  onClick={() => setShowFullImage(true)}
                >
                  {isVideo ? (
                    <video
                      src={imageUrl}
                      controls
                      className="max-w-full h-auto rounded-lg shadow-md"
                      style={{ maxHeight: '300px' }}
                      autoPlay={false}
                    >
                      您的浏览器不支持视频播放。
                    </video>
                  ) : (
                    <img
                      src={imageUrl}
                      alt="AI生成的图像(URL)"
                      className="max-w-full h-auto rounded-lg shadow-md"
                      style={{ maxHeight: '300px' }}
                    />
                  )}
                </div>
              </div>
              <div className="flex justify-center gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(imageUrl).then(() => {
                      alert((isVideo ? '视频' : '图片') + '链接已复制到剪贴板');
                    }).catch(() => {
                    });
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  复制链接
                </button>
              </div>
            </div>
          )}

          {imageData && (
            <div className="space-y-2">
              <div className="flex justify-center">
                <div
                  className="cursor-pointer"
                  onClick={() => setShowFullImage(true)}
                >
                  {isVideo ? (
                    <video
                      src={imageData}
                      controls
                      className="max-w-full h-auto rounded-lg shadow-md"
                      style={{ maxHeight: '300px' }}
                      autoPlay={false}
                    >
                      您的浏览器不支持视频播放。
                    </video>
                  ) : (
                    <img
                      src={imageData}
                      alt="AI生成的图像(Data)"
                      className="max-w-full h-auto rounded-lg shadow-md"
                      style={{ maxHeight: '300px' }}
                    />
                  )}
                </div>
              </div>
              <div className="flex justify-center">
                <button
                  onClick={downloadMedia}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  下载{isVideo ? '视频' : '图片'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {showFullImage && (imageData || imageUrl) && (
        <div 
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setShowFullImage(false)}
        >
          <div className="max-w-4xl max-h-full">
            {isVideo ? (
              <video
                src={imageUrl || imageData || ''}
                controls
                className="max-w-full max-h-[90vh] rounded-lg"
                autoPlay={false}
              >
                您的浏览器不支持视频播放。
              </video>
            ) : (
              <img
                src={imageUrl || imageData || ''}
                alt="全屏预览"
                className="max-w-full max-h-[90vh] rounded-lg"
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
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

  // 初始化mermaid和页面保护
  useEffect(() => {
    // 1. 初始化mermaid
    if (!mermaidInitialized.current) {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'loose',
      });
      mermaidInitialized.current = true;
    }

    // 2. MutationObserver实时监控并清理body中的mermaid元素
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) {
            const shouldRemove = 
              (node.id && node.id.startsWith('mermaid')) ||
              (node.className && 
               typeof node.className === 'string' && 
               (node.className.includes('mermaid') ||
                node.className.includes('foreignObject')));
            
            if (shouldRemove) {
              if (node.parentNode) {
                node.parentNode.removeChild(node);
              }
            }
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => {
      observer.disconnect();
    };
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

                if (delta?.content) {                  fullContent += delta.content;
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
      
      // 流式传输完成，标记消息为完成
      setMessages(prev => prev.map(m => 
        m.id === assistantMessageId
          ? { ...m, isComplete: true }
          : m
      ));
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

  // Mermaid图表组件 - 参考原ai-chat页面实现
  const Mermaid = ({ value, isMessageComplete }: { value: string, isMessageComplete?: boolean }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [hasError, setHasError] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    
    useEffect(() => {
      const renderMermaid = async () => {
        // 只有当消息完全完成时才渲染
        if (ref.current && value && isMessageComplete) {
          try {
            // 重置错误状态
            setHasError(false);
            setErrorMsg('');
            
            // 清除之前的内容
            if (ref.current) {
              ref.current.innerHTML = '';
            }
            
            mermaid.initialize({ 
              startOnLoad: false,
              securityLevel: 'loose',
              theme: 'dark'
            });
            
            // 直接渲染，Mermaid 会在内部进行语法校验
            const result = await mermaid.render(`mermaid-${Date.now()}`, value);
            
            // 检查返回的SVG是否包含错误信息
            if (result.svg.includes('error-icon') || result.svg.includes('Syntax error')) {
              // 提取错误信息
              const errorMatch = result.svg.match(/<text[^>]*class="error-text"[^>]*>([^<]*)<\/text>/g);
              let errorText = '语法错误';
              if (errorMatch && errorMatch.length > 0) {
                // 提取所有错误文本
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
            
            // 只有在没有错误时才设置innerHTML
            if (ref.current) {
              ref.current.innerHTML = result.svg;
            }
          } catch (error) {
            console.error('Mermaid渲染失败:', error);
            setHasError(true);
            if (error instanceof Error) {
              setErrorMsg(error.message);
            }
            // 确保清除错误的SVG内容
            if (ref.current) {
              ref.current.innerHTML = '';
            }
          }
        }
      };
      
      if (isMessageComplete) {
        renderMermaid();
      }
    }, [value, isMessageComplete]);
    
    // 渲染失败时显示源码
    if (hasError) {
      return (
        <div className="my-4">
          <div className="p-4 bg-red-900/20 border border-red-800 rounded-md mb-2">
            <p className="text-sm text-red-400">{errorMsg}</p>
          </div>
          <pre className="p-4 bg-slate-800 border border-slate-600 rounded-md overflow-x-auto text-xs text-slate-300 whitespace-pre-wrap">{value}</pre>
        </div>
      );
    }
    
    // 未完成时显示代码
    if (!isMessageComplete) {
      return (
        <div className="my-4 p-4 bg-slate-800 border border-slate-600 rounded-md overflow-x-auto">
          <pre className="text-xs text-slate-300 whitespace-pre-wrap">{value}</pre>
        </div>
      );
    }
    
    return <div ref={ref} className="mermaid my-4" />;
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
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012-2v8a2 2 0 01-2 2h-4l-4 4" />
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
                                                <pre className="my-3 p-3 bg-slate-800 rounded-lg overflow-x-auto text-xs"><code>{codeContent}</code></pre>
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
                                          <span className="text-xs text-slate-400 font-mono">mermaid</span>                                          <button
                                            onClick={() => navigator.clipboard.writeText(codeContent)}
                                            className="text-xs text-slate-400 hover:text-white"
                                          >
                                            复制
                                          </button>
                                        </div>
                                        <div className="p-4 bg-white dark:bg-slate-800">
                                          <pre className="my-3 p-3 bg-slate-800 rounded-lg overflow-x-auto text-xs"><code>{codeContent}</code></pre>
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
