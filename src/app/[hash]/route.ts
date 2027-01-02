import { NextRequest } from 'next/server';
import { AI_MEDIA_BASE } from '@/lib/ai-gateway';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HASH_RE = /^[A-Za-z0-9._-]{1,128}$/;

/** GET /{hash} —— 按 hash 拼接上游媒体地址，仅回传图片内容本体，不暴露任何来源信息 */
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ hash: string }> }
) {
  const { hash } = await ctx.params;
  let decoded = hash;
  try {
    decoded = decodeURIComponent(hash);
  } catch {
    return Response.json({ error: 'Not found' }, { status: 404 });
  }
  if (!HASH_RE.test(decoded) || decoded.includes('..')) {
    return Response.json({ error: 'Not found' }, { status: 404 });
  }

  const reqHeaders = new Headers({ Accept: '*/*' });
  const range = request.headers.get('range');
  if (range) reqHeaders.set('Range', range);

  let upstream: Response;
  try {
    upstream = await fetch(`${AI_MEDIA_BASE}/${decoded}`, {
      method: request.method,
      headers: reqHeaders,
      cache: 'no-store',
      redirect: 'manual',
    });
  } catch {
    return Response.json({ error: 'Media fetch failed' }, { status: 502 });
  }

  const ct = (upstream.headers.get('content-type') || 'application/octet-stream').replace(/;\s*$/, '');
  const out = new Headers({
    'Content-Type': ct,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=86400',
    'Access-Control-Allow-Origin': '*',
  });
  if (upstream.status === 206) {
    for (const key of ['content-range', 'accept-ranges']) {
      const val = upstream.headers.get(key);
      if (val) out.set(key, val);
    }
  }
  return new Response(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: out,
  });
}
