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
  /** 客户端未提供鉴权信息时，是否注入数据库中的统一密钥 */
  injectSharedKey?: boolean;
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
    upstreamUrl.searchParams.append(key, value);
  });

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  // 客户端已带 Authorization 或 ?key= 时完全尊重原请求；否则补上数据库统一密钥
  const hasClientAuth = headers.has('authorization') || upstreamUrl.searchParams.has('key');
  if (options.injectSharedKey !== false && !hasClientAuth) {
    const sharedKey = await getSharedAiKey();
    if (sharedKey) headers.set('authorization', `Bearer ${sharedKey}`);
  }

  const hasBody = !['GET', 'HEAD'].includes(request.method.toUpperCase());
  const body = hasBody ? await request.arrayBuffer() : undefined;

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

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  return new Response(await upstream.arrayBuffer(), {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
