'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdComponent from '@/components/AdComponent';

export default function ImageEditPage() {
  const router = useRouter();
  
  // 设置页面标题
  useEffect(() => {
    document.title = '墨希AI图像编辑 - 免费AI修图工具 | 无限制图片编辑美化 API';
  }, []);
  
  const [imageUrl, setImageUrl] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [strength, setStrength] = useState(0.7);
  const [width, setWidth] = useState(1024);
  const [height, setHeight] = useState(1024);
  const [seed, setSeed] = useState(-1);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  const aspectRatios = [
    { label: '1:1', w: 1024, h: 1024 },
    { label: '16:9', w: 1280, h: 720 },
    { label: '9:16', w: 720, h: 1280 },
    { label: '4:3', w: 1024, h: 768 },
    { label: '3:4', w: 768, h: 1024 },
    { label: '21:9', w: 1920, h: 800 },
    { label: '9:21', w: 800, h: 1920 }
  ];

  const handleAspectRatioChange = (ratio: { w: number; h: number }) => {
    setWidth(ratio.w);
    setHeight(ratio.h);
  };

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

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setImageUrl(url);
    if (url) {
      setImagePreview(url);
      setUploadedImageUrl(null);
    } else {
      setImagePreview(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件');
      return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('文件大小超过10MB限制');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      clearInterval(progressInterval);

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setUploadedImageUrl(result.data.url);
          setUploadProgress(100);
        } else {
          throw new Error(result.error);
        }
      } else {
        throw new Error('上传失败');
      }
    } catch (error) {
      console.error('上传错误:', error);
      alert('上传失败: ' + (error as Error).message);
      setImagePreview(null);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }

    e.target.value = '';
  };

  const clearImage = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview(null);
    setImageUrl('');
    setUploadedImageUrl(null);
  };

  const uploadAndEdit = async () => {
    if (!prompt.trim() || !imagePreview || isEditing) return;

    setIsEditing(true);
    setEditedImage(null);

    try {
      let finalImageUrl = imageUrl || uploadedImageUrl;

      if (!finalImageUrl) {
        throw new Error('请上传图片或输入图片URL');
      }

      const requestBody: Record<string, any> = {
        image: finalImageUrl,
        prompt: prompt.trim(),
        strength: strength,
        width: width,
        height: height
      };

      if (seed !== -1) {
        requestBody.seed = seed;
      }

      if (negativePrompt.trim()) {
        requestBody.negative_prompt = negativePrompt.trim();
      }

      const response = await fetch('/api/ai-image-edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (data.data && data.data[0]?.url) {
        setEditedImage(data.data[0].url);
      } else if (data.error) {
        throw new Error(data.error.message || '编辑失败');
      } else {
        throw new Error('编辑失败');
      }
    } catch (error: any) {
      console.error('Edit error:', error);
      alert(`编辑失败：${error.message}`);
    } finally {
      setIsEditing(false);
    }
  };

  const downloadImage = () => {
    if (!editedImage) return;

    const link = document.createElement('a');
    link.href = editedImage;
    link.download = `ai-edited-${Date.now()}.png`;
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
            <h1 className="text-2xl font-bold text-black">AI 图像编辑</h1>
          </div>
          <div className="text-sm text-gray-600">
            花粉余额：{balance !== null ? balance : '--'}
          </div>
          <div className="w-20"></div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4">
        <AdComponent placementId="home_header" />
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                上传图片或输入图片URL
              </label>
              <div className="space-y-3">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={handleUrlChange}
                  placeholder="输入图片URL..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="image-upload"
                    disabled={isUploading}
                  />
                  <label htmlFor="image-upload" className="cursor-pointer">
                    <div className="text-4xl mb-2">📷</div>
                    <p className="text-gray-600">
                      {isUploading ? '上传中...' : '点击或拖拽上传图片'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">支持 JPG, PNG, GIF 最大 10MB</p>
                  </label>
                  {isUploading && (
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center rounded-lg">
                      <div className="text-center">
                        <div className="w-24 bg-gray-200 rounded-full h-2 mb-2 mx-auto">
                          <div
                            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600">上传中 {uploadProgress}%</span>
                      </div>
                    </div>
                  )}
                </div>
                {imagePreview && (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-32 object-contain border rounded-lg"
                    />
                    <button
                      onClick={clearImage}
                      className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors"
                    >
                      ×
                    </button>
                    {uploadedImageUrl && (
                      <p className="text-xs text-green-600 mt-1">✓ 图片已上传</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                编辑提示词 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述您想要如何修改这张图片..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={4}
              />
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                编辑参数
              </label>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">编辑强度</span>
                    <span className="text-blue-500 font-medium">{(strength * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.1"
                    value={strength}
                    onChange={(e) => setStrength(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    较低的值保持原图特征，较高的值产生更大变化
                  </p>
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-1">画面尺寸</label>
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

                <div>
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
              </div>
            </div>

            <button
              onClick={uploadAndEdit}
              disabled={!prompt.trim() || !imagePreview || isEditing}
              className="w-full py-4 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl font-semibold text-lg hover:from-green-600 hover:to-teal-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
            >
              {isEditing ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  编辑中...
                </span>
              ) : (
                '编辑图像'
              )}
            </button>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6 sticky top-8">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">结果预览</h2>

              {editedImage ? (
                <div className="space-y-4">
                  <div className="relative rounded-lg overflow-hidden shadow-lg bg-gray-100">
                    <img
                      src={editedImage}
                      alt="Edited"
                      className="w-full max-h-[500px] object-contain"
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
                      onClick={() => setEditedImage(null)}
                      className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                    >
                      清除
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-80 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg">
                  <div className="text-6xl mb-4">✏️</div>
                  <p className="text-gray-500 text-center">
                    上传图片并输入编辑提示词<br/>编辑结果将显示在这里
                  </p>
                </div>
              )}
            </div>

            {imagePreview && !editedImage && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">原始图片</h3>
                <div className="relative rounded-lg overflow-hidden bg-gray-100">
                  <img
                    src={imagePreview}
                    alt="Original"
                    className="w-full max-h-[300px] object-contain"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}