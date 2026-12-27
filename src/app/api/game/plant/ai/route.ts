// YOYO 小灶 AI 同源代理：仅供「小灶花房」使用用户自授权密钥调用
// - 不存储、不记录任何 Bearer 密钥；密钥来自用户浏览器 sessionStorage，按次透传
// - 生图结果裁剪并压缩为小体积 data URL，避开 Vercel 4.5MB 响应上限
import { PLANT_CONFIG } from '@/app/game/plant/config';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type',
  'Cache-Control': 'no-store'
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' }
  });
}

type SharpChain = {
  rotate(): SharpChain;
  resize(opts: Record<string, unknown>): SharpChain;
  jpeg(opts: Record<string, unknown>): SharpChain;
  toBuffer(): Promise<Buffer>;
  metadata(): Promise<{ width?: number; height?: number }>;
};
type SharpFactory = (input: Buffer) => SharpChain;

async function shrinkImage(b64: string): Promise<{ dataUrl: string; width: number; height: number }> {
  const buf = Buffer.from(b64, 'base64');
  try {
    // Next.js 在 Vercel 上通常自带 sharp；压缩到 512px JPEG 以适配函数响应与浏览器存档
    const mod = (await import('sharp')) as unknown as { default?: SharpFactory } & Partial<SharpFactory>;
    const sharp: SharpFactory | undefined = typeof mod === 'function' ? mod : mod.default;
    if (!sharp) throw new Error('sharp unavailable');
    const out = await sharp(buf)
      .rotate()
      .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    const meta = await sharp(out).metadata();
    return {
      dataUrl: `data:image/jpeg;base64,${out.toString('base64')}`,
      width: meta.width || 512,
      height: meta.height || 512
    };
  } catch {
    // 无 sharp 时原样返回 PNG base64（已丢弃 encrypted_edit_state 等冗余字段）
    return { dataUrl: `data:image/png;base64,${b64}`, width: 0, height: 0 };
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(req: Request) {
  try {
    const auth = req.headers.get('authorization') || '';
    if (!/^Bearer\s+yoyo-sk-/i.test(auth)) {
      return json({ error: 'UNAUTHORIZED', message: '未检测到 YOYO 小灶授权密钥，请先完成账号授权' }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    const upstreamHeaders: Record<string, string> = {
      Authorization: auth,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };

    if (action === 'models') {
      const res = await fetch(`${PLANT_CONFIG.authOrigin}/v1/models`, {
        headers: upstreamHeaders, cache: 'no-store', signal: AbortSignal.timeout(20000)
      });
      const text = await res.text();
      return new Response(text, {
        status: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' }
      });
    }

    if (action === 'chat') {
      const model = String(body.model || PLANT_CONFIG.defaultChatModel);
      const messages = Array.isArray(body.messages) ? body.messages.slice(0, 20) : [];
      if (!messages.length) return json({ error: 'VALIDATION_ERROR', message: '消息不能为空' }, 400);
      const res = await fetch(`${PLANT_CONFIG.authOrigin}/v1/chat/completions`, {
        method: 'POST',
        headers: upstreamHeaders,
        body: JSON.stringify({
          model,
          messages,
          temperature: typeof body.temperature === 'number' ? body.temperature : 0.7,
          max_tokens: typeof body.max_tokens === 'number' ? Math.min(body.max_tokens, 1200) : 700,
          stream: false
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(55000)
      });
      const text = await res.text();
      return new Response(text, {
        status: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' }
      });
    }

    if (action === 'image') {
      const model = String(body.model || PLANT_CONFIG.defaultImageModel);
      const prompt = String(body.prompt || '').slice(0, 2000);
      if (!prompt) return json({ error: 'VALIDATION_ERROR', message: '缺少画面描述' }, 400);
      const res = await fetch(`${PLANT_CONFIG.authOrigin}/v1/images/generations`, {
        method: 'POST',
        headers: upstreamHeaders,
        body: JSON.stringify({ model, prompt, n: 1, response_format: 'b64_json' }),
        cache: 'no-store',
        signal: AbortSignal.timeout(55000)
      });
      const data: Record<string, unknown> = await res.json().catch(() => ({}));
      if (!res.ok) return json(data, res.status);
      const item = Array.isArray(data.data) ? (data.data[0] as Record<string, unknown> | undefined) : undefined;
      const b64 = String(item?.b64_json || item?.url || '');
      if (!b64) return json({ error: 'UPSTREAM_ERROR', message: '生图服务未返回图像数据' }, 502);
      const img = b64.startsWith('data:') || b64.startsWith('http')
        ? { dataUrl: b64, width: 0, height: 0 }
        : await shrinkImage(b64);
      return json({ created: data.created, model: data.model || model, image: img.dataUrl, width: img.width, height: img.height });
    }

    return json({ error: 'VALIDATION_ERROR', message: '未知操作类型' }, 400);
  } catch (e: unknown) {
    const err = e as { name?: string; message?: string };
    console.error('[plant/ai] error:', err?.name === 'TimeoutError' ? 'upstream timeout' : err?.message || e);
    return json(
      { error: err?.name === 'TimeoutError' ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE', message: 'AI 服务暂不可用或超时，请稍后重试' },
      502
    );
  }
}
