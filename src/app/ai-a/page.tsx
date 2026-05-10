'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface AudioModel {
  name: string;
  description?: string;
  aliases?: string[];
  pricing?: {
    currency: string;
    completionAudioTokens?: string;
    completionAudioSeconds?: string;
    promptAudioSeconds?: string;
  };
  input_modalities?: string[];
  output_modalities?: string[];
  voices?: string[];
  paid_only?: boolean;
}

type AudioMode = 'tts' | 'music' | 'stt';

export default function AIAudioPage() {
  const [mode, setMode] = useState<AudioMode>('tts');
  const [models, setModels] = useState<AudioModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [prompt, setPrompt] = useState('');
  const [voice, setVoice] = useState('alloy');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedAudio, setGeneratedAudio] = useState<string | null>(null);
  const [transcribedText, setTranscribedText] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  
  // 音频文件上传状态
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioInput, setAudioInput] = useState('');

  // 辅助函数：根据当前模式筛选模型
  const getFilteredModelsFromList = (modelList: AudioModel[]) => {
    const ttsModels = ['elevenlabs', 'qwen-tts', 'qwen-tts-instruct'];
    const musicModels = ['elevenmusic', 'acestep'];
    const sttModels = ['whisper', 'scribe', 'universal-2', 'universal-3-pro'];
    
    switch (mode) {
      case 'tts':
        return modelList.filter(m => ttsModels.includes(m.name));
      case 'music':
        return modelList.filter(m => musicModels.includes(m.name));
      case 'stt':
        return modelList.filter(m => sttModels.includes(m.name));
      default:
        return modelList;
    }
  };

  // 加载音频模型列表（每次组件挂载时都重新请求）
  useEffect(() => {
    const fetchModels = async () => {
      setIsLoadingModels(true);
      try {
        const response = await fetch('/api/ai/audio-models');
        const data = await response.json();
        if (data.success && data.data) {
          setModels(data.data);
          // 设置默认选中的模型
          const filteredModels = getFilteredModelsFromList(data.data);
          if (filteredModels.length > 0) {
            setSelectedModel(filteredModels[0].name);
          }
        }
      } catch (error) {
        console.error('Failed to load audio models:', error);
      } finally {
        setIsLoadingModels(false);
      }
    };
    fetchModels();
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

  // 根据模式筛选模型
  const getFilteredModels = () => {
    const ttsModels = ['elevenlabs', 'qwen-tts', 'qwen-tts-instruct'];
    const musicModels = ['elevenmusic', 'acestep'];
    const sttModels = ['whisper', 'scribe', 'universal-2', 'universal-3-pro'];
    
    switch (mode) {
      case 'tts':
        return models.filter(m => ttsModels.includes(m.name));
      case 'music':
        return models.filter(m => musicModels.includes(m.name));
      case 'stt':
        return models.filter(m => sttModels.includes(m.name));
      default:
        return models;
    }
  };

  // 获取当前选中模型的音色列表
  const getVoices = () => {
    const model = models.find(m => m.name === selectedModel);
    return model?.voices || [];
  };

  // 生成音频
  const generateAudio = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);
    setGeneratedAudio(null);
    setTranscribedText(null);

    try {
      const requestBody: any = {
        model: selectedModel,
      };

      if (mode === 'stt') {
        // 语音转文字模式
        if (audioFile) {
          const reader = new FileReader();
          reader.onload = async (e) => {
            const base64 = e.target?.result as string;
            requestBody.input = base64;
            await callAudioAPI(requestBody);
          };
          reader.readAsDataURL(audioFile);
        } else if (audioInput.trim()) {
          requestBody.input = audioInput.trim();
          await callAudioAPI(requestBody);
        } else {
          setError('请上传音频文件或输入音频URL');
          setIsGenerating(false);
          return;
        }
      } else {
        // TTS 或音乐生成模式
        requestBody.input = prompt.trim();
        if (voice && mode === 'tts') {
          requestBody.voice = voice;
        }
        await callAudioAPI(requestBody);
      }
    } catch (err: any) {
      setError(err.message || '生成失败');
      setIsGenerating(false);
    }
  };

  const callAudioAPI = async (requestBody: any) => {
    try {
      const response = await fetch('/api/ai/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (data.success && data.data) {
        if (mode === 'stt') {
          setTranscribedText(data.data.text);
        } else {
          setGeneratedAudio(data.data.audioData);
          setAudioUrl(data.data.audioUrl);
        }
      } else {
        let errorMessage = '生成失败';
        if (data.message) {
          errorMessage = data.message;
        } else if (data.details) {
          try {
            const details = JSON.parse(data.details);
            errorMessage = details.error?.message || JSON.stringify(details, null, 2);
          } catch {
            errorMessage = data.details;
          }
        }
        setError(errorMessage);
      }
    } catch (err: any) {
      setError(err.message || '请求失败');
    } finally {
      setIsGenerating(false);
    }
  };

  // 下载音频
  const downloadAudio = () => {
    if (!generatedAudio) return;
    const link = document.createElement('a');
    link.href = generatedAudio;
    link.download = `audio_${Date.now()}.mp3`;
    link.click();
  };

  // 复制音频链接
  const copyAudioLink = () => {
    if (audioUrl) {
      navigator.clipboard.writeText(audioUrl);
      alert('链接已复制');
    }
  };

  // 播放音频
  const playAudio = () => {
    if (generatedAudio) {
      const audio = new Audio(generatedAudio);
      audio.play();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* 导航栏 */}
      <header className="bg-slate-800/80 backdrop-blur border-b border-slate-700 px-4 py-4 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                <span className="text-2xl">🎵</span>
              </div>
              <span className="text-white font-bold text-xl">AI Audio</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            {balance !== null && (
              <div className="px-4 py-2 bg-slate-700/50 rounded-lg">
                <span className="text-slate-400 text-sm">余额: </span>
                <span className="text-green-400 font-bold">{balance.toFixed(4)} pollen</span>
              </div>
            )}
            <Link
              href="/ai-p"
              className="px-4 py-2 bg-slate-700/50 hover:bg-slate-700 text-white rounded-lg transition-all"
            >
              🎨 图片/视频
            </Link>
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* 模式选择 */}
        <div className="mb-8">
          <div className="flex gap-2 bg-slate-800/50 p-2 rounded-2xl inline-flex">
            <button
              onClick={() => { setMode('tts'); setGeneratedAudio(null); setTranscribedText(null); }}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                mode === 'tts'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              🎤 文字转语音
            </button>
            <button
              onClick={() => { setMode('music'); setGeneratedAudio(null); setTranscribedText(null); }}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                mode === 'music'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              🎵 音乐生成
            </button>
            <button
              onClick={() => { setMode('stt'); setGeneratedAudio(null); setTranscribedText(null); }}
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
          {/* 左侧：输入区域 */}
          <div className="space-y-6">
            {/* 模型选择 */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-300 mb-2">选择模型</label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                >
                  {getFilteredModels().map((model) => (
                    <option key={model.name} value={model.name}>
                      {model.name} {model.paid_only ? '🔒' : ''}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* 模型描述 */}
              {models.find(m => m.name === selectedModel)?.description && (
                <div className="text-sm text-slate-400 bg-slate-900/50 rounded-lg p-3">
                  {models.find(m => m.name === selectedModel)?.description}
                </div>
              )}

              {/* 音色选择 - TTS模式 */}
              {mode === 'tts' && getVoices().length > 0 && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-slate-300 mb-2">选择音色</label>
                  <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto">
                    {getVoices().slice(0, 20).map((v) => (
                      <button
                        key={v}
                        onClick={() => setVoice(v)}
                        className={`px-3 py-2 rounded-lg text-sm transition-all ${
                          voice === v
                            ? 'bg-purple-600 text-white'
                            : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  {getVoices().length > 20 && (
                    <div className="text-xs text-slate-500 mt-2">
                      还有 {getVoices().length - 20} 个音色...
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 输入区域 */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
              {mode === 'stt' ? (
                /* 语音转文字输入 */
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    上传音频文件或输入音频URL
                  </label>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-2">上传音频文件</label>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                        className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-purple-600 file:text-white file:cursor-pointer hover:file:bg-purple-700 transition-colors"
                      />
                    </div>
                    <div className="text-center text-slate-500 text-sm">或者</div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-2">输入音频URL</label>
                      <input
                        type="text"
                        value={audioInput}
                        onChange={(e) => setAudioInput(e.target.value)}
                        placeholder="https://example.com/audio.mp3"
                        className="w-full bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* TTS/音乐生成输入 */
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    {mode === 'tts' ? '输入要转换的文本' : '描述你想要生成的音乐'}
                  </label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={
                      mode === 'tts'
                        ? '请输入要转换为语音的文本...'
                        : '请描述你想要生成的音乐，例如：快节奏的电子音乐，适合派对...'
                    }
                    className="w-full h-40 bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors resize-none"
                  />
                  <div className="mt-2 text-xs text-slate-500">
                    {prompt.length} 字符
                  </div>
                </div>
              )}
            </div>

            {/* 生成按钮 */}
            <button
              onClick={generateAudio}
              disabled={isGenerating || (!prompt.trim() && mode !== 'stt')}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-slate-600 disabled:to-slate-600 disabled:cursor-not-allowed text-white font-bold rounded-2xl transition-all shadow-lg hover:shadow-purple-500/25 flex items-center justify-center gap-3"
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
                  {mode === 'tts' ? '生成语音' : mode === 'music' ? '生成音乐' : '转录音频'}
                </>
              )}
            </button>

            {/* 错误显示 */}
            {error && (
              <div className="bg-red-900/20 border border-red-800 rounded-xl p-4">
                <div className="text-red-400 text-sm">{error}</div>
              </div>
            )}
          </div>

          {/* 右侧：结果展示 */}
          <div className="space-y-6">
            {/* 音频播放区域 */}
            {(generatedAudio || audioUrl) && mode !== 'stt' && (
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700 shadow-xl">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                    <span className="text-4xl">🎵</span>
                  </div>
                  <h3 className="text-white font-bold text-lg">音频已生成</h3>
                </div>

                {/* 音频播放器 */}
                <div className="bg-slate-900/50 rounded-xl p-4 mb-4">
                  <audio controls className="w-full" src={generatedAudio || audioUrl || undefined}>
                    您的浏览器不支持音频播放
                  </audio>
                </div>

                {/* 操作按钮 */}
                <div className="flex gap-3">
                  <button
                    onClick={playAudio}
                    className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>▶</span> 播放
                  </button>
                  <button
                    onClick={copyAudioLink}
                    className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>📋</span> 复制链接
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

            {/* 转录结果 */}
            {transcribedText && mode === 'stt' && (
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700 shadow-xl">
                <div className="text-center mb-6">
                  <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-green-500 to-teal-500 rounded-full flex items-center justify-center">
                    <span className="text-4xl">📝</span>
                  </div>
                  <h3 className="text-white font-bold text-lg">转录结果</h3>
                </div>

                <div className="bg-slate-900/50 rounded-xl p-4 mb-4">
                  <textarea
                    readOnly
                    value={transcribedText}
                    className="w-full h-40 bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-3 text-white resize-none"
                  />
                </div>

                <button
                  onClick={() => navigator.clipboard.writeText(transcribedText)}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <span>📋</span> 复制转录文本
                </button>
              </div>
            )}

            {/* 空状态 */}
            {!generatedAudio && !transcribedText && (
              <div className="bg-slate-800/30 backdrop-blur rounded-2xl p-12 border border-slate-700/50 border-dashed">
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto mb-6 bg-slate-800/50 rounded-full flex items-center justify-center">
                    <span className="text-5xl opacity-50">
                      {mode === 'tts' ? '🎤' : mode === 'music' ? '🎵' : '📝'}
                    </span>
                  </div>
                  <h3 className="text-white font-bold text-xl mb-2">
                    {mode === 'tts' ? '文字转语音' : mode === 'music' ? '音乐生成' : '语音转文字'}
                  </h3>
                  <p className="text-slate-400 text-sm max-w-md mx-auto">
                    {mode === 'tts'
                      ? '输入文本，选择音色和模型，即可生成自然流畅的语音'
                      : mode === 'music'
                      ? '描述你想要的音乐风格，即可生成独特的音乐作品'
                      : '上传音频文件或输入音频URL，即可获得转录文本'}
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
                      <span className="text-purple-400 mt-0.5">1.</span>
                      <span>选择合适的TTS模型（推荐ElevenLabs，效果最自然）</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">2.</span>
                      <span>从20+种音色中选择你喜欢的声音</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">3.</span>
                      <span>输入要转换的文本，点击生成按钮</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">4.</span>
                      <span>生成完成后可以播放、复制链接或下载音频文件</span>
                    </li>
                  </>
                )}
                {mode === 'music' && (
                  <>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">1.</span>
                      <span>选择音乐生成模型（推荐ElevenMusic或ACE-Step）</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">2.</span>
                      <span>详细描述你想要的音乐风格、节奏、乐器等</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">3.</span>
                      <span>点击生成按钮，等待音乐生成（可能需要几秒钟）</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">4.</span>
                      <span>生成完成后可以播放、复制链接或下载音乐文件</span>
                    </li>
                  </>
                )}
                {mode === 'stt' && (
                  <>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">1.</span>
                      <span>选择语音识别模型（推荐Whisper或Universal-2）</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">2.</span>
                      <span>上传音频文件或输入音频URL</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">3.</span>
                      <span>点击转录按钮，等待识别完成</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-400 mt-0.5">4.</span>
                      <span>识别完成后可以复制转录文本</span>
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