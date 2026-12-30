// YOYO 小灶 App Key 授权（OAuth 授权码 + PKCE / S256）
// 授权码与 verifier 只在发起授权的标签页 sessionStorage 中短暂保存；
// 换得的 yoyo-sk- 密钥只存 sessionStorage，不落 localStorage / URL / 日志。
import { PLANT_CONFIG } from '../config';

const K_VERIFIER = 'plant_pkce_verifier';
const K_STATE = 'plant_pkce_state';
const K_TOKEN = 'plant_yoyo_token';
const K_RETURN = 'yoyo_auth_return';

function base64Url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return base64Url(arr);
}

async function sha256Base64Url(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return base64Url(new Uint8Array(hash));
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  expires_at: string | null;
  scope: string;
}

export function getToken(): string {
  try {
    return sessionStorage.getItem(K_TOKEN) || '';
  } catch {
    return '';
  }
}

export function hasAuth(): boolean {
  return getToken().startsWith('yoyo-sk-');
}

export function clearAuth() {
  try {
    sessionStorage.removeItem(K_TOKEN);
    sessionStorage.removeItem(K_VERIFIER);
    sessionStorage.removeItem(K_STATE);
  } catch {}
}

export function setAuthReturn(path: string) {
  try {
    sessionStorage.setItem(K_RETURN, path);
  } catch {}
}

export function getAuthReturn(): string {
  try {
    const p = sessionStorage.getItem(K_RETURN) || '';
    return p === '/game/plant' || p === '/game/garden' ? p : '/game/garden';
  } catch {
    return '/game/garden';
  }
}

export async function startAuth(returnPath?: string): Promise<void> {
  const verifier = randomString(48); // ≥32 字节，base64url
  const challenge = await sha256Base64Url(verifier);
  const state = randomString(24);
  try {
    sessionStorage.setItem(K_VERIFIER, verifier);
    sessionStorage.setItem(K_STATE, state);
    sessionStorage.setItem(K_RETURN, returnPath || PLANT_CONFIG.homePath);
  } catch {}
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: PLANT_CONFIG.clientId,
    redirect_uri: PLANT_CONFIG.redirectUri,
    scope: PLANT_CONFIG.scope,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256'
  });
  window.location.assign(`${PLANT_CONFIG.authOrigin}/api/v1/yoyoz/authorize?${params.toString()}`);
}

// 回调页调用：校验 state 并用一次性授权码换取调用密钥
export async function finishAuth(code: string, state: string): Promise<AuthToken> {
  let verifier = '';
  let expected = '';
  try {
    verifier = sessionStorage.getItem(K_VERIFIER) || '';
    expected = sessionStorage.getItem(K_STATE) || '';
  } catch {}
  if (!code || !state || !expected || state !== expected) {
    throw new Error('授权状态校验失败，请重新发起授权');
  }
  if (!verifier) throw new Error('缺少 PKCE 校验值，请重新发起授权');

  const res = await fetch('/api/game/plant/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, code_verifier: verifier })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.message || data.error || '授权码换取密钥失败');
  }
  try {
    sessionStorage.setItem(K_TOKEN, data.access_token);
    sessionStorage.removeItem(K_VERIFIER);
    sessionStorage.removeItem(K_STATE);
  } catch {}
  return data as AuthToken;
}
