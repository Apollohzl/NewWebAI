// 通用 AI 网关透传：客户端 headers / query / body 原样转发，
// 上游的状态码、响应头与响应体不做任何改写直接回传。
import { NextRequest } from 'next/server';
import { AI_GATEWAY_BASE, AI_MEDIA_BASE } from '@/lib/ai-gateway';
import {
  hasReferenceImageParams,
  maskUpstreamMediaUrls,
  restoreSelfMediaUrls,
  restoreSelfMediaUrlsInValue,
} from '@/lib/ai-media-urls';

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
  /** 强制覆盖转发请求中的 response_format 参数 */
  forceResponseFormat?: string;
  /** 把响应中的上游媒体域名改写为本站点域名，并剥离可能暴露来源的响应头 */
  maskMediaOrigin?: boolean;
  /** 检测参考图片参数，并把请求中的本站媒体链接还原为上游域名后转发 */
  restoreReferenceImages?: boolean;
  /** 上游成功返回后触发，传入请求模型与最终返回给客户端的响应文本 */
  onSuccess?: (info: { model: string; responseText: string }) => void;
}

export async function passthroughAiRequest(
  request: NextRequest,
  options: PassthroughOptions
): Promise<Response> {
  const selfHost = request.nextUrl.hostname;
  const restoreImages = !!options.restoreReferenceImages;
  const defaultBase =
    options.target === 'media'
      ? process.env.AI_MEDIA_BASE || AI_MEDIA_BASE
      : process.env.AI_GATEWAY_BASE || AI_GATEWAY_BASE;

  const upstreamUrl = new URL(options.upstreamPath, defaultBase);
  const queryParams: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    if (options.forceResponseFormat && key === 'response_format') return;
    queryParams[key] = value;
  });
  // 记录请求传入的模型（query 优先，其次从 body 中提取）
  let requestModel = typeof queryParams.model === 'string' ? queryParams.model : '';

  // 每次请求先检查参数中是否包含参考图片（image / reference_images / image_url）
  // 或出现本站媒体链接，命中后把请求中所有本站媒体链接还原为上游媒体域名再转发。
  let hasRefImages =
    restoreImages &&
    (hasReferenceImageParams(queryParams) ||
      Object.values(queryParams).some((value) => restoreSelfMediaUrls(value, selfHost) !== value));

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  const hasBody = !['GET', 'HEAD'].includes(request.method.toUpperCase());
  let body: BodyInit | undefined;
  if (hasBody) {
    const contentType = headers.get('content-type') || '';
    if (
      (options.forceResponseFormat || restoreImages) &&
      contentType.includes('multipart/form-data')
    ) {
      const form = await request.formData();
      if (!requestModel) {
        const m = form.get('model');
        if (typeof m === 'string') requestModel = m;
      }
      if (restoreImages && hasReferenceImageParams(Array.from(form.keys()))) {
        hasRefImages = true;
      }
      if (options.forceResponseFormat) {
        form.delete('response_format');
        form.append('response_format', options.forceResponseFormat);
      }
      if (restoreImages) {
        const restored = new FormData();
        for (const [key, value] of Array.from(form.entries())) {
          restored.append(
            key,
            typeof value === 'string' ? restoreSelfMediaUrls(value, selfHost) : value
          );
        }
        body = restored;
      } else {
        body = form;
      }
      headers.delete('content-type'); // 由 fetch 按新 boundary 重新生成
    } else if (
      (options.forceResponseFormat || restoreImages) &&
      contentType.includes('application/json')
    ) {
      const raw = await request.text();
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // 非法 JSON 原样转发，由上游返回错误
      }
      if (parsed && typeof parsed === 'object') {
        if (!requestModel && !Array.isArray(parsed)) {
          const m = (parsed as Record<string, unknown>).model;
          if (typeof m === 'string') requestModel = m;
        }
        if (
          restoreImages &&
          (hasReferenceImageParams(parsed) || restoreSelfMediaUrls(raw, selfHost) !== raw)
        ) {
          hasRefImages = true;
          parsed = restoreSelfMediaUrlsInValue(parsed, selfHost);
        }
        if (options.forceResponseFormat && !Array.isArray(parsed)) {
          (parsed as Record<string, unknown>).response_format = options.forceResponseFormat;
        }
        body = JSON.stringify(parsed);
      } else {
        body = hasRefImages ? restoreSelfMediaUrls(raw, selfHost) : raw;
      }
    } else {
      const raw = await request.arrayBuffer();
      if (contentType.includes('application/x-www-form-urlencoded')) {
        const m = new URLSearchParams(new TextDecoder().decode(raw)).get('model');
        if (!requestModel && m) requestModel = m;
      }
      if (
        hasRefImages &&
        contentType &&
        !contentType.includes('image/') &&
        !contentType.includes('application/octet-stream')
      ) {
        body = restoreSelfMediaUrls(new TextDecoder().decode(raw), selfHost);
      } else {
        body = raw;
      }
    }
  }

  for (const [key, value] of Object.entries(queryParams)) {
    upstreamUrl.searchParams.append(key, hasRefImages ? restoreSelfMediaUrls(value, selfHost) : value);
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
  const selfPrefix = `${request.nextUrl.origin}/`;
  const strip = masked
    ? new Set([
        ...HOP_BY_HOP_HEADERS,
        'server',
        'cf-ray',
        'cf-cache-status',
        'x-content-id',
        'access-control-expose-headers',
        'x-powered-by',
        'via',
        'x-served-by',
        'x-cache',
      ])
    : HOP_BY_HOP_HEADERS;

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (strip.has(key.toLowerCase())) return;
    responseHeaders.set(key, masked ? maskUpstreamMediaUrls(value, selfPrefix) : value);
  });

  const respBuf = await upstream.arrayBuffer();
  const respCt = responseHeaders.get('content-type') || '';
  const isText =
    respCt.includes('application/json') ||
    respCt.includes('text/') ||
    respCt.includes('application/xml') ||
    respCt.includes('application/x-www-form-urlencoded');
  const notifySuccess = (text: string) => {
    if (!upstream.ok || !options.onSuccess) return;
    try {
      options.onSuccess({ model: requestModel, responseText: text });
    } catch (error) {
      console.error('[ai-proxy] onSuccess 回调异常:', error);
    }
  };
  if (masked && isText) {
    const text = maskUpstreamMediaUrls(new TextDecoder().decode(respBuf), selfPrefix);
    notifySuccess(text);
    return new Response(text, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  }

  if (!masked && isText) notifySuccess(new TextDecoder().decode(respBuf));

  return new Response(respBuf, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
