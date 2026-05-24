import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

export async function POST(request: NextRequest) {
  try {
    const { email, token, code } = await request.json();

    if (!email || !token || !code) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    if (code.length !== 6) {
      return NextResponse.json(
        { error: '验证码必须为6位字符' },
        { status: 400 }
      );
    }

    const results = await query(
      'SELECT * FROM email_verification WHERE email = ? ORDER BY created_at DESC',
      [email]
    ) as any[];

    if (results.length === 0) {
      return NextResponse.json(
        { error: '未找到验证记录，请重新发送验证码' },
        { status: 404 }
      );
    }

    if (results.length > 2) {
      await query('DELETE FROM email_verification WHERE email = ?', [email]);
      return NextResponse.json(
        { error: '验证请求过多，请稍后重试' },
        { status: 429 }
      );
    }

    const record = results.find(r => r.token === token);
    
    if (!record) {
      return NextResponse.json(
        { error: '无效的验证令牌' },
        { status: 401 }
      );
    }

    const createdAt = new Date(record.created_at);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60));

    if (diffMinutes >= 15) {
      await query('DELETE FROM email_verification WHERE email = ?', [email]);
      return NextResponse.json(
        { error: '验证码已过期，请重新发送' },
        { status: 401 }
      );
    }

    if (record.code !== code) {
      return NextResponse.json(
        { error: '验证码错误' },
        { status: 401 }
      );
    }

    await query(
      'UPDATE _user SET is_active = 1, emailVerified = 1 WHERE email = ?',
      [email]
    );

    await query('DELETE FROM email_verification WHERE email = ?', [email]);

    return NextResponse.json({
      success: true,
      message: '账户激活成功',
    });
  } catch (error: any) {
    console.error('验证失败:', error);
    return NextResponse.json(
      { error: '服务器内部错误', details: error.message },
      { status: 500 }
    );
  }
}
