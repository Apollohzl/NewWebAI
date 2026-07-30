'use client';

import { useEffect, useState } from 'react';
import { getApiKey } from '@/lib/vpet/storage';

const SIZE_PRESETS = [
  { label: '1:1 (1024)', w: 1024, h: 1024 },
  { label: '16:9 (1280x720)', w: 1280, h: 720 },
  { label: '9:16 (720x1280)', w: 720, h: 1280 },
  { label: '3:4 (768x1024)', w: 768, h: 1024 },
  { label: '4:3 (1024x768)', w: 1024, h: 768 },
];

export default function VpetImage() {
  const [ready, setReady] = useState(false);
  const [models, setModels] = useState<any[]>([]);
  const [model, setModel] = useState('flux');
  const [prompt, setPrompt] = useState('');
  const [negative, setNegative] = useState('worst quality, blurry');
  const [size, setSize] = useState(0);
  const [seed, setSeed] = useState(-1);
  const [enhance, setEnhance] = useState(false);
  const [quality, setQuality] = useState('medium');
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
        if (d.success && Array.isArray(d.data?.image)) {
          setModels(d.data.image);
          if (d.data.image[0]) {
            const m = d.data.image[0];
            setModel(m.name || m.id || 'flux');
          }
        }
      })
      .catch(() => {});
  }, []);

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
      const { w, h } = SIZE_PRESETS[size];
      const res = await fetch('/api/vpet/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify({
          prompt,
          model,
          width: w,
          height: h,
          seed,
          enhance,
          negative_prompt: negative,
          quality,
        }),
      });
      const data = await res.json();
      if (data.success) setResult(data.data.imageData);
      else setErr(data.message || '生成失败');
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
        <h1 className="text-lg font-medium">AI 绘画</h1>
        <div>
          <label className="text-xs text-gray-500">提示词（支持中文，自动翻译）</label>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="w-full rounded border border-gray-300 px-2 py-1 text-sm outline-none focus:border-blue-500" placeholder="一只在月球上的猫" />
        </div>
        <div>
          <label className="text-xs text-gray-500">模型</label>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1 text-sm">
            {models.length === 0 && <option value={model}>{model}</option>}
            {models.map((m, i) => {
              const id = m.name || m.id || m.model || String(m);
              return <option key={id + i} value={id}>{id}</option>;
            })}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">尺寸</label>
          <select value={size} onChange={(e) => setSize(parseInt(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1 text-sm">
            {SIZE_PRESETS.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">反向提示词</label>
          <input value={negative} onChange={(e) => setNegative(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1 text-sm" />
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <label className="flex items-center gap-1 text-gray-500">质量
            <select value={quality} onChange={(e) => setQuality(e.target.value)} className="rounded border border-gray-300 px-1 py-0.5">
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </label>
          <label className="flex items-center gap-1 text-gray-500">Seed
            <input type="number" value={seed} onChange={(e) => setSeed(parseInt(e.target.value) || -1)} className="w-20 rounded border border-gray-300 px-1 py-0.5" />
          </label>
          <label className="flex items-center gap-1 text-gray-500">
            <input type="checkbox" checked={enhance} onChange={(e) => setEnhance(e.target.checked)} /> 增强
          </label>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button onClick={generate} disabled={loading} className="w-full rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">
          {loading ? '生成中（可能需 10-30 秒）…' : '生成图像'}
        </button>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-sm font-medium text-gray-600">预览</h2>
        <div className="mt-2 flex min-h-[300px] items-center justify-center rounded border border-dashed border-gray-300 bg-gray-50">
          {loading ? (
            <span className="text-sm text-gray-400">生成中…</span>
          ) : result ? (
            <img src={result} alt="生成结果" className="max-h-[60vh] rounded" />
          ) : (
            <span className="text-sm text-gray-400">暂无图像</span>
          )}
        </div>
        {result && (
          <a href={result} download={`vpet-image-${Date.now()}.png`} className="mt-2 inline-block rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50">
            下载
          </a>
        )}
      </section>
    </div>
  );
}
