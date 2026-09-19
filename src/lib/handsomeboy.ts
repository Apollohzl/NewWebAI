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

/**
 * 归一化 follow 输入为 JSON 文本（去重、升序、仅保留非负整数）。
 * 传数组或 JSON 数组字符串均可；非法输入返回 null。
 */
export function normalizeFollow(input: unknown): string | null {
  if (input === undefined || input === null || input === '') return '[]';

  let arr: unknown;
  if (Array.isArray(input)) {
    arr = input;
  } else if (typeof input === 'string') {
    try {
      arr = JSON.parse(input);
    } catch {
      return null;
    }
  } else {
    return null;
  }

  if (!Array.isArray(arr)) return null;

  const nums = arr.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n >= 0);
  return JSON.stringify(Array.from(new Set(nums)).sort((a, b) => a - b));
}

/** 把数据库中的 follow 文本解析为索引数组 */
export function parseFollow(raw: unknown): number[] {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n >= 0);
  } catch {
    return [];
  }
}
