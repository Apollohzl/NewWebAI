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
    console.log('Trying LeanCloud SHA-1 verification with multiple combinations...');
    try {
      // 测试组合 1: password + salt
      const combined1 = password + salt;
      const hash1 = crypto.createHash('sha1').update(combined1).digest().toString('base64');
      console.log('1. password + salt:', combined1);
      console.log('   Hash:', hash1);
      console.log('   Match:', hash1 === hashedPassword);
      if (hash1 === hashedPassword) {
        console.log('✓ Combination 1 SUCCESS');
        console.log('========================================');
        return true;
      }
      
      // 测试组合 2: salt + password
      const combined2 = salt + password;
      const hash2 = crypto.createHash('sha1').update(combined2).digest().toString('base64');
      console.log('2. salt + password:', combined2);
      console.log('   Hash:', hash2);
      console.log('   Match:', hash2 === hashedPassword);
      if (hash2 === hashedPassword) {
        console.log('✓ Combination 2 SUCCESS');
        console.log('========================================');
        return true;
      }
      
      // 测试组合 3: password + ':' + salt
      const combined3 = password + ':' + salt;
      const hash3 = crypto.createHash('sha1').update(combined3).digest().toString('base64');
      console.log('3. password : salt:', combined3);
      console.log('   Hash:', hash3);
      console.log('   Match:', hash3 === hashedPassword);
      if (hash3 === hashedPassword) {
        console.log('✓ Combination 3 SUCCESS');
        console.log('========================================');
        return true;
      }
      
      // 测试组合 4: salt + ':' + password
      const combined4 = salt + ':' + password;
      const hash4 = crypto.createHash('sha1').update(combined4).digest().toString('base64');
      console.log('4. salt : password:', combined4);
      console.log('   Hash:', hash4);
      console.log('   Match:', hash4 === hashedPassword);
      if (hash4 === hashedPassword) {
        console.log('✓ Combination 4 SUCCESS');
        console.log('========================================');
        return true;
      }
      
      // 测试组合 5: password (只有密码，不用 salt)
      const hash5 = crypto.createHash('sha1').update(password).digest().toString('base64');
      console.log('5. password only:', password);
      console.log('   Hash:', hash5);
      console.log('   Match:', hash5 === hashedPassword);
      if (hash5 === hashedPassword) {
        console.log('✓ Combination 5 SUCCESS');
        console.log('========================================');
        return true;
      }
      
      // 测试组合 6: SHA1(password) + salt
      const hash6 = crypto.createHash('sha1').update(password).digest().toString('base64') + salt;
      console.log('6. SHA1(password) + salt:', hash6);
      const hash6Final = crypto.createHash('sha1').update(hash6).digest().toString('base64');
      console.log('   Final Hash:', hash6Final);
      console.log('   Match:', hash6Final === hashedPassword);
      if (hash6Final === hashedPassword) {
        console.log('✓ Combination 6 SUCCESS');
        console.log('========================================');
        return true;
      }
      
      // 测试组合 7: MD5(password) + salt, then SHA1
      const md5Hash = crypto.createHash('md5').update(password).digest().toString('base64');
      const combined7 = md5Hash + salt;
      const hash7 = crypto.createHash('sha1').update(combined7).digest().toString('base64');
      console.log('7. MD5(password) + salt:', combined7);
      console.log('   Hash:', hash7);
      console.log('   Match:', hash7 === hashedPassword);
      if (hash7 === hashedPassword) {
        console.log('✓ Combination 7 SUCCESS');
        console.log('========================================');
        return true;
      }
      
      console.log('✗ All combinations FAILED');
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
  
  // 测试两种顺序：password + salt 和 salt + password
  const combined1 = password + salt;
  console.log('Combined 1 (password + salt):', combined1);
  const hash1 = crypto.createHash('sha1').update(combined1).digest();
  const base64Hash1 = hash1.toString('base64');
  console.log('SHA-1 hash 1 (password + salt):', base64Hash1);
  
  const combined2 = salt + password;
  console.log('Combined 2 (salt + password):', combined2);
  const hash2 = crypto.createHash('sha1').update(combined2).digest();
  const base64Hash2 = hash2.toString('base64');
  console.log('SHA-1 hash 2 (salt + password):', base64Hash2);
  
  // 尝试两种其他可能的顺序
  const combined3 = password + ':' + salt;
  console.log('Combined 3 (password : salt):', combined3);
  const hash3 = crypto.createHash('sha1').update(combined3).digest();
  const base64Hash3 = hash3.toString('base64');
  console.log('SHA-1 hash 3 (password : salt):', base64Hash3);
  
  const combined4 = salt + ':' + password;
  console.log('Combined 4 (salt : password):', combined4);
  const hash4 = crypto.createHash('sha1').update(combined4).digest();
  const base64Hash4 = hash4.toString('base64');
  console.log('SHA-1 hash 4 (salt : password):', base64Hash4);
  
  return base64Hash1;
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