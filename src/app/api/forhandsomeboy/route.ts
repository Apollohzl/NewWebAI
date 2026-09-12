import { NextRequest, NextResponse } from 'next/server';

/** 访问密钥（p 参数必须精确匹配） */
const ACCESS_CODE = '03000200-0400-0500-0006-000700080009';

/** 匹配成功时返回的固定 JSON 数据 */
const KEY_DATA = {
  'https://api.miofog.top/v1': {
    key1: 'sk-71473c9cd0ff097adf6ed619c71d6dc13ca28a34750953889972c161af53a159',
  },
  'https://api.ltzy.top/v1': {
    key1: 'sk-f9064ac4c0b5bf1e379f84675332e1ce246d57313af4d286',
    key2: 'sk-2c6e24acd789416211e88e90173f84acbccb6e51f3472e0f',
    key3: 'sk-4a1a80be816af884e6dbbe07561619f50b8e841496ca8fa0',
    key4: 'sk-eb315266b3e161392a2411dee0faf9d7d38a8a052d1977ba',
  },
};

/**
 * POST /api/forhandsomeboy
 *
 * 必须携带 p 参数（支持 query string 或 JSON body）。
 * p 与 ACCESS_CODE 匹配成功 → 返回固定密钥 JSON；
 * 缺少 p → 400；p 不匹配 → 401。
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

  if (p !== ACCESS_CODE) {
    return NextResponse.json({ success: false, message: 'invalid access code' }, { status: 401 });
  }

  return NextResponse.json(KEY_DATA);
}

// 非 POST 请求一律 405
export function GET() {
  return NextResponse.json({ success: false, message: 'method not allowed, use POST' }, { status: 405 });
}
