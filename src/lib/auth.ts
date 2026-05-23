import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '@/types';
import { addUser, findUserByEmail, findUserById } from './database';

// JWT密钥（实际项目中应该放在环境变量中）
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// 密码加密 - 使用 bcrypt
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

// 验证密码 - 支持多种加密方式
export async function verifyPassword(password: string, hashedPassword: string, salt?: string): Promise<boolean> {
  console.log('========================================');
  console.log('PASSWORD VERIFICATION DEBUG START');
  console.log('========================================');
  console.log('Input password:', password);
  console.log('Stored hash:', hashedPassword);
  console.log('Salt available:', !!salt);
  console.log('Salt value:', salt);
  console.log('Hash starts with $2 (bcrypt):', hashedPassword.startsWith('$2'));
  
  // 如果有 salt，尝试使用 LeanCloud 风格验证
  if (salt) {
    console.log('----------------------------------------');
    console.log('Trying LeanCloud SHA-1 verification...');
    try {
      const leanCloudHash = generateLeanCloudPasswordHash(password, salt);
      console.log('Generated hash:', leanCloudHash);
      console.log('Stored hash:', hashedPassword);
      console.log('Match:', leanCloudHash === hashedPassword);
      if (leanCloudHash === hashedPassword) {
        console.log('✓ LeanCloud verification SUCCESS');
        console.log('========================================');
        return true;
      } else {
        console.log('✗ LeanCloud verification FAILED');
      }
    } catch (error) {
      console.error('✗ LeanCloud password verification error:', error);
    }
  }
  
  // 尝试使用 bcrypt 验证（仅当哈希值看起来像 bcrypt 格式时）
  if (hashedPassword.startsWith('$2')) {
    console.log('----------------------------------------');
    console.log('Trying bcrypt verification...');
    try {
      const result = await bcrypt.compare(password, hashedPassword);
      console.log('bcrypt result:', result);
      if (result) {
        console.log('✓ bcrypt verification SUCCESS');
      } else {
        console.log('✗ bcrypt verification FAILED');
      }
      console.log('========================================');
      return result;
    } catch (error) {
      console.error('✗ bcrypt password verification error:', error);
      console.log('========================================');
      return false;
    }
  }
  
  // 如果都不是，返回 false
  console.log('----------------------------------------');
  console.log('✗ No valid verification method found');
  console.log('========================================');
  return false;
}

// 生成 LeanCloud 风格的密码哈希
export function generateLeanCloudPasswordHash(password: string, salt: string): string {
  console.log('----------------------------------------');
  console.log('Generating LeanCloud hash:');
  console.log('Password:', password);
  console.log('Salt:', salt);
  // LeanCloud 使用 SHA-1 加密：password + salt
  const combined = password + salt;
  console.log('Combined (password + salt):', combined);
  const hash = crypto.createHash('sha1').update(combined).digest();
  const base64Hash = hash.toString('base64');
  console.log('SHA-1 hash (base64):', base64Hash);
  return base64Hash;
}

// 生成JWT Token
export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

// 验证JWT Token
export function verifyToken(token: string): { userId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string };
  } catch (error) {
    return null;
  }
}

// 用户注册
export async function registerUser(userData: {
  username: string;
  email: string;
  password: string;
}): Promise<{ user: User; token: string } | null> {
  // 检查邮箱是否已存在
  const existingUser = await findUserByEmail(userData.email);
  if (existingUser) {
    return null;
  }

  // 加密密码
  const hashedPassword = await hashPassword(userData.password);

  // 创建用户
  const user = await addUser({
    username: userData.username,
    email: userData.email,
    password: hashedPassword,
    role: 'user',
    isActive: true,
  });

  // 生成Token
  const token = generateToken(user.id);

  return { user, token };
}

// 用户登录
export async function loginUser(email: string, password: string): Promise<{ user: User; token: string } | null> {
  try {
    // 查找用户
    const user = await findUserByEmail(email);
    if (!user) {
      console.log('User not found:', email);
      return null;
    }
    
    if (!user.isActive) {
      console.log('User is not active:', email);
      return null;
    }

    console.log('DEBUG - User found:', email);
    console.log('DEBUG - Password hash exists:', !!user.password);
    console.log('DEBUG - Salt exists:', !!user.salt);
    console.log('DEBUG - Salt value:', user.salt);

    // 验证密码 - 支持 LeanCloud 风格（带 salt）和 bcrypt
    const isValidPassword = await verifyPassword(password, user.password, user.salt);
    if (!isValidPassword) {
      console.log('Invalid password for user:', email);
      return null;
    }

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
  return await findUserById(id);
}