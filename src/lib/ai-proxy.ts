// 通用 AI 网关透传：客户端 headers / query / body 原样转发，
// 上游的状态码、响应头与响应体不做任何改写直接回传。
import { NextRequest } from 'next/server';
import { AI_GATEWAY_BASE, AI_MEDIA_BASE } from '@/lib/ai-gateway';
import { getSharedAiKey } from '@/lib/ai-keys';

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-length',
  'content-encoding',
  'upgrade',
  'te',
  'trailer',
  'proxy-connection',
  'proxy-authenticate',
  'proxy-authorization',
]);

export interface PassthroughOptions {
  /** 目标主机类型：能力网关或媒体存储网关 */
  target?: 'gateway' | 'media';
  /** 上游路径，例如 /v1/images/generations */
  upstreamPath: string;
  /** 是否由服务端统一注入数据库 free_key 的 Bearer 鉴权 */
  injectSharedKey?: boolean;
  /** 强制覆盖转发请求中的 response_format 参数 */
  forceResponseFormat?: string;
  /** 把响应中的上游媒体域名改写为本站点域名，并剥离可能暴露来源的响应头 */
  maskMediaOrigin?: boolean;
}

export async function passthroughAiRequest(
  request: NextRequest,
  options: PassthroughOptions
): Promise<Response> {
  const defaultBase =
    options.target === 'media'
      ? process.env.AI_MEDIA_BASE || AI_MEDIA_BASE
      : process.env.AI_GATEWAY_BASE || AI_GATEWAY_BASE;

  const upstreamUrl = new URL(options.upstreamPath, defaultBase);
  request.nextUrl.searchParams.forEach((value, key) => {
    if (options.forceResponseFormat && key === 'response_format') return;
    upstreamUrl.searchParams.append(key, value);
  });

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  // 统一由服务端注入数据库 free_key 的 Bearer 鉴权，客户端无需提供任何鉴权信息
  if (options.injectSharedKey !== false) {
    const sharedKey = await getSharedAiKey();
    if (sharedKey) headers.set('authorization', `Bearer ${sharedKey}`);
  }

  const hasBody = !['GET', 'HEAD'].includes(request.method.toUpperCase());
  let body: BodyInit | undefined;
  if (hasBody) {
    const contentType = headers.get('content-type') || '';
    if (options.forceResponseFormat && contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      form.delete('response_format');
      form.append('response_format', options.forceResponseFormat);
      headers.delete('content-type'); // 由 fetch 按新 boundary 重新生成
      body = form;
    } else if (options.forceResponseFormat && contentType.includes('application/json')) {
      const raw = await request.text();
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // 非法 JSON 原样转发，由上游返回错误
      }
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        (parsed as Record<string, unknown>).response_format = options.forceResponseFormat;
        body = JSON.stringify(parsed);
      } else {
        body = raw;
      }
    } else {
      body = await request.arrayBuffer();
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl.toString(), {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
      redirect: 'manual',
    });
  } catch (error) {
    return Response.json(
      {
        status: 502,
        success: false,
        error: {
          code: 'UPSTREAM_UNREACHABLE',
          message: error instanceof Error ? error.message : 'Upstream request failed',
        },
      },
      { status: 502 }
    );
  }

  const masked = !!options.maskMediaOrigin;
  const mediaPrefix = `${AI_MEDIA_BASE}/`;
  const selfPrefix = `${request.nextUrl.origin}/`;
  const strip = masked
    ? new Set([...HOP_BY_HOP_HEADERS, 'server', 'cf-ray', 'cf-cache-status', 'x-content-id', 'access-control-expose-headers'])
    : HOP_BY_HOP_HEADERS;

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (strip.has(key.toLowerCase())) return;
    responseHeaders.set(key, masked ? value.replaceAll(mediaPrefix, selfPrefix) : value);
  });

  const respBuf = await upstream.arrayBuffer();
  if (masked && (responseHeaders.get('content-type') || '').includes('application/json')) {
    const text = new TextDecoder().decode(respBuf).replaceAll(mediaPrefix, selfPrefix);
    return new Response(text, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  }

  return new Response(respBuf, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
