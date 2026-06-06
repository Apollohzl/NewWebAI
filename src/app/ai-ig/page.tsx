'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdComponent from '../../components/AdComponent';

interface ImageModel {
  name: string;
  description?: string;
  input_modalities?: string[];
  output_modalities?: string[];
}

interface ReferenceImage {
  id: string;
  file: File;
  previewUrl: string;
  url: string | null;
  status: 'uploading' | 'success' | 'error';
}

export default function ImageGenerationPage() {
  const router = useRouter();
  
  // 设置页面标题
  useEffect(() => {
    document.title = '墨希AI图像生成 - 免费AI生图工具 | 无限制多模型图像合成 API';
  }, []);
  
  const [prompt, setPrompt] = useState('');
  const [models, setModels] = useState<ImageModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('flux');
  const [width, setWidth] = useState(1024);
  const [height, setHeight] = useState(1024);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [seed, setSeed] = useState(-1);
  const [quality, setQuality] = useState('standard');
  const [style, setStyle] = useState('');
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>([]);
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
            m.output_modalities?.includes('image')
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

  const currentModel = models.find(m => m.name === selectedModel);
  const supportsReferenceImage = currentModel?.input_modalities?.includes('image') || false;

  const handleAspectRatioChange = (ratio: { w: number; h: number }) => {
    setWidth(ratio.w);
    setHeight(ratio.h);
  };

  const generateImage = async () => {
    if (!prompt.trim() || !selectedModel || isGenerating) return;

    // 检查是否有正在上传的图片
    const hasUploadingImages = referenceImages.some(img => img.status === 'uploading');
    if (hasUploadingImages) {
      alert('请等待所有图片上传完成');
      return;
    }

    setIsGenerating(true);
    setGeneratedImage(null);

    try {
      const requestBody: Record<string, any> = {
        prompt: prompt.trim(),
        model: selectedModel,
        width: width,
        height: height,
        seed: seed !== -1 ? seed : undefined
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

      if (supportsReferenceImage && referenceImages.length > 0) {
        // 筛选出成功上传的图片
        const successImages = referenceImages.filter(img => img.status === 'success' && img.url);
        if (successImages.length > 0) {
          // 将多个URL用逗号连接
          requestBody.image = successImages.map(img => img.url).join(',');
        }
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
        setGeneratedImage(data.data[0].url);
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

  // 处理文件选择和上传
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      // 检查文件类型
      if (!file.type.startsWith('image/')) {
        alert('请选择图片文件');
        continue;
      }

      // 检查文件大小 < 10MB
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        alert(`${file.name} 超过10MB限制`);
        continue;
      }

      // 创建预览
      const previewUrl = URL.createObjectURL(file);
      const id = Date.now() + Math.random().toString(36).substr(2, 9);
      
      // 添加到状态
      setReferenceImages(prev => [...prev, {
        id,
        file,
        previewUrl,
        url: null,
        status: 'uploading'
      }]);

      // 开始上传
      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            // 更新为成功状态
            setReferenceImages(prev => prev.map(img => 
              img.id === id 
                ? { ...img, url: result.data.url, status: 'success' }
                : img
            ));
          } else {
            throw new Error(result.error);
          }
        } else {
          throw new Error('上传失败');
        }
      } catch (error) {
        console.error('上传错误:', error);
        // 更新为失败状态
        setReferenceImages(prev => prev.map(img => 
          img.id === id 
            ? { ...img, status: 'error' }
            : img
        ));
        alert(`${file.name} 上传失败: ` + (error as Error).message);
      }
    }

    // 清空input
    e.target.value = '';
  };

  // 删除参考图片
  const removeReferenceImage = (id: string) => {
    setReferenceImages(prev => {
      const img = prev.find(i => i.id === id);
      if (img?.previewUrl) {
        URL.revokeObjectURL(img.previewUrl);
      }
      return prev.filter(i => i.id !== id);
    });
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

      {/* 广告区域 */}
      <div className="max-w-5xl mx-auto px-4 py-4">
        <AdComponent placementId="image_generation_top" />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                图像描述 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述您想要生成的图像内容..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={5}
              />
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
              {supportsReferenceImage && (
                <p className="text-xs text-green-600 mt-2">✓ 此模型支持参考图片</p>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                参考图片
              </label>
              {supportsReferenceImage ? (
                <div className="space-y-4">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <svg className="w-8 h-8 mb-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="mb-1 text-sm text-gray-500">
                        点击选择或拖拽上传图片（支持多选）
                      </p>
                      <p className="text-xs text-gray-400">PNG, JPG, GIF 最大 10MB/张</p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      multiple
                      onChange={handleFileSelect}
                    />
                  </label>
                  
                  {/* 已上传的图片网格 */}
                  {referenceImages.length > 0 && (
                    <div className="grid grid-cols-3 gap-3">
                      {referenceImages.map((img) => (
                        <div key={img.id} className="relative group">
                          <img
                            src={img.previewUrl}
                            alt="Reference"
                            className="w-full h-24 object-cover border rounded-lg"
                          />
                          {/* 状态覆盖层 */}
                          {img.status === 'uploading' && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                              <div className="text-white text-xs">上传中...</div>
                            </div>
                          )}
                          {img.status === 'error' && (
                            <div className="absolute inset-0 bg-red-500/50 flex items-center justify-center rounded-lg">
                              <div className="text-white text-xs">上传失败</div>
                            </div>
                          )}
                          {/* 删除按钮 */}
                          <button
                            onClick={() => removeReferenceImage(img.id)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                          {/* 文件名 */}
                          <p className="text-xs text-gray-500 mt-1 truncate">{img.file.name}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">当前模型不支持参考图片</p>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                画面尺寸
              </label>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">宽度</label>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(Math.min(2048, Math.max(256, parseInt(e.target.value) || 1024)))}
                    min="256"
                    max="2048"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">高度</label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(Math.min(2048, Math.max(256, parseInt(e.target.value) || 1024)))}
                    min="256"
                    max="2048"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {aspectRatios.map((ratio, index) => (
                  <button
                    key={index}
                    onClick={() => handleAspectRatioChange(ratio)}
                    className={`px-3 py-1 text-xs rounded-lg border ${
                      width === ratio.w && height === ratio.h
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {ratio.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                高级选项
              </label>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">负面提示词</label>
                  <input
                    type="text"
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                    placeholder="不希望出现的元素..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">随机种子（-1为随机）</label>
                  <input
                    type="number"
                    value={seed}
                    onChange={(e) => setSeed(parseInt(e.target.value) || -1)}
                    min="-1"
                    placeholder="-1"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">图像质量</label>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {qualityOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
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
              disabled={!prompt.trim() || !selectedModel || isGenerating}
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
                      className="w-full cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => window.open(generatedImage, '_blank')}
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
                  <div className="text-6xl mb-4">🎨</div>
                  <p className="text-gray-500 text-center">
                    输入图像描述并点击生成按钮<br/>预览图像将显示在这里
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