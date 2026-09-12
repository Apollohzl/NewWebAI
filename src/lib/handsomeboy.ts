import { timingSafeEqual } from 'node:crypto';

/**
 * forhandsomeboy 工作台的访问密码。
 * 来自环境变量 handsomeboy_password（明文），部署时在 Vercel 后台配置。
 * 兼容大写变量名 HANDSOMEBOY_PASSWORD。
 */
const PASSWORD = process.env.handsomeboy_password ?? process.env.HANDSOMEBOY_PASSWORD ?? '';

/** 请求体携带密码的请求头名 */
export const PASSWORD_HEADER = 'x-handsomeboy-password';

/** 服务端是否已配置密码 */
export function isPasswordConfigured(): boolean {
  return PASSWORD.length > 0;
}

/**
 * 校验密码（定长比较，避免时间侧信道）。
 * 未配置密码时一律返回 false（拒绝访问）。
 */
export function checkPassword(input: unknown): boolean {
  if (typeof input !== 'string' || !PASSWORD) return false;
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(PASSWORD, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** 从请求头取密码并校验（用于工作台的数据接口鉴权） */
export function checkRequestPassword(req: Request): boolean {
  return checkPassword(req.headers.get(PASSWORD_HEADER));
}
