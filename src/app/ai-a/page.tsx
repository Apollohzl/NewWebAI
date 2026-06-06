'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AdComponent from '@/components/AdComponent';

interface AudioModel {
  name: string;
  description?: string;
  aliases?: string[];
  pricing?: any;
  input_modalities?: string[];
  output_modalities?: string[];
  voices?: string[];
  paid_only?: boolean;
}

type AudioMode = 'tts' | 'music' | 'stt';

export default function AIAudioPage() {
  const router = useRouter();
  
  // 设置页面标题
  useEffect(() => {
    document.title = '墨希AI音频生成 - 免费AI文字转语音/音乐/语音识别 | 无限制音频合成 API';
  }, []);
  
  const [mode, setMode] = useState<AudioMode>('tts');
  const [models, setModels] = useState<AudioModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('elevenlabs');
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // 花粉余额
  const [balance, setBalance] = useState<number | null>(null);

  // TTS 参数
  const [ttsParams, setTtsParams] = useState({
    text: '',
    voice: 'alloy',
    speed: 1.0,
    response_format: 'mp3',
    temperature: 0.5,
    seed: -1,
    stability: 0.5,
    similarity_boost: 0.5,
    style: 0,
    use_speaker_boost: true
  });

  // 音乐生成参数
  const [musicParams, setMusicParams] = useState({
    text: '',
    duration: 30,
    temperature: 0.7,
    seed: -1
  });

  // STT 参数
  const [sttParams, setSttParams] = useState({
    audioFile: null as File | null,
    audioData: '',
    audioUrl: '',
    response_format: 'json',
    temperature: 0,
    language: 'zh'
  });

  // 生成状态
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedAudio, setGeneratedAudio] = useState<string | null>(null);
  const [generatedText, setGeneratedText] = useState<string | null>(null);
  const [audioInfo, setAudioInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // 模型分类
  const TTS_MODELS = ['elevenlabs', 'qwen-tts', 'qwen-tts-instruct'];
  const MUSIC_MODELS = ['elevenmusic', 'acestep'];
  const STT_MODELS = ['whisper', 'scribe', 'universal-2', 'universal-3-pro'];

  // 加载音频模型列表
  useEffect(() => {
    fetch('/api/ai/audio-models')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          setModels(data.data);
          // 根据当前模式设置默认模型
          setDefaultModel(data.data);
        }
      })
      .catch(error => console.error('Failed to load models:', error))
      .finally(() => setIsLoadingModels(false));
  }, [mode]);

  // 获取花粉余额
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const response = await fetch('/api/account/balance', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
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

  // 设置默认模型
  const setDefaultModel = (modelList: AudioModel[]) => {
    let filteredModels = [];
    switch (mode) {
      case 'tts':
        filteredModels = modelList.filter(m => TTS_MODELS.includes(m.name));
        break;
      case 'music':
        filteredModels = modelList.filter(m => MUSIC_MODELS.includes(m.name));
        break;
      case 'stt':
        filteredModels = modelList.filter(m => STT_MODELS.includes(m.name));
        break;
    }
    if (filteredModels.length > 0) {
      setSelectedModel(filteredModels[0].name);
    }
  };

  // 获取当前模式的模型
  const getFilteredModels = () => {
    switch (mode) {
      case 'tts':
        return models.filter(m => TTS_MODELS.includes(m.name));
      case 'music':
        return models.filter(m => MUSIC_MODELS.includes(m.name));
      case 'stt':
        return models.filter(m => STT_MODELS.includes(m.name));
      default:
        return [];
    }
  };

  // 获取声音列表
  const getVoices = () => {
    const model = models.find(m => m.name === selectedModel);
    return model?.voices || [
      'alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer',
      'ash', 'ballad', 'coral', 'sage', 'verse',
      'rachel', 'domi', 'bella', 'elli', 'charlotte',
      'dorothy', 'sarah', 'emily', 'lily', 'matilda',
      'adam', 'antoni', 'arnold', 'josh', 'sam',
      'daniel', 'charlie', 'james', 'fin', 'callum',
      'liam', 'george', 'brian', 'bill'
    ];
  };

  // 处理音频文件上传
  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setSttParams(prev => ({
          ...prev,
          audioFile: file,
          audioData: result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // 生成音频
  const generateAudio = async () => {
    setIsGenerating(true);
    setError(null);
    setGeneratedAudio(null);
    setGeneratedText(null);
    setAudioInfo(null);

    try {
      let requestBody: any = { model: selectedModel };

      if (mode === 'tts') {
        if (!ttsParams.text.trim()) {
          throw new Error('请输入要转换为语音的文本');
        }

        requestBody = {
          ...requestBody,
          text: ttsParams.text.trim(),
          voice: ttsParams.voice,
          speed: ttsParams.speed,
          response_format: ttsParams.response_format,
          temperature: ttsParams.temperature
        };

        if (ttsParams.seed !== -1) {
          requestBody.seed = ttsParams.seed;
        }

        // ElevenLabs 特殊参数
        if (selectedModel === 'elevenlabs') {
          requestBody.stability = ttsParams.stability;
          requestBody.similarity_boost = ttsParams.similarity_boost;
          requestBody.style = ttsParams.style;
          requestBody.use_speaker_boost = ttsParams.use_speaker_boost;
        }

      } else if (mode === 'music') {
        if (!musicParams.text.trim()) {
          throw new Error('请描述要生成的音乐');
        }

        requestBody = {
          ...requestBody,
          text: musicParams.text.trim(),
          duration: musicParams.duration,
          temperature: musicParams.temperature
        };

        if (musicParams.seed !== -1) {
          requestBody.seed = musicParams.seed;
        }

      } else if (mode === 'stt') {
        if (!sttParams.audioData && !sttParams.audioUrl) {
          throw new Error('请上传音频文件或输入音频URL');
        }

        requestBody = {
          ...requestBody,
          input: sttParams.audioData || sttParams.audioUrl,
          response_format: sttParams.response_format,
          temperature: sttParams.temperature,
          language: sttParams.language
        };
      }

      const response = await fetch('/api/ai/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (data.success && data.data) {
        if (mode === 'stt') {
          setGeneratedText(data.data.text);
        } else {
          setGeneratedAudio(data.data.audioData);
        }
        setAudioInfo(data.data);
      } else {
        let errorMessage = '生成失败';
        if (data.message) {
          errorMessage = data.message;
        } else if (data.details) {
          try {
            const details = JSON.parse(data.details);
            errorMessage = details.error?.message || JSON.stringify(details);
          } catch {
            errorMessage = data.details;
          }
        }
        throw new Error(errorMessage);
      }

    } catch (err: any) {
      console.error('Generate error:', err);
      setError(err.message || '生成失败');
    } finally {
      setIsGenerating(false);
    }
  };

  // 下载音频
  const downloadAudio = () => {
    if (!generatedAudio) return;
    const link = document.createElement('a');
    link.href = generatedAudio;
    const ext = audioInfo?.response_format || 'mp3';
    link.download = `audio_${Date.now()}.${ext}`;
    link.click();
  };

  // 复制文本
  const copyText = () => {
    if (generatedText) {
      navigator.clipboard.writeText(generatedText);
      alert('文本已复制到剪贴板');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* 导航栏 */}
      <header className="bg-slate-800/80 backdrop-blur border-b border-slate-700 px-4 py-4 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
              <span className="text-2xl">🎵</span>
            </div>
            <span className="text-white font-bold text-xl">AI 音频生成</span>
          </button>

          <div className="flex items-center gap-4">
            {balance !== null && (
              <div className="px-4 py-2 bg-slate-700/50 rounded-lg">
                <span className="text-slate-400 text-sm">余额: </span>
                <span className="text-green-400 font-bold">{balance.toFixed(4)} pollen</span>
              </div>
            )}
            <button
              onClick={() => router.push('/ai-p')}
              className="px-4 py-2 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg transition-all"
            >
              🎨 AI 图像/视频
            </button>
          </div>
        </div>
      </header>

      {/* 广告组件 */}
      <div className="max-w-6xl mx-auto px-4 py-4">
        <AdComponent placementId="home_header" />
      </div>

      <main className="max-w-6xl mx-auto px-4 pb-12">
        {/* 模式选择 */}
        <div className="mb-8">
          <div className="flex gap-2 bg-slate-800/50 p-2 rounded-2xl inline-flex">
            <button
              onClick={() => { setMode('tts'); setGeneratedAudio(null); setGeneratedText(null); }}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                mode === 'tts'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              🗣️ 文字转语音
            </button>
            <button
              onClick={() => { setMode('music'); setGeneratedAudio(null); setGeneratedText(null); }}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                mode === 'music'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              🎶 音乐生成
            </button>
            <button
              onClick={() => { setMode('stt'); setGeneratedAudio(null); setGeneratedText(null); }}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                mode === 'stt'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              📝 语音转文字
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左侧：输入和控制 */}
          <div className="space-y-6">
            {/* 模型选择 */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                选择模型
              </label>
              {isLoadingModels ? (
                <div className="animate-pulse bg-slate-700 rounded-xl h-12" />
              ) : (
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                >
                  {getFilteredModels().map((model) => (
                    <option key={model.name} value={model.name}>
                      {model.name} {model.paid_only ? '🔒' : ''} - {model.description || ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* TTS 输入 */}
            {mode === 'tts' && (
              <>
                <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    要转换为语音的文本 <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    value={ttsParams.text}
                    onChange={(e) => setTtsParams(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="请输入要转换为语音的文本..."
                    className="w-full h-40 bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors resize-none"
                  />
                  <div className="mt-2 text-xs text-slate-500">
                    {ttsParams.text.length} 字符
                  </div>
                </div>

                <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    选择声音
                  </label>
                  <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                    {getVoices().map((voice) => (
                      <button
                        key={voice}
                        onClick={() => setTtsParams(prev => ({ ...prev, voice }))}
                        className={`px-3 py-2 rounded-lg text-sm transition-all ${
                          ttsParams.voice === voice
                            ? 'bg-purple-600 text-white'
                            : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'
                        }`}
                      >
                        {voice}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 音乐生成输入 */}
            {mode === 'music' && (
              <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  描述你想生成的音乐 <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={musicParams.text}
                  onChange={(e) => setMusicParams(prev => ({ ...prev, text: e.target.value }))}
                  placeholder="例如：快节奏的电子音乐，带有强烈的节拍和未来感的合成器音色..."
                  className="w-full h-40 bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors resize-none"
                />
                <div className="mt-2 text-xs text-slate-500">
                  {musicParams.text.length} 字符
                </div>
              </div>
            )}

            {/* STT 输入 */}
            {mode === 'stt' && (
              <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      上传音频文件
                    </label>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleAudioFileUpload}
                      className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-purple-600 file:text-white file:cursor-pointer hover:file:bg-purple-700 transition-colors"
                    />
                    {sttParams.audioFile && (
                      <p className="text-xs text-green-400 mt-2">
                        已选择: {sttParams.audioFile.name}
                      </p>
                    )}
                  </div>
                  <div className="text-center text-slate-500 text-sm">或者</div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      输入音频 URL
                    </label>
                    <input
                      type="text"
                      value={sttParams.audioUrl}
                      onChange={(e) => setSttParams(prev => ({ ...prev, audioUrl: e.target.value }))}
                      placeholder="https://example.com/audio.mp3"
                      className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 高级设置 */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full flex items-center justify-between text-sm font-medium text-slate-300 mb-4"
              >
                高级设置
                <span className="text-slate-400">
                  {showAdvanced ? '收起 ▲' : '展开 ▼'}
                </span>
              </button>

              {showAdvanced && (
                <div className="space-y-4">
                  {/* TTS 高级参数 */}
                  {mode === 'tts' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          语速 (0.25 - 4.0)
                        </label>
                        <input
                          type="range"
                          min="0.25"
                          max="4.0"
                          step="0.1"
                          value={ttsParams.speed}
                          onChange={(e) => setTtsParams(prev => ({ ...prev, speed: parseFloat(e.target.value) }))}
                          className="w-full"
                        />
                        <div className="text-center text-xs text-slate-400 mt-1">
                          {ttsParams.speed}x
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          温度 (0.0 - 1.0)
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={ttsParams.temperature}
                          onChange={(e) => setTtsParams(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                          className="w-full"
                        />
                        <div className="text-center text-xs text-slate-400 mt-1">
                          {ttsParams.temperature}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          随机种子 (-1 为随机)
                        </label>
                        <input
                          type="number"
                          min="-1"
                          value={ttsParams.seed}
                          onChange={(e) => setTtsParams(prev => ({ ...prev, seed: parseInt(e.target.value) || -1 }))}
                          className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          输出格式
                        </label>
                        <select
                          value={ttsParams.response_format}
                          onChange={(e) => setTtsParams(prev => ({ ...prev, response_format: e.target.value }))}
                          className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                        >
                          <option value="mp3">MP3</option>
                          <option value="wav">WAV</option>
                          <option value="ogg">OGG</option>
                          <option value="opus">Opus</option>
                        </select>
                      </div>

                      {selectedModel === 'elevenlabs' && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                              稳定性 (0.0 - 1.0)
                            </label>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.1"
                              value={ttsParams.stability}
                              onChange={(e) => setTtsParams(prev => ({ ...prev, stability: parseFloat(e.target.value) }))}
                              className="w-full"
                            />
                            <div className="text-center text-xs text-slate-400 mt-1">
                              {ttsParams.stability}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                              相似度增强 (0.0 - 1.0)
                            </label>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.1"
                              value={ttsParams.similarity_boost}
                              onChange={(e) => setTtsParams(prev => ({ ...prev, similarity_boost: parseFloat(e.target.value) }))}
                              className="w-full"
                            />
                            <div className="text-center text-xs text-slate-400 mt-1">
                              {ttsParams.similarity_boost}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                              风格指数 (0.0 - 1.0)
                            </label>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.1"
                              value={ttsParams.style}
                              onChange={(e) => setTtsParams(prev => ({ ...prev, style: parseFloat(e.target.value) }))}
                              className="w-full"
                            />
                            <div className="text-center text-xs text-slate-400 mt-1">
                              {ttsParams.style}
                            </div>
                          </div>

                          <div>
                            <label className="flex items-center">
                              <input
                                type="checkbox"
                                checked={ttsParams.use_speaker_boost}
                                onChange={(e) => setTtsParams(prev => ({ ...prev, use_speaker_boost: e.target.checked }))}
                                className="mr-2"
                              />
                              <span className="text-sm text-slate-300">使用说话者增强</span>
                            </label>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* 音乐生成高级参数 */}
                  {mode === 'music' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          时长 (秒)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="300"
                          value={musicParams.duration}
                          onChange={(e) => setMusicParams(prev => ({ ...prev, duration: parseInt(e.target.value) || 30 }))}
                          className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          温度 (0.0 - 2.0)
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="2"
                          step="0.1"
                          value={musicParams.temperature}
                          onChange={(e) => setMusicParams(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                          className="w-full"
                        />
                        <div className="text-center text-xs text-slate-400 mt-1">
                          {musicParams.temperature}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          随机种子 (-1 为随机)
                        </label>
                        <input
                          type="number"
                          min="-1"
                          value={musicParams.seed}
                          onChange={(e) => setMusicParams(prev => ({ ...prev, seed: parseInt(e.target.value) || -1 }))}
                          className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                        />
                      </div>
                    </div>
                  )}

                  {/* STT 高级参数 */}
                  {mode === 'stt' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          语言
                        </label>
                        <select
                          value={sttParams.language}
                          onChange={(e) => setSttParams(prev => ({ ...prev, language: e.target.value }))}
                          className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                        >
                          <option value="zh">中文</option>
                          <option value="en">英文</option>
                          <option value="ja">日语</option>
                          <option value="ko">韩语</option>
                          <option value="fr">法语</option>
                          <option value="de">德语</option>
                          <option value="es">西班牙语</option>
                          <option value="ru">俄语</option>
                          <option value="pt">葡萄牙语</option>
                          <option value="it">意大利语</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          温度 (0.0 - 1.0)
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={sttParams.temperature}
                          onChange={(e) => setSttParams(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                          className="w-full"
                        />
                        <div className="text-center text-xs text-slate-400 mt-1">
                          {sttParams.temperature}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          输出格式
                        </label>
                        <select
                          value={sttParams.response_format}
                          onChange={(e) => setSttParams(prev => ({ ...prev, response_format: e.target.value }))}
                          className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                        >
                          <option value="json">JSON</option>
                          <option value="text">纯文本</option>
                          <option value="srt">SRT</option>
                          <option value="vtt">VTT</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 错误显示 */}
            {error && (
              <div className="bg-red-900/20 border border-red-800 rounded-xl p-4">
                <div className="text-red-400 text-sm">{error}</div>
              </div>
            )}

            {/* 生成按钮 */}
            <button
              onClick={generateAudio}
              disabled={isGenerating}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-slate-600 disabled:to-slate-600 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-purple-500/25 flex items-center justify-center gap-3"
            >
              {isGenerating ? (
                <>
                  <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  生成中...
                </>
              ) : (
                <>
                  <span className="text-xl">✨</span>
                  {mode === 'tts' ? '生成语音' : mode === 'music' ? '生成音乐' : '转写语音'}
                </>
              )}
            </button>
          </div>

          {/* 右侧：结果展示 */}
          <div className="space-y-6">
            {/* 音频播放区域 */}
            {generatedAudio && mode !== 'stt' && (
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700 shadow-xl">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                    <span className="text-4xl">{mode === 'tts' ? '🗣️' : '🎵'}</span>
                  </div>
                  <h3 className="text-white font-bold text-lg">音频已生成</h3>
                </div>

                {/* 音频播放器 */}
                <div className="bg-slate-900/50 rounded-xl p-4 mb-4">
                  <audio controls className="w-full" src={generatedAudio}>
                    您的浏览器不支持音频播放。
                  </audio>
                </div>

                {/* 参数信息 */}
                {audioInfo && (
                  <div className="bg-slate-900/30 rounded-xl p-4 text-xs text-slate-400 space-y-1">
                    <p><span className="text-slate-300">模型:</span> {audioInfo.model}</p>
                    {audioInfo.voice && <p><span className="text-slate-300">声音:</span> {audioInfo.voice}</p>}
                    {audioInfo.speed && <p><span className="text-slate-300">语速:</span> {audioInfo.speed}x</p>}
                    {audioInfo.duration && <p><span className="text-slate-300">时长:</span> {audioInfo.duration}s</p>}
                    {audioInfo.temperature && <p><span className="text-slate-300">温度:</span> {audioInfo.temperature}</p>}
                    {audioInfo.seed && audioInfo.seed !== -1 && <p><span className="text-slate-300">种子:</span> {audioInfo.seed}</p>}
                  </div>
                )}

                {/* 操作按钮 */}
                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => {
                      if (generatedAudio) {
                        const audio = new Audio(generatedAudio);
                        audio.play();
                      }
                    }}
                    className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>▶</span> 播放
                  </button>
                  <button
                    onClick={downloadAudio}
                    className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>💾</span> 下载
                  </button>
                </div>
              </div>
            )}

            {/* 语音转文字结果 */}
            {generatedText && mode === 'stt' && (
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700 shadow-xl">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-green-500 to-teal-500 rounded-full flex items-center justify-center">
                    <span className="text-4xl">📝</span>
                  </div>
                  <h3 className="text-white font-bold text-lg">转写结果</h3>
                </div>

                <div className="bg-slate-900/50 rounded-xl p-4 mb-4">
                  <textarea
                    readOnly
                    value={generatedText}
                    className="w-full h-64 bg-slate-800/30 border border-slate-600 rounded-xl px-4 py-3 text-white resize-none"
                  />
                </div>

                <button
                  onClick={copyText}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <span>📋</span> 复制文本
                </button>
              </div>
            )}

            {/* 空状态 */}
            {!generatedAudio && !generatedText && (
              <div className="bg-slate-800/30 backdrop-blur rounded-2xl p-12 border border-slate-700/50 border-dashed">
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto mb-6 bg-slate-800/50 rounded-full flex items-center justify-center">
                    <span className="text-5xl opacity-50">
                      {mode === 'tts' ? '🗣️' : mode === 'music' ? '🎵' : '📝'}
                    </span>
                  </div>
                  <h3 className="text-white font-bold text-xl mb-2">
                    {mode === 'tts' ? '文字转语音' : mode === 'music' ? '音乐生成' : '语音转文字'}
                  </h3>
                  <p className="text-slate-400 text-sm max-w-md mx-auto">
                    {mode === 'tts'
                      ? '输入文本，选择声音和模型，即可生成自然流畅的语音'
                      : mode === 'music'
                      ? '描述你想要的音乐风格，即可生成独特的音乐作品'
                      : '上传音频文件或输入音频URL，即可获得转写文本'}
                  </p>
                </div>
              </div>
            )}

            {/* 使用说明 */}
            <div className="bg-slate-800/30 backdrop-blur rounded-2xl p-6 border border-slate-700/50">
              <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                <span className="text-xl">💡</span> 使用说明
              </h4>
              <ul className="space-y-3 text-sm text-slate-400">
                {mode === 'tts' && (
                  <>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>选择合适的 TTS 模型（推荐 ElevenLabs，效果最自然）</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>从 30+ 种声音中选择你喜欢的声音</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>调整语速和温度来获得理想的效果</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>生成完成后可以播放、下载音频文件</span>
                    </li>
                  </>
                )}
                {mode === 'music' && (
                  <>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>详细描述你想要的音乐风格、节奏、乐器等</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>调整时长和温度参数来控制音乐的变化</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>使用相同的种子可以获得可重现的结果</span>
                    </li>
                  </>
                )}
                {mode === 'stt' && (
                  <>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>选择语音识别模型（推荐 Whisper 或 Universal-2）</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>上传音频文件或输入音频URL进行转写</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">•</span>
                      <span>选择正确的语言可以提高识别准确度</span>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
