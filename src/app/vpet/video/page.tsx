'use client';

import { useEffect, useState } from 'react';
import { getApiKey } from '@/lib/vpet/storage';

interface VModel {
  id: string;
  name: string;
  features: { supportsAudio: boolean; supportsReferenceImages: boolean; supportsDuration: boolean; supportedRatios: string[]; maxDuration?: number; minDuration?: number };
  advancedOptions?: { enableAudio?: any; referenceImages?: any; duration?: { options: { value: number; label: string }[] } };
}

export default function VpetVideo() {
  const [ready, setReady] = useState(false);
  const [models, setModels] = useState<VModel[]>([]);
  const [model, setModel] = useState('veo');
  const [prompt, setPrompt] = useState('');
  const [ratio, setRatio] = useState('16:9');
  const [duration, setDuration] = useState(5);
  const [audio, setAudio] = useState(false);
  const [seed, setSeed] = useState(-1);
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    const k = getApiKey();
    if (!k) return;
    setReady(true);
    fetch('/api/vpet/models', { headers: { 'x-api-key': k } })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.video)) {
          setModels(d.data.video);
          if (d.data.video[0]) {
            const m = d.data.video[0];
            setModel(m.id);
            if (m.features.supportedRatios?.[0]) setRatio(m.features.supportedRatios[0]);
          }
        }
      })
      .catch(() => {});
  }, []);

  const current = models.find((m) => m.id === model);

  async function generate() {
    const key = getApiKey();
    if (!key) return;
    if (!prompt.trim()) {
      setErr('请输入提示词');
      return;
    }
    setLoading(true);
    setErr('');
    setResult(null);
    try {
      const res = await fetch('/api/vpet/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify({
          prompt,
          model,
          duration,
          seed,
          audio: current?.features.supportsAudio ? audio : false,
          image: image || undefined,
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.url) setResult(data.data.url);
      else setErr(data.message || data.details || '生成失败');
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <p className="text-sm text-gray-500">请先在首页保存 API Key。</p>;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
        <h1 className="text-lg font-medium">AI 视频</h1>
        <div>
          <label className="text-xs text-gray-500">提示词（支持中文，自动翻译）</label>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-blue-500" placeholder="一只猫在草地上奔跑" />
        </div>
        <div>
          <label className="text-xs text-gray-500">模型</label>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1 text-sm">
            {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            {models.length === 0 && <option value={model}>{model}</option>}
          </select>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <label className="flex items-center gap-1 text-gray-500">比例
            <select value={ratio} onChange={(e) => setRatio(e.target.value)} className="rounded border border-gray-300 px-1 py-0.5">
              {(current?.features.supportedRatios || ['16:9', '9:16']).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-1 text-gray-500">时长(秒)
            <select value={duration} onChange={(e) => setDuration(parseInt(e.target.value))} className="rounded border border-gray-300 px-1 py-0.5">
              {(current?.advancedOptions?.duration?.options || Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: `${i + 1}秒` }))).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-1 text-gray-500">Seed
            <input type="number" value={seed} onChange={(e) => setSeed(parseInt(e.target.value) || -1)} className="w-20 rounded border border-gray-300 px-1 py-0.5" />
          </label>
          {current?.features.supportsAudio && (
            <label className="flex items-center gap-1 text-gray-500">
              <input type="checkbox" checked={audio} onChange={(e) => setAudio(e.target.checked)} /> 启用音频
            </label>
          )}
        </div>
        {current?.features.supportsReferenceImages && (
          <div>
            <label className="text-xs text-gray-500">参考图 URL（可选）</label>
            <input value={image} onChange={(e) => setImage(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1 text-sm" placeholder="https://..." />
          </div>
        )}
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button onClick={generate} disabled={loading} className="w-full rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">
          {loading ? '生成中（可能需 1-3 分钟）…' : '生成视频'}
        </button>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-sm font-medium text-gray-600">预览</h2>
        <div className="mt-2 flex min-h-[300px] items-center justify-center rounded border border-dashed border-gray-300 bg-gray-50">
          {loading ? (
            <span className="text-sm text-gray-400">生成中…</span>
          ) : result ? (
            <video src={result} controls autoPlay loop className="max-h-[60vh] rounded" />
          ) : (
            <span className="text-sm text-gray-400">暂无视频</span>
          )}
        </div>
        {result && (
          <a href={result} download={`vpet-video-${Date.now()}.mp4`} className="mt-2 inline-block rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50">下载</a>
        )}
      </section>
    </div>
  );
}
