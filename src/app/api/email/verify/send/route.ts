import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';
import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

const CODE_EXPIRE_MINUTES = 15;
const RESEND_INTERVAL_SECONDS = 60;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.qq.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '3803325832@qq.com',
    pass: process.env.SMTP_PASS || '',
  },
});

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 64; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function formatCodeForDisplay(code: string): string {
  return code.split('').join(' ');
}

async function loadEmailTemplate(): Promise<string> {
  const templatePath = path.join(process.cwd(), 'email.txt');
  try {
    return fs.readFileSync(templatePath, 'utf8');
  } catch {
    return `<!DOCTYPE html><html><body><h1>验证码</h1><p>您的验证码是: {CODE}</p></body></html>`;
  }
}

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    const mailOptions = {
      from: `"墨希の工作室" <${process.env.SMTP_USER || '3803325832@qq.com'}>`,
      to,
      subject,
      html,
    };

    console.log('📧 准备发送邮件:', {
      to,
      subject,
      smtpHost: process.env.SMTP_HOST,
      smtpPort: process.env.SMTP_PORT,
      smtpUser: process.env.SMTP_USER,
    });

    // 验证 SMTP 连接
    try {
      await transporter.verify();
      console.log('SMTP 连接验证成功');
    } catch (verifyError: any) {
      console.error('SMTP 连接验证失败:', verifyError?.message);
    }

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ 邮件发送成功:', info.messageId);
    return true;
  } catch (error: any) {
    console.error('❌ 邮件发送失败:', error);
    console.error('错误详情:', error?.message, error?.code, error?.command);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: '无效的邮箱地址' }, { status: 400 });
    }

    const existingResults = await query(
      'SELECT * FROM email_verification WHERE email = ? ORDER BY created_at DESC',
      [email]
    ) as any[];

    if (existingResults.length > 0) {
      const latest = existingResults[0];
      const createdAt = new Date(latest.created_at);
      const now = new Date();
      const diffSeconds = Math.floor((now.getTime() - createdAt.getTime()) / 1000);

      if (diffSeconds < RESEND_INTERVAL_SECONDS) {
        const remaining = RESEND_INTERVAL_SECONDS - diffSeconds;
        return NextResponse.json(
          { error: `请等待${remaining}秒后再发送` },
          { status: 429 }
        );
      }

      if (diffSeconds < CODE_EXPIRE_MINUTES * 60) {
        const newToken = generateToken();
        
        await query(
          'UPDATE email_verification SET token = ?, updated_at = NOW() WHERE id = ?',
          [newToken, latest.id]
        );

        const template = await loadEmailTemplate();
        const formattedCode = formatCodeForDisplay(latest.code);
        const html = template
          .replace(/NP5SZF/g, latest.code)
          .replace(/\{这里设计验证码，大写字母加数字随机混合，6位，显示时一个字符空一个空\}/g, `您的验证码是 ${formattedCode}`);

        const sent = await sendEmail(email, '【墨希の工作室】账户激活验证码', html);
        
        if (!sent) {
          return NextResponse.json({ error: '邮件发送失败' }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          email,
          token: newToken,
          message: '验证码已发送',
        });
      }

      await query('DELETE FROM email_verification WHERE email = ?', [email]);
    }

    let code = generateCode();
    let token = generateToken();

    let tokenExists = await query(
      'SELECT COUNT(*) as count FROM email_verification WHERE token = ?',
      [token]
    ) as any[];
    while (tokenExists[0].count > 0) {
      token = generateToken();
      tokenExists = await query(
        'SELECT COUNT(*) as count FROM email_verification WHERE token = ?',
        [token]
      ) as any[];
    }

    const template = await loadEmailTemplate();
    const formattedCode = formatCodeForDisplay(code);
    const html = template
      .replace(/NP5SZF/g, code)
      .replace(/\{这里设计验证码，大写字母加数字随机混合，6位，显示时一个字符空一个空\}/g, `您的验证码是 ${formattedCode}`);

    await query(
      'INSERT INTO email_verification (id, email, token, code, type) VALUES (?, ?, ?, ?, ?)',
      [`${Date.now()}-${Math.random().toString(36).substring(2, 11)}`, email, token, code, 'register']
    );

    const sent = await sendEmail(email, '【墨希の工作室】账户激活验证码', html);
    
    if (!sent) {
      await query('DELETE FROM email_verification WHERE token = ?', [token]);
      return NextResponse.json({ error: '邮件发送失败' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      email,
      token,
      message: '验证码已发送',
    });
  } catch (error: any) {
    console.error('发送验证码失败:', error);
    return NextResponse.json(
      { error: '服务器内部错误', details: error.message },
      { status: 500 }
    );
  }
}
