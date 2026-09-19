import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';
import { parseFollow } from '@/lib/handsomeboy';

/** config 表中存放返回内容的配置键 */
const CONFIG_KEY = 'forhandsomeboyapireturn';

/**
 * POST /api/forhandsomeboy
 *
 * 必须携带 p 参数（支持 query string 或 JSON body）。
 * 1. p 与数据表 handsomeboy 实时比对：存在且 state = 1 才放行，并取出该密匙的 follow（允许的 url 索引）。
 * 2. 实时读取 config 表 forhandsomeboyapireturn 的 value（数组）。
 * 3. 按 follow 过滤数组后返回（config 不是数组时不过滤，原样返回）。
 *
 * 缺少 p → 400；p 不存在或已停用 → 401；config 缺失/解析失败 → 500。
 */
export async function POST(req: NextRequest) {
  // 优先从 query 取 p，没有则尝试 JSON body
  let p: string | null = req.nextUrl.searchParams.get('p');
  if (!p) {
    try {
      const body = await req.json();
      if (body && typeof body.p === 'string') p = body.p;
    } catch {
      // body 不是 JSON，忽略
    }
  }

  if (!p) {
    return NextResponse.json({ success: false, message: 'missing parameter: p' }, { status: 400 });
  }

  // 1) 校验 p：必须存在且 state = 1，同时取出该密匙允许的 url 索引（follow）
  let follow: number[] = [];
  try {
    const rows = (await query(
      'SELECT `key`, `follow` FROM handsomeboy WHERE `key` = ? AND state = 1 LIMIT 1',
      [p]
    )) as Array<{ key: string; follow: string }>;

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ success: false, message: 'invalid access code' }, { status: 401 });
    }
    follow = parseFollow(rows[0].follow);
  } catch (error) {
    console.error('[forhandsomeboy] DB error:', error);
    return NextResponse.json({ success: false, message: 'database error' }, { status: 500 });
  }

  // 2) 每次请求实时读取 config 表中的最新配置
  let data: unknown;
  try {
    const rows = (await query('SELECT `value` FROM config WHERE `key` = ? LIMIT 1', [
      CONFIG_KEY,
    ])) as Array<{ value: string }>;

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ success: false, message: 'config not found' }, { status: 500 });
    }

    try {
      data = JSON.parse(rows[0].value);
    } catch {
      console.error('[forhandsomeboy] config value is not valid JSON');
      return NextResponse.json({ success: false, message: 'config parse error' }, { status: 500 });
    }
  } catch (error) {
    console.error('[forhandsomeboy] config DB error:', error);
    return NextResponse.json({ success: false, message: 'database error' }, { status: 500 });
  }

  // 3) 按该密匙的 follow 索引过滤；config 不是数组时不做过滤，原样返回
  const result = Array.isArray(data) ? data.filter((_, i) => follow.includes(i)) : data;

  return NextResponse.json(result);
}

// 非 POST 请求一律 405
export function GET() {
  return NextResponse.json({ success: false, message: 'method not allowed, use POST' }, { status: 405 });
}
