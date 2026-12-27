// 通过本站同源代理调用 YOYO 小灶 OpenAI 兼容接口
import { getToken } from './oauth';
import { PLANT_CONFIG } from '../config';

export class AiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function call(body: Record<string, unknown>, timeoutMs = 60000): Promise<Record<string, unknown>> {
  const token = getToken();
  if (!token) throw new AiError('UNAUTHORIZED', '尚未连接 YOYO 小灶，请先完成账号授权', 401);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('/api/game/plant/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: ctrl.signal
    });
    const data: Record<string, unknown> = await res.json().catch(() => ({}));
    if (!res.ok) {
      const friendly: Record<string, string> = {
        UNAUTHORIZED: '授权密钥失效，请重新连接 YOYO 小灶',
        CREDITS_EXHAUSTED: 'YOYO 小灶额度不足，请先充值或换用轻量模型',
        PLAN_EXHAUSTED: '套餐额度已用尽',
        RATE_LIMITED: '请求过于频繁，请稍后再试',
        UPSTREAM_TIMEOUT: 'AI 生成超时，请重试',
        UPSTREAM_UNAVAILABLE: 'AI 服务暂不可用，请稍后重试'
      };
      const code = String(data.error || 'API_ERROR');
      throw new AiError(code, friendly[code] || String(data.message || '请求失败'), res.status);
    }
    return data;
  } catch (e: unknown) {
    if (e instanceof AiError) throw e;
    if (e instanceof Error && e.name === 'AbortError') throw new AiError('UPSTREAM_TIMEOUT', '生成超时，请稍后重试', 504);
    throw new AiError('NETWORK_ERROR', '网络连接失败，请检查网络后重试', 0);
  } finally {
    clearTimeout(timer);
  }
}

export function chatText(
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  model: string = PLANT_CONFIG.defaultChatModel,
  temperature = 0.8
): Promise<string> {
  return call({ action: 'chat', model, messages, temperature }).then(d => {
    const choices = Array.isArray(d.choices) ? (d.choices[0] as Record<string, unknown> | undefined) : undefined;
    const msg = choices?.message as Record<string, unknown> | undefined;
    const text = msg?.content;
    if (typeof text !== 'string' || !text.trim()) throw new AiError('EMPTY_RESPONSE', '模型未返回内容', 502);
    return text.trim();
  });
}

export function generateImage(prompt: string, model: string = PLANT_CONFIG.defaultImageModel): Promise<string> {
  return call({ action: 'image', model, prompt }, 60000).then(d => {
    if (typeof d.image !== 'string') throw new AiError('EMPTY_IMAGE', '未获取到图像', 502);
    return d.image;
  });
}

export function fetchModels(): Promise<{ id: string; kind?: string }[]> {
  return call({ action: 'models' }, 20000).then(d =>
    (Array.isArray(d.data) ? d.data : []).map(m => {
      const o = m as Record<string, unknown>;
      return { id: String(o.id || ''), kind: typeof o.kind === 'string' ? o.kind : undefined };
    })
  );
}

export function parseJsonLoose(raw: string): Record<string, unknown> | null {
  let s = raw.trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first >= 0 && last > first) s = s.slice(first, last + 1);
  try {
    return JSON.parse(s) as Record<string, unknown>;
  } catch {
    return null;
  }
}
