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

    const existingUser = await UserQueries.findByEmail(email);
    if (!existingUser) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    if (!existingUser.isActive) {
      return NextResponse.json(
        { error: '账户未激活，请先验证邮箱后再登录' },
        { status: 403 }
      );
    }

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

    const safeUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar || null,
      sessionToken: user.sessionToken,
      shortId: user.shortId || null,
      emailVerified: user.emailVerified || false,
      mobilePhoneVerified: user.mobilePhoneVerified || false,
      phoneNumber: user.phoneNumber || null,
      is_active: user.isActive,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    return NextResponse.json({
      user: safeUser,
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
