import { NextRequest, NextResponse } from 'next/server';

/** 访问密钥（p 参数命中其中之一即可） */
const ACCESS_CODES = [
  'a82b10aab173bba42a34d33c02c436bd090a367a7d2e29c4d29f12d26cbb5bf5',
  'sk-71473c9cd0ff097adf6ed619c71d6dc13ca28a34750953889972c161af53',
];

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
 * p 命中 ACCESS_CODES 中任一 → 返回固定密钥 JSON；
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

  if (!ACCESS_CODES.includes(p)) {
    return NextResponse.json({ success: false, message: 'invalid access code' }, { status: 401 });
  }

  return NextResponse.json(KEY_DATA);
}

// 非 POST 请求一律 405
export function GET() {
  return NextResponse.json({ success: false, message: 'method not allowed, use POST' }, { status: 405 });
}
