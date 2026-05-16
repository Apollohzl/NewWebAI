'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdComponent from '@/components/AdComponent';

interface ImageModel {
  name: string;
  description?: string;
  input_modalities?: string[];
  output_modalities?: string[];
}

export default function ImageGenerationPage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState('');
  const [models, setModels] = useState<ImageModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('flux');
  const [width, setWidth] = useState(1024);
  const [height, setHeight] = useState(1024);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [seed, setSeed] = useState(-1);
  const [quality, setQuality] = useState('standard');
  const [style, setStyle] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  const qualityOptions = [
    { value: 'draft', label: 'Draft - 草稿质量' },
    { value: 'standard', label: 'Standard - 标准质量' },
    { value: 'high', label: 'High - 高质量' },
    { value: 'hd', label: 'HD - 高清' }
  ];

  const aspectRatios = [
    { label: '1:1', w: 1024, h: 1024 },
    { label: '16:9', w: 1280, h: 720 },
    { label: '9:16', w: 720, h: 1280 },
    { label: '4:3', w: 1024, h: 768 },
    { label: '3:4', w: 768, h: 1024 },
    { label: '21:9', w: 1920, h: 800 },
    { label: '9:21', w: 800, h: 1920 }
  ];

  useEffect(() => {
    fetch('/api/ai/image-models')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          const filteredModels = data.data.filter((m: ImageModel) =>
            !m.name.toLowerCase().includes('video') &&
            !m.name.toLowerCase().includes('animagine')
          );
          setModels(filteredModels);
          if (filteredModels.length > 0) {
            setSelectedModel(filteredModels[0].name);
          }
        }
      })
      .catch(error => console.error('Failed to load models:', error));
  }, []);

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const response = await fetch('/api/account/balance', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          setBalance(data.balance);
        }
      } catch (error) {
        console.error('Failed to fetch balance:', error);
      }
    };

    fetchBalance();
    const intervalId = setInterval(fetchBalance, 30000);
    return () => clearInterval(intervalId);
  }, []);

  const handleAspectRatioChange = (ratio: { w: number; h: number }) => {
    setWidth(ratio.w);
    setHeight(ratio.h);
  };

  const generateImage = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setGeneratedImage(null);

    try {
      const requestBody: Record<string, any> = {
        prompt: prompt.trim(),
        model: selectedModel,
        width,
        height,
        seed
      };

      if (negativePrompt.trim()) {
        requestBody.negative_prompt = negativePrompt.trim();
      }

      if (quality && quality !== 'standard') {
        requestBody.quality = quality;
      }

      if (style.trim()) {
        requestBody.style = style.trim();
      }

      const response = await fetch('https://gen.pollinations.ai/prompt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (data.url) {
        setGeneratedImage(data.url);
      } else if (data.error) {
        throw new Error(data.error.message || '生成失败');
      } else {
        throw new Error('生成失败');
      }
    } catch (error: any) {
      console.error('Generate error:', error);
      alert(`生成失败：${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = () => {
    if (!generatedImage) return;

    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `ai-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <header className="bg-white shadow-sm mb-8">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => router.push('/ai-p')}
            className="text-gray-600 hover:text-gray-900"
          >
            ← 返回工具列表
          </button>
          <div className="flex items-center space-x-2">
            <img src="/logo.png" alt="NewWebAI" className="h-7 w-7" />
            <h1 className="text-2xl font-bold text-black">AI 图像生成</h1>
          </div>
          <div className="text-sm text-gray-600">
            花粉余额：{balance !== null ? balance : '--'}
          </div>
          <div className="w-20"></div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4">
        <AdComponent />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                提示词 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述您想要生成的图像..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={5}
              />
              <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                <span>支持中文和英文</span>
                <span>{prompt.length} 字符</span>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                选择模型
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {models.map(model => (
                  <option key={model.name} value={model.name}>
                    {model.name} - {model.description || '无描述'}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                图像尺寸
              </label>
              <div className="grid grid-cols-4 gap-2 mb-4">
                {aspectRatios.map(ratio => (
                  <button
                    key={ratio.label}
                    onClick={() => handleAspectRatioChange(ratio)}
                    className={`py-2 px-3 rounded-lg border text-sm font-medium transition-all ${
                      width === ratio.w && height === ratio.h
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {ratio.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">宽度</label>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(Math.min(2048, Math.max(256, parseInt(e.target.value) || 1024)))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">高度</label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(Math.min(2048, Math.max(256, parseInt(e.target.value) || 1024)))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                高级选项
              </label>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">负面提示词</label>
                  <textarea
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                    placeholder="不希望出现的内容..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={2}
                  />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">随机种子</label>
                    <input
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(parseInt(e.target.value) || -1)}
                      min="-1"
                      placeholder="-1 随机"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">图像质量</label>
                    <select
                      value={quality}
                      onChange={(e) => setQuality(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {qualityOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">风格提示</label>
                  <input
                    type="text"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    placeholder="如: realistic, cartoon, anime..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={generateImage}
              disabled={!prompt.trim() || isGenerating}
              className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl font-semibold text-lg hover:from-blue-600 hover:to-purple-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
            >
              {isGenerating ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  生成中...
                </span>
              ) : (
                '生成图像'
              )}
            </button>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6 sticky top-8">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">预览</h2>
              
              {generatedImage ? (
                <div className="space-y-4">
                  <div className="relative rounded-lg overflow-hidden shadow-lg bg-gray-100">
                    <img
                      src={generatedImage}
                      alt="Generated"
                      className="w-full max-h-[600px] object-contain"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={downloadImage}
                      className="flex-1 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors"
                    >
                      下载图像
                    </button>
                    <button
                      onClick={() => setGeneratedImage(null)}
                      className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                    >
                      清除
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-80 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg">
                  <div className="text-6xl mb-4">🖼️</div>
                  <p className="text-gray-500 text-center">
                    输入提示词并点击生成按钮<br/>预览图像将显示在这里
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}