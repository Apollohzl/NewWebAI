import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';
// vpet 服务端工具：从请求中提取用户提供的 AI 服务 API Key
// 用户自带 Key，后端直接用该 Key 调官方 API，不使用任何开发者密钥/数据库

export const AI_UPSTREAM_BASE = AI_GATEWAY_BASE;

/**
 * 从请求中获取用户提供的 API Key
 * 优先级：x-api-key 头 > Authorization: Bearer 头 > ?key= 查询参数
 */
export function getUserKey(request: Request): string | null {
  const fromHeader = request.headers.get('x-api-key');
  if (fromHeader && fromHeader.trim()) return fromHeader.trim();

  const auth = request.headers.get('authorization') || request.headers.get('Authorization');
  if (auth) {
    const m = auth.match(/^Bearer\s+(.+)$/i);
    if (m && m[1].trim()) return m[1].trim();
  }

  try {
    const url = new URL(request.url);
    const q = url.searchParams.get('key') || url.searchParams.get('API_Key');
    if (q && q.trim()) return q.trim();
  } catch {
    // 非 URL 请求，忽略
  }

  return null;
}

/** 统一的"缺少 Key"错误响应 */
export function missingKeyResponse(): Response {
  return Response.json(
    {
      success: false,
      error: 'missing_api_key',
      message: '缺少 API Key，请先在授权页保存你的 AI 服务 API Key（sk_ 开头）',
    },
    { status: 401 }
  );
}

/**
 * 提取 Key，若无则返回 null 响应；有则返回 Key 字符串。
 * 用法： const key = requireKey(request); if (key instanceof Response) return key;
 */
export function requireKey(request: Request): string | null {
  return getUserKey(request);
}
