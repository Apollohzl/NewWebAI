'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import mermaid from 'mermaid';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import AdComponent from '../../components/AdComponent';
import { fetchModels, getTools } from './tools-metadata';

// 工具类型定义
interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

interface ToolResult {
  toolCallId: string;
  result: {
    success: boolean;
    imageData?: string;
    imageUrl?: string;
    weatherData?: any;
    audioData?: string;
    audioUrl?: string;
    error?: string;
  };
  isVideo?: boolean;
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string | Array<{
    type: 'text' | 'image_url' | 'video_url' | 'input_audio' | 'file';
    text?: string;
    image_url?: { url: string; detail?: 'auto' | 'low' | 'high' };
    video_url?: { url: string; mime_type?: string };
    input_audio?: { data: string; format: 'wav' | 'mp3' | 'flac' | 'opus' | 'pcm16' };
    file?: { file_data?: string; file_id?: string; file_name?: string; file_url?: string; mime_type?: string };
  }>;
  timestamp: Date;
  model?: string;
  thinking?: string;
  citations?: string[];
  isComplete?: boolean;
  toolCalls?: ToolCall[];
  toolResult?: ToolResult;
  files?: string[];
}

interface Model {
  name: string;
  description: string;
  aliases?: string[];
  context_length?: number;
  input_modalities?: string[];
  output_modalities?: string[];
  reasoning?: boolean;
  paid_only?: boolean;
}

const processContentWithCitations = (
  content: string | Array<{
    type: 'text' | 'image_url' | 'video_url' | 'input_audio' | 'file';
    text?: string;
    image_url?: { url: string; detail?: 'auto' | 'low' | 'high' };
    video_url?: { url: string; mime_type?: string };
    input_audio?: { data: string; format: 'wav' | 'mp3' | 'flac' | 'opus' | 'pcm16' };
    file?: { file_data?: string; file_id?: string; file_name?: string; file_url?: string; mime_type?: string };
  }>, 
  citations?: string[]
): string => {
  // 如果是数组，提取所有文本内容
  const textContent = typeof content === 'string' 
    ? content 
    : content.filter(c => c.type === 'text').map(c => c.text || '').join('');
  
  if (!citations || citations.length === 0 || !textContent) return textContent;
  
  return textContent.replace(/\[(\d+)\]/g, (match, num) => {
    const citationIndex = parseInt(num) - 1;
    if (citationIndex >= 0 && citationIndex < citations.length) {
      const url = citations[citationIndex].trim().replace(/^['"\s]|['"\s]$/g, '');
      return `[[${num}]](${url})`;
    }
    return match;
  });
};

// LaTeX 数学公式渲染函数
const renderMathInText = (text: string) => {
  if (!text) return text;

  // 渲染块级公式 $$...$$ 或 \[...\]
  let result = text.replace(
    /(\$\$|\\\[)([\s\S]*?)(\$\$|\\\])/g,
    (_, start, content, end) => {
      try {
        const html = katex.renderToString(content.trim(), {
          displayMode: true,
          throwOnError: false,
          strict: 'ignore',
        });
        return `<div class="my-4 bg-black rounded-lg p-4 overflow-x-auto overflow-y-hidden scrollbar-thin scrollbar-thumb-purple-500 scrollbar-track-transparent" style="-webkit-overflow-scrolling: touch;"><div class="inline-block min-w-full">${html}</div></div>`;
      } catch (e) {
        return start + content + end;
      }
    }
  );

  // 渲染行内公式 $...$ 或 \(...\)
  result = result.replace(
    /(\$|\\\()(.*?)(\$|\\\))/g,
    (_, start, content, end) => {
      try {
        const html = katex.renderToString(content.trim(), {
          displayMode: false,
          throwOnError: false,
          strict: 'ignore',
        });
        return `<span class="inline-flex items-center bg-black/30 px-1 rounded">${html}</span>`;
      } catch (e) {
        return start + content + end;
      }
    }
  );

  return result;
};

// 工具调用执行函数
const executeToolCall = async (toolCall: ToolCall): Promise<ToolResult> => {
  const args = JSON.parse(toolCall.function.arguments);

  if (toolCall.function.name === 'generate_image') {
    return await generateImage(args);
  } else if (toolCall.function.name === 'generate_video') {
    return await generateVideo(args);
  } else if (toolCall.function.name === 'get_weather') {
    return await getWeather(args);
  } else if (toolCall.function.name === 'generate_music') {
    return await generateMusic(args);
  }

  return {
    toolCallId: toolCall.id,
    result: {
      success: false,
      error: `Unknown tool: ${toolCall.function.name}`
    }
  };
};

// 生成图片函数
const generateImage = async (params: {
  prompt: string;
  model?: string;
  style?: string;
  width?: string;
  height?: string;
  image?: string;
}): Promise<ToolResult> => {
  try {
    const requestBody: Record<string, any> = {
      prompt: params.prompt,
      model: params.model || 'zimage',
      width: parseInt(params.width || '1024'),
      height: parseInt(params.height || '1024'),
      seed: -1
    };

    if (params.style) {
      requestBody.style = params.style;
    }

    if (params.image) {
      requestBody.image = params.image;
    }

    const response = await fetch('/api/ai-image-generation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (data.data && data.data[0]?.url) {
      return {
        toolCallId: '',
        result: {
          success: true,
          imageData: data.data[0].url,
          imageUrl: data.data[0].url
        }
      };
    } else if (data.error) {
      return {
        toolCallId: '',
        result: {
          success: false,
          error: data.error.message || 'Unknown error'
        }
      };
    } else {
      return {
        toolCallId: '',
        result: {
          success: false,
          error: 'Unknown error'
        }
      };
    }
  } catch (err) {
    return {
      toolCallId: '',
      result: {
        success: false,
        error: (err as Error).message || 'Network error'
      }
    };
  }
};

// 生成视频函数
const generateVideo = async (params: {
  prompt: string;
  model?: string;
  width?: string;
  height?: string;
  duration?: string;
  image?: string;
}): Promise<ToolResult> => {
  try {
    const requestBody: Record<string, any> = {
      prompt: params.prompt,
      model: params.model || 'ltx-video',
      width: parseInt(params.width || '1280'),
      height: parseInt(params.height || '720'),
      duration: parseInt(params.duration || '4'),
      seed: -1,
      audio: true
    };

    if (params.image) {
      requestBody.image = params.image;
    }

    const response = await fetch('/api/ai-video-generation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (data.success && data.data?.url) {
      return {
        toolCallId: '',
        result: {
          success: true,
          imageData: data.data.url,
          imageUrl: data.data.url
        },
        isVideo: true  // 标记为视频结果
      };
    } else if (data.error) {
      return {
        toolCallId: '',
        result: {
          success: false,
          error: data.error.message || 'Unknown error'
        }
      };
    } else {
      return {
        toolCallId: '',
        result: {
          success: false,
          error: 'Unknown error'
        }
      };
    }
  } catch (err) {
    return {
      toolCallId: '',
      result: {
        success: false,
        error: (err as Error).message || 'Network error'
      }
    };
  }
};

// 天气查询函数
const getWeather = async (params: {
  city: string;
  lang?: string;
  extended?: boolean;
  forecast?: boolean;
  hourly?: boolean;
  minutely?: boolean;
  indices?: boolean;
}): Promise<ToolResult> => {
  try {
    // 构建天气查询参数
    const weatherParams = new URLSearchParams();
    weatherParams.append('city', params.city);
    if (params.lang) weatherParams.append('lang', params.lang);
    else weatherParams.append('lang', 'zh');
    if (params.extended) weatherParams.append('extended', 'true');
    if (params.forecast) weatherParams.append('forecast', 'true');
    if (params.hourly) weatherParams.append('hourly', 'true');
    if (params.minutely) weatherParams.append('minutely', 'true');
    if (params.indices) weatherParams.append('indices', 'true');

    const response = await fetch(`https://uapis.cn/api/v1/misc/weather?${weatherParams.toString()}`);
    const data = await response.json();

    return {
      toolCallId: '',
      result: {
        success: true,
        weatherData: data
      }
    };
  } catch (err) {
    return {
      toolCallId: '',
      result: {
        success: false,
        error: (err as Error).message || 'Network error'
      }
    };
  }
};

// 音乐生成函数（固定使用acestep模型）
const generateMusic = async (params: {
  prompt: string;
  duration?: string;
  temperature?: string;
  seed?: string;
  style?: string;
}): Promise<ToolResult> => {
  try {
    const requestBody: any = {
      model: 'acestep',
      text: params.prompt,
      duration: parseInt(params.duration || '30'),
      temperature: parseFloat(params.temperature || '0.7'),
      seed: parseInt(params.seed || '-1')
    };
    
    if (params.style) {
      requestBody.style = params.style;
    }

    const response = await fetch('/api/ai/audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (data.success && data.data) {
      return {
        toolCallId: '',
        result: {
          success: true,
          audioData: data.data.audioData,
          audioUrl: data.data.audioUrl
        }
      };
    } else {
      return {
        toolCallId: '',
        result: {
          success: false,
          error: data.error?.message || data.message || 'Unknown error'
        }
      };
    }
  } catch (err) {
    return {
      toolCallId: '',
      result: {
        success: false,
        error: (err as Error).message || 'Network error'
      }
    };
  }
};

export default function NewChatPage() {
  // 设置页面标题
  useEffect(() => {
    document.title = '墨希AI对话 - 免费多模型AI聊天工具 | 无限制智能对话 API';
  }, []);
  
  // 获取AI模型列表
  useEffect(() => {
    fetchModels();
  }, []);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [currentModel, setCurrentModel] = useState('openai');
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [showThinking, setShowThinking] = useState(false);
  const [expandedMessages, setExpandedMessages] = useState<Record<string, boolean>>({});
  const [expandedToolParams, setExpandedToolParams] = useState<Record<string, boolean>>({});
  const [expandedToolResult, setExpandedToolResult] = useState<Record<string, boolean>>({});
  const [pendingToolResponses, setPendingToolResponses] = useState<Message[]>([]);
  const [toolEditState, setToolEditState] = useState<Record<string, { editedParams: Record<string, string>; isRegenerating: boolean }>>({});
  const [imageModal, setImageModal] = useState<{ url: string; type: 'image' | 'video' } | null>(null);
  const [imageScale, setImageScale] = useState(1);
  const [isAttachmentOpen, setIsAttachmentOpen] = useState(false);
  const [selectedAttachment, setSelectedAttachment] = useState<{ file: File; type: 'image' | 'video' | 'audio' } | null>(null);
  
  // 上传文件状态
  type UploadFileStatus = 'uploading' | 'success' | 'error';
  interface UploadFile {
    id: string;
    file: File;
    type: 'image' | 'video' | 'audio' | 'file';
    status: UploadFileStatus;
    progress: number;
    url?: string;
    previewUrl?: string;
    base64?: string; // 音频文件的base64编码数据
  }
  const [uploadedFiles, setUploadedFiles] = useState<UploadFile[]>([]);

  const toggleThinking = (messageId: string) => {
    setExpandedMessages(prev => ({
      ...prev,
      [messageId]: !prev[messageId]
    }));
  };
  
  // 文件上传处理函数
  const handleFileSelect = (file: File, type: 'image' | 'video' | 'audio' | 'file') => {
    // 检查文件大小 < 10MB
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('文件大小超过10MB限制');
      return;
    }
    
    // 创建预览URL (只有图片需要预览)
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
    
    // 添加到上传列表
    const newUploadFile: UploadFile = {
      id: Date.now().toString(),
      file,
      type,
      status: 'uploading',
      progress: 0,
      previewUrl
    };
    
    setUploadedFiles(prev => [...prev, newUploadFile]);
    
    // 开始处理文件
    processFile(newUploadFile);
  };
  
  // 处理文件 - 音频直接转base64，其他文件上传到服务器
  const processFile = async (uploadFile: UploadFile) => {
    try {
      // 模拟进度更新
      const progressInterval = setInterval(() => {
        setUploadedFiles(prev => prev.map(f => {
          if (f.id === uploadFile.id && f.status === 'uploading') {
            return { ...f, progress: Math.min(f.progress + 10, 90) };
          }
          return f;
        }));
      }, 200);
      
      // 音频文件直接转换为base64，不上传到服务器
      if (uploadFile.type === 'audio') {
        const base64 = await fileToBase64(uploadFile.file);
        clearInterval(progressInterval);
        setUploadedFiles(prev => prev.map(f => {
          if (f.id === uploadFile.id) {
            return { 
              ...f, 
              status: 'success', 
              progress: 100, 
              base64 
            };
          }
          return f;
        }));
        return;
      }
      
      // 其他文件上传到服务器
      const formData = new FormData();
      formData.append('file', uploadFile.file);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      
      clearInterval(progressInterval);
      
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // 上传成功
          setUploadedFiles(prev => prev.map(f => {
            if (f.id === uploadFile.id) {
              return { 
                ...f, 
                status: 'success', 
                progress: 100, 
                url: result.data.url 
              };
            }
            return f;
          }));
        } else {
          throw new Error(result.error);
        }
      } else {
        throw new Error('上传失败');
      }
    } catch (error) {
      console.error('处理文件错误:', error);
      // 处理失败
      setUploadedFiles(prev => prev.map(f => {
        if (f.id === uploadFile.id) {
          return { ...f, status: 'error', progress: 0 };
        }
        return f;
      }));
    }
  };
  
  // 文件转base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // 移除data URL前缀，只保留base64数据
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };
  
  // 删除上传文件
  const removeUploadFile = (id: string) => {
    setUploadedFiles(prev => {
      const fileToRemove = prev.find(f => f.id === id);
      if (fileToRemove?.previewUrl) {
        URL.revokeObjectURL(fileToRemove.previewUrl);
      }
      return prev.filter(f => f.id !== id);
    });
  };
  
  // 视频首尾帧提取状态
  const [videoFrames, setVideoFrames] = useState<Record<string, { first: string | null; last: string | null }>>({});
  
  // 提取视频首尾帧函数
  const extractVideoFrames = async (videoUrl: string, messageId: string) => {
    return new Promise<void>((resolve) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.src = videoUrl;
      
      video.onloadedmetadata = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 360;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          resolve();
          return;
        }
        
        video.currentTime = 0;
        video.onseeked = () => {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const firstFrame = canvas.toDataURL('image/png');
          
          video.currentTime = video.duration - 0.1;
          video.onseeked = () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const lastFrame = canvas.toDataURL('image/png');
            
            setVideoFrames(prev => ({
              ...prev,
              [messageId]: { first: firstFrame, last: lastFrame }
            }));
            resolve();
          };
        };
      };
      
      video.onerror = () => {
        resolve();
      };
    });
  };
  
  // 下载首尾帧函数
  const downloadFrame = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

  // 发送消息主函数
  const sendMessage = async () => {
    // 检查是否有正在上传的文件
    const hasUploadingFiles = uploadedFiles.some(f => f.status === 'uploading');
    if (hasUploadingFiles) {
      alert('请等待文件上传完成后再发送消息');
      return;
    }
    
    // 检查是否有输入内容或上传文件
    if (!input.trim() && uploadedFiles.filter(f => f.status === 'success').length === 0) return;
    
    // 验证文件类型是否符合模型要求
    const currentModelData = models.find(m => m.name === currentModel);
    const input_modalities = currentModelData?.input_modalities || [];
    
    // 检查上传的成功文件
    const successFiles = uploadedFiles.filter(f => f.status === 'success');
    const invalidFiles = successFiles.filter(f => f.type !== 'file' && !input_modalities.includes(f.type));
    
    if (invalidFiles.length > 0) {
      const fileTypeNames: Record<string, string> = { image: '图片', video: '视频', audio: '音频', file: '文件' };
      const invalidFileTypes = [...new Set(invalidFiles.map(f => fileTypeNames[f.type]))];
      alert(`当前模型不支持以下类型的文件：${invalidFileTypes.join('、')}`);
      return;
    }
    
    // 构建消息内容
    let messageContent = input.trim();
    
    // 构建用户消息
    let userMessage: Message;
    
    // 如果有文件，需要构建 OpenAI 兼容的对象数组格式的消息
    if (successFiles.length > 0) {
      const contentArray: Array<{
        type: 'text' | 'image_url' | 'video_url' | 'input_audio' | 'file';
        text?: string;
        image_url?: { url: string; detail?: 'auto' | 'low' | 'high' };
        video_url?: { url: string; mime_type?: string };
        input_audio?: { data: string; format: 'wav' | 'mp3' | 'flac' | 'opus' | 'pcm16' };
        file?: { file_data?: string; file_id?: string; file_name?: string; file_url?: string; mime_type?: string };
      }> = [];
      
      // 添加文本内容（包含文件URL信息，但不在UI中显示）
      if (messageContent) {
        // 构建文件URL信息文本（不在UI中显示）
        let fileUrlInfo = '';
        successFiles.forEach((f, index) => {
          const fileUrl = f.url || (f.type === 'audio' ? 'audio-data' : 'file-data');
          fileUrlInfo += `\n附带文件URL：\n文件${index + 1}：${fileUrl}`;
        });
        
        contentArray.push({
          type: 'text',
          text: messageContent + fileUrlInfo
        });
      }
      
      // 添加文件内容 - 根据文件原始类型判断
      successFiles.forEach((uploadFile) => {
        const { type, url, base64, file } = uploadFile;
        
        const getAudioFormat = (filename: string): 'wav' | 'mp3' | 'flac' | 'opus' | 'pcm16' => {
          const ext = filename.split('.').pop()?.toLowerCase();
          if (ext === 'wav') return 'wav';
          if (ext === 'flac') return 'flac';
          if (ext === 'opus') return 'opus';
          return 'mp3';
        };
        
        switch (type) {
          case 'image':
            if (!url) return;
            contentArray.push({
              type: 'image_url',
              image_url: { url, detail: 'auto' }
            });
            break;
          case 'video':
            if (!url) return;
            contentArray.push({
              type: 'video_url',
              video_url: { url, mime_type: file.type }
            });
            break;
          case 'audio':
            if (!base64) return;
            contentArray.push({
              type: 'input_audio',
              input_audio: { data: base64, format: getAudioFormat(file.name) }
            });
            break;
          default:
            contentArray.push({
              type: 'file',
              file: { file_url: url, file_name: file.name, mime_type: file.type }
            });
            break;
        }
      });
      
      userMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: contentArray,
        timestamp: new Date(),
        model: currentModel,
        files: successFiles.map(f => f.url).filter(Boolean) as string[],
      };
    } else {
      userMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: messageContent,
        timestamp: new Date(),
        model: currentModel,
      };
    }

    // 将pendingToolResponses（之前的工具响应）插入到消息历史中
    // 消息顺序应该是: ... -> assistant(with tool_calls) -> tool -> user(新)
    let newMessages = [...messages];
    
    // 如果有待处理的工具响应，先添加到消息历史末尾
    if (pendingToolResponses.length > 0) {
      newMessages = [...newMessages, ...pendingToolResponses];
    }
    
    // 然后添加新的用户消息
    newMessages = [...newMessages, userMessage];
    
    // 清空待处理的工具响应（因为已经添加到历史中了）
    setPendingToolResponses([]);
    
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);
    // 立即清空上传的文件列表，不等待AI回复
    setUploadedFiles([]);

    try {
      const assistantMessageId = (Date.now() + Math.random()).toString();
      const assistantMessage: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        model: currentModel,
        citations: [],
      };

      setMessages(prev => [...prev, assistantMessage]);

      // 使用完整的消息历史（包含之前的工具响应）
      const result = await processChat(newMessages, assistantMessageId);
      newMessages = result.messages;

      // 如果有工具调用，直接执行并保存响应
      if (result.hasToolCalls) {
        const toolCalls = result.toolCalls || [];
        let updatedAssistantMessage = newMessages.find(m => m.id === assistantMessageId);
        const toolResponseMessages: Message[] = [];

        for (const toolCall of toolCalls) {
          const isVideo = toolCall.function.name === 'generate_video';
          const toolResult = await executeToolCall(toolCall);
          toolResult.toolCallId = toolCall.id;
          toolResult.isVideo = isVideo;

          // 直接更新assistant消息中的toolResult
          setMessages(prev => prev.map(m =>
            m.id === assistantMessageId
              ? { ...m, toolResult }
              : m
          ));
          updatedAssistantMessage = { ...updatedAssistantMessage!, toolResult };

          // 创建tool响应消息（用于下次API请求，不在UI显示）
          // 过滤掉audioData和imageData，避免消息过大
          const filteredResult = { ...toolResult.result };
          delete filteredResult.audioData;
          delete filteredResult.imageData;
          
          const toolResponseMessage: Message = {
            id: toolCall.id,
            role: 'tool',
            content: JSON.stringify(filteredResult),
            timestamp: new Date(),
            model: currentModel,
          };
          toolResponseMessages.push(toolResponseMessage);
        }

        // 保存tool响应消息，用于下次请求（不在UI显示）
        setPendingToolResponses(toolResponseMessages);
      } else {
        // 没有工具调用时，清空待处理的tool响应
        setPendingToolResponses([]);
      }

    } catch (err) {
      console.error('Error:', err);
      const errorMessage: Message = {
        id: (Date.now() + Math.random()).toString(),
        role: 'assistant',
        content: '抱歉，发生了错误，请稍后重试。',
        timestamp: new Date(),
        model: currentModel,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      fetchBalance();
      // 清空上传文件列表
      setUploadedFiles([]);
    }
  };

  // 处理单轮聊天
  const processChat = async (
    chatMessages: Message[],
    assistantMessageId: string
  ): Promise<{
    messages: Message[];
    hasToolCalls: boolean;
    toolCalls?: ToolCall[];
  }> => {
    // 转换消息格式 - 支持字符串和对象数组格式
    const apiMessages = chatMessages.map(m => {
      if (m.role === 'tool') {
        return {
          role: 'tool' as const,
          tool_call_id: m.id,
          content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content)
        };
      }
      const messageWithToolCalls = {
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
        ...(m.toolCalls && m.toolCalls.length > 0 && { tool_calls: m.toolCalls })
      };
      return messageWithToolCalls;
    });

    const response = await fetch('/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: currentModel,
        messages: apiMessages,
        thinking: showThinking ? { 
          type: 'enabled',
          budget_tokens: 1000
        } : { type: 'disabled'},
        thinking_budget: 500,
        reasoning_effort: 'medium',
        safe: false,
        tools: getTools(),
        tool_choice: 'auto',
        stream: true,
        stream_options: {
          include_usage: true
        }
      }),
    });

    if (!response.ok) throw new Error('API request failed');

    // 处理流式响应
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Failed to get response reader');
    }

    const decoder = new TextDecoder('utf-8');
    let accumulatedContent = '';
    let accumulatedThinking = '';
    let citations: string[] = [];
    // 累积工具调用
    const toolCallsMap: Map<number, { id: string; name: string; arguments: string }> = new Map();
    let currentToolCallIndex: number | null = null;
    let currentToolCallArguments = '';
    
    // 用于累积不完整的流数据的buffer
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;

      // 将新的chunk追加到buffer
      buffer += decoder.decode(value);
      
      // 按换行符分割buffer
      let lines = buffer.split('\n');
      
      // 最后一行可能是不完整的，保留到下一次处理
      buffer = lines.pop() || '';
      
      // 处理完整的行
      for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;
        
        if (trimmedLine.startsWith('data: ')) {
          const dataStr = trimmedLine.slice(6);
          if (dataStr === '[DONE]') continue;
          
          try {
            const data = JSON.parse(dataStr);
            const delta = data.choices?.[0]?.delta;
            const content = delta?.content || '';
            const reasoning = delta?.reasoning || delta?.reasoning_content || '';
            const hasToolCalls = delta?.tool_calls && delta.tool_calls.length > 0;
            
            // 处理文本内容
            if (content) {
              accumulatedContent += content;
            }
            
            // 处理思考内容（有些模型使用reasoning，有些使用reasoning_content）
            if (reasoning) {
              accumulatedThinking += reasoning;
            }

            // 处理工具调用（流式）
            if (hasToolCalls) {
              for (const toolCall of delta.tool_calls) {
                const index = toolCall.index;
                
                if (!toolCallsMap.has(index)) {
                  toolCallsMap.set(index, {
                    id: toolCall.id || '',
                    name: toolCall.function?.name || '',
                    arguments: ''
                  });
                }
                
                if (toolCall.function?.arguments) {
                  const existing = toolCallsMap.get(index)!;
                  existing.arguments += toolCall.function.arguments;
                }
              }
            }

            // 更新消息（任何类型的内容变化都更新）
            if (content || reasoning || hasToolCalls) {
              setMessages(prev => prev.map(m => 
                m.id === assistantMessageId
                  ? { 
                      ...m, 
                      content: accumulatedContent, 
                      thinking: accumulatedThinking,
                      isComplete: false
                    }
                  : m
              ));
            }
          } catch (e) {
            console.error('Error parsing stream data:', e);
          }
        }
      }
    }
    
    // 循环结束后处理buffer中剩余的内容
    if (buffer.trim()) {
      const trimmedBuffer = buffer.trim();
      if (trimmedBuffer.startsWith('data: ')) {
        const dataStr = trimmedBuffer.slice(6);
        if (dataStr !== '[DONE]') {
          // 最后尝试解析剩余buffer
          try {
            const data = JSON.parse(dataStr);
            const delta = data.choices?.[0]?.delta;
            const content = delta?.content || '';
            const reasoning = delta?.reasoning || delta?.reasoning_content || '';
            
            if (content) {
              accumulatedContent += content;
            }
            if (reasoning) {
              accumulatedThinking += reasoning;
            }
            
            if (content || reasoning) {
              setMessages(prev => prev.map(m => 
                m.id === assistantMessageId
                  ? { 
                      ...m, 
                      content: accumulatedContent, 
                      thinking: accumulatedThinking,
                      isComplete: false
                    }
                  : m
              ));
            }
          } catch (e) {
            console.error('Error parsing final buffer data:', e);
          }
        }
      }
    }

    // 将累积的工具调用转换为数组
    const toolCalls: ToolCall[] = Array.from(toolCallsMap.values()).map((tc, index) => ({
      id: tc.id || `toolcall_${Date.now()}_${index}`,
      type: 'function' as const,
      function: {
        name: tc.name,
        arguments: tc.arguments
      }
    }));

    // 将工具调用更新到消息中并获取最终消息
    const updatedMessages = await new Promise<Message[]>((resolve) => {
      setMessages(prev => {
        const updated = prev.map(m => 
          m.id === assistantMessageId
            ? { 
                ...m, 
                toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
                isComplete: true
              }
            : m
        );
        resolve(updated);
        return updated;
      });
    });

    return {
      messages: updatedMessages,
      hasToolCalls: toolCalls.length > 0,
      toolCalls: toolCalls
    };
  };

  // 快捷提示
  const quickPrompts = [
    '帮我写一段Python代码',
    '解释一下什么是机器学习',
    '给我推荐一些好书',
    '写一篇关于AI的文章',
  ];

  return (
    <div className="h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 主内容区 */}
      <div className="flex flex-col h-full">
        {/* 顶部导航栏 */}
        <header className="bg-slate-800/80 backdrop-blur border-b border-slate-700 px-3 sm:px-4 py-2 sm:py-3 sticky top-0 z-30">
          <div className="flex items-center justify-between max-w-5xl mx-auto">
            <div className="flex items-center gap-2 sm:gap-4">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <img src="/logo.png" alt="Logo" className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <span className="text-white font-semibold text-sm sm:text-base">AI Chat</span>
              </Link>

              {/* 模型选择器 */}
              <div className="relative" ref={modelMenuRef}>
                <button
                  onClick={() => setIsModelMenuOpen(!isModelMenuOpen)}
                  className="flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg sm:rounded-xl border border-slate-600 transition-all"
                >
                  <div className="text-xs sm:text-sm font-medium truncate max-w-[150px] sm:max-w-[200px]">
                    {(() => {
                      const currentModelData = models.find(m => m.name === currentModel);
                      if (!currentModelData) return currentModel;
                      const icons = [];
                      if (currentModelData.input_modalities) {
                        if (currentModelData.input_modalities.includes('text')) icons.push('💬');
                        if (currentModelData.input_modalities.includes('image')) icons.push('👁️');
                        if (currentModelData.input_modalities.includes('audio')) icons.push('🎙️');
                        if (currentModelData.input_modalities.includes('video')) icons.push('🎬');
                      }
                      if (currentModelData.reasoning) icons.push('🧠');
                      if (currentModelData.paid_only) icons.push('🔒');
                      return icons.length > 0 ? `${currentModel} - ${icons.join('')}` : currentModel;
                    })()}
                  </div>
                  <svg className={`w-3 h-3 sm:w-4 sm:h-4 text-slate-400 transition-transform ${isModelMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isModelMenuOpen && (
                  <div className="absolute top-full left-0 mt-2 w-72 sm:w-80 bg-slate-800 border border-slate-600 rounded-xl shadow-2xl overflow-hidden z-50">
                    <div className="p-2 max-h-72 sm:max-h-80 overflow-y-auto">
                      {models.map((model) => {
                        const modalityIcons = [];
                        if (model.input_modalities) {
                          if (model.input_modalities.includes('text')) modalityIcons.push('💬');
                          if (model.input_modalities.includes('image')) modalityIcons.push('👁️');
                          if (model.input_modalities.includes('audio')) modalityIcons.push('🎙️');
                          if (model.input_modalities.includes('video')) modalityIcons.push('🎬');
                        }
                        if (model.reasoning) modalityIcons.push('🧠');
                        if (model.paid_only) modalityIcons.push('🔒');
                        
                        return (
                          <button
                            key={model.name}
                            onClick={() => {
                              setCurrentModel(model.name);
                              setIsModelMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2.5 sm:py-3 text-left rounded-lg transition-all ${
                              currentModel === model.name
                                ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30'
                                : 'hover:bg-slate-700/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="text-xs sm:text-sm font-medium text-white truncate">{model.name}</div>
                                <div className="text-[10px] sm:text-xs text-slate-400 mt-0.5 line-clamp-1">{model.description}</div>
                                {modalityIcons.length > 0 && (
                                  <div className="text-xs mt-1">{modalityIcons.join(' ')}</div>
                                )}
                              </div>
                              {currentModel === model.name && (
                                <div className="w-4 h-4 sm:w-5 sm:h-5 bg-blue-500 rounded-full flex items-center justify-center ml-2 flex-shrink-0">
                                  <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                  </svg>
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-2 px-2 sm:px-3 py-1 sm:py-1.5 bg-slate-700/30 rounded-lg">
                <span className="text-[10px] sm:text-xs text-slate-400">余额:</span>
                <span className="text-xs sm:text-sm font-semibold text-green-400">{balance.toFixed(2)}</span>
              </div>
              <Link
                href="/"
                className="hidden sm:flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg text-xs sm:text-sm transition-all"
              >
                <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                返回首页
              </Link>
            </div>
          </div>
        </header>

        {/* 消息区域 */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
            {messages.length === 0 ? (
              <div className="text-center py-12 sm:py-16">
                <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 sm:mb-8 bg-gradient-to-br from-blue-500/20 to-purple-600/20 rounded-3xl flex items-center justify-center">
                  <img src="/logo.png" alt="Logo" className="w-16 h-16 sm:w-20 sm:h-20 object-contain" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">欢迎使用 墨希（Moxi）AI</h1>
                <p className="text-slate-400 mb-4 sm:mb-6 max-w-md mx-auto text-sm sm:text-base px-4">
                  使用最新的 API v1 接口，体验智能 AI 对话服务，支持工具调用生成图片和视频
                </p>
                <div className="mb-6 sm:mb-8 max-w-lg mx-auto">
                  <AdComponent placementId="chat_welcome" />
                </div>
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-6">
                {messages.map((message) => {
                  // 跳过tool消息的显示（但保留在消息历史中用于API请求）
                  if (message.role === 'tool') return null;
                  
                  return (
                    <div
                      key={message.id}
                      className={`flex gap-3 sm:gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`w-full sm:w-[85%] max-w-[90%] ${
                          message.role === 'user'
                            ? 'bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl rounded-tr-sm'
                            : 'bg-slate-800/80 border border-slate-700 rounded-2xl rounded-tl-sm'
                        } p-3 sm:p-4 shadow-lg`}
                      >
                        {/* 用户消息 */}
                        {message.role === 'user' && (
                          <div>
                            {/* 显示文件预览 - 从content中获取文件类型 */}
                            {Array.isArray(message.content) && message.content.length > 0 && (
                              <div className="space-y-2 mb-3">
                                {message.content.map((contentItem: any, idx: number) => {
                                  // 跳过纯文本内容，文本单独显示
                                  if (contentItem.type === 'text') return null;
                                    const url = contentItem.image_url?.url || contentItem.video_url?.url || contentItem.file?.file_url;
                                    const fileName = contentItem.file?.file_name || `文件${idx + 1}`;
                                    
                                    return (
                                      <div key={idx} className="relative w-full">
                                        {contentItem.type === 'image_url' && url && (
                                          <div className="w-full rounded-lg overflow-hidden cursor-pointer border border-white/20">
                                            <img 
                                              src={url} 
                                              alt={`图片${idx + 1}`} 
                                              className="w-full h-auto max-h-80 object-contain bg-slate-900/50"
                                              onClick={() => setImageModal({ url, type: 'image' })}
                                            />
                                          </div>
                                        )}
                                        {contentItem.type === 'video_url' && url && (
                                          <div className="w-full rounded-lg overflow-hidden cursor-pointer border border-white/20 bg-slate-900/50">
                                            <video 
                                              src={url}
                                              controls
                                              className="w-full h-auto max-h-80"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setImageModal({ url, type: 'video' });
                                              }}
                                            >
                                              您的浏览器不支持视频播放
                                            </video>
                                          </div>
                                        )}
                                        {contentItem.type === 'input_audio' && (
                                          <div className="w-full rounded-lg overflow-hidden border border-white/20 bg-slate-900/50 p-3">
                                            <div className="flex items-center gap-2 mb-2">
                                              <span className="text-2xl">🎵</span>
                                              <span className="text-sm text-white">音频文件</span>
                                            </div>
                                            <audio 
                                              src={`data:audio/mp3;base64,${contentItem.input_audio.data}`}
                                              controls
                                              className="w-full"
                                            >
                                              您的浏览器不支持音频播放
                                            </audio>
                                          </div>
                                        )}
                                        {/* 其他所有类型 -> 文件 */}
                                        {!['image_url', 'video_url', 'input_audio', 'text'].includes(contentItem.type) && (
                                          <div className="w-full rounded-lg overflow-hidden border border-white/20 bg-slate-900/50 p-3">
                                            <div className="flex items-center gap-2">
                                              <span className="text-2xl">📄</span>
                                              {url ? (
                                                <a 
                                                  href={url} 
                                                  target="_blank" 
                                                  rel="noopener noreferrer"
                                                  className="text-sm text-blue-300 hover:text-blue-200 underline"
                                                >
                                                  {fileName}
                                                </a>
                                              ) : (
                                                <span className="text-sm text-white">{fileName}</span>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                              </div>
                            )}
                            {/* 显示文本内容（去掉文件URL信息） */}
                            <div className="text-white whitespace-pre-wrap">
                              {typeof message.content === 'string' 
                                ? message.content 
                                : message.content
                                    .filter(c => c.type === 'text')
                                    .map((c, i) => {
                                      // 去掉文件URL信息部分
                                      return c.text?.replace(/\n附带文件URL：[\s\S]*/g, '') || '';
                                    })
                                    .join('')}
                            </div>
                            {/* 复制按钮 */}
                            <div className="flex justify-end mt-2">
                              <button
                                onClick={() => {
                                  const text = typeof message.content === 'string' 
                                    ? message.content 
                                    : message.content
                                        .filter(c => c.type === 'text')
                                        .map((c, i) => {
                                          // 去掉文件URL信息部分
                                          return c.text?.replace(/\n附带文件URL：[\s\S]*/g, '') || '';
                                        })
                                        .join('');
                                  navigator.clipboard.writeText(text);
                                }}
                                className="text-white/60 hover:text-white transition-colors p-1"
                                title="复制内容"
                              >
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                  <path d="M6.14929 4.02032C7.11197 4.02032 7.87983 4.02016 8.49597 4.07598C9.12128 4.13269 9.65792 4.25188 10.1415 4.53106C10.7202 4.8653 11.2008 5.3459 11.535 5.92462C11.8142 6.40818 11.9334 6.94481 11.9901 7.57012C12.0459 8.18625 12.0458 8.95419 12.0458 9.9168C12.0458 10.8795 12.0459 11.6473 11.9901 12.2635C11.9334 12.8888 11.8142 13.4254 11.535 13.909C11.2008 14.4877 10.7202 14.9683 10.1415 15.3025C9.65792 15.5817 9.12128 15.7009 8.49597 15.7576C7.87984 15.8134 7.11196 15.8133 6.14929 15.8133C5.18667 15.8133 4.41874 15.8134 3.80261 15.7576C3.1773 15.7009 2.64067 15.5817 2.1571 15.3025C1.5784 14.9683 1.09778 14.4877 0.76355 13.909C0.484366 13.4254 0.365184 12.8888 0.308472 12.2635C0.252649 11.6473 0.252808 10.8795 0.252808 9.9168C0.252808 8.95418 0.252664 8.18625 0.308472 7.57012C0.365184 6.94481 0.484366 6.40818 0.76355 5.92462C1.09777 5.34589 1.57839 4.86529 2.1571 4.53106C2.64067 4.25188 3.1773 4.13269 3.80261 4.07598C4.41874 4.02017 5.18666 4.02032 6.14929 4.02032ZM6.14929 5.37774C5.16181 5.37774 4.46634 5.37761 3.92566 5.42657C3.39434 5.47472 3.07859 5.56574 2.83582 5.70587C2.4632 5.92106 2.15354 6.2307 1.93835 6.60333C1.79823 6.8461 1.70721 7.16185 1.65906 7.69317C1.6101 8.23385 1.61023 8.92933 1.61023 9.9168C1.61023 10.9043 1.61009 11.5998 1.65906 12.1404C1.70721 12.6717 1.79823 12.9875 1.93835 13.2303C2.15356 13.6029 2.46321 13.9126 2.83582 14.1277C3.07859 14.2679 3.39434 14.3589 3.92566 14.407C4.46634 14.456 5.16182 14.4559 6.14929 14.4559C7.13682 14.4559 7.83224 14.456 8.37292 14.407C8.90425 14.3589 9.21999 14.2679 9.46277 14.1277C9.83535 13.9126 10.145 13.6029 10.3602 13.2303C10.5004 12.9875 10.5914 12.6717 10.6395 12.1404C10.6885 11.5998 10.6884 10.9043 10.6884 9.9168C10.6884 8.92934 10.6885 8.23384 10.6395 7.69317C10.5914 7.16185 10.5004 6.8461 10.3602 6.60333C10.1451 6.23071 9.83536 5.92107 9.46277 5.70587C9.21999 5.56574 8.90424 5.47472 8.37292 5.42657C7.83224 5.3776 7.13682 5.37774 6.14929 5.37774ZM9.80164 0.367975C10.7638 0.367975 11.5314 0.36788 12.1473 0.423639C12.7726 0.480307 13.3093 0.598759 13.7928 0.877741C14.3717 1.21192 14.8521 1.69355 15.1864 2.27227C15.4655 2.75574 15.5857 3.29164 15.6425 3.9168C15.6983 4.53301 15.6971 5.3016 15.6971 6.26446V7.82989C15.6971 8.29264 15.6989 8.58993 15.6649 8.84844C15.4668 10.3525 14.401 11.5738 12.9833 11.9988V10.5467C13.6973 10.1903 14.2105 9.49662 14.3192 8.67169C14.3387 8.52347 14.3407 8.3358 14.3407 7.82989V6.26446C14.3407 5.27706 14.3398 4.58149 14.2909 4.04083C14.2428 3.50968 14.1526 3.19372 14.0126 2.95098C13.7974 2.57849 13.4876 2.26869 13.1151 2.05352C12.8724 1.91347 12.5564 1.82237 12.0253 1.77423C11.4847 1.72528 10.7888 1.7254 9.80164 1.7254H7.71472C6.7562 1.72558 5.92665 2.27697 5.52332 3.07891H4.07019C4.54221 1.51132 5.9932 0.368186 7.71472 0.367975H9.80164Z" fill="currentColor"></path>
                                </svg>
                              </button>
                            </div>
                          </div>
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
                                <div className="p-3 text-white">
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
                                    {renderMathInText(message.thinking)}
                                  </ReactMarkdown>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 工具调用展示 */}
                          {message.toolCalls && message.toolCalls.length > 0 && (
                            <div className="mb-3 space-y-2">
                              {message.toolCalls.map((toolCall, index) => {
                                const toolResult = message.toolResult;
                                const isVideo = toolCall.function.name === 'generate_video';
                                const isParamsExpanded = expandedToolParams[toolCall.id] === true;
                                const isResultExpanded = expandedToolResult[toolCall.id] === true;
                                const params = JSON.parse(toolCall.function.arguments);

                                const currentEditState = toolEditState[toolCall.id] || { editedParams: {}, isRegenerating: false };
                                const editedParams = currentEditState.editedParams;
                                const isRegenerating = currentEditState.isRegenerating;

                                const handleParamChange = (key: string, value: string) => {
                                  setToolEditState(prev => ({
                                    ...prev,
                                    [toolCall.id]: {
                                      ...prev[toolCall.id],
                                      editedParams: { ...(prev[toolCall.id]?.editedParams || {}), [key]: value }
                                    }
                                  }));
                                };

                                const handleRegenerate = async () => {
                                  if (isRegenerating) return;
                                  setToolEditState(prev => ({
                                    ...prev,
                                    [toolCall.id]: { ...prev[toolCall.id], isRegenerating: true }
                                  }));
                                  try {
                                    // 直接读取参数表中所有输入框的当前显示值
                                    const currentParams: Record<string, any> = {};
                                    Object.keys(params).forEach(key => {
                                      // 获取输入框的当前值（优先使用编辑后的值，否则使用原始参数值）
                                      const inputValue = editedParams[key] !== undefined ? editedParams[key] : String(params[key]);
                                      
                                      // 类型转换：布尔值字符串转换为实际布尔值
                                      if (inputValue === 'true') {
                                        currentParams[key] = true;
                                      } else if (inputValue === 'false') {
                                        currentParams[key] = false;
                                      } else {
                                        currentParams[key] = inputValue;
                                      }
                                    });
                                    const newToolCall: ToolCall = {
                                      id: toolCall.id,
                                      type: 'function',
                                      function: {
                                        name: toolCall.function.name,
                                        arguments: JSON.stringify(currentParams)
                                      }
                                    };
                                    const newToolResult = await executeToolCall(newToolCall);
                                    newToolResult.toolCallId = toolCall.id;
                                    newToolResult.isVideo = isVideo;
                                    // 更新消息显示（只更新assistant消息的toolResult）
                                    setMessages(prev => prev.map(m =>
                                      m.id === message.id
                                        ? { ...m, toolResult: newToolResult }
                                        : m
                                    ));
                                    // 注意：不更新pendingToolResponses，保持原始的tool响应，确保历史会话正确
                                    setToolEditState(prev => ({
                                      ...prev,
                                      [toolCall.id]: { editedParams: currentParams, isRegenerating: false }
                                    }));
                                  } catch (err) {
                                    console.error('Regenerate error:', err);
                                  } finally {
                                    setToolEditState(prev => ({
                                      ...prev,
                                      [toolCall.id]: { ...prev[toolCall.id], isRegenerating: false }
                                    }));
                                  }
                                };

                                                const handleResetParams = () => {
                                                  setToolEditState(prev => ({
                                                    ...prev,
                                                    [toolCall.id]: { editedParams: {}, isRegenerating: false }
                                                  }));
                                                };

                                const copyToClipboard = (text: string) => {
                                  navigator.clipboard.writeText(text);
                                };

                                const getToolTitle = () => {
                                  if (toolCall.function.name === 'generate_video') return '🎬 生成视频';
                                  if (toolCall.function.name === 'get_weather') return '🌤️ 天气查询';
                                  if (toolCall.function.name === 'generate_music') return '🎵 生成音乐';
                                  return '🖼️ 生成图片';
                                };

                                return (
                                  <div key={toolCall.id} className="border border-slate-600 rounded-lg overflow-hidden">
                                    {/* 标题栏 */}
                                    <div className="bg-slate-700/50 border-b border-slate-600 px-3 py-2">
                                      <div className="text-xs text-slate-400 flex items-center gap-1">
                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                        {getToolTitle()}
                                      </div>
                                    </div>

                                    {/* 参数表格 - 可折叠 */}
                                    <div className="border-b border-slate-600">
                                      <div className="flex items-center justify-between">
                                        <button
                                          onClick={() => setExpandedToolParams(prev => ({ ...prev, [toolCall.id]: !isParamsExpanded }))}
                                          className="flex-1 px-3 py-2 flex items-center justify-between bg-slate-800/30 hover:bg-slate-700/30 transition-colors"
                                        >
                                          <span className="text-xs text-slate-400">参数</span>
                                          <span className="text-xs text-slate-400">{isParamsExpanded ? '▼' : '▶'}</span>
                                        </button>
                                        {isParamsExpanded && (
                                          <button
                                            onClick={handleResetParams}
                                            className="px-3 py-2 bg-slate-800/30 hover:bg-slate-700/30 transition-colors border-l border-slate-600"
                                            title="恢复原始参数"
                                          >
                                            <svg className="w-4 h-4 text-slate-400 hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                            </svg>
                                          </button>
                                        )}
                                      </div>
                                      {isParamsExpanded && (
                                        <div className="p-2">
                                          <table className="w-full text-xs">
                                            <tbody>
                                              {Object.entries(params).map(([key, value]) => (
                                                <tr key={key} className="border-b border-slate-700/50 last:border-b-0">
                                                  <td className="px-3 py-2 text-slate-400 font-mono whitespace-nowrap">{key}</td>
                                                  <td className="px-3 py-2">
                                                    <input
                                                      type="text"
                                                      value={editedParams[key] !== undefined ? editedParams[key] : String(value)}
                                                      onChange={(e) => handleParamChange(key, e.target.value)}
                                                      className="w-full bg-slate-800 text-slate-200 font-mono px-2 py-1 rounded border border-slate-600 focus:border-blue-500 focus:outline-none text-xs"
                                                    />
                                                  </td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                          <div className="mt-3 pt-3 border-t border-slate-700/50 flex justify-center">
                                            <button
                                              onClick={handleRegenerate}
                                              disabled={isRegenerating}
                                              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-xs disabled:opacity-50"
                                            >
                                              {isRegenerating ? '重新生成中...' : '重新生成'}
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    {/* 工具执行结果 - 可折叠 */}
                                    {toolResult && (
                                      <div className="border-b border-slate-600">
                                        <button
                                          onClick={() => setExpandedToolResult(prev => ({ ...prev, [toolCall.id]: !isResultExpanded }))}
                                          className="w-full px-3 py-2 flex items-center justify-between bg-slate-800/30 hover:bg-slate-700/30 transition-colors"
                                        >
                                          <span className="text-xs text-slate-400">执行结果</span>
                                          <span className="text-xs text-slate-400">{isResultExpanded ? '▼' : '▶'}</span>
                                        </button>
                                        {isResultExpanded && (
                                          <div className="p-2">
                                            {toolResult.result.success ? (
                                              <pre className="text-xs text-slate-300 bg-slate-900/50 p-2 rounded overflow-x-auto whitespace-pre-wrap">
                                                {JSON.stringify(toolResult.result, null, 2)}
                                              </pre>
                                            ) : (
                                                                      <div className="text-xs text-red-400 bg-red-900/20 p-2 rounded border border-red-800">
                                                                        <div className="flex items-center gap-2 mb-1">
                                                                          <span>❌</span>
                                                                          <span>执行失败</span>
                                                                        </div>
                                                                        <div className="pl-6">{toolResult.result.error}</div>
                                                                      </div>
                                                                    )}
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* 加载中 */}
                                    {!toolResult && message.isComplete && (
                                      <div className="p-3 text-sm text-slate-400">
                                        ⏳ 正在执行...
                                      </div>
                                    )}

                                    {/* 图片/视频展示 */}
                                    {toolResult && toolResult.result.success && (
                                      <div className="p-3 space-y-4">
                                        {toolResult.result.imageUrl && (
                                          <div className="space-y-2">
                                            <div className="text-xs text-slate-400">imageUrl 结果</div>
                                            <div className="flex justify-center">
                                              <div
                                                className="cursor-pointer"
                                                onClick={() => {
                                                  setImageModal({ url: toolResult.result.imageUrl!, type: isVideo ? 'video' : 'image' });
                                                  setImageScale(1);
                                                }}
                                              >
                                                {isVideo ? (
                                                  <video
                                                    src={toolResult.result.imageUrl}
                                                    controls
                                                    className="max-w-full h-auto rounded-lg shadow-md"
                                                    style={{ maxHeight: '250px' }}
                                                  >
                                                    您的浏览器不支持视频播放。
                                                  </video>
                                                ) : (
                                                  <img
                                                    src={toolResult.result.imageUrl}
                                                    alt="imageUrl结果"
                                                    className="max-w-full h-auto rounded-lg shadow-md"
                                                    style={{ maxHeight: '250px' }}
                                                  />
                                                )}
                                              </div>
                                            </div>
                                            <div className="flex justify-center gap-2">
                                              <button
                                                onClick={() => {
                                                  navigator.clipboard.writeText(toolResult.result.imageUrl!);
                                                  alert('链接已复制');
                                                }}
                                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-xs"
                                              >
                                                复制链接
                                              </button>
                                              <button
                                                onClick={() => {
                                                  const link = document.createElement('a');
                                                  link.href = toolResult.result.imageUrl!;
                                                  link.download = (isVideo ? 'video' : 'image') + '_url_' + Date.now() + (isVideo ? '.mp4' : '.jpg');
                                                  link.click();
                                                }}
                                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs"
                                              >
                                                下载
                                              </button>
                                            </div>
                                            
                                            {/* 视频首尾帧提取 */}
                                            {isVideo && (
                                              <div className="border-t border-slate-700 pt-4 mt-4">
                                                <div className="text-xs text-slate-400 mb-3">🎬 视频帧预览</div>
                                                {(!videoFrames[message.id] || !videoFrames[message.id].first) && (
                                                  <button
                                                    onClick={() => extractVideoFrames(toolResult.result.imageUrl!, message.id)}
                                                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-xs"
                                                  >
                                                    提取首尾帧
                                                  </button>
                                                )}
                                                {videoFrames[message.id] && videoFrames[message.id].first && (
                                                  <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                      <div className="flex items-center justify-between">
                                                        <div className="flex items-center space-x-2">
                                                          <span className="w-5 h-5 bg-green-500 text-white text-xs rounded-full flex items-center justify-center font-bold">1</span>
                                                          <span className="text-xs text-slate-600">首帧</span>
                                                        </div>
                                                        <button
                                                          onClick={() => downloadFrame(videoFrames[message.id].first!, 'first-frame')}
                                                          className="text-xs text-blue-500 hover:text-blue-600"
                                                        >
                                                          下载
                                                        </button>
                                                      </div>
                                                      <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                                                        <img
                                                          src={videoFrames[message.id].first!}
                                                          alt="首帧"
                                                          className="w-full h-full object-cover"
                                                        />
                                                      </div>
                                                    </div>
                                                    <div className="space-y-2">
                                                      <div className="flex items-center justify-between">
                                                        <div className="flex items-center space-x-2">
                                                          <span className="w-5 h-5 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center font-bold">2</span>
                                                          <span className="text-xs text-slate-600">尾帧</span>
                                                        </div>
                                                        <button
                                                          onClick={() => downloadFrame(videoFrames[message.id].last!, 'last-frame')}
                                                          className="text-xs text-blue-500 hover:text-blue-600"
                                                        >
                                                          下载
                                                        </button>
                                                      </div>
                                                      <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                                                        <img
                                                          src={videoFrames[message.id].last!}
                                                          alt="尾帧"
                                                          className="w-full h-full object-cover"
                                                        />
                                                      </div>
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {toolResult.result.imageData && (
                                          <div className="space-y-2">
                                            <div className="text-xs text-slate-400">imageData 结果</div>
                                            <div className="flex justify-center">
                                              <div
                                                className="cursor-pointer"
                                                onClick={() => {
                                                  setImageModal({ url: toolResult.result.imageData!, type: isVideo ? 'video' : 'image' });
                                                  setImageScale(1);
                                                }}
                                              >
                                                {isVideo ? (
                                                  <video
                                                    src={toolResult.result.imageData}
                                                    controls
                                                    className="max-w-full h-auto rounded-lg shadow-md"
                                                    style={{ maxHeight: '250px' }}
                                                  >
                                                    您的浏览器不支持视频播放。
                                                  </video>
                                                ) : (
                                                  <img
                                                    src={toolResult.result.imageData}
                                                    alt="imageData结果"
                                                    className="max-w-full h-auto rounded-lg shadow-md"
                                                    style={{ maxHeight: '250px' }}
                                                  />
                                                )}
                                              </div>
                                            </div>
                                            <div className="flex justify-center">
                                              <button
                                                onClick={() => {
                                                  const link = document.createElement('a');
                                                  link.href = toolResult.result.imageData!;
                                                  link.download = (isVideo ? 'video' : 'image') + '_data_' + Date.now() + (isVideo ? '.mp4' : '.jpg');
                                                  link.click();
                                                }}
                                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs"
                                              >
                                                下载
                                              </button>
                                            </div>
                                          </div>
                                        )}

                                        {/* 音乐生成结果展示 */}
                                        {toolResult.result.audioData && (
                                          <div className="space-y-3">
                                            <div className="text-xs text-slate-400">🎵 音乐生成结果</div>
                                            <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-4 border border-slate-700">
                                              <audio
                                                controls
                                                className="w-full"
                                                src={toolResult.result.audioData}
                                                style={{ maxHeight: '60px' }}
                                              >
                                                您的浏览器不支持音频播放。
                                              </audio>
                                              <div className="flex justify-center mt-3">
                                                <button
                                                  onClick={() => {
                                                    const link = document.createElement('a');
                                                    link.href = toolResult.result.audioData!;
                                                    link.download = 'music_' + Date.now() + '.mp3';
                                                    link.click();
                                                  }}
                                                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs flex items-center gap-1"
                                                >
                                                  <span>💾</span> 下载
                                                </button>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {/* 天气数据展示 */}
                                        {toolResult.result.weatherData && (
                                          <div className="space-y-4">
                                            {/* 标题 */}
                                            <div className="text-xs text-slate-400">🌤️ 天气信息</div>

                                            {/* 当前天气主卡片 */}
                                            <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-5 border border-slate-700">
                                              <div className="flex items-start justify-between mb-4">
                                                <div>
                                                  <div className="text-2xl font-bold text-white">
                                                    {toolResult.result.weatherData.city}
                                                  </div>
                                                  <div className="text-sm text-slate-400">
                                                    {toolResult.result.weatherData.province} {toolResult.result.weatherData.district || ''}
                                                  </div>
                                                  <div className="text-sm text-slate-500 mt-1">
                                                    {toolResult.result.weatherData.report_time}
                                                  </div>
                                                </div>
                                                <div className="text-right">
                                                  <div className="text-5xl font-bold text-white">
                                                    {toolResult.result.weatherData.temperature}°
                                                  </div>
                                                  <div className="text-lg text-slate-300">
                                                    {toolResult.result.weatherData.weather}
                                                  </div>
                                                  {toolResult.result.weatherData.temp_max && toolResult.result.weatherData.temp_min && (
                                                    <div className="text-sm text-slate-400 mt-1">
                                                      <span className="text-blue-400">{toolResult.result.weatherData.temp_min}°</span>
                                                      <span className="mx-2">/</span>
                                                      <span className="text-red-400">{toolResult.result.weatherData.temp_max}°</span>
                                                    </div>
                                                  )}
                                                </div>
                                              </div>

                                              {/* 详细信息网格 */}
                                              <div className="grid grid-cols-3 gap-3">
                                                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                                                  <div className="text-slate-500 text-xs mb-1">🌬️ 风向风力</div>
                                                  <div className="text-white text-sm font-medium">{toolResult.result.weatherData.wind_direction}</div>
                                                  <div className="text-slate-400 text-xs">{toolResult.result.weatherData.wind_power}</div>
                                                </div>
                                                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                                                  <div className="text-slate-500 text-xs mb-1">💧 湿度</div>
                                                  <div className="text-white text-sm font-medium">{toolResult.result.weatherData.humidity}%</div>
                                                </div>
                                                {toolResult.result.weatherData.feels_like !== undefined && (
                                                  <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                                                    <div className="text-slate-500 text-xs mb-1">🌡️ 体感温度</div>
                                                    <div className="text-white text-sm font-medium">{toolResult.result.weatherData.feels_like}°C</div>
                                                  </div>
                                                )}
                                              </div>
                                            </div>

                                            {/* 扩展数据 */}
                                            {toolResult.result.weatherData.visibility !== undefined && (
                                              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                                <div className="text-xs text-slate-400 mb-3">📊 气象数据</div>
                                                <div className="grid grid-cols-4 gap-3">
                                                  {(toolResult.result.weatherData.uv_index !== undefined || toolResult.result.weatherData.uv !== undefined) && (
                                                    <div className="bg-slate-900/50 rounded-lg p-3 text-center">
                                                      <div className="text-yellow-400 text-lg mb-1">☀️</div>
                                                      <div className="text-slate-400 text-xs">紫外线</div>
                                                      <div className="text-white font-bold">{toolResult.result.weatherData.uv_index || toolResult.result.weatherData.uv}</div>
                                                    </div>
                                                  )}
                                                  {toolResult.result.weatherData.visibility !== undefined && (
                                                    <div className="bg-slate-900/50 rounded-lg p-3 text-center">
                                                      <div className="text-blue-400 text-lg mb-1">👁️</div>
                                                      <div className="text-slate-400 text-xs">能见度</div>
                                                      <div className="text-white font-bold">{toolResult.result.weatherData.visibility}km</div>
                                                    </div>
                                                  )}
                                                  {toolResult.result.weatherData.pressure !== undefined && (
                                                    <div className="bg-slate-900/50 rounded-lg p-3 text-center">
                                                      <div className="text-purple-400 text-lg mb-1">⬇️</div>
                                                      <div className="text-slate-400 text-xs">气压</div>
                                                      <div className="text-white font-bold">{toolResult.result.weatherData.pressure}hPa</div>
                                                    </div>
                                                  )}
                                                  {(toolResult.result.weatherData.cloud_cover !== undefined || toolResult.result.weatherData.cloud !== undefined) && (
                                                    <div className="bg-slate-900/50 rounded-lg p-3 text-center">
                                                      <div className="text-slate-300 text-lg mb-1">☁️</div>
                                                      <div className="text-slate-400 text-xs">云量</div>
                                                      <div className="text-white font-bold">{toolResult.result.weatherData.cloud_cover || toolResult.result.weatherData.cloud}%</div>
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                            )}

                                            {/* 空气质量 */}
                                              {toolResult.result.weatherData.aqi !== undefined && (
                                                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                                  <div className="flex items-center justify-between mb-3">
                                                    <div className="text-xs text-slate-400">🌫️ 空气质量</div>
                                                    <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                                                      toolResult.result.weatherData.aqi <= 50 ? 'bg-green-500/20 text-green-400' :
                                                      toolResult.result.weatherData.aqi <= 100 ? 'bg-yellow-500/20 text-yellow-400' :
                                                      toolResult.result.weatherData.aqi <= 150 ? 'bg-orange-500/20 text-orange-400' :
                                                      'bg-red-500/20 text-red-400'
                                                    }`}>
                                                      AQI {toolResult.result.weatherData.aqi} ({toolResult.result.weatherData.aqi_category || ''})
                                                    </div>
                                                  </div>
                                                  {(toolResult.result.weatherData.air_pollutants || toolResult.result.weatherData.pm2_5 !== undefined) && (
                                                    <div className="grid grid-cols-5 gap-2">
                                                      {(toolResult.result.weatherData.air_pollutants?.pm25 || toolResult.result.weatherData.pm2_5) !== undefined && (
                                                        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500 text-[10px]">PM2.5</div>
                                                          <div className="text-white text-sm font-bold">{toolResult.result.weatherData.air_pollutants?.pm25 || toolResult.result.weatherData.pm2_5}</div>
                                                        </div>
                                                      )}
                                                      {(toolResult.result.weatherData.air_pollutants?.pm10 || toolResult.result.weatherData.pm10) !== undefined && (
                                                        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500 text-[10px]">PM10</div>
                                                          <div className="text-white text-sm font-bold">{toolResult.result.weatherData.air_pollutants?.pm10 || toolResult.result.weatherData.pm10}</div>
                                                        </div>
                                                      )}
                                                      {(toolResult.result.weatherData.air_pollutants?.so2 || toolResult.result.weatherData.so2) !== undefined && (
                                                        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500 text-[10px]">SO₂</div>
                                                          <div className="text-white text-sm font-bold">{toolResult.result.weatherData.air_pollutants?.so2 || toolResult.result.weatherData.so2}</div>
                                                        </div>
                                                      )}
                                                      {(toolResult.result.weatherData.air_pollutants?.no2 || toolResult.result.weatherData.no2) !== undefined && (
                                                        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500 text-[10px]">NO₂</div>
                                                          <div className="text-white text-sm font-bold">{toolResult.result.weatherData.air_pollutants?.no2 || toolResult.result.weatherData.no2}</div>
                                                        </div>
                                                      )}
                                                      {(toolResult.result.weatherData.air_pollutants?.co || toolResult.result.weatherData.co) !== undefined && (
                                                        <div className="bg-slate-900/50 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500 text-[10px]">CO</div>
                                                          <div className="text-white text-sm font-bold">{toolResult.result.weatherData.air_pollutants?.co || toolResult.result.weatherData.co}</div>
                                                        </div>
                                                      )}
                                                    </div>
                                                  )}
                                                </div>
                                              )}

                                            {/* 多日预报 */}
                                            {toolResult.result.weatherData.forecast && toolResult.result.weatherData.forecast.length > 0 && (
                                              <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                                <div className="text-xs text-slate-400 mb-3">📅 未来天气预报</div>
                                                <div className="space-y-3">
                                                  {toolResult.result.weatherData.forecast.map((day: any, index: number) => (
                                                    <div key={index} className="bg-slate-900/50 rounded-xl p-4">
                                                      {/* 日期和星期 */}
                                                      <div className="flex items-center justify-between mb-3">
                                                        <div>
                                                          <span className="text-white font-bold">{day.week}</span>
                                                          <span className="text-slate-500 text-sm ml-2">{day.date}</span>
                                                        </div>
                                                        {index === 0 && (
                                                          <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded">今天</span>
                                                        )}
                                                      </div>

                                                      {/* 天气概况 */}
                                                      <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center gap-3">
                                                          <div className="text-4xl">🌤️</div>
                                                          <div>
                                                            <div className="text-white font-bold text-lg">{day.weather_day}</div>
                                                            <div className="text-slate-500 text-sm">夜间: {day.weather_night}</div>
                                                          </div>
                                                        </div>
                                                        <div className="text-right">
                                                          <div className="text-2xl font-bold text-white">{day.temp_min}° / {day.temp_max}°</div>
                                                        </div>
                                                      </div>

                                                      {/* 详细信息网格 */}
                                                      <div className="grid grid-cols-4 gap-2 text-xs">
                                                        <div className="bg-slate-800 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500">🌬️ 风向</div>
                                                          <div className="text-slate-300">{day.wind_dir_day}</div>
                                                          <div className="text-slate-500">{day.wind_scale_day}</div>
                                                        </div>
                                                        <div className="bg-slate-800 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500">💧 降水</div>
                                                          <div className="text-slate-300">{day.precip}mm</div>
                                                          <div className="text-slate-500">概率 {day.pop}%</div>
                                                        </div>
                                                        <div className="bg-slate-800 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500">☀️ 紫外线</div>
                                                          <div className="text-slate-300">{day.uv_index}</div>
                                                        </div>
                                                        <div className="bg-slate-800 rounded-lg p-2 text-center">
                                                          <div className="text-slate-500">🌅 日出/日落</div>
                                                          <div className="text-slate-300">{day.sunrise}</div>
                                                          <div className="text-slate-500">{day.sunset}</div>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            )}
                                              {/* 逐小时预报 */}
                                              {(toolResult.result.weatherData.hourly_forecast || toolResult.result.weatherData.hourly) && 
                                               (toolResult.result.weatherData.hourly_forecast?.length || toolResult.result.weatherData.hourly?.length) > 0 && (
                                                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                                  <div className="text-xs text-slate-400 mb-3">⏰ 24小时逐时预报</div>
                                                  <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-thin">
                                                    {(toolResult.result.weatherData.hourly_forecast || toolResult.result.weatherData.hourly).slice(0, 24).map((hour: any, index: number) => {
                                                      const hourTime = new Date(hour.time);
                                                      const isNow = index === 0;
                                                      return (
                                                        <div key={index} className={`flex-shrink-0 rounded-xl p-3 text-center w-20 ${isNow ? 'bg-blue-500/20 border border-blue-500/50' : 'bg-slate-900/50'}`}>
                                                          <div className={`text-xs ${isNow ? 'text-blue-400 font-bold' : 'text-slate-400'}`}>
                                                            {isNow ? '现在' : `${hourTime.getHours()}:00`}
                                                          </div>
                                                          <div className="text-2xl my-2">🌤️</div>
                                                          <div className={`font-bold ${isNow ? 'text-blue-400' : 'text-white'}`}>
                                                            {hour.temperature || hour.temp}°
                                                          </div>
                                                          <div className="text-slate-500 text-xs">{hour.weather}</div>
                                                          {hour.pop > 0 && (
                                                            <div className="text-blue-400 text-xs mt-1">💧 {hour.pop}%</div>
                                                          )}
                                                          <div className="text-slate-500 text-xs mt-1">
                                                            💨 {hour.wind_direction || hour.wind_dir_day} {hour.wind_scale || hour.wind_scale_day}
                                                          </div>
                                                        </div>
                                                      );
                                                    })}
                                                  </div>
                                                </div>
                                              )}
                                              {/* 分钟级降水 */}
                                              {(() => {
                                                // 尝试获取分钟级数据，支持多种字段名
                                                let minutelyData = null;
                                                let minutelySummary = '接下来2小时降水趋势';
                                                
                                                if (toolResult.result.weatherData.minutely_forecast?.data?.length > 0) {
                                                  minutelyData = toolResult.result.weatherData.minutely_forecast.data;
                                                  if (toolResult.result.weatherData.minutely_forecast.summary) {
                                                    minutelySummary = toolResult.result.weatherData.minutely_forecast.summary;
                                                  }
                                                } else if (toolResult.result.weatherData.minutely_precip?.data?.length > 0) {
                                                  minutelyData = toolResult.result.weatherData.minutely_precip.data;
                                                  if (toolResult.result.weatherData.minutely_precip.summary) {
                                                    minutelySummary = toolResult.result.weatherData.minutely_precip.summary;
                                                  }
                                                } else if (Array.isArray(toolResult.result.weatherData.minutely) && toolResult.result.weatherData.minutely.length > 0) {
                                                  minutelyData = toolResult.result.weatherData.minutely;
                                                }
                                                
                                                if (!minutelyData) return null;
                                                
                                                const hasRain = minutelyData.slice(0, 30).filter((m: any) => m.precip > 0).length > 0;
                                                
                                                return (
                                                  <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                                    <div className="text-xs text-slate-400 mb-3">🌧️ 分钟级降水预报</div>
                                                    <div className="bg-slate-900/50 rounded-xl p-4">
                                                      <div className="flex items-center justify-between mb-3">
                                                        <div className="text-slate-400 text-sm">{minutelySummary}</div>
                                                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                                                          hasRain ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'
                                                        }`}>
                                                          {hasRain ? '🌧️ 有雨' : '☀️ 无雨'}
                                                        </div>
                                                      </div>
                                                      <div className="flex items-end gap-1 h-12">
                                                        {minutelyData.slice(0, 60).map((m: any, i: number) => (
                                                          <div
                                                            key={i}
                                                            className={`flex-1 rounded-t ${m.precip > 0 ? 'bg-blue-500' : 'bg-slate-700'}`}
                                                            style={{ height: `${m.precip > 0 ? Math.min(100, m.precip * 10 + 20) : 10}%` }}
                                                          />
                                                        ))}
                                                      </div>
                                                      <div className="flex justify-between text-xs text-slate-500 mt-2">
                                                        <span>现在</span>
                                                        <span>30分钟后</span>
                                                        <span>60分钟后</span>
                                                      </div>
                                                    </div>
                                                  </div>
                                                );
                                              })()}
                                              {/* 生活指数 */}
                                              {toolResult.result.weatherData.life_indices && (
                                                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                                  <div className="text-xs text-slate-400 mb-3">📊 生活指数</div>
                                                  <div className="grid grid-cols-2 gap-3">
                                                    {toolResult.result.weatherData.life_indices.clothing && (
                                                      <div className="bg-gradient-to-br from-green-900/30 to-green-800/10 rounded-xl p-3 border border-green-800/30">
                                                        <div className="flex items-center gap-2 mb-2">
                                                          <span className="text-xl">👕</span>
                                                          <span className="text-green-400 text-sm font-bold">穿衣指数</span>
                                                        </div>
                                                        <div className="text-white font-bold">{toolResult.result.weatherData.life_indices.clothing.level}</div>
                                                        <div className="text-slate-400 text-xs mt-1">{toolResult.result.weatherData.life_indices.clothing.brief}</div>
                                                        <div className="text-slate-500 text-xs mt-2">{toolResult.result.weatherData.life_indices.clothing.advice}</div>
                                                      </div>
                                                    )}
                                                    {toolResult.result.weatherData.life_indices.uv && (
                                                      <div className="bg-gradient-to-br from-yellow-900/30 to-yellow-800/10 rounded-xl p-3 border border-yellow-800/30">
                                                        <div className="flex items-center gap-2 mb-2">
                                                          <span className="text-xl">☀️</span>
                                                          <span className="text-yellow-400 text-sm font-bold">紫外线</span>
                                                        </div>
                                                        <div className="text-white font-bold">{toolResult.result.weatherData.life_indices.uv.level}</div>
                                                        <div className="text-slate-400 text-xs mt-1">{toolResult.result.weatherData.life_indices.uv.brief}</div>
                                                        <div className="text-slate-500 text-xs mt-2">{toolResult.result.weatherData.life_indices.uv.advice}</div>
                                                      </div>
                                                    )}
                                                    {toolResult.result.weatherData.life_indices.car_wash && (
                                                      <div className="bg-gradient-to-br from-cyan-900/30 to-cyan-800/10 rounded-xl p-3 border border-cyan-800/30">
                                                        <div className="flex items-center gap-2 mb-2">
                                                          <span className="text-xl">🚗</span>
                                                          <span className="text-cyan-400 text-sm font-bold">洗车指数</span>
                                                        </div>
                                                        <div className="text-white font-bold">{toolResult.result.weatherData.life_indices.car_wash.level}</div>
                                                        <div className="text-slate-400 text-xs mt-1">{toolResult.result.weatherData.life_indices.car_wash.brief}</div>
                                                        <div className="text-slate-500 text-xs mt-2">{toolResult.result.weatherData.life_indices.car_wash.advice}</div>
                                                      </div>
                                                    )}
                                                    {toolResult.result.weatherData.life_indices.exercise && (
                                                      <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/10 rounded-xl p-3 border border-blue-800/30">
                                                        <div className="flex items-center gap-2 mb-2">
                                                          <span className="text-xl">🏃</span>
                                                          <span className="text-blue-400 text-sm font-bold">运动指数</span>
                                                        </div>
                                                        <div className="text-white font-bold">{toolResult.result.weatherData.life_indices.exercise.level}</div>
                                                        <div className="text-slate-400 text-xs mt-1">{toolResult.result.weatherData.life_indices.exercise.brief}</div>
                                                        <div className="text-slate-500 text-xs mt-2">{toolResult.result.weatherData.life_indices.exercise.advice}</div>
                                                      </div>
                                                    )}
                                                    {toolResult.result.weatherData.life_indices.travel && (
                                                      <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/10 rounded-xl p-3 border border-purple-800/30">
                                                        <div className="flex items-center gap-2 mb-2">
                                                          <span className="text-xl">✈️</span>
                                                          <span className="text-purple-400 text-sm font-bold">出行指数</span>
                                                        </div>
                                                        <div className="text-white font-bold">{toolResult.result.weatherData.life_indices.travel.level}</div>
                                                        <div className="text-slate-400 text-xs mt-1">{toolResult.result.weatherData.life_indices.travel.brief}</div>
                                                        <div className="text-slate-500 text-xs mt-2">{toolResult.result.weatherData.life_indices.travel.advice}</div>
                                                      </div>
                                                    )}
                                                    {toolResult.result.weatherData.life_indices.cold_risk && (
                                                      <div className="bg-gradient-to-br from-red-900/30 to-red-800/10 rounded-xl p-3 border border-red-800/30">
                                                        <div className="flex items-center gap-2 mb-2">
                                                          <span className="text-xl">🤧</span>
                                                          <span className="text-red-400 text-sm font-bold">感冒指数</span>
                                                        </div>
                                                        <div className="text-white font-bold">{toolResult.result.weatherData.life_indices.cold_risk.level}</div>
                                                        <div className="text-slate-400 text-xs mt-1">{toolResult.result.weatherData.life_indices.cold_risk.brief}</div>
                                                        <div className="text-slate-500 text-xs mt-2">{toolResult.result.weatherData.life_indices.cold_risk.advice}</div>
                                                      </div>
                                                    )}
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                        )}

                                        {/* 失败重试按钮 */}
                                        {!toolResult.result.success && (
                                          <div className="flex justify-center">
                                            <button
                                              onClick={() => {
                                                // 重试逻辑 - 重新执行工具调用
                                                const retry = async () => {
                                                  const newToolResult = await executeToolCall(toolCall);
                                                  newToolResult.toolCallId = toolCall.id;
                                                  newToolResult.isVideo = isVideo;
                                                  setMessages(prev => prev.map(m =>
                                                    m.id === message.id
                                                      ? { ...m, toolResult: newToolResult }
                                                      : m
                                                  ));
                                                };
                                                retry();
                                              }}
                                              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-xs"
                                            >
                                              重新请求
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* 主内容 */}
                          {message.content && (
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
                                  table: ({ children }: any) => <table className="my-3 w-full border-collapse border border-white bg-black">{children}</table>,
                                  thead: ({ children }: any) => <thead className="border-b border-white">{children}</thead>,
                                  tbody: ({ children }: any) => <tbody>{children}</tbody>,
                                  tr: ({ children }: any) => <tr className="border-b border-white/50 last:border-b-0">{children}</tr>,
                                  th: ({ children }: any) => <th className="px-4 py-2 text-left font-bold text-white border-r border-white/50 last:border-r-0 bg-black">{children}</th>,
                                  td: ({ children }: any) => <td className="px-4 py-2 text-white border-r border-white/50 last:border-r-0 bg-black">{children}</td>,
                                }}
                              >
                                {renderMathInText(processContentWithCitations(message.content, message.citations))}
                              </ReactMarkdown>
                            </div>
                          )}
                          
                          {/* AI消息复制按钮 - 仅在纯文本回复（无工具调用）时显示 */}
                          {!message.toolCalls && message.role === 'assistant' && (
                            <div className="flex justify-start mt-3 -ml-1">
                              <button
                                onClick={() => {
                                  const text = typeof message.content === 'string' 
                                    ? message.content 
                                    : message.content
                                        .filter((c: any) => c.type === 'text')
                                        .map((c: any) => c.text)
                                        .join('');
                                  navigator.clipboard.writeText(text);
                                }}
                                className="text-slate-400 hover:text-white transition-colors p-1"
                                title="复制回复内容"
                              >
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                  <path d="M6.14929 4.02032C7.11197 4.02032 7.87983 4.02016 8.49597 4.07598C9.12128 4.13269 9.65792 4.25188 10.1415 4.53106C10.7202 4.8653 11.2008 5.3459 11.535 5.92462C11.8142 6.40818 11.9334 6.94481 11.9901 7.57012C12.0459 8.18625 12.0458 8.95419 12.0458 9.9168C12.0458 10.8795 12.0459 11.6473 11.9901 12.2635C11.9334 12.8888 11.8142 13.4254 11.535 13.909C11.2008 14.4877 10.7202 14.9683 10.1415 15.3025C9.65792 15.5817 9.12128 15.7009 8.49597 15.7576C7.87984 15.8134 7.11196 15.8133 6.14929 15.8133C5.18667 15.8133 4.41874 15.8134 3.80261 15.7576C3.1773 15.7009 2.64067 15.5817 2.1571 15.3025C1.5784 14.9683 1.09778 14.4877 0.76355 13.909C0.484366 13.4254 0.365184 12.8888 0.308472 12.2635C0.252649 11.6473 0.252808 10.8795 0.252808 9.9168C0.252808 8.95418 0.252664 8.18625 0.308472 7.57012C0.365184 6.94481 0.484366 6.40818 0.76355 5.92462C1.09777 5.34589 1.57839 4.86529 2.1571 4.53106C2.64067 4.25188 3.1773 4.13269 3.80261 4.07598C4.41874 4.02017 5.18666 4.02032 6.14929 4.02032ZM6.14929 5.37774C5.16181 5.37774 4.46634 5.37761 3.92566 5.42657C3.39434 5.47472 3.07859 5.56574 2.83582 5.70587C2.4632 5.92106 2.15354 6.2307 1.93835 6.60333C1.79823 6.8461 1.70721 7.16185 1.65906 7.69317C1.6101 8.23385 1.61023 8.92933 1.61023 9.9168C1.61023 10.9043 1.61009 11.5998 1.65906 12.1404C1.70721 12.6717 1.79823 12.9875 1.93835 13.2303C2.15356 13.6029 2.46321 13.9126 2.83582 14.1277C3.07859 14.2679 3.39434 14.3589 3.92566 14.407C4.46634 14.456 5.16182 14.4559 6.14929 14.4559C7.13682 14.4559 7.83224 14.456 8.37292 14.407C8.90425 14.3589 9.21999 14.2679 9.46277 14.1277C9.83535 13.9126 10.145 13.6029 10.3602 13.2303C10.5004 12.9875 10.5914 12.6717 10.6395 12.1404C10.6885 11.5998 10.6884 10.9043 10.6884 9.9168C10.6884 8.92934 10.6885 8.23384 10.6395 7.69317C10.5914 7.16185 10.5004 6.8461 10.3602 6.60333C10.1451 6.23071 9.83536 5.92107 9.46277 5.70587C9.21999 5.56574 8.90424 5.47472 8.37292 5.42657C7.83224 5.3776 7.13682 5.37774 6.14929 5.37774ZM9.80164 0.367975C10.7638 0.367975 11.5314 0.36788 12.1473 0.423639C12.7726 0.480307 13.3093 0.598759 13.7928 0.877741C14.3717 1.21192 14.8521 1.69355 15.1864 2.27227C15.4655 2.75574 15.5857 3.29164 15.6425 3.9168C15.6983 4.53301 15.6971 5.3016 15.6971 6.26446V7.82989C15.6971 8.29264 15.6989 8.58993 15.6649 8.84844C15.4668 10.3525 14.401 11.5738 12.9833 11.9988V10.5467C13.6973 10.1903 14.2105 9.49662 14.3192 8.67169C14.3387 8.52347 14.3407 8.3358 14.3407 7.82989V6.26446C14.3407 5.27706 14.3398 4.58149 14.2909 4.04083C14.2428 3.50968 14.1526 3.19372 14.0126 2.95098C13.7974 2.57849 13.4876 2.26869 13.1151 2.05352C12.8724 1.91347 12.5564 1.82237 12.0253 1.77423C11.4847 1.72528 10.7888 1.7254 9.80164 1.7254H7.71472C6.7562 1.72558 5.92665 2.27697 5.52332 3.07891H4.07019C4.54221 1.51132 5.9932 0.368186 7.71472 0.367975H9.80164Z" fill="currentColor"></path>
                                </svg>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )})}
                <div ref={messagesEndRef} />

                {/* 图片预览模态框 */}
                {imageModal && (
                  <div
                    className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
                    onClick={() => setImageModal(null)}
                  >
                    <div className="relative max-w-[95vw] max-h-[95vh] flex flex-col">
                      {/* 控制栏 */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => { e.stopPropagation(); setImageScale(prev => Math.max(0.5, prev - 0.1)); }}
                            className="px-3 py-1 bg-slate-700 text-white rounded hover:bg-slate-600 text-sm"
                          >
                            缩小
                          </button>
                          <span className="text-white text-sm min-w-[60px] text-center">{Math.round(imageScale * 100)}%</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); setImageScale(prev => Math.min(3, prev + 0.1)); }}
                            className="px-3 py-1 bg-slate-700 text-white rounded hover:bg-slate-600 text-sm"
                          >
                            放大
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setImageScale(1); }}
                            className="px-3 py-1 bg-slate-700 text-white rounded hover:bg-slate-600 text-sm"
                          >
                            重置
                          </button>
                        </div>
                        <button
                          onClick={() => setImageModal(null)}
                          className="px-4 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                        >
                          关闭
                        </button>
                      </div>
                      {/* 图片/视频 */}
                      <div
                        className="flex items-center justify-center overflow-auto"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {imageModal.type === 'video' ? (
                          <video
                            src={imageModal.url}
                            controls
                            className="max-w-full max-h-[80vh] rounded-lg"
                            style={{ transform: `scale(${imageScale})`, transformOrigin: 'center' }}
                          >
                            您的浏览器不支持视频播放。
                          </video>
                        ) : (
                          <img
                            src={imageModal.url}
                            alt="预览"
                            className="max-w-full max-h-[80vh] rounded-lg cursor-move"
                            style={{ transform: `scale(${imageScale})`, transformOrigin: 'center' }}
                            onWheel={(e) => {
                              const delta = e.deltaY > 0 ? -0.1 : 0.1;
                              setImageScale(prev => Math.min(3, Math.max(0.5, prev + delta)));
                            }}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* 输入区域 */}
        {(() => {
          const currentModelData = models.find(m => m.name === currentModel);
          const isPaidOnly = currentModelData?.paid_only === true;
          
          return (
            <footer className="bg-slate-800/80 backdrop-blur border-t border-slate-700 px-0 sm:px-4 py-3 sm:py-4 sticky bottom-0 z-30">
              {isPaidOnly && (
                <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center z-40 rounded-2xl">
                  <div className="text-white text-2xl font-bold text-center px-4">
                    模型未开放
                  </div>
                </div>
              )}
              <div className="max-w-5xl mx-auto relative">
                {/* 上部分：输入框+按钮 */}
                <div className="mx-3 sm:mx-0">
                  <div className="bg-slate-700/50 rounded-2xl border-[5px] border-slate-600/50 overflow-hidden">
                {/* 文件上传预览区 */}
                {uploadedFiles.length > 0 && (
                  <div className="p-3 sm:p-4 border-b border-slate-600/30">
                    <div className="flex items-start gap-2 overflow-x-auto pb-2">
                      {uploadedFiles.map((uploadFile) => (
                        <div
                          key={uploadFile.id}
                          className={`relative flex-shrink-0 w-20 h-20 rounded-lg border-2 overflow-hidden ${
                            uploadFile.status === 'success'
                              ? 'border-green-500'
                              : uploadFile.status === 'error'
                              ? 'border-red-500'
                              : 'border-white'
                          }`}
                        >
                          {/* 文件内容显示 */}
                          {uploadFile.type === 'image' && uploadFile.previewUrl ? (
                            <img
                              src={uploadFile.previewUrl}
                              alt="上传的图片"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center p-1 bg-slate-800/50">
                              <div className="text-xs text-white text-center break-all overflow-hidden">
                                {uploadFile.file.name}
                              </div>
                            </div>
                          )}
                          
                          {/* 上传进度条 */}
                          {uploadFile.status === 'uploading' && (
                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                              <svg className="w-10 h-10 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                              <div className="absolute text-xs text-white font-bold">
                                {uploadFile.progress}%
                              </div>
                            </div>
                          )}
                          
                          {/* 错误状态 */}
                          {uploadFile.status === 'error' && (
                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                              <div className="text-red-400 text-center">
                                <div className="text-2xl">✕</div>
                                <div className="text-xs mt-1">上传失败</div>
                              </div>
                            </div>
                          )}
                          
                          {/* 删除按钮 */}
                          <button
                            onClick={() => removeUploadFile(uploadFile.id)}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-xs font-bold transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* 上整行：输入框 */}
                <div className="p-3 sm:p-4 overflow-hidden">
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                      if (e.key === 'Enter' && (e.shiftKey || e.ctrlKey)) {
                        e.preventDefault();
                        const textarea = e.target as HTMLTextAreaElement;
                        const start = textarea.selectionStart;
                        const end = textarea.selectionEnd;
                        const newValue = input.substring(0, start) + '\n' + input.substring(end);
                        setInput(newValue);
                        setTimeout(() => {
                          textarea.selectionStart = textarea.selectionEnd = start + 1;
                        }, 0);
                      }
                    }}
                    placeholder="请输入"
                    disabled={isLoading}
                    className="w-full bg-transparent text-white placeholder-slate-400 focus:outline-none resize-none disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    rows={1}
                    style={{
                      maxHeight: '80px',
                      overflowY: 'auto',
                      scrollbarWidth: 'thin',
                      scrollbarColor: '#3b82f6 transparent'
                    }}
                  />
                  <style jsx>{`
                    textarea::-webkit-scrollbar {
                      width: 6px;
                    }
                    textarea::-webkit-scrollbar-track {
                      background: transparent;
                    }
                    textarea::-webkit-scrollbar-thumb {
                      background-color: #3b82f6;
                      border-radius: 3px;
                    }
                    textarea::-webkit-scrollbar-thumb:hover {
                      background-color: #2563eb;
                    }
                  `}</style>
                </div>
                
                {/* 下一行：按钮 */}
                <div className="px-3 sm:px-4 pb-3 sm:pb-4 flex items-center justify-between">
                  {/* 左侧：深度思考按钮 */}
                  <div>
                    {(() => {
                      const currentModelData = models.find(m => m.name === currentModel);
                      const hasReasoning = currentModelData?.reasoning;
                      if (!hasReasoning) return null;
                      
                      return (
                        <button
                          onClick={() => setShowThinking(!showThinking)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                            showThinking
                              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/50'
                              : 'bg-slate-800 text-white border border-slate-600'
                          }`}
                          title="先思考后回答，解决推理问题"
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M7.06431 5.93342C7.68763 5.93342 8.19307 6.43904 8.19322 7.06233C8.19322 7.68573 7.68772 8.19123 7.06431 8.19123C6.44099 8.19113 5.9354 7.68567 5.9354 7.06233C5.93555 6.43911 6.44108 5.93353 7.06431 5.93342Z" fill="currentColor"></path>
                            <path fillRule="evenodd" clipRule="evenodd" d="M8.6815 0.963693C10.1169 0.447019 11.6266 0.374829 12.5633 1.31135C13.5 2.24805 13.4277 3.75776 12.911 5.19319C12.7126 5.74431 12.4386 6.31796 12.0965 6.89729C12.4969 7.54638 12.8141 8.19018 13.036 8.80647C13.5527 10.2419 13.6251 11.7516 12.6883 12.6883C11.7516 13.625 10.242 13.5527 8.8065 13.036C8.19022 12.8141 7.54641 12.4969 6.89732 12.0965C6.31797 12.4386 5.74435 12.7125 5.19322 12.911C3.75777 13.4276 2.2481 13.5 1.31138 12.5633C0.374859 11.6266 0.447049 10.1168 0.963724 8.68147C1.17185 8.10338 1.46321 7.50063 1.82896 6.8924C1.52182 6.35711 1.27235 5.82825 1.08872 5.31819C0.572068 3.88278 0.499714 2.37306 1.43638 1.43635C2.37308 0.499655 3.8828 0.572044 5.31822 1.08869C5.82828 1.27232 6.35715 1.5218 6.89243 1.82893C7.50066 1.46318 8.10341 1.17181 8.6815 0.963693ZM11.3573 8.01154C10.9083 8.62253 10.3901 9.22873 9.80943 9.8094C9.22877 10.3901 8.62255 10.9083 8.01158 11.3572C8.4257 11.5841 8.8287 11.7688 9.21275 11.9071C10.5456 12.3868 11.4246 12.2547 11.8397 11.8397C12.2548 11.4246 12.3869 10.5456 11.9071 9.21272C11.7688 8.82866 11.5841 8.42568 11.3573 8.01154ZM2.56529 8.02912C2.37344 8.39322 2.21495 8.74796 2.09263 9.08772C1.61291 10.4204 1.74512 11.2995 2.16001 11.7147C2.57505 12.1297 3.45415 12.2618 4.78697 11.7821C5.11057 11.6656 5.44786 11.5164 5.7938 11.3367C5.249 10.9223 4.70922 10.4533 4.19029 9.9344C3.57578 9.31987 3.03169 8.67633 2.56529 8.02912ZM6.90708 3.2469C6.24065 3.70479 5.5646 4.26321 4.91392 4.91389C4.26325 5.56456 3.70482 6.24063 3.24693 6.90705C3.72674 7.63325 4.32777 8.37459 5.03892 9.08576C5.64943 9.69627 6.28183 10.2265 6.90806 10.6678C7.59368 10.2025 8.2908 9.63076 8.96079 8.96076C9.6308 8.29075 10.2025 7.59366 10.6678 6.90803C10.2265 6.2818 9.69631 5.6494 9.08579 5.03889C8.37462 4.32773 7.63328 3.72672 6.90708 3.2469ZM11.7147 2.15998C11.2996 1.74509 10.4204 1.61288 9.08775 2.0926C8.74835 2.21479 8.39382 2.37271 8.03013 2.56428C8.67728 3.03065 9.31995 3.5758 9.93443 4.19026C10.4534 4.7092 10.9223 5.24896 11.3368 5.79377C11.5164 5.44785 11.6656 5.11052 11.7821 4.78694C12.2618 3.45416 12.1297 2.57502 11.7147 2.15998ZM4.91197 2.2176C3.57922 1.73788 2.70004 1.86995 2.28501 2.28498C1.87001 2.70003 1.73791 3.5792 2.21763 4.91194C2.31709 5.18822 2.44112 5.47427 2.58677 5.7674C3.01931 5.1887 3.51474 4.6158 4.06529 4.06526C4.61584 3.5147 5.18872 3.01928 5.76872 2.58674C5.47431 2.4411 5.18824 2.31706 4.91197 2.2176Z" fill="currentColor"></path>
                          </svg>
                          <span className="text-xs">深度思考</span>
                        </button>
                      );
                    })()}
                  </div>
                  
                  {/* 右侧：圆形按钮 */}
                  <div className="flex items-center gap-2">
                    {/* 附件按钮 - 电脑端：直接选择文件 */}
                    <button
                      onClick={() => {
                        const currentModelData = models.find(m => m.name === currentModel);
                        const input_modalities = currentModelData?.input_modalities || [];
                        
                        // 创建文件输入框 - 允许所有文件类型
                        const input = document.createElement('input');
                        input.type = 'file';
                        // 允许所有文件类型，由前端判断模型是否支持
                        input.accept = '*/*';
                        input.onchange = (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0];
                          if (file) {
                            // 确定文件类型 - 通过MIME类型和文件后缀双重判断
                            let fileType: 'image' | 'video' | 'audio' | 'file' = 'file';
                            const ext = file.name.split('.').pop()?.toLowerCase() || '';
                            
                            if (file.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) {
                              fileType = 'image';
                            } else if (file.type.startsWith('video/') || ['mp4', 'webm', 'mov', 'avi', 'mkv', 'flv', 'wmv'].includes(ext)) {
                              fileType = 'video';
                            } else if (file.type.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'flac', 'opus', 'aac', 'm4a'].includes(ext)) {
                              fileType = 'audio';
                            }
                            
                            // 检查模型是否支持该文件类型（除了file类型外）
                            if (fileType !== 'file') {
                              const modelSupports = input_modalities.includes(fileType);
                              if (!modelSupports) {
                                const fileTypeNames = { image: '图片', video: '视频', audio: '音频', file: '文件' };
                                alert(`当前模型不支持${fileTypeNames[fileType as keyof typeof fileTypeNames]}文件`);
                                return;
                              }
                            }
                            
                            // 直接上传，不显示确认对话框
                            handleFileSelect(file, fileType);
                          }
                        };
                        input.click();
                      }}
                      className="w-10 h-10 bg-slate-800 text-white rounded-full flex items-center justify-center transition-all border border-slate-600 flex-shrink-0"
                    >
                      {/* 移动端：+号，点击后旋转45度变成×号 */}
                      <span className="sm:hidden text-xl transition-all duration-200" style={{ transform: isAttachmentOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}>+</span>
                      {/* 桌面端：文件图标 */}
                      <svg className="hidden sm:block w-4 h-4" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M5.5498 9.75V5H6.9502V9.75C6.9502 10.3299 7.4201 10.7998 8 10.7998C8.5799 10.7998 9.0498 10.3299 9.0498 9.75V4.5C9.0498 2.9536 7.7964 1.7002 6.25 1.7002C4.7036 1.7002 3.4502 2.9536 3.4502 4.5V9.75C3.4502 12.2629 5.4871 14.2998 8 14.2998C10.5129 14.2998 12.5498 12.2629 12.5498 9.75V4H13.9502V9.75C13.9502 13.0361 11.2861 15.7002 8 15.7002C4.71391 15.7002 2.0498 13.0361 2.0498 9.75V4.5C2.04981 2.1804 3.9304 0.299806 6.25 0.299806C8.5696 0.299806 10.4502 2.1804 10.4502 4.5V9.75C10.4502 11.1031 9.3531 12.2002 8 12.2002C6.6469 12.2002 5.5498 11.1031 5.5498 9.75Z" fill="currentColor"></path>
                      </svg>
                    </button>
                    
                    {/* 发送按钮 */}
                    <button
                      onClick={sendMessage}
                      disabled={isLoading || (!input.trim() && uploadedFiles.filter(f => f.status === 'success').length === 0)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        isLoading || (!input.trim() && uploadedFiles.filter(f => f.status === 'success').length === 0)
                          ? 'bg-blue-600/50 grayscale'
                          : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/30'
                      } disabled:cursor-not-allowed`}
                      title={isLoading ? '' : (input.trim() ? '发送消息' : '请选择文件或输入内容')}
                    >
                      {isLoading ? (
                        <svg className="w-5 h-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4 text-white" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M8.3125 0.981587C8.66767 1.0545 8.97902 1.20558 9.2627 1.43374C9.48724 1.61438 9.73029 1.85933 9.97949 2.10854L14.707 6.83608L13.293 8.25014L9 3.95717V15.0431H7V3.95717L2.70703 8.25014L1.29297 6.83608L6.02051 2.10854C6.26971 1.85933 6.51277 1.61438 6.7373 1.43374C6.97662 1.24126 7.28445 1.04542 7.6875 0.981587C7.8973 0.94841 8.1031 0.956564 8.3125 0.981587Z" fill="currentColor"></path>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            {/* 下部分：功能按钮 - 移动端显示在输入框下方 */}
            {isAttachmentOpen && (
              <div className="mt-3 px-0">
                <div className="flex items-center justify-around gap-2">
                  {(() => {
                    const currentModelData = models.find(m => m.name === currentModel);
                    const canSendImage = currentModelData?.input_modalities?.includes('image');
                    const canSendVideo = currentModelData?.input_modalities?.includes('video');
                    const canSendAudio = currentModelData?.input_modalities?.includes('audio');
                    return (
                      <>
                        <button
                          disabled={!canSendImage || isLoading}
                          className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                            canSendImage && !isLoading
                              ? 'bg-slate-600/50 hover:bg-slate-600 text-white'
                              : 'bg-slate-700/30 text-slate-500 cursor-not-allowed'
                          }`}
                          onClick={() => {
                            if (canSendImage) {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'image/*';
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) {
                                  setIsAttachmentOpen(false);
                                  handleFileSelect(file, 'image');
                                }
                              };
                              input.click();
                            }
                          }}
                        >
                          <span className="text-xl">🖼️</span>
                          <span className="text-xs">图片</span>
                        </button>
                        <button
                          disabled={!canSendVideo || isLoading}
                          className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                            canSendVideo && !isLoading
                              ? 'bg-slate-600/50 hover:bg-slate-600 text-white'
                              : 'bg-slate-700/30 text-slate-500 cursor-not-allowed'
                          }`}
                          onClick={() => {
                            if (canSendVideo) {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'video/*';
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) {
                                  setIsAttachmentOpen(false);
                                  handleFileSelect(file, 'video');
                                }
                              };
                              input.click();
                            }
                          }}
                        >
                          <span className="text-xl">🎬</span>
                          <span className="text-xs">视频</span>
                        </button>
                        <button
                          disabled={!canSendAudio || isLoading}
                          className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                            canSendAudio && !isLoading
                              ? 'bg-slate-600/50 hover:bg-slate-600 text-white'
                              : 'bg-slate-700/30 text-slate-500 cursor-not-allowed'
                          }`}
                          onClick={() => {
                            if (canSendAudio) {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'audio/*';
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) {
                                  setIsAttachmentOpen(false);
                                  handleFileSelect(file, 'audio');
                                }
                              };
                              input.click();
                            }
                          }}
                        >
                          <span className="text-xl">🎙️</span>
                          <span className="text-xs">音频</span>
                        </button>
                        {/* 文件按钮 - 始终可用 */}
                        <button
                          disabled={isLoading}
                          className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                            !isLoading
                              ? 'bg-slate-600/50 hover:bg-slate-600 text-white'
                              : 'bg-slate-700/30 text-slate-500 cursor-not-allowed'
                          }`}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = '*/*';
                            input.onchange = (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0];
                              if (file) {
                                // 确定文件类型 - 通过MIME类型和文件后缀双重判断
                                let fileType: 'image' | 'video' | 'audio' | 'file' = 'file';
                                const ext = file.name.split('.').pop()?.toLowerCase() || '';
                                
                                if (file.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) {
                                  fileType = 'image';
                                } else if (file.type.startsWith('video/') || ['mp4', 'webm', 'mov', 'avi', 'mkv', 'flv', 'wmv'].includes(ext)) {
                                  fileType = 'video';
                                } else if (file.type.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'flac', 'opus', 'aac', 'm4a'].includes(ext)) {
                                  fileType = 'audio';
                                }
                                
                                // 检查模型是否支持该文件类型（除了file类型外）
                                if (fileType !== 'file') {
                                  const modelSupports = currentModelData?.input_modalities?.includes(fileType);
                                  if (!modelSupports) {
                                    const fileTypeNames = { image: '图片', video: '视频', audio: '音频', file: '文件' };
                                    alert(`当前模型不支持${fileTypeNames[fileType as keyof typeof fileTypeNames]}文件`);
                                    return;
                                  }
                                }
                                
                                setIsAttachmentOpen(false);
                                handleFileSelect(file, fileType);
                              }
                            };
                            input.click();
                          }}
                        >
                          <span className="text-xl">📄</span>
                          <span className="text-xs">文件</span>
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}
              </div>
            </footer>
          );
        })()}
      </div>
    </div>
  );
}
