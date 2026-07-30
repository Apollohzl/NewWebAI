'use client';

import { useEffect, useState } from 'react';
import { getApiKey } from '@/lib/vpet/storage';

const TTS_MODELS = ['elevenlabs', 'qwen-tts', 'qwen-tts-instruct'];
const MUSIC_MODELS = ['elevenmusic', 'acestep'];
const VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'coral', 'verse', 'ballad', 'sage'];

export default function VpetAudio() {
  const [ready, setReady] = useState(false);
  const [audioModels, setAudioModels] = useState<any[]>([]);
  const [model, setModel] = useState('elevenlabs');
  const [text, setText] = useState('');
  const [voice, setVoice] = useState('alloy');
  const [speed, setSpeed] = useState(1);
  const [duration, setDuration] = useState(10);
  const [seed, setSeed] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('audio/mpeg');
  const [err, setErr] = useState('');

  const isMusic = MUSIC_MODELS.includes(model);

  useEffect(() => {
    const k = getApiKey();
    if (!k) return;
    setReady(true);
    fetch('/api/vpet/models', { headers: { 'x-api-key': k } })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.audio)) {
          const list = d.data.audio;
          setAudioModels(list);
          // 优先选一个 TTS 模型
          const first = list.find((m: any) => TTS_MODELS.includes(m.name || m.id)) || list[0];
          if (first) setModel(first.name || first.id || 'elevenlabs');
        }
      })
      .catch(() => {});
  }, []);

  async function generate() {
    const key = getApiKey();
    if (!key) return;
    if (!text.trim()) {
      setErr('请输入文本');
      return;
    }
    setLoading(true);
    setErr('');
    setResult(null);
    try {
      const body: any = { model, text, seed };
      if (isMusic) {
        body.duration = duration;
      } else {
        body.voice = voice;
        body.speed = speed;
      }
      const res = await fetch('/api/vpet/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success && data.data?.audioData) {
        setResult(data.data.audioData);
        setMimeType(data.data.mimeType || 'audio/mpeg');
      } else {
        setErr(data.message || '生成失败');
      }
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <p className="text-sm text-gray-500">请先在首页保存 API Key。</p>;

  const allModels = audioModels.length
    ? audioModels.map((m) => m.name || m.id || String(m)).filter(Boolean)
    : [...TTS_MODELS, ...MUSIC_MODELS];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
        <h1 className="text-lg font-medium">AI 音频</h1>
        <div>
          <label className="text-xs text-gray-500">文本 / 提示词</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-blue-500" placeholder={isMusic ? '描述要生成的音乐风格' : '要朗读的文本'} />
        </div>
        <div>
          <label className="text-xs text-gray-500">模型</label>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1 text-sm">
            {allModels.map((m: string) => <option key={m} value={m}>{m}{MUSIC_MODELS.includes(m) ? '（音乐）' : TTS_MODELS.includes(m) ? '（语音）' : ''}</option>)}
          </select>
        </div>
        {!isMusic && (
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1 text-gray-500">声音
              <select value={voice} onChange={(e) => setVoice(e.target.value)} className="rounded border border-gray-300 px-1 py-0.5">
                {VOICES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-1 text-gray-500">语速
              <input type="number" step="0.1" min="0.5" max="2" value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} className="w-16 rounded border border-gray-300 px-1 py-0.5" />
            </label>
          </div>
        )}
        {isMusic && (
          <label className="flex items-center gap-1 text-xs text-gray-500">时长(秒)
            <input type="number" min="1" max="30" value={duration} onChange={(e) => setDuration(parseInt(e.target.value) || 10)} className="w-16 rounded border border-gray-300 px-1 py-0.5" />
          </label>
        )}
        <label className="flex items-center gap-1 text-xs text-gray-500">Seed
          <input type="number" value={seed} onChange={(e) => setSeed(parseInt(e.target.value) || -1)} className="w-20 rounded border border-gray-300 px-1 py-0.5" />
        </label>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button onClick={generate} disabled={loading} className="w-full rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">
          {loading ? '生成中…' : '生成音频'}
        </button>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-sm font-medium text-gray-600">播放</h2>
        <div className="mt-2 flex min-h-[120px] items-center justify-center rounded border border-dashed border-gray-300 bg-gray-50">
          {loading ? (
            <span className="text-sm text-gray-400">生成中…</span>
          ) : result ? (
            <audio src={result} controls autoPlay className="w-full" />
          ) : (
            <span className="text-sm text-gray-400">暂无音频</span>
          )}
        </div>
        {result && (
          <a href={result} download={`vpet-audio-${Date.now()}.${(mimeType.split('/')[1] || 'mp3').replace('mpeg', 'mp3')}`} className="mt-2 inline-block rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50">下载</a>
        )}
      </section>
    </div>
  );
}
