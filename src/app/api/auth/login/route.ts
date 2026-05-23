import { NextResponse } from 'next/server';
import { loginUser } from '@/lib/auth';
import { UserQueries } from '@/lib/sqlDatabase';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // 先检查用户是否存在
    const existingUser = await UserQueries.findByEmail(email);
    if (!existingUser) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // 检查账户是否未激活
    if (!existingUser.isActive) {
      return NextResponse.json(
        { error: '账户未激活，请先验证邮箱后再登录' },
        { status: 403 }
      );
    }

    // 获取客户端IP地址
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') ||
                      'unknown';

    const result = await loginUser(email, password, ipAddress);

    if (!result) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const { user, token } = result;
    const { password: _, ...userWithoutPassword } = user;

    return NextResponse.json({
      user: userWithoutPassword,
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
