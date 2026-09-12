import { NextRequest, NextResponse } from 'next/server';
import { checkPassword, isPasswordConfigured } from '@/lib/handsomeboy';

/**
 * POST /api/forhandsomeboy/auth
 * Body: { "password": "..." }
 *
 * 与进程环境变量 handsomeboy_password 比对。
 * 正确 → { success: true }
 * 错误 → 401；缺参数 → 400；服务端未配置密码 → 500
 */
export async function POST(req: NextRequest) {
  try {
    if (!isPasswordConfigured()) {
      return NextResponse.json(
        { success: false, message: '服务端未配置 handsomeboy_password 环境变量' },
        { status: 500 }
      );
    }

    let password: unknown;
    try {
      const body = await req.json();
      password = body?.password;
    } catch {
      // body 非 JSON，忽略
    }

    if (typeof password !== 'string' || !password) {
      return NextResponse.json({ success: false, message: '请输入密码' }, { status: 400 });
    }

    if (!checkPassword(password)) {
      return NextResponse.json({ success: false, message: '密码错误' }, { status: 401 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[forhandsomeboy/auth] error:', error);
    return NextResponse.json({ success: false, message: '服务异常' }, { status: 500 });
  }
}
