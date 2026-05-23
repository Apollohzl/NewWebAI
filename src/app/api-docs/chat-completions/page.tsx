'use client';

import { useState } from 'react';
import Link from 'next/link';

const ChatCompletionsPage = () => {
  const [copied, setCopied] = useState<string | null>(null);
  const [expandedParams, setExpandedParams] = useState<Set<string>>(new Set(['messages']));

  const toggleParam = (paramName: string) => {
    const newExpanded = new Set(expandedParams);
    if (newExpanded.has(paramName)) {
      newExpanded.delete(paramName);
    } else {
      newExpanded.add(paramName);
    }
    setExpandedParams(newExpanded);
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const basicExample = `// 使用 OpenAI SDK
import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: 'https://hzliflow.ken520.top/api/v1',
  apiKey: 'your-api-key'
});

const response = await client.chat.completions.create({
  model: 'openai',
  messages: [
    { role: 'user', content: '你好，讲个笑话' }
  ]
});

console.log(response.choices[0].message.content);`;

  const streamExample = `// 流式输出示例
const response = await client.chat.completions.create({
  model: 'openai',
  messages: [
    { role: 'user', content: '写一首关于春天的诗' }
  ],
  stream: true
});

for await (const chunk of response) {
  process.stdout.write(chunk.choices[0]?.delta?.content || '');
}`;

  const visionExample = `// 视觉输入示例
const response = await client.chat.completions.create({
  model: 'openai',
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: '这张图片里有什么？' },
        {
          type: 'image_url',
          image_url: { url: 'https://example.com/image.jpg' }
        }
      ]
    }
  ]
});`;

  const toolExample = `// 工具调用示例
const response = await client.chat.completions.create({
  model: 'openai',
  messages: [
    { role: 'user', content: '明天上海的天气怎么样？' }
  ],
  tools: [
    {
      type: 'function',
      function: {
        name: 'get_weather',
        description: '获取指定城市的天气信息',
        parameters: {
          type: 'object',
          properties: {
            location: { type: 'string' },
            date: { type: 'string' }
          },
          required: ['location']
        }
      }
    }
  ],
  tool_choice: 'auto'
});`;

  const audioExample = `// 音频输出示例
const response = await client.chat.completions.create({
  model: 'openai-audio',
  messages: [
    { role: 'user', content: '讲个故事' }
  ],
  modalities: ['audio', 'text'],
  audio: {
    format: 'mp3',
    voice: 'alloy'
  }
});`;

  const features = [
    {
      icon: '💬',
      title: '智能对话',
      description: '支持多种模型，从GPT-5到其他专业模型，提供智能的文本对话能力'
    },
    {
      icon: '⚡',
      title: '流式输出',
      description: '实时流式传输响应，提供更流畅的用户体验，支持自定义流式选项'
    },
    {
      icon: '🖼️',
      title: '视觉能力',
      description: '支持图像输入，让AI能够理解和分析图片内容，支持多模态对话'
    },
    {
      icon: '🔧',
      title: '工具调用',
      description: '强大的Function Calling能力，可以调用外部API和工具，实现复杂功能'
    },
    {
      icon: '🧠',
      title: '推理模式',
      description: '支持多种推理模式，显示AI的思考过程，提供更透明的对话体验'
    },
    {
      icon: '🎵',
      title: '音频输出',
      description: '支持直接生成音频，多种声音和格式选择，实现文本到语音的转换'
    },
    {
      icon: '📊',
      title: '结构输出',
      description: '支持JSON Schema等结构化输出格式，便于数据提取和应用集成'
    },
    {
      icon: '🛡️',
      title: '内容过滤',
      description: '内置内容安全过滤，自动检测和过滤有害内容，保障安全使用'
    }
  ];

  const parameterTree = {
    messages: {
      type: 'Array',
      required: true,
      description: '消息数组，包含对话历史',
      children: {
        role: {
          type: 'String',
          required: true,
          description: '消息角色：system, user, assistant',
          enum: ['system', 'user', 'assistant']
        },
        content: {
          type: 'String | Array',
          required: true,
          description: '消息内容，可以是文本或多媒体数组',
          children: {
            text: {
              type: 'String',
              description: '文本内容'
            },
            image_url: {
              type: 'Object',
              description: '图片URL对象',
              children: {
                url: {
                  type: 'String',
                  required: true,
                  description: '图片URL地址'
                },
                detail: {
                  type: 'String',
                  description: '图片细节级别：low, high, auto',
                  enum: ['low', 'high', 'auto']
                }
              }
            }
          }
        },
        name: {
          type: 'String',
          required: false,
          description: '消息发送者的名称'
        },
        cache_control: {
          type: 'Object',
          required: false,
          description: '缓存控制配置',
          children: {
            type: {
              type: 'String',
              required: true,
              description: '缓存类型',
              enum: ['ephemeral']
            }
          }
        }
      }
    },
    model: {
      type: 'String',
      required: false,
      description: '模型名称，默认为openai'
    },
    temperature: {
      type: 'Number',
      required: false,
      description: '温度参数，范围0-2，控制输出随机性',
      range: { min: 0, max: 2 },
      default: 0.7
    },
    max_tokens: {
      type: 'Integer',
      required: false,
      description: '最大生成token数',
      min: 1
    },
    stream: {
      type: 'Boolean',
      required: false,
      description: '是否流式输出',
      default: false,
      children: {
        stream_options: {
          type: 'Object',
          description: '流式输出选项',
          children: {
            include_usage: {
              type: 'Boolean',
              description: '是否包含使用统计'
            }
          }
        }
      }
    },
    tools: {
      type: 'Array',
      required: false,
      description: '可调用的工具/函数列表',
      children: {
        type: {
          type: 'String',
          required: true,
          description: '工具类型',
          enum: ['function']
        },
        function: {
          type: 'Object',
          required: true,
          description: '函数定义',
          children: {
            name: {
              type: 'String',
              required: true,
              description: '函数名称'
            },
            description: {
              type: 'String',
              description: '函数描述'
            },
            parameters: {
              type: 'Object',
              required: true,
              description: '函数参数Schema'
            },
            strict: {
              type: 'Boolean',
              description: '是否严格模式'
            }
          }
        }
      }
    },
    tool_choice: {
      type: 'String | Object',
      required: false,
      description: '工具选择策略：none, auto, required或指定工具',
      enum: ['none', 'auto', 'required']
    },
    parallel_tool_calls: {
      type: 'Boolean',
      required: false,
      description: '是否允许并行工具调用',
      default: true
    },
    modalities: {
      type: 'Array',
      required: false,
      description: '输出模态：text, audio',
      enum: ['text', 'audio']
    },
    audio: {
      type: 'Object',
      required: false,
      description: '音频配置',
      children: {
        format: {
          type: 'String',
          required: true,
          description: '音频格式',
          enum: ['wav', 'mp3', 'flac', 'opus', 'pcm16']
        },
        voice: {
          type: 'String',
          required: true,
          description: '音频声音',
          enum: ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'coral', 'verse', 'ballad', 'ash', 'sage', 'amuch', 'dan']
        }
      }
    },
    reasoning_effort: {
      type: 'String',
      required: false,
      description: '推理努力程度',
      enum: ['none', 'minimal', 'low', 'medium', 'high', 'xhigh'],
      default: 'low'
    },
    thinking: {
      type: 'Object',
      required: false,
      description: '思考模式配置',
      children: {
        type: {
          type: 'String',
          description: '思考类型',
          enum: ['enabled', 'disabled'],
          default: 'disabled'
        },
        budget_tokens: {
          type: 'Integer',
          description: '思考预算token数',
          min: 1
        }
      }
    },
    response_format: {
      type: 'Object',
      required: false,
      description: '响应格式配置',
      children: {
        type: {
          type: 'String',
          required: true,
          description: '响应格式类型',
          enum: ['text', 'json_object', 'json_schema']
        }
      }
    },
    seed: {
      type: 'Integer',
      required: false,
      description: '随机种子，用于可复现输出',
      min: -1
    },
    stop: {
      type: 'String | Array',
      required: false,
      description: '停止序列'
    },
    top_p: {
      type: 'Number',
      required: false,
      description: 'Top-p采样参数，范围0-1',
      range: { min: 0, max: 1 },
      default: 1
    },
    top_logprobs: {
      type: 'Integer',
      required: false,
      description: '返回最可能的token的log概率数量',
      range: { min: 0, max: 20 }
    },
    frequency_penalty: {
      type: 'Number',
      required: false,
      description: '频率惩罚，范围-2到2',
      range: { min: -2, max: 2 },
      default: 0
    },
    presence_penalty: {
      type: 'Number',
      required: false,
      description: '存在惩罚，范围-2到2',
      range: { min: -2, max: 2 },
      default: 0
    },
    repetition_penalty: {
      type: 'Number',
      required: false,
      description: '重复惩罚，范围0到2',
      range: { min: 0, max: 2 },
      default: 1
    },
    user: {
      type: 'String',
      required: false,
      description: '用户标识，用于内容过滤'
    }
  };

  const voices = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'coral', 'verse', 'ballad', 'ash', 'sage', 'amuch', 'dan'];

  const renderParameterNode = (name: string, node: any, depth: number = 0) => {
    const hasChildren = node.children && Object.keys(node.children).length > 0;
    const isExpanded = expandedParams.has(name);

    return (
      <div key={name} className="border-b border-gray-200 last:border-b-0">
        <div
          className={`flex items-center gap-3 p-4 hover:bg-gray-50 cursor-pointer ${depth > 0 ? 'pl-' + (depth * 4 + 4) : ''}`}
          onClick={() => hasChildren && toggleParam(name)}
        >
          {hasChildren && (
            <span className={`text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
              ▶
            </span>
          )}
          {!hasChildren && <span className="w-4"></span>}
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <code className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-mono">{name}</code>
              <span className="text-gray-500 text-sm">{node.type}</span>
              {node.required ? (
                <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-xs font-semibold">必填</span>
              ) : (
                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">可选</span>
              )}
              {node.default !== undefined && (
                <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs">默认: {node.default}</span>
              )}
            </div>
            <p className="text-gray-600 text-sm mt-1">{node.description}</p>
            {node.enum && (
              <div className="flex flex-wrap gap-2 mt-2">
                {node.enum.map((val: string, idx: number) => (
                  <span key={idx} className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded text-xs">{val}</span>
                ))}
              </div>
            )}
            {node.range && (
              <span className="text-gray-500 text-xs mt-1 inline-block">
                范围: {node.range.min} - {node.range.max}
              </span>
            )}
          </div>
        </div>
        {hasChildren && isExpanded && (
          <div className="border-l-2 border-gray-200 ml-6">
            {Object.entries(node.children).map(([childName, childNode]) =>
              renderParameterNode(childName, childNode, depth + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-purple-500">
                <img src="/logo.png" alt="Moxi" className="w-full h-full object-cover" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Moxi
              </span>
            </Link>
            <div className="flex space-x-4">
              <Link href="/api-docs" className="text-gray-600 hover:text-purple-600">
                API文档
              </Link>
              <Link href="/" className="text-gray-600 hover:text-purple-600">
                首页
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero区域 */}
      <div className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold mb-6">Chat Completions API</h1>
          <p className="text-xl opacity-90 max-w-3xl mx-auto mb-8">
            完全兼容OpenAI格式的聊天API，支持多种模型、流式输出、视觉识别、工具调用、音频生成等强大功能
          </p>
          <div className="flex justify-center gap-4">
            <div className="bg-white/20 backdrop-blur px-6 py-3 rounded-lg">
              <div className="text-2xl font-bold">OpenAI 兼容</div>
              <div className="text-sm opacity-80">开箱即用</div>
            </div>
            <div className="bg-white/20 backdrop-blur px-6 py-3 rounded-lg">
              <div className="text-2xl font-bold">多模型</div>
              <div className="text-sm opacity-80">丰富选择</div>
            </div>
            <div className="bg-white/20 backdrop-blur px-6 py-3 rounded-lg">
              <div className="text-2xl font-bold">多模态</div>
              <div className="text-sm opacity-80">文本+音频</div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        {/* 功能特性 */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">✨ 功能特性</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 快速开始 */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">🚀 快速开始</h2>
          
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">1. 安装OpenAI SDK</h3>
            <div className="bg-gray-200 rounded-lg p-4 relative">
              <button
                onClick={() => copyCode('npm install openai', 'install')}
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              >
                {copied === 'install' ? '✓ 已复制' : '📋 复制'}
              </button>
              <pre className="text-gray-800 text-sm overflow-x-auto font-mono">npm install openai</pre>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">2. 基本对话示例</h3>
            <div className="bg-gray-200 rounded-lg p-4 relative">
              <button
                onClick={() => copyCode(basicExample, 'basic')}
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              >
                {copied === 'basic' ? '✓ 已复制' : '📋 复制'}
              </button>
              <pre className="text-gray-800 text-sm overflow-x-auto whitespace-pre-wrap font-mono">{basicExample}</pre>
            </div>
          </div>
        </section>

        {/* 代码示例 */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">💻 更多代码示例</h2>
          
          <div className="space-y-8">
            {/* 流式输出 */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="bg-blue-600 text-white px-6 py-3">
                <h3 className="font-semibold">📡 流式输出</h3>
              </div>
              <div className="p-6">
                <div className="bg-gray-200 rounded-lg p-4 relative">
                  <button
                    onClick={() => copyCode(streamExample, 'stream')}
                    className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                  >
                    {copied === 'stream' ? '✓ 已复制' : '📋 复制'}
                  </button>
                  <pre className="text-gray-800 text-sm overflow-x-auto whitespace-pre-wrap font-mono">{streamExample}</pre>
                </div>
              </div>
            </div>

            {/* 视觉输入 */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="bg-purple-600 text-white px-6 py-3">
                <h3 className="font-semibold">🖼️ 视觉输入（图像识别）</h3>
              </div>
              <div className="p-6">
                <div className="bg-gray-200 rounded-lg p-4 relative">
                  <button
                    onClick={() => copyCode(visionExample, 'vision')}
                    className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                  >
                    {copied === 'vision' ? '✓ 已复制' : '📋 复制'}
                  </button>
                  <pre className="text-gray-800 text-sm overflow-x-auto whitespace-pre-wrap font-mono">{visionExample}</pre>
                </div>
              </div>
            </div>

            {/* 工具调用 */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="bg-green-600 text-white px-6 py-3">
                <h3 className="font-semibold">🔧 工具调用（Function Calling）</h3>
              </div>
              <div className="p-6">
                <div className="bg-gray-200 rounded-lg p-4 relative">
                  <button
                    onClick={() => copyCode(toolExample, 'tool')}
                    className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                  >
                    {copied === 'tool' ? '✓ 已复制' : '📋 复制'}
                  </button>
                  <pre className="text-gray-800 text-sm overflow-x-auto whitespace-pre-wrap font-mono">{toolExample}</pre>
                </div>
              </div>
            </div>

            {/* 音频输出 */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="bg-orange-600 text-white px-6 py-3">
                <h3 className="font-semibold">🎵 音频输出</h3>
              </div>
              <div className="p-6">
                <div className="bg-gray-200 rounded-lg p-4 relative">
                  <button
                    onClick={() => copyCode(audioExample, 'audio')}
                    className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                  >
                    {copied === 'audio' ? '✓ 已复制' : '📋 复制'}
                  </button>
                  <pre className="text-gray-800 text-sm overflow-x-auto whitespace-pre-wrap font-mono">{audioExample}</pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* API参数 */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">📋 API参数详解</h2>
          
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="bg-gray-100 px-6 py-4 border-b border-gray-200">
              <p className="text-sm text-gray-600">点击参数名称展开查看子参数详细信息</p>
            </div>
            {Object.entries(parameterTree).map(([name, node]) =>
              renderParameterNode(name, node)
            )}
          </div>
        </section>

        {/* 声音列表 */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">🎤 支持的声音</h2>
          
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex flex-wrap gap-3">
              {voices.map((voice, index) => (
                <div key={index} className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium">
                  {voice}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* API端点 */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">🔗 API端点</h2>
          
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Chat Completions</h3>
              <div className="flex items-center gap-4">
                <span className="bg-green-100 text-green-800 px-3 py-1 rounded font-mono text-sm">POST</span>
                <code className="bg-gray-100 px-4 py-2 rounded font-mono text-sm">/api/v1/chat/completions</code>
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <p className="text-blue-800">
                <strong>Base URL:</strong> <code>https://hzliflow.ken520.top/api/v1</code>
              </p>
            </div>
          </div>
        </section>

        {/* 响应格式 */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">📤 响应格式</h2>
          
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="bg-gray-200 rounded-lg p-4">
              <pre className="text-gray-800 text-sm overflow-x-auto whitespace-pre-wrap font-mono">{`{
  "id": "chatcmpl-xxx",
  "object": "chat.completion",
  "created": 1699000000,
  "model": "openai",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "这是AI的响应内容"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 25,
    "completion_tokens": 12,
    "total_tokens": 37
  }
}`}</pre>
            </div>
          </div>
        </section>

        {/* 底部CTA */}
        <section className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">准备好开始了吗？</h2>
          <p className="text-xl opacity-90 mb-6 max-w-2xl mx-auto">
            立即开始使用我们强大的Chat Completions API，为你的应用注入AI能力
          </p>
          <div className="flex justify-center gap-4">
            <Link
              href="/api-docs"
              className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              查看全部API
            </Link>
            <Link
              href="/new-chat"
              className="bg-transparent border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white/10 transition-colors"
            >
              体验演示
            </Link>
          </div>
        </section>
      </div>

      {/* 页脚 */}
      <footer className="bg-gray-900 text-white py-12 mt-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h4 className="text-lg font-semibold mb-4">Moxi</h4>
              <p className="text-gray-400">
                墨希の工作室打造的智能AI平台，为您的业务提供智能化解决方案。
              </p>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">产品</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/ai-chat" className="hover:text-white transition">AI聊天</Link></li>
                <li><Link href="/ai-p" className="hover:text-white transition">AI绘画</Link></li>
                <li><Link href="/ai-tools" className="hover:text-white transition">AI工具</Link></li>
                <li><Link href="/api-docs" className="hover:text-white transition">API服务</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">开发</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link href="/api-docs/chat-completions" className="hover:text-white transition">Chat API</Link></li>
                <li><Link href="/api-docs" className="hover:text-white transition">API文档</Link></li>
                <li><Link href="#" className="hover:text-white transition">示例代码</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">联系我们</h4>
              <ul className="space-y-2 text-gray-400">
                <li>邮箱: contact@newwebai.com</li>
                <li>网址: https://hzliflow.ken520.top/</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>© 2025 墨希の工作室. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ChatCompletionsPage;
