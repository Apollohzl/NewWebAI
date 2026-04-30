'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdComponent from '@/components/AdComponent';
import { videoModels, isVideoModel, getVideoModel, VideoModel } from '@/config/videoModels';

interface ImageModel {
  name: string;
  description?: string;
  aliases?: string[];
  pricing?: {
    currency: string;
    promptTextTokens?: string;
    completionTextTokens?: string;
  };
  input_modalities?: string[];
  output_modalities?: string[];
  context_length?: number;
  is_specialized?: boolean;
}

export default function AIDrawPage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState('');
  const [models, setModels] = useState<ImageModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('zimage');
  const [selectedRatio, setSelectedRatio] = useState('1:1');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [negativePrompt, setNegativePrompt] = useState('worst quality, blurry');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isVideo, setIsVideo] = useState<boolean>(false);
  const [translatedPrompt, setTranslatedPrompt] = useState('');
  const [enhance, setEnhance] = useState(false);
  const [safe, setSafe] = useState(false);
  const [quality, setQuality] = useState('medium');
  const [transparent, setTransparent] = useState(false);
  const [seed, setSeed] = useState(-1); // 默认值改为-1，表示随机种子
  const [firstFrameImage, setFirstFrameImage] = useState('');
  const [firstFrameImagePreview, setFirstFrameImagePreview] = useState<string | null>(null);
  const [lastFrameImage, setLastFrameImage] = useState('');
  const [lastFrameImagePreview, setLastFrameImagePreview] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState(4); // 默认4秒
  const [enableAudio, setEnableAudio] = useState(false); // 默认禁用音频
  const [balance, setBalance] = useState<number | null>(null);

  // 预定义的分辨率选项
  const ratios = [
    { label: '1:1 (1024x1024)', value: '1:1', width: 1024, height: 1024 },
    { label: '16:9 (1280x720)', value: '16:9', width: 1280, height: 720 },
    { label: '9:16 (720x1280)', value: '9:16', width: 720, height: 1280 },
    { label: '4:3 (1024x768)', value: '4:3', width: 1024, height: 768 },
    { label: '3:4 (768x1024)', value: '3:4', width: 768, height: 1024 }
  ];

  // 加载模型列表
  useEffect(() => {
    fetch('/api/ai/image-models')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          setModels(data.data);
          if (data.data.length > 0) {
            setSelectedModel(data.data[0].name);
          }
        }
      })
      .catch(error => console.error('Failed to load models:', error));
  }, []);

  // 获取花粉余额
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

    // 立即获取一次余额
    fetchBalance();

    // 设置定时器，每30秒更新一次余额
    const intervalId = setInterval(fetchBalance, 30000);

    // 清理定时器
    return () => clearInterval(intervalId);
  }, []);

  // 生成图像
  const generateImage = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setGeneratedImage(null);
    setTranslatedPrompt('');

    try {
      const ratio = ratios.find(r => r.value === selectedRatio)!;
      
      const requestBody = {
        prompt: prompt.trim(),
        model: selectedModel,
        width: ratio.width,
        height: ratio.height,
        negative_prompt: negativePrompt.trim() || 'worst quality, blurry',
        enhance: enhance,
        safe: safe,
        quality: quality,
        transparent: transparent,
        seed: seed
      };

      // 如果是视频模型，添加相应参数
      const videoModelConfig = getVideoModel(selectedModel);
      if (videoModelConfig) {
        (requestBody as any).duration = videoDuration; // 使用用户选择的持续时间
        // 视频模型只支持16:9或9:16比例
        if (videoModelConfig.features.supportedRatios.includes(selectedRatio)) {
          (requestBody as any).aspectRatio = selectedRatio;
        } else {
          // 如果不是支持的比例，默认使用第一个支持的比例
          (requestBody as any).aspectRatio = videoModelConfig.features.supportedRatios[0];
        }
        
        // 对于支持参考图像的模型
        if (videoModelConfig.features.supportsReferenceImages) {
          if (firstFrameImage) {
            (requestBody as any)['image[0]'] = firstFrameImage; // 第一帧
          }
          if (lastFrameImage) {
            (requestBody as any)['image[1]'] = lastFrameImage; // 最后一帧
          }
        }
        
        // 对于支持音频的模型
        if (videoModelConfig.features.supportsAudio) {
          (requestBody as any).audio = enableAudio; // 使用用户选择的音频设置
        }
      }

      const response = await fetch('/api/ai-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (data.success && data.data) {
        setGeneratedImage(data.data.imageData);
        setIsVideo(data.data.isVideo || false);
        setTranslatedPrompt(data.data.translatedPrompt || '');
      } else {
        // 尝试从响应中提取详细的错误信息
        let errorMessage = '生成失败';
        if (data && data.details) {
          try {
            const details = JSON.parse(data.details);
            if (details.error && details.error.message) {
              errorMessage = details.error.message;
            } else {
              errorMessage = JSON.stringify(details, null, 2);
            }
          } catch (parseError) {
            errorMessage = data.details; // 如果解析失败，直接使用原始details
          }
        } else if (data && data.message) {
          errorMessage = data.message;
        }
        throw new Error(errorMessage);
      }
    } catch (error: any) {
      console.error('Generate error:', error);
      // 创建一个更友好的错误信息显示方式
      const showErrorDetails = (errorDetails: string) => {
        const newWindow = window.open('', '_blank', 'width=800,height=600');
        if (newWindow) {
          newWindow.document.write(`
            <html>
              <head>
                <title>生成失败 - 详细错误信息</title>
                <style>
                  body { font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5; }
                  .container { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                  .error-title { color: #d32f2f; margin-bottom: 15px; }
                  .error-content { background: #f9f9f9; padding: 15px; border-radius: 4px; overflow-x: auto; max-height: 400px; }
                  .close-btn { margin-top: 15px; padding: 10px 20px; background: #1976d2; color: white; border: none; border-radius: 4px; cursor: pointer; }
                  .close-btn:hover { background: #1565c0; }
                </style>
              </head>
              <body>
                <div class="container">
                  <h2 class="error-title">生成失败</h2>
                  <div class="error-content">
                    <pre style="white-space: pre-wrap; word-break: break-word;">${errorDetails}</pre>
                  </div>
                  <button class="close-btn" onclick="window.close()">关闭窗口</button>
                </div>
              </body>
            </html>
          `);
        } else {
          // 如果无法打开新窗口，则使用传统alert
          alert(`生成失败：${errorDetails}`);
        }
      };
      
      showErrorDetails(error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // 下载媒体文件
  const downloadImage = () => {
    if (!generatedImage) return;

    const link = document.createElement('a');
    link.href = generatedImage;
    
    // 根据内容类型设置正确的扩展名
    if (isVideo) {
      link.download = `ai-generated-${Date.now()}.mp4`;
    } else {
      link.download = `ai-generated-${Date.now()}.png`;
    }
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      {/* 顶部导航 */}
      <header className="bg-white shadow-sm mb-8">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="text-gray-600 hover:text-gray-900"
          >
            ← 返回首页
          </button>
          <div className="flex items-center space-x-2">
            <img src="/logo.png" alt="NewWebAI" className="h-7 w-7" />
            <h1 className="text-2xl font-bold text-black">AI 绘画</h1>
          </div>
          {/* 花粉余额显示 */}
          <div className="text-sm text-gray-600">
            每小时花粉余额：{balance !== null ? balance : '--'}
          </div>
          <div className="w-20"></div>
        </div>
      </header>

      {/* 自定义广告位 */}
      <div className="max-w-4xl mx-auto px-4 py-4">
        <AdComponent />
      </div>

      <div className="max-w-4xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左侧：输入和控制 */}
          <div className="space-y-6">
            {/* 提示词输入 */}
            <div className="bg-white rounded-lg shadow p-6">
              <label className="block text-sm font-medium text-black mb-2">
                图像描述 <span className="text-red-600">*</span>
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述你想要生成的图像（支持中文）..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
              />
              <p className="text-xs text-gray-500 mt-1">
                由https://enter.pollinations.ai/提供服务
              </p>
            </div>

            {/* 模型选择 */}
            <div className="bg-white rounded-lg shadow p-6">
              <label className="block text-sm font-medium text-black mb-2">
                AI 模型
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {models.map(model => (
                <option key={model.name} value={model.name}>
                  {model.name} - {model.description || ''}
                </option>
              ))}
              </select>
            </div>

            {/* 比例选择 */}
            <div className="bg-white rounded-lg shadow p-6">
              <label className="block text-sm font-medium text-black mb-2">
                图像比例
              </label>
              <select
                value={selectedRatio}
                onChange={(e) => setSelectedRatio(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {ratios.map(ratio => (
                  <option key={ratio.value} value={ratio.value}>
                    {ratio.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 高级设置 */}
            <div className="bg-white rounded-lg shadow p-6">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full flex items-center justify-between text-sm font-medium text-black mb-4"
              >
                高级设置
                <span className="text-gray-400">
                  {showAdvanced ? '收起 ▲' : '展开 ▼'}
                </span>
              </button>
              
              {showAdvanced && (
                <div className="space-y-4">
                  {/* 增强选项 */}
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={enhance}
                        onChange={(e) => setEnhance(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-black">AI增强提示词</span>
                    </label>
                    <p className="text-xs text-gray-500 mt-1">让AI改进您的提示词以获得更好的结果</p>
                  </div>

                  {/* 安全过滤 */}
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={safe}
                        onChange={(e) => setSafe(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-black">启用安全内容过滤</span>
                    </label>
                  </div>

                  {/* 透明背景 */}
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={transparent}
                        onChange={(e) => setTransparent(e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-black">透明背景</span>
                    </label>
                    <p className="text-xs text-gray-500 mt-1">（仅适用于gptimage模型）</p>
                  </div>

                  {/* 随机种子 */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-1">
                      随机种子
                    </label>
                    <input
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(parseInt(e.target.value) || 0)}
                      min="-1"
                      max="2147483647"
                      placeholder="输入-1表示随机"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      使用相同的种子获得可重现的结果 {seed === -1 && '(当前为随机)'}
                    </p>
                  </div>

                  {/* 图像质量 */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-1">
                      图像质量
                    </label>
                    <select
                      value={quality}
                      onChange={(e) => setQuality(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="low">低质量</option>
                      <option value="medium">中等质量</option>
                      <option value="high">高质量</option>
                      <option value="hd">高清</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">（仅适用于gptimage模型）</p>
                  </div>

                  {/* 对于视频模型的视频设置 */}
                  {isVideoModel(selectedModel) && (() => {
                    const videoModelConfig = getVideoModel(selectedModel);
                    if (!videoModelConfig) return null;
                    
                    return (
                      <div className="space-y-3">
                        {/* 持续时间设置 */}
                        {videoModelConfig.features.supportsDuration && videoModelConfig.advancedOptions?.duration && (
                          <div>
                            <label className="block text-sm font-medium text-black mb-1">
                              {videoModelConfig.advancedOptions.duration.label}
                            </label>
                            <select
                              value={videoDuration}
                              onChange={(e) => setVideoDuration(parseInt(e.target.value))}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {videoModelConfig.advancedOptions.duration.options.map(option => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                            <p className="text-xs text-gray-500 mt-1">{videoModelConfig.advancedOptions.duration.description}</p>
                          </div>
                        )}
                        
                        {/* 参考图像设置 */}
                        {videoModelConfig.features.supportsReferenceImages && videoModelConfig.advancedOptions?.referenceImages && (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-black mb-1">
                                {videoModelConfig.advancedOptions.referenceImages.firstFrameLabel}
                              </label>
                              <input
                                type="text"
                                value={firstFrameImage}
                                onChange={(e) => {
                                  setFirstFrameImage(e.target.value);
                                  if (e.target.value) {
                                    setFirstFrameImagePreview(e.target.value);
                                  } else {
                                    setFirstFrameImagePreview(null);
                                  }
                                }}
                                placeholder={videoModelConfig.advancedOptions.referenceImages.firstFrameDescription}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                              {firstFrameImagePreview && (
                                <div className="mt-2">
                                  <p className="text-xs text-gray-500">预览:</p>
                                  <img 
                                    src={firstFrameImagePreview} 
                                    alt="First frame preview" 
                                    className="w-full h-24 object-contain border rounded mt-1"
                                    onError={() => setFirstFrameImagePreview(null)}
                                  />
                                </div>
                              )}
                              <p className="text-xs text-gray-500 mt-1">{videoModelConfig.advancedOptions.referenceImages.firstFrameDescription}</p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-black mb-1">
                                {videoModelConfig.advancedOptions.referenceImages.lastFrameLabel}
                              </label>
                              <input
                                type="text"
                                value={lastFrameImage}
                                onChange={(e) => {
                                  setLastFrameImage(e.target.value);
                                  if (e.target.value) {
                                    setLastFrameImagePreview(e.target.value);
                                  } else {
                                    setLastFrameImagePreview(null);
                                  }
                                }}
                                placeholder={videoModelConfig.advancedOptions.referenceImages.lastFrameDescription}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                              {lastFrameImagePreview && (
                                <div className="mt-2">
                                  <p className="text-xs text-gray-500">预览:</p>
                                  <img 
                                    src={lastFrameImagePreview} 
                                    alt="Last frame preview" 
                                    className="w-full h-24 object-contain border rounded mt-1"
                                    onError={() => setLastFrameImagePreview(null)}
                                  />
                                </div>
                              )}
                              <p className="text-xs text-gray-500 mt-1">{videoModelConfig.advancedOptions.referenceImages.lastFrameDescription}</p>
                            </div>
                          </div>
                        )}
                        
                        {/* 音频设置 */}
                        {videoModelConfig.features.supportsAudio && videoModelConfig.advancedOptions?.enableAudio && (
                          <div>
                            <label className="flex items-center">
                              <input
                                type="checkbox"
                                checked={enableAudio}
                                onChange={(e) => setEnableAudio(e.target.checked)}
                                className="mr-2"
                              />
                              <span className="text-sm text-black">{videoModelConfig.advancedOptions.enableAudio.label}</span>
                            </label>
                            <p className="text-xs text-gray-500 mt-1">{videoModelConfig.advancedOptions.enableAudio.description}</p>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* 负面描述 */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-1">
                      负面描述
                    </label>
                    <textarea
                      value={negativePrompt}
                      onChange={(e) => setNegativePrompt(e.target.value)}
                      placeholder="不希望在图像中出现的内容..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={2}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      支持中文输入
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 生成按钮 */}
            <button
              onClick={generateImage}
              disabled={!prompt.trim() || isGenerating}
              className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isGenerating ? '生成中...' : '生成图像'}
            </button>
          </div>

          {/* 右侧：预览 */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-black mb-4">预览</h2>
              
                                {generatedImage ? (
                              <div className="space-y-4">
                                {isVideo ? (
                                  <video
                                    src={generatedImage}
                                    controls
                                    className="w-full rounded-lg shadow-md max-h-[600px]"
                                    autoPlay={false}
                                  >
                                    您的浏览器不支持视频播放。
                                  </video>
                                ) : (
                                  <img
                                    src={generatedImage}
                                    alt="Generated"
                                    className="w-full rounded-lg shadow-md"
                                  />
                                )}
                                
                                {translatedPrompt && translatedPrompt !== prompt && (
                                  <div className="bg-blue-50 p-3 rounded text-sm">
                                    <p className="text-gray-700">
                                      <span className="font-medium">原始描述：</span>{prompt}
                                    </p>
                                    <p className="text-gray-700 mt-1">
                                      <span className="font-medium">翻译后：</span>{translatedPrompt}
                                    </p>
                                  </div>
                                )}
                                
                                <button
                                  onClick={downloadImage}
                                  className="w-full py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                                >
                                  下载{isVideo ? '视频' : '图像'}
                                </button>
                              </div>
                            ) : (
                              <div className="text-center py-12 text-gray-500">
                                <div className="bg-gray-100 rounded-lg p-8">
                                  <p className="text-lg mb-2">尚未生成图像</p>
                                  <p className="text-sm">输入描述并点击生成按钮</p>
                                </div>
                              </div>
                            )}            </div>
          </div>
        </div>
      </div>
    </div>
  );
}