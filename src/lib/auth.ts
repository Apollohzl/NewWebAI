import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '@/types';
import { UserQueries } from './sqlDatabase';

// JWT密钥（实际项目中应该放在环境变量中）
const JWT_SECRET = process.env.JWT_SECRET || process.env.NEXT_PUBLIC_JWT_SECRET || 'your-secret-key-must-be-at-least-32-characters-long-for-security';
const JWT_EXPIRES_IN = '7d';

// 安全配置
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

// 密码加密 - 使用 bcrypt（自动加盐）
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

// 验证密码 - 使用 bcrypt
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hashedPassword);
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
}

// 生成JWT Token
export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// 验证JWT Token
export function verifyToken(token: string): { userId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string };
  } catch (error) {
    return null;
  }
}

// 生成随机盐值（用于其他用途）
export function generateSalt(): string {
  return bcrypt.genSaltSync(12);
}

// 生成短ID
function generateShortId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// 用户注册
export async function registerUser(userData: {
  username: string;
  email: string;
  password: string;
}): Promise<{ user: User; token: string } | null> {
  try {
    // 检查邮箱是否已存在
    const existingUser = await UserQueries.findByEmail(userData.email);
    if (existingUser) {
      console.log('User already exists:', userData.email);
      return null;
    }

    // 密码强度验证
    const passwordErrors = validatePassword(userData.password);
    if (passwordErrors.length > 0) {
      console.log('Password validation failed:', passwordErrors);
      return null;
    }

    // 加密密码
    const hashedPassword = await hashPassword(userData.password);

    // 生成必要的字段
    const salt = generateSalt();
    const sessionToken = generateToken(`${userData.email}-${Date.now()}`);
    const shortId = generateShortId();
    const ACL = JSON.stringify({ '*': { read: true, write: true } });

    // 创建用户（默认未激活，需要邮箱验证）
    const user = await UserQueries.create({
      username: userData.username,
      email: userData.email,
      password: hashedPassword,
      salt,
      sessionToken,
      shortId,
      role: 'user',
      isActive: false,
      ACL,
      emailVerified: false,
      mobilePhoneVerified: false,
      failedLoginAttempts: 0,
    });

    // 生成Token
    const token = generateToken(user.id);

    return { user, token };
  } catch (error) {
    console.error('Registration error:', error);
    return null;
  }
}

// 密码强度验证
function validatePassword(password: string): string[] {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('密码长度至少需要8个字符');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('密码需要包含至少一个大写字母');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('密码需要包含至少一个小写字母');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('密码需要包含至少一个数字');
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('密码需要包含至少一个特殊字符');
  }
  
  return errors;
}

// 用户登录
export async function loginUser(email: string, password: string, ipAddress?: string): Promise<{ user: User; token: string } | null> {
  try {
    // 查找用户
    const user = await UserQueries.findByEmail(email);
    if (!user) {
      console.log('User not found:', email);
      return null;
    }
    
    if (!user.isActive) {
      console.log('User is not active:', email);
      return null;
    }

    // 检查账户是否被锁定
    if ((user.failedLoginAttempts || 0) >= MAX_FAILED_ATTEMPTS) {
      console.log('Account locked:', email);
      return null;
    }

    // 验证密码
    const isValidPassword = await verifyPassword(password, user.password);
    if (!isValidPassword) {
      // 增加登录失败次数
      await UserQueries.incrementFailedAttempts(user.id);
      console.log('Invalid password. Failed attempts:', (user.failedLoginAttempts || 0) + 1);
      return null;
    }

    // 重置登录失败次数
    await UserQueries.resetFailedAttempts(user.id);

    // 更新最后登录信息
    await UserQueries.updateLastLogin(user.id, ipAddress);

    // 生成Token
    const token = generateToken(user.id);

    return { user, token };
  } catch (error) {
    console.error('Login error:', error);
    return null;
  }
}

// 获取用户信息
export async function getUserById(id: string): Promise<User | null> {
  return await UserQueries.findById(id);
}

// 更新密码
export async function updatePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean> {
  try {
    const user = await UserQueries.findById(userId);
    if (!user) return false;

    // 验证当前密码
    const isCurrentValid = await verifyPassword(currentPassword, user.password);
    if (!isCurrentValid) return false;

    // 验证新密码强度
    const passwordErrors = validatePassword(newPassword);
    if (passwordErrors.length > 0) return false;

    // 加密新密码
    const hashedPassword = await hashPassword(newPassword);

    // 更新密码
    await UserQueries.updatePassword(userId, hashedPassword);

    return true;
  } catch (error) {
    console.error('Update password error:', error);
    return false;
  }
}

// 重置密码（通过邮箱验证后）
export async function resetPassword(email: string, newPassword: string): Promise<boolean> {
  try {
    const user = await UserQueries.findByEmail(email);
    if (!user) return false;

    // 验证新密码强度
    const passwordErrors = validatePassword(newPassword);
    if (passwordErrors.length > 0) return false;

    // 加密新密码
    const hashedPassword = await hashPassword(newPassword);

    // 更新密码
    await UserQueries.updatePassword(user.id, hashedPassword);

    return true;
  } catch (error) {
    console.error('Reset password error:', error);
    return false;
  }
}

// 生成安全的随机密码
export function generateSecurePassword(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  
  // 确保包含每种类型的字符
  password += chars.charAt(Math.floor(Math.random() * 26)); // 大写字母
  password += chars.charAt(Math.floor(Math.random() * 26) + 26); // 小写字母
  password += chars.charAt(Math.floor(Math.random() * 10) + 52); // 数字
  password += chars.charAt(Math.floor(Math.random() * 8) + 62); // 特殊字符
  
  // 填充剩余字符
  for (let i = 4; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  // 打乱顺序
  return password.split('').sort(() => Math.random() - 0.5).join('');
}