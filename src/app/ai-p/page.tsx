'use client';

import { useRouter } from 'next/navigation';
import AdComponent from '@/components/AdComponent';

export default function AICreativePage() {
  const router = useRouter();

  const tools = [
    {
      id: 'image',
      title: 'AI 图像生成',
      description: '使用AI生成高质量图像，支持多种模型和自定义参数',
      icon: '🖼️',
      path: '/ai-ig',
      color: 'from-blue-500 to-purple-600'
    },
    {
      id: 'edit',
      title: 'AI 图像编辑',
      description: '上传图片并使用AI进行编辑和修改',
      icon: '✏️',
      path: '/ai-ie',
      color: 'from-green-500 to-teal-600'
    },
    {
      id: 'video',
      title: 'AI 视频生成',
      description: '使用AI生成精彩的视频内容',
      icon: '🎬',
      path: '/ai-v',
      color: 'from-orange-500 to-red-600'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-12">
      <header className="max-w-6xl mx-auto px-4 mb-12">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <img src="/logo.png" alt="NewWebAI" className="h-10 w-10" />
            <h1 className="text-4xl font-bold text-white">AI 创意工具</h1>
          </div>
          <p className="text-gray-400 text-lg">选择您想要使用的AI创作工具</p>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {tools.map((tool) => (
            <div
              key={tool.id}
              onClick={() => router.push(tool.path)}
              className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-8 cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-2xl group border border-gray-700/50"
            >
              <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center text-4xl mb-6 group-hover:animate-bounce`}>
                {tool.icon}
              </div>
              <h3 className="text-xl font-semibold text-white mb-3 group-hover:text-blue-400 transition-colors">
                {tool.title}
              </h3>
              <p className="text-gray-400 leading-relaxed">
                {tool.description}
              </p>
              <div className="mt-6 flex items-center text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>开始使用</span>
                <svg className="w-5 h-5 ml-2 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12">
          <AdComponent />
        </div>
      </div>
    </div>
  );
}