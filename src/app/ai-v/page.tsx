'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdComponent from '@/components/AdComponent';

interface VideoModel {
  name: string;
  description?: string;
  input_modalities?: string[];
  output_modalities?: string[];
}

interface ReferenceImage {
  id: string;
  file?: File;
  previewUrl: string;
  url: string | null;
  status: 'uploading' | 'success' | 'error';
  position: 'first' | 'last';
}

export default function VideoGenerationPage() {
  const router = useRouter();
  
  // 设置页面标题
  useEffect(() => {
    document.title = '墨希AI视频生成 - 免费AI短视频制作工具 | 无限制视频合成 API';
  }, []);
  
  const [prompt, setPrompt] = useState('');
  const [models, setModels] = useState<VideoModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [duration, setDuration] = useState(4);
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>([]);
  const [enableAudio, setEnableAudio] = useState(false);
  const [seed, setSeed] = useState(-1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);
  const [firstFrameUrl, setFirstFrameUrl] = useState<string | null>(null);
  const [lastFrameUrl, setLastFrameUrl] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  const aspectRatios = [
    { label: '16:9', w: 1280, h: 720 },
    { label: '9:16', w: 720, h: 1280 },
    { label: '1:1', w: 1024, h: 1024 },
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
          const videoModels = data.data.filter((m: VideoModel) =>
            m.output_modalities?.includes('video')
          );
          setModels(videoModels);
          if (videoModels.length > 0) {
            setSelectedModel(videoModels[0].name);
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
  const supportsReferenceImages = currentModel?.input_modalities?.includes('image') || false;

  const handleAspectRatioChange = (ratio: { w: number; h: number }) => {
    setWidth(ratio.w);
    setHeight(ratio.h);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, position: 'first' | 'last') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    
    if (!file.type.startsWith('image/')) {
      alert('请上传图片文件');
      e.target.value = '';
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      alert('文件大小不能超过 10MB');
      e.target.value = '';
      return;
    }

    const existingImage = referenceImages.find(img => img.position === position);
    if (existingImage) {
      if (existingImage.previewUrl && existingImage.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(existingImage.previewUrl);
      }
      setReferenceImages(prev => prev.filter(img => img.position !== position));
    }

    const previewUrl = URL.createObjectURL(file);
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    
    setReferenceImages(prev => [...prev, {
      id,
      file,
      previewUrl,
      url: null,
      status: 'uploading',
      position
    }]);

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
      setReferenceImages(prev => prev.map(img => 
        img.id === id 
          ? { ...img, status: 'error' }
          : img
      ));
      alert(`${file.name} 上传失败: ` + (error as Error).message);
    }

    e.target.value = '';
  };

  const removeReferenceImage = (id: string) => {
    setReferenceImages(prev => {
      const img = prev.find(i => i.id === id);
      if (img?.previewUrl && img.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(img.previewUrl);
      }
      return prev.filter(i => i.id !== id);
    });
  };

  const generateVideo = async () => {
    if (!prompt.trim() || !selectedModel || isGenerating) return;

    const hasUploadingImages = referenceImages.some(img => img.status === 'uploading');
    if (hasUploadingImages) {
      alert('请等待所有图片上传完成');
      return;
    }

    setIsGenerating(true);
    setGeneratedVideo(null);

    try {
      const requestBody: Record<string, any> = {
        prompt: prompt.trim(),
        model: selectedModel,
        width: width,
        height: height,
        duration: duration,
        seed: seed !== -1 ? seed : undefined
      };

      if (enableAudio) {
        requestBody.audio = true;
      }

      if (supportsReferenceImages && referenceImages.length > 0) {
        const successImages = referenceImages.filter(img => img.status === 'success' && img.url);
        if (successImages.length > 0) {
          const firstFrame = successImages.find(img => img.position === 'first');
          const lastFrame = successImages.find(img => img.position === 'last');
          const imageUrls: string[] = [];
          if (firstFrame?.url) {
            imageUrls.push(firstFrame.url);
          }
          if (lastFrame?.url) {
            imageUrls.push(lastFrame.url);
          }
          if (imageUrls.length > 0) {
            requestBody.image = imageUrls.join(',');
          }
        }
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
        setGeneratedVideo(data.data.url);
        
        await extractFrames(data.data.url);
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

  const downloadVideo = () => {
    if (!generatedVideo) return;

    const link = document.createElement('a');
    link.href = generatedVideo;
    link.download = `ai-video-${Date.now()}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadFrame = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const extractFrames = async (videoUrl: string) => {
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
          setFirstFrameUrl(canvas.toDataURL('image/png'));
          
          video.currentTime = video.duration - 0.1;
          video.onseeked = () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            setLastFrameUrl(canvas.toDataURL('image/png'));
            resolve();
          };
        };
      };
      
      video.onerror = () => {
        resolve();
      };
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
            <h1 className="text-2xl font-bold text-black">AI 视频生成</h1>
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
                视频描述 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述您想要生成的视频内容..."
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
              {supportsReferenceImages && (
                <p className="text-xs text-green-600 mt-2">✓ 此模型支持参考图片</p>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                视频时长
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="2"
                  max="10"
                  step="1"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value))}
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <span className="text-blue-500 font-medium w-12 text-right">{duration}秒</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                视频时长范围：2-10秒
              </p>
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
                    onChange={(e) => setWidth(Math.min(2048, Math.max(256, parseInt(e.target.value) || 1280)))}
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
                    onChange={(e) => setHeight(Math.min(2048, Math.max(256, parseInt(e.target.value) || 720)))}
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

            {supportsReferenceImages && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  参考图像
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="w-6 h-6 bg-green-500 text-white text-xs rounded-full flex items-center justify-center font-bold">1</span>
                      <span className="text-sm font-medium text-gray-700">首帧图像</span>
                    </div>
                    {referenceImages.find(img => img.position === 'first') ? (
                      <div className="relative aspect-video">
                        <img
                          src={referenceImages.find(img => img.position === 'first')!.previewUrl}
                          alt="First frame"
                          className="w-full h-full object-cover rounded-lg border-2 border-green-400"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-lg">
                          <button
                            onClick={() => removeReferenceImage(referenceImages.find(img => img.position === 'first')!.id)}
                            className="text-white hover:text-red-400 text-xl"
                          >
                            ×
                          </button>
                        </div>
                        {referenceImages.find(img => img.position === 'first')?.status === 'uploading' && (
                          <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center rounded-lg">
                            <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                          </div>
                        )}
                        {referenceImages.find(img => img.position === 'first')?.status === 'error' && (
                          <div className="absolute inset-0 bg-red-500 bg-opacity-60 flex items-center justify-center rounded-lg">
                            <span className="text-white text-sm">上传失败</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-green-300 rounded-lg cursor-pointer bg-green-50 hover:bg-green-100 transition-colors">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <svg className="w-8 h-8 mb-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                          </svg>
                          <p className="mb-1 text-sm text-green-600">点击上传首帧图片</p>
                          <p className="text-xs text-green-400">PNG, JPG, GIF 最大 10MB</p>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => handleFileSelect(e, 'first')}
                        />
                      </label>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="w-6 h-6 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center font-bold">2</span>
                      <span className="text-sm font-medium text-gray-700">尾帧图像</span>
                    </div>
                    {referenceImages.find(img => img.position === 'last') ? (
                      <div className="relative aspect-video">
                        <img
                          src={referenceImages.find(img => img.position === 'last')!.previewUrl}
                          alt="Last frame"
                          className="w-full h-full object-cover rounded-lg border-2 border-blue-400"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-lg">
                          <button
                            onClick={() => removeReferenceImage(referenceImages.find(img => img.position === 'last')!.id)}
                            className="text-white hover:text-red-400 text-xl"
                          >
                            ×
                          </button>
                        </div>
                        {referenceImages.find(img => img.position === 'last')?.status === 'uploading' && (
                          <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center rounded-lg">
                            <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                          </div>
                        )}
                        {referenceImages.find(img => img.position === 'last')?.status === 'error' && (
                          <div className="absolute inset-0 bg-red-500 bg-opacity-60 flex items-center justify-center rounded-lg">
                            <span className="text-white text-sm">上传失败</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-blue-300 rounded-lg cursor-pointer bg-blue-50 hover:bg-blue-100 transition-colors">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <svg className="w-8 h-8 mb-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                          </svg>
                          <p className="mb-1 text-sm text-blue-600">点击上传尾帧图片</p>
                          <p className="text-xs text-blue-400">PNG, JPG, GIF 最大 10MB</p>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => handleFileSelect(e, 'last')}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                高级选项
              </label>
              <div className="space-y-4">
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={enableAudio}
                      onChange={(e) => setEnableAudio(e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">启用音频</span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">为视频添加AI生成的背景音乐</p>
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
              onClick={generateVideo}
              disabled={!prompt.trim() || !selectedModel || isGenerating}
              className="w-full py-4 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl font-semibold text-lg hover:from-orange-600 hover:to-red-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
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
                '生成视频'
              )}
            </button>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">预览</h2>
              
              {generatedVideo ? (
                <div className="space-y-4">
                  <div className="relative rounded-lg overflow-hidden shadow-lg bg-gray-900">
                    <video
                      src={generatedVideo}
                      controls
                      className="w-full max-h-[500px]"
                      autoPlay={false}
                    >
                      您的浏览器不支持视频播放。
                    </video>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={downloadVideo}
                      className="flex-1 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors"
                    >
                      下载视频
                    </button>
                    <button
                      onClick={() => {
                        setGeneratedVideo(null);
                        setFirstFrameUrl(null);
                        setLastFrameUrl(null);
                      }}
                      className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                    >
                      清除
                    </button>
                  </div>

                  <div className="border-t pt-4 mt-4">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">视频帧预览</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center space-x-2">
                            <span className="w-5 h-5 bg-green-500 text-white text-xs rounded-full flex items-center justify-center font-bold">1</span>
                            <span className="text-xs text-gray-600">首帧</span>
                          </span>
                          {firstFrameUrl && (
                            <button
                              onClick={() => downloadFrame(firstFrameUrl, 'first-frame')}
                              className="text-xs text-blue-500 hover:text-blue-600"
                            >
                              下载
                            </button>
                          )}
                        </div>
                        <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                          {firstFrameUrl ? (
                            <img
                              src={firstFrameUrl}
                              alt="首帧"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                              生成首帧中...
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center space-x-2">
                            <span className="w-5 h-5 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center font-bold">2</span>
                            <span className="text-xs text-gray-600">尾帧</span>
                          </span>
                          {lastFrameUrl && (
                            <button
                              onClick={() => downloadFrame(lastFrameUrl, 'last-frame')}
                              className="text-xs text-blue-500 hover:text-blue-600"
                            >
                              下载
                            </button>
                          )}
                        </div>
                        <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                          {lastFrameUrl ? (
                            <img
                              src={lastFrameUrl}
                              alt="尾帧"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                              生成尾帧中...
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-80 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg">
                  <div className="text-6xl mb-4">🎬</div>
                  <p className="text-gray-500 text-center">
                    输入视频描述并点击生成按钮<br/>预览视频将显示在这里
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
