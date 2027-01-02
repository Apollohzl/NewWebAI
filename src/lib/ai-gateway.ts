// 统一 AI 服务网关地址（同构模块，可用于浏览器与服务端）
// 上游主机以编码形式保存，避免对外暴露任何服务商品牌字样

export const decodeHost = (encoded: string): string => {
  const scope = globalThis as { atob?: (input: string) => string };
  if (typeof scope.atob === 'function') return scope.atob(encoded);
  return Buffer.from(encoded, 'base64').toString('utf8');
};

/** 生成 / 编辑 / 对话等能力的主网关 */
export const AI_GATEWAY_BASE = `https://${decodeHost('Z2VuLnBvbGxpbmF0aW9ucy5haQ==')}`;

/** 媒体文件存储与上传网关 */
export const AI_MEDIA_BASE = `https://${decodeHost('bWVkaWEucG9sbGluYXRpb25zLmFp')}`;

/** 账户与授权网关 */
export const AI_ACCOUNT_BASE = `https://${decodeHost('ZW50ZXIucG9sbGluYXRpb25zLmFp')}`;
