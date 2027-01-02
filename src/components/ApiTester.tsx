'use client';

import Link from 'next/link';
import { useState } from 'react';

type Mode = 'generations' | 'edits';
type Field = {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea';
  options?: string[];
  required?: boolean;
  wide?: boolean;
  placeholder?: string;
  desc?: string;
  group?: string;
};

const QUALITY = ['standard', 'hd', 'low', 'medium', 'high', 'auto'];
const FORMATS = ['png', 'webp', 'gif'];
const BACKGROUNDS = ['auto', 'opaque', 'transparent'];
const RESOLUTIONS = ['1k', '2k', '360p', '480p', '720p', '768p', '1080p', '4k'];
const TASKS = ['auto', 'reference', 'edit', 'extend'];

const BODY_FIELDS: Record<Mode, Field[]> = {
  generations: [
    { group: '核心参数', name: 'prompt', type: 'textarea', required: true, label: 'prompt', desc: '画面描述，必填，1–32000 字符' },
    { group: '核心参数', name: 'model', type: 'text', label: 'model', placeholder: 'black-forest-labs/flux.1-schnell', desc: '生成模型 ID；带参考图时需选 input_modalities 含 image 的模型' },
    { group: '核心参数', name: 'image', type: 'text', wide: true, label: 'image', placeholder: 'https://<本站域名>/<hash>  或  多个 URL 用 | / , 分隔', desc: '参考图 URL(s)；可一键填入顶部上传得到的链接' },
    { group: '输出控制', name: 'n', type: 'number', label: 'n', placeholder: '1', desc: '生成数量，目前最大 1' },
    { group: '输出控制', name: 'size', type: 'text', label: 'size', placeholder: '1024x1024 或 auto', desc: '输出尺寸 WIDTHxHEIGHT 或 auto' },
    { group: '输出控制', name: 'aspect_ratio', type: 'select', options: ['16:9', '9:16', '1:1', '4:3', '3:4', '3:2', '2:3'], label: 'aspect_ratio', desc: '省略 size 时的宽高比' },
    { group: '输出控制', name: 'quality', type: 'select', options: QUALITY, label: 'quality', placeholder: 'medium', desc: '图像质量档位' },
    { group: '输出控制', name: 'output_format', type: 'select', options: FORMATS, label: 'output_format', desc: '输出格式；GIF 需配合 frame_count / frame_duration_ms' },
    { group: '输出控制', name: 'background', type: 'select', options: BACKGROUNDS, label: 'background', desc: '透明或实色背景' },
    { group: '输出控制', name: 'resolution', type: 'select', options: RESOLUTIONS, label: 'resolution', desc: '按分辨率计费模型的档位' },
    { group: '输出控制', name: 'response_format', type: 'select', options: ['url', 'b64_json'], label: 'response_format', placeholder: 'b64_json', desc: '默认 b64_json；选 url 返回本站域名图片链接' },
    { group: '进阶参数', name: 'frame_count', type: 'number', label: 'frame_count', desc: 'GIF 帧数，2–16' },
    { group: '进阶参数', name: 'frame_duration_ms', type: 'number', label: 'frame_duration_ms', desc: 'GIF 每帧毫秒数，20–2000' },
    { group: '进阶参数', name: 'seed', type: 'number', label: 'seed', desc: '可复现种子；-1 表示固定值而非随机' },
    { group: '进阶参数', name: 'safe', type: 'text', label: 'safe', placeholder: 'true / nsfw / privacy,secrets', desc: '安全检测开关，启用可能产生额外费用' },
    { group: '进阶参数', name: 'user', type: 'text', label: 'user', desc: '终端用户标识，用于滥用追踪' },
    { group: '进阶参数', name: 'task_type', type: 'select', options: TASKS, label: 'task_type', desc: '参考媒体使用方式' },
    { group: '参考媒体扩展', name: 'reference_images', type: 'text', wide: true, label: 'reference_images', desc: '参考图片 URL，多值用 | 分隔' },
    { group: '参考媒体扩展', name: 'reference_videos', type: 'text', wide: true, label: 'reference_videos', desc: '参考视频 URL' },
    { group: '参考媒体扩展', name: 'reference_audios', type: 'text', wide: true, label: 'reference_audios', desc: '参考音频 URL' },
  ],
  edits: [
    { group: '核心参数', name: 'prompt', type: 'textarea', required: true, label: 'prompt', desc: '对期望编辑结果的文字描述，必填' },
    { group: '核心参数', name: 'image', type: 'text', wide: true, required: true, label: 'image', placeholder: 'https://<本站域名>/<hash>  或  [{"image_url":"https://..."}]', desc: '源图 URL 字符串或 OpenAI 格式数组；multipart 模式可直传本地图片' },
    { group: '核心参数', name: 'model', type: 'text', label: 'model', placeholder: 'openai/gpt-image-1-mini', desc: '编辑模型，需在 input_modalities 中列出 image' },
    { group: '输出控制', name: 'n', type: 'number', label: 'n', placeholder: '1', desc: '生成数量，目前最大 1' },
    { group: '输出控制', name: 'size', type: 'text', label: 'size', placeholder: '1024x1024 或 auto', desc: '输出尺寸 WIDTHxHEIGHT 或 auto' },
    { group: '输出控制', name: 'quality', type: 'select', options: QUALITY, label: 'quality', placeholder: 'medium', desc: '图像质量档位' },
    { group: '输出控制', name: 'output_format', type: 'select', options: FORMATS, label: 'output_format', desc: '输出格式' },
    { group: '输出控制', name: 'background', type: 'select', options: BACKGROUNDS, label: 'background', desc: '背景模式' },
    { group: '输出控制', name: 'resolution', type: 'select', options: RESOLUTIONS, label: 'resolution', desc: '输出分辨率档位' },
    { group: '输出控制', name: 'response_format', type: 'select', options: ['url', 'b64_json'], label: 'response_format', placeholder: 'b64_json', desc: '默认 b64_json；选 url 返回本站域名图片链接' },
    { group: '进阶参数', name: 'frame_count', type: 'number', label: 'frame_count', desc: 'GIF 帧数，2–16' },
    { group: '进阶参数', name: 'frame_duration_ms', type: 'number', label: 'frame_duration_ms', desc: 'GIF 每帧毫秒数，20–2000' },
    { group: '进阶参数', name: 'seed', type: 'number', label: 'seed', desc: '可复现种子，范围 -1 至 2147483647' },
    { group: '进阶参数', name: 'safe', type: 'text', label: 'safe', placeholder: 'true / nsfw / privacy,secrets', desc: '安全检测开关，启用可能产生额外费用' },
  ],
};

const QUERY_FIELDS: Field[] = [
  { name: 'model', type: 'text', label: 'model' },
  { name: 'width', type: 'number', label: 'width' },
  { name: 'height', type: 'number', label: 'height' },
  { name: 'seed', type: 'number', label: 'seed' },
  { name: 'safe', type: 'text', label: 'safe' },
  { name: 'quality', type: 'select', options: QUALITY, label: 'quality' },
  { name: 'image', type: 'text', wide: true, label: 'image' },
  { name: 'reference_images', type: 'text', wide: true, label: 'reference_images' },
  { name: 'reference_videos', type: 'text', wide: true, label: 'reference_videos' },
  { name: 'reference_audios', type: 'text', wide: true, label: 'reference_audios' },
  { name: 'transparent', type: 'text', label: 'transparent', placeholder: 'true / false' },
  { name: 'output_format', type: 'select', options: FORMATS, label: 'output_format' },
  { name: 'frame_count', type: 'number', label: 'frame_count' },
  { name: 'frame_duration_ms', type: 'number', label: 'frame_duration_ms' },
  { name: 'background', type: 'select', options: BACKGROUNDS, label: 'background' },
  { name: 'resolution', type: 'select', options: RESOLUTIONS, label: 'resolution' },
  { name: 'duration', type: 'number', label: 'duration' },
  { name: 'aspectRatio', type: 'text', label: 'aspectRatio' },
  { name: 'task_type', type: 'select', options: TASKS, label: 'task_type' },
  { name: 'audio', type: 'text', label: 'audio', placeholder: 'true / false' },
];

const ENDPOINTS: Record<Mode, string> = {
  generations: '/api/v1/images/generations',
  edits: '/api/v1/images/edits',
};

type Result = { status: number; ms: number; ct: string; text: string; imageUrl?: string };

export default function ApiTester({ mode }: { mode: Mode }) {
  const [bodyVals, setBodyVals] = useState<Record<string, string>>({});
  const [queryVals, setQueryVals] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [multipart, setMultipart] = useState(false);
  const [uploadUrl, setUploadUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };
  const setVal = (scope: 'body' | 'query', name: string, value: string) =>
    (scope === 'body' ? setBodyVals : setQueryVals)((prev) => ({ ...prev, [name]: value }));
  const collect = (vals: Record<string, string>, defs: Field[]) => {
    const out: Record<string, string | number> = {};
    for (const f of defs) {
      const v = (vals[f.name] || '').trim();
      if (!v) continue;
      out[f.name] = f.type === 'number' ? Number(v) : v;
    }
    return out;
  };

  const renderField = (scope: 'body' | 'query', f: Field) => {
    const val = (scope === 'body' ? bodyVals : queryVals)[f.name] || '';
    const id = `${scope}-${f.name}`;
    return (
      <div key={id} className={`field ${f.wide ? 'wide' : ''}`}>
        <label htmlFor={id}>
          {f.label}{f.required ? <span className="req">*</span> : null}
        </label>
        {f.type === 'select' ? (
          <select id={id} value={val} onChange={(e) => setVal(scope, f.name, e.target.value)}>
            <option value="">— 不传 —</option>
            {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : f.type === 'textarea' ? (
          <textarea id={id} value={val} placeholder={f.placeholder || ''} onChange={(e) => setVal(scope, f.name, e.target.value)} />
        ) : (
          <input id={id} type={f.type === 'number' ? 'number' : 'text'} value={val}
            placeholder={f.placeholder || ''} onChange={(e) => setVal(scope, f.name, e.target.value)} />
        )}
        {f.desc ? <div className="desc">{f.desc}</div> : null}
      </div>
    );
  };

  const groups: { title: string; fields: Field[] }[] = [];
  for (const f of BODY_FIELDS[mode]) {
    let g = groups.find((x) => x.title === f.group);
    if (!g) { g = { title: f.group || '', fields: [] }; groups.push(g); }
    g.fields.push(f);
  }

  const showResult = async (r: Response, ms: number): Promise<string> => {
    const ct = r.headers.get('content-type') || '';
    const blob = await r.blob();
    const text = await blob.text();
    let imageUrl = ct.startsWith('image/') ? URL.createObjectURL(blob) : undefined;
    if (!imageUrl) {
      try {
        const u = JSON.parse(text)?.data?.[0]?.url;
        if (u && (u.startsWith('/') || u.startsWith(location.origin + '/'))) imageUrl = u;
      } catch (_) {}
    }
    setResult({ status: r.status, ms, ct, text, imageUrl });
    return text;
  };

  const upload = async () => {
    if (!file) return flash('请先选择图片');
    setBusy(true);
    const t0 = performance.now();
    try {
      const fd = new FormData();
      fd.append('file', file);
      const headers: Record<string, string> = {};
      if (apiKey.trim()) headers['Authorization'] = 'Bearer ' + apiKey.trim();
      const r = await fetch('/api/v1/upload', { method: 'POST', headers, body: fd });
      const text = await showResult(r, Math.round(performance.now() - t0));
      if (!r.ok) return flash('上传失败，请看下方结果');
      setUploadUrl(JSON.parse(text).url || '');
      flash('上传成功');
    } catch (e) {
      flash('上传异常：' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    const payload = collect(bodyVals, BODY_FIELDS[mode]);
    const query = collect(queryVals, QUERY_FIELDS);
    if (BODY_FIELDS[mode].some((f) => f.required && !payload[f.name]) && !(multipart && localFile)) {
      return flash('请填写必填参数：' + BODY_FIELDS[mode].filter((f) => f.required).map((f) => f.name).join(', '));
    }
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) qs.append(k, String(v));
    const url = ENDPOINTS[mode] + (qs.toString() ? '?' + qs.toString() : '');
    const headers: Record<string, string> = {};
    if (apiKey.trim()) headers['Authorization'] = 'Bearer ' + apiKey.trim();
    let body: BodyInit;
    if (multipart && mode === 'edits') {
      const fd = new FormData();
      for (const [k, v] of Object.entries(payload)) {
        if (k === 'image' && localFile) continue;
        fd.append(k, String(v));
      }
      if (localFile) fd.append('image', localFile);
      body = fd;
    } else {
      headers['Content-Type'] = 'application/json';
      let obj: Record<string, unknown> = { ...payload };
      if (typeof obj.image === 'string' && obj.image.trim().startsWith('[')) {
        try { obj.image = JSON.parse(obj.image); } catch (_) {}
      }
      body = JSON.stringify(obj);
    }
    setBusy(true);
    const t0 = performance.now();
    try {
      const r = await fetch(url, { method: 'POST', headers, body });
      await showResult(r, Math.round(performance.now() - t0));
    } catch (e) {
      setResult({ status: 0, ms: Math.round(performance.now() - t0), ct: '', text: '请求异常：' + (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  let pretty = result?.text || '点击「发送请求」查看结果 JSON。';
  try { pretty = JSON.stringify(JSON.parse(pretty), null, 2); } catch (_) {}

  return (
    <main className="min-h-screen bg-[#f6f3ec] text-[#17171a] py-6 px-4"
      style={{ fontFamily: 'ui-sans-serif,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif' }}>
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between gap-3 flex-wrap mb-1">
          <h1 className="text-2xl font-extrabold tracking-wide">
            {mode === 'generations' ? '生图接口测试 · generations' : '编辑图片接口测试 · edits'}
          </h1>
          <span className="text-xs font-bold border-2 border-[#17171a] bg-[#fffdf7] px-2 py-0.5">POST {ENDPOINTS[mode]}</span>
        </header>
        <p className="text-[13px] text-[#6b6b70] mb-4">参数按上游 OpenAPI 规范整理 · 空值不发送 · 鉴权使用下方填入的 API Key · 自动转换图片链接</p>
        <nav className="flex gap-2.5 flex-wrap mb-4">
          <Link href="/" className="btn-nav">← 返回首页</Link>
          <Link href="/test/generations" className="btn-nav">文生图 generations</Link>
          <Link href="/test/edits" className="btn-nav">编辑图片 edits</Link>
          <Link href="/doc" className="btn-nav">接口文档</Link>
        </nav>
        <div className="flex items-center gap-2 flex-wrap mb-4 border-2 border-[#17171a] bg-[#fffdf7] p-2.5 shadow-[3px_3px_0_#17171a]">
          <label htmlFor="api-key" className="text-[12px] font-bold whitespace-nowrap">API Key</label>
          <input id="api-key" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk_…（随请求以 Authorization: Bearer 透传）" autoComplete="off" spellCheck={false}
            className="flex-1 min-w-[220px] border-2 border-[#17171a] bg-white px-2.5 py-1.5 text-[13px] font-mono outline-none" />
        </div>

        <section className="panel">
          <h2 className="panel-title">图转链接 · POST /api/v1/upload</h2>
          <div className="flex gap-2 items-center flex-wrap">
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="flex-1 min-w-[200px] border-2 border-[#17171a] bg-white px-2 py-2 text-[13px]" />
            <button type="button" onClick={upload} disabled={busy}>上传转链接</button>
            <button type="button" className="small" onClick={() => {
              if (!uploadUrl) return flash('请先上传图片');
              setBodyVals((p) => ({ ...p, image: p.image ? p.image.trim() + '|' + uploadUrl : uploadUrl }));
              flash('已填入 image 参数');
            }}>填入 image</button>
          </div>
          {uploadUrl ? (
            <div className="mt-3 pt-3 border-t-2 border-dashed border-[#c9c4b8] flex gap-3 flex-wrap items-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={uploadUrl} alt="上传预览" className="w-28 h-28 object-contain border-2 border-[#17171a] bg-white" />
              <div className="flex-1 min-w-[220px]">
                <a href={uploadUrl} target="_blank" rel="noreferrer" className="text-[12px] text-[#2b5cff] break-all font-mono">{uploadUrl}</a>
                <div className="mt-2">
                  <button type="button" className="small" onClick={() => navigator.clipboard?.writeText(uploadUrl).then(() => flash('已复制'))}>复制链接</button>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="panel">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
            <h2 className="panel-title !mb-0">请求参数 · 可视化编辑</h2>
            <div className="flex gap-2">
              <button type="button" className="small" onClick={() => { setBodyVals({}); setQueryVals({}); setLocalFile(null); setResult(null); }}>清空参数</button>
              <button type="button" className="primary" onClick={send} disabled={busy}>{busy ? '请求中…' : '发送请求'}</button>
            </div>
          </div>
          {mode === 'edits' ? (
            <div className="flex gap-3 items-center flex-wrap mb-3 text-[13px]">
              <label><input type="checkbox" checked={multipart} onChange={(e) => setMultipart(e.target.checked)} /> multipart/form-data（直传本地图片）</label>
              <input type="file" accept="image/*" onChange={(e) => setLocalFile(e.target.files?.[0] || null)}
                className="border-2 border-[#17171a] bg-white px-2 py-1 text-[12px]" />
            </div>
          ) : null}
          {groups.map((g) => (
            <div key={g.title} className="group-box">
              <h3 className="group-title">{g.title}<span>{g.fields.length} 个字段</span></h3>
              <div className="fields-grid">{g.fields.map((f) => renderField('body', f))}</div>
            </div>
          ))}
          <details className="query-box">
            <summary>Query 参数（可选，全量透传，共 {QUERY_FIELDS.length} 项）</summary>
            <div className="fields-grid mt-2.5">{QUERY_FIELDS.map((f) => renderField('query', f))}</div>
          </details>
        </section>

        <section className="panel">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
            <h2 className="panel-title !mb-0">请求结果 JSON</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[12px] font-mono text-[#6b6b70]">
                {result ? <>状态 <b className={result.status >= 200 && result.status < 300 ? 'text-[#0a8f4d]' : 'text-[#c62828]'}>{result.status}</b> · {result.ms} ms · {result.ct || '-'}</> : ''}
              </span>
              <button type="button" className="small" onClick={() => navigator.clipboard?.writeText(pretty).then(() => flash('已复制'))}>复制结果</button>
            </div>
          </div>
          <pre className="border-2 border-[#17171a] bg-white p-3 text-[12px] leading-relaxed whitespace-pre-wrap break-all max-h-[68vh] overflow-auto min-h-[120px]">{pretty}</pre>
          {result?.imageUrl ? (
            <div className="mt-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.imageUrl} alt="生成结果" className="max-w-full max-h-[420px] border-2 border-[#17171a] bg-white" />
            </div>
          ) : null}
        </section>
        <p className="text-center text-[12px] text-[#8a8a90] mt-3">GET /{`{hash}`} 仅返回图片内容本体</p>
      </div>
      {toast ? <div className="fixed right-4 bottom-4 bg-[#17171a] text-[#fffdf7] border-2 border-[#17171a] px-4 py-2 text-[13px] shadow-[3px_3px_0_#6b6b70] z-50">{toast}</div> : null}
      <style jsx>{`
        .btn-nav,.small,button{font:600 14px/1 inherit;padding:11px 14px;border:2px solid #17171a;background:#fffdf7;
          box-shadow:3px 3px 0 #17171a;cursor:pointer;text-decoration:none;color:#17171a;display:inline-block}
        button:hover,.btn-nav:hover{background:#fff}
        button:disabled{opacity:.55;cursor:not-allowed}
        button.primary{background:#17171a;color:#fffdf7}
        button.small{font-size:12px;padding:6px 10px;box-shadow:2px 2px 0 #17171a}
        .panel{border:2px solid #17171a;background:#fffdf7;box-shadow:4px 4px 0 #17171a;padding:14px;margin-bottom:16px}
        .panel-title{font-size:13px;letter-spacing:1px;color:#44444c;margin-bottom:12px}
        .group-box,.query-box{border:2px solid #17171a;background:#fff;box-shadow:3px 3px 0 #17171a;padding:12px;margin-bottom:12px}
        .query-box{border-style:dashed;box-shadow:none}
        .query-box summary{cursor:pointer;font-weight:700;font-size:13px}
        .group-title{font-size:13px;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid #17171a;display:flex;justify-content:space-between}
        .group-title span{font-weight:400;color:#6b6b70;font-size:11px}
        .fields-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
        .field{display:flex;flex-direction:column;gap:4px;min-width:0}
        .field.wide{grid-column:1/-1}
        .field label{font:700 12px/1.4 ui-monospace,Menlo,Consolas,monospace;display:flex;gap:6px}
        .field label .req,.req{color:#c62828}
        .field input,.field select,.field textarea{width:100%;padding:8px 9px;border:2px solid #17171a;background:#fff;
          font:13px/1.45 ui-monospace,Menlo,Consolas,monospace;color:#17171a}
        .field textarea{min-height:60px;resize:vertical}
        .field .desc{font-size:11px;color:#6b6b70;line-height:1.4}
      `}</style>
    </main>
  );
}
