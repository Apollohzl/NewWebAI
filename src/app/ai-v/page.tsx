'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface VideoModel {
  name: string;
  description?: string;
  input_modalities?: string[];
  output_modalities?: string[];
}

export default function VideoGenerationPage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState('');
  const [models, setModels] = useState<VideoModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [duration, setDuration] = useState(4);
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [firstFrameImage, setFirstFrameImage] = useState('');
  const [firstFramePreview, setFirstFramePreview] = useState<string | null>(null);
  const [lastFrameImage, setLastFrameImage] = useState('');
  const [lastFramePreview, setLastFramePreview] = useState<string | null>(null);
  const [enableAudio, setEnableAudio] = useState(false);
  const [seed, setSeed] = useState(-1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  const aspectRatios = ['16:9', '9:16', '1:1'];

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

  const generateVideo = async () => {
    if (!prompt.trim() || !selectedModel || isGenerating) return;

    setIsGenerating(true);
    setGeneratedVideo(null);

    try {
      const requestBody: Record<string, any> = {
        prompt: prompt.trim(),
        model: selectedModel,
        aspectRatio: aspectRatio,
        duration: duration
      };

      if (seed !== -1) {
        requestBody.seed = seed;
      }

      if (supportsReferenceImages) {
        if (firstFrameImage) {
          requestBody['image[0]'] = firstFrameImage;
        }
        if (lastFrameImage) {
          requestBody['image[1]'] = lastFrameImage;
        }
      }

      if (enableAudio) {
        requestBody.audio = true;
      }

      const params = new URLSearchParams();
      params.set('model', selectedModel);
      params.set('duration', duration.toString());
      params.set('aspectRatio', aspectRatio);
      if (seed !== -1) params.set('seed', seed.toString());
      if (enableAudio) params.set('audio', 'true');
      if (firstFrameImage) params.set('image[0]', firstFrameImage);
      if (lastFrameImage) params.set('image[1]', lastFrameImage);

      const apiParams = new URLSearchParams();
      apiParams.set('prompt', prompt.trim());
      apiParams.set('model', selectedModel);
      apiParams.set('duration', duration.toString());
      apiParams.set('aspectRatio', aspectRatio);
      if (seed !== -1) apiParams.set('seed', seed.toString());
      if (enableAudio) apiParams.set('audio', 'true');
      if (firstFrameImage) apiParams.set('image[0]', firstFrameImage);
      if (lastFrameImage) apiParams.set('image[1]', lastFrameImage);

      const response = await fetch(`/api/ai-video-generation?${apiParams.toString()}`, {
        method: 'GET',
      });

      if (response.ok) {
        const blob = await response.blob();
        const videoUrl = URL.createObjectURL(blob);
        setGeneratedVideo(videoUrl);
      } else {
        const data = await response.json();
        let errorMessage = '生成失败';
        if (data.error && data.error.message) {
          errorMessage = data.error.message;
        } else if (data.message) {
          errorMessage = data.message;
        }
        throw new Error(errorMessage);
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
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                视频参数
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">视频时长（秒）</label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(Math.min(120, Math.max(2, parseInt(e.target.value) || 4)))}
                    min="2"
                    max="120"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">画面比例</label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {aspectRatios.map(ratio => (
                      <option key={ratio} value={ratio}>{ratio}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {supportsReferenceImages && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  参考图像
                </label>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">起始帧图像URL</label>
                    <input
                      type="text"
                      value={firstFrameImage}
                      onChange={(e) => {
                        setFirstFrameImage(e.target.value);
                        setFirstFramePreview(e.target.value || null);
                      }}
                      placeholder="输入起始帧参考图像URL..."
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {firstFramePreview && (
                      <div className="mt-2">
                        <img
                          src={firstFramePreview}
                          alt="First frame"
                          className="w-full h-20 object-contain border rounded"
                          onError={() => setFirstFramePreview(null)}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">结束帧图像URL</label>
                    <input
                      type="text"
                      value={lastFrameImage}
                      onChange={(e) => {
                        setLastFrameImage(e.target.value);
                        setLastFramePreview(e.target.value || null);
                      }}
                      placeholder="输入结束帧参考图像URL..."
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {lastFramePreview && (
                      <div className="mt-2">
                        <img
                          src={lastFramePreview}
                          alt="Last frame"
                          className="w-full h-20 object-contain border rounded"
                          onError={() => setLastFramePreview(null)}
                        />
                      </div>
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
            <div className="bg-white rounded-xl shadow-lg p-6 sticky top-8">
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
                      onClick={() => setGeneratedVideo(null)}
                      className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                    >
                      清除
                    </button>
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