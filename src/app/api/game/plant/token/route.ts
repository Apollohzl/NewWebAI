// YOYO 小灶 App Key 授权码换牌代理（OAuth 授权码 + PKCE）
// 前端不接触 client_secret（本流程无需 secret），服务端固定 redirect_uri/client_id 防篡改
import { PLANT_CONFIG } from '@/app/game/plant/config';

export const dynamic = 'force-dynamic';

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': PLANT_CONFIG.authOrigin,
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' }
  });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const codeVerifier = typeof body.code_verifier === 'string' ? body.code_verifier.trim() : '';

    if (!code || !/^[A-Za-z0-9\-._~]{43,128}$/.test(codeVerifier)) {
      return json({ error: 'INVALID_REQUEST', message: '缺少授权码或 PKCE 校验值不合法' }, 400);
    }

    const upstream = await fetch(`${PLANT_CONFIG.authOrigin}/api/v1/yoyoz/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        client_id: PLANT_CONFIG.clientId,
        redirect_uri: PLANT_CONFIG.redirectUri,
        code_verifier: codeVerifier
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000)
    });

    const text = await upstream.text();
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(text);
    } catch {
      return json({ error: 'UPSTREAM_ERROR', message: '授权服务返回格式异常' }, 502);
    }

    // 仅在成功时返回 access_token，失败规整嵌套错误体并透传业务错误码（INVALID_GRANT 等）
    if (!upstream.ok) {
      const nested = data.error && typeof data.error === 'object' ? (data.error as Record<string, unknown>) : null;
      return json({
        error: String(nested?.code || data.error || 'INVALID_GRANT'),
        message: String(nested?.message || data.message || '授权码换取密钥失败')
      }, upstream.status);
    }
    if (!data || typeof data.access_token !== 'string') {
      return json({ error: 'INVALID_GRANT', message: '授权服务未返回调用密钥' }, 400);
    }

    return json({
      access_token: data.access_token,
      token_type: data.token_type || 'bearer',
      expires_at: data.expires_at ?? null,
      scope: data.scope || PLANT_CONFIG.scope
    });
  } catch (e: unknown) {
    console.error('[plant/token] error:', e instanceof Error ? e.message : e);
    return json({ error: 'UPSTREAM_UNAVAILABLE', message: '授权服务暂不可用，请稍后重试' }, 502);
  }
}
