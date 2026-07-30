// vpet BYOP (Bring Your Own Pollen) OAuth —— Fragment Flow
// 用户经 Pollinations 授权拿到限权 sk_，自动存浏览器，无需手动粘贴密钥
// 官方文档：https://github.com/pollinations/pollinations/blob/main/BRING_YOUR_OWN_POLLEN.md

'use client';

// publishable App Key，作为 OAuth client_id。可安全暴露在前端。
export const POLLINATIONS_APP_KEY = 'pk_DLTGCv4DSAzFHLZ7';

// 授权端点
const AUTHORIZE_ENDPOINT = 'https://enter.pollinations.ai/authorize';

// sessionStorage key 暂存 state 防 CSRF
const STATE_STORAGE = 'vpet_oauth_state';

export interface AuthorizeOptions {
  scope?: string; // 默认 usage（查余额 + 调用）。可选 keys / profile
  state?: string; // CSRF 随机值
  models?: string; // 限制可调用模型，如 "flux,openai"
  budget?: number; // Pollen 花费上限，默认 5
  expiry?: number; // 令牌有效天数，默认 7
}

/** 生成随机 state（16 字节十六进制） */
export function randomState(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * 构造授权链接（fragment flow，无需 PKCE / 无需后端换码）
 * 用户点授权 → GitHub 登录 → 回跳 redirectUri#api_key=sk_...
 */
export function buildAuthorizeUrl(redirectUri: string, opts: AuthorizeOptions = {}): string {
  const params = new URLSearchParams({
    redirect_uri: redirectUri,
    client_id: POLLINATIONS_APP_KEY,
    scope: opts.scope ?? 'usage',
  });
  if (opts.state) params.set('state', opts.state);
  if (opts.models) params.set('models', opts.models);
  if (typeof opts.budget === 'number') params.set('budget', String(opts.budget));
  if (typeof opts.expiry === 'number') params.set('expiry', String(opts.expiry));
  return `${AUTHORIZE_ENDPOINT}?${params.toString()}`;
}

export interface FragmentResult {
  apiKey?: string;
  state?: string;
  error?: string;
}

/** 从 location.hash 解析授权回跳结果 */
export function parseFragment(hash: string): FragmentResult {
  // 形如 #api_key=sk_...&state=... 或 #error=access_denied&state=...
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(h);
  return {
    apiKey: params.get('api_key') || undefined,
    state: params.get('state') || undefined,
    error: params.get('error') || undefined,
  };
}

/**
 * 发起授权：生成 state 存 sessionStorage，重定向到 Pollinations 授权页
 * redirectUri 默认为当前 origin + /vpet，必须与 App Key 上登记的 Redirect URI 完全一致
 */
export function startAuthorize(redirectUri?: string, opts: AuthorizeOptions = {}) {
  const state = randomState();
  sessionStorage.setItem(STATE_STORAGE, state);
  const uri = redirectUri ?? `${window.location.origin}/vpet`;
  window.location.href = buildAuthorizeUrl(uri, { ...opts, state });
}

/** 校验回跳的 state 与 sessionStorage 中是否一致（防 CSRF） */
export function verifyState(state?: string): boolean {
  const saved = sessionStorage.getItem(STATE_STORAGE);
  sessionStorage.removeItem(STATE_STORAGE);
  if (!saved && !state) return true; // 都未启用 state，放行
  if (!saved || !state) return false;
  return saved === state;
}

// ============================================================
// 桌面端桥接（Desktop Bridge）
// 桌面端用「授权码 + PKCE」流程，redirect_uri 仍指向网站 /vpet。
// Pollinations 回跳时带 ?code=...&state=...（查询串，非 fragment），
// 网站回调页检测到 code 后，构造深链 newwebai://auth?code=...&state=...
// 转发回桌面端；桌面端用本地持有的 PKCE code_verifier 去
// https://enter.pollinations.ai/api/oauth/token 换取 sk_ 令牌。
// 长效 sk_ 永不经过 URL / 深链，安全性最高。
// ============================================================

/** 桌面端自定义 URI Scheme（桌面应用必须注册此协议） */
export const DESKTOP_REDIRECT_SCHEME = 'newwebai';

/**
 * 构造转发给桌面端的深链
 * 形如 newwebai://auth?code=<code>&state=<state>
 */
export function buildDesktopDeepLink(params: {
  code?: string;
  state?: string;
  error?: string;
}): string {
  const u = new URL(`${DESKTOP_REDIRECT_SCHEME}://auth`);
  if (params.code) u.searchParams.set('code', params.code);
  if (params.state) u.searchParams.set('state', params.state);
  if (params.error) u.searchParams.set('error', params.error);
  return u.toString();
}
