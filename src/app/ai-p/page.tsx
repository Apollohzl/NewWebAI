'use client';

import { useRouter } from 'next/navigation';

export default function AIPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex flex-col items-center justify-center p-8">
      <div className="mb-12 text-center">
        <div className="flex items-center justify-center space-x-3 mb-4">
          <img src="/logo.png" alt="NewWebAI" className="h-12 w-12" />
          <h1 className="text-3xl font-bold text-gray-800">AI 创作工具</h1>
        </div>
        <p className="text-gray-600">选择您需要的功能</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl">
        <button
          onClick={() => router.push('/ai-ig')}
          className="flex flex-col items-center justify-center p-10 bg-white rounded-2xl shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 border-2 border-transparent hover:border-blue-400"
        >
          <div className="text-5xl mb-4">🖼️</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">图像生成</h3>
          <p className="text-sm text-gray-500 text-center">用文字描述生成图片</p>
        </button>

        <button
          onClick={() => router.push('/ai-ie')}
          className="flex flex-col items-center justify-center p-10 bg-white rounded-2xl shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 border-2 border-transparent hover:border-green-400"
        >
          <div className="text-5xl mb-4">✏️</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">图像编辑</h3>
          <p className="text-sm text-gray-500 text-center">上传图片并进行修改</p>
        </button>

        <button
          onClick={() => router.push('/ai-v')}
          className="flex flex-col items-center justify-center p-10 bg-white rounded-2xl shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 border-2 border-transparent hover:border-orange-400"
        >
          <div className="text-5xl mb-4">🎬</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">视频生成</h3>
          <p className="text-sm text-gray-500 text-center">生成短视频内容</p>
        </button>
      </div>

      <button
        onClick={() => router.push('/')}
        className="mt-12 px-6 py-3 text-gray-600 hover:text-gray-800 transition-colors"
      >
        ← 返回首页
      </button>
    </div>
  );
}