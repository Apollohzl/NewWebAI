// 参考图片链接回退：把本站 media hash 代理域名还原为上游媒体域名后再转发。
// 上游无法读取本站域名，因此前端传入的参考图必须还原为上游可访问的原始地址。
import { AI_MEDIA_BASE, decodeHost } from '@/lib/ai-gateway';

/** 本站可能的访问域名（含上传 URL 使用过的域名） */
const SELF_HOSTS = [
  'hzliflow.ken520.top',
  'ai.moxi.qd.je',
  'dpin8454.freehosting.digitalplat.org',
];

/** 文档中两个绘画接口的参考图片参数名 */
export const REFERENCE_IMAGE_PARAM_NAMES = [
  'image',
  'image_url',
  'reference_images',
  'reference_image',
];

/** 上游可能返回媒体链接的主机（编码形式，避免源码出现服务商品牌字样） */
const UPSTREAM_MEDIA_HOSTS = [
  decodeHost('bWVkaWEucG9sbGluYXRpb25zLmFp'),
  decodeHost('Z2VuLnBvbGxpbmF0aW9ucy5haQ=='),
  decodeHost('aW1hZ2UucG9sbGluYXRpb25zLmFp'),
];

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let cachedPattern: RegExp | null = null;
let cachedExtra = '';

function selfUrlPattern(extraHost?: string): RegExp {
  const extra = extraHost && extraHost !== 'localhost' ? extraHost : '';
  if (cachedPattern && cachedExtra === extra) return cachedPattern;
  const hosts = Array.from(new Set([...SELF_HOSTS, extra].filter(Boolean)))
    .map(escapeRegExp)
    .join('|');
  // 前导字符不含 ':' 与 '/'，避免从 https:// 内部错位匹配；
  // 支持 http(s)://、// 以及省略协议的本站链接，多个链接可由 | , 分隔。
  cachedPattern = new RegExp(
    `(^|[\\s"'|,=([{])(?:(?:https?:)?\\/\\/)?(?:${hosts})(?=\\/|[\\s"'|,)\\]]|$)`,
    'gi'
  );
  cachedExtra = extra;
  return cachedPattern;
}

/** 将文本中出现的本站链接还原为上游媒体域名 */
export function restoreSelfMediaUrls(value: string, extraHost?: string): string {
  if (!value || !value.includes('/')) return value;
  return value.replace(selfUrlPattern(extraHost), (_match, lead: string) => `${lead}${AI_MEDIA_BASE}`);
}

/** 递归处理 JSON / 参数对象中的全部字符串值（含 OpenAI 的 {image_url:{url}} 结构） */
export function restoreSelfMediaUrlsInValue<T>(value: T, extraHost?: string): T {
  if (typeof value === 'string') {
    return restoreSelfMediaUrls(value, extraHost) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => restoreSelfMediaUrlsInValue(item, extraHost)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = restoreSelfMediaUrlsInValue(item, extraHost);
    }
    return out as T;
  }
  return value;
}

/** 检查请求参数（query / body / 表单字段名）中是否包含参考图片字段 */
export function hasReferenceImageParams(value: unknown, depth = 0): boolean {
  if (depth > 12 || value == null) return false;
  if (typeof value === 'string') {
    return REFERENCE_IMAGE_PARAM_NAMES.includes(value.toLowerCase());
  }
  if (typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasReferenceImageParams(item, depth + 1));
  }
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (hasReferenceImageParams(key, depth + 1) || hasReferenceImageParams(item, depth + 1)) {
      return true;
    }
  }
  return false;
}

let cachedMaskPattern: RegExp | null = null;

function upstreamMediaUrlPattern(): RegExp {
  if (cachedMaskPattern) return cachedMaskPattern;
  const hosts = UPSTREAM_MEDIA_HOSTS.map(escapeRegExp).join('|');
  // 仅匹配指向单一 hash 资源的上游链接（与本站 /{hash} 代理规则一致），
  // 保留尾部查询串；其他形式的上游页面路径不做错误映射。
  cachedMaskPattern = new RegExp(
    `(?<![:/A-Za-z0-9.-])(?:https?:\\/\\/|\\/\\/)?(?:${hosts})\\/([A-Za-z0-9._-]{1,128})(?![A-Za-z0-9._~%/-])`,
    'gi'
  );
  return cachedMaskPattern;
}

/** 将响应中的上游媒体链接转换为本站域名 + hash */
export function maskUpstreamMediaUrls(text: string, selfPrefix: string): string {
  if (!text) return text;
  return text.replace(upstreamMediaUrlPattern(), (_match, hash: string) => `${selfPrefix}${hash}`);
}
