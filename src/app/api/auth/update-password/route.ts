import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, updatePassword } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const { currentPassword, newPassword } = await request.json();

    // 验证JWT token
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: '无效的登录状态' }, { status: 401 });
    }

    // 验证密码强度
    if (newPassword.length < 8) {
      return NextResponse.json({ error: '新密码长度至少为8位，需要包含大小写字母、数字和特殊字符' }, { status: 400 });
    }

    // 更新密码
    const success = await updatePassword(decoded.userId, currentPassword, newPassword);
    if (!success) {
      return NextResponse.json({ error: '当前密码错误或新密码不符合要求' }, { status: 400 });
    }

    return NextResponse.json({
      message: '密码更新成功',
    });
  } catch (error: any) {
    console.error('更新密码失败:', error);
    return NextResponse.json(
      { error: error.message || '更新密码失败' },
      { status: 500 }
    );
  }
}