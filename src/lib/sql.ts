// =====================================================
// SQLPub 数据库连接配置
// =====================================================

import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

// 数据库连接配置
const dbConfig = {
  host: process.env.SQL_HOST || 'mysql6.sqlpub.com',
  port: parseInt(process.env.SQL_PORT || '3311'),
  user: process.env.SQL_USER || 'apollohzl',
  password: process.env.SQL_PASSWORD || 'iDceSWHqhSIUYXyY',
  database: process.env.SQL_DATABASE || 'hzliflow',
  charset: 'utf8mb4',
  timezone: '+08:00'
};

// 连接池配置
const poolConfig = {
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  // 超时配置
  connectTimeout: 60000, // 连接超时 60 秒
  acquireTimeout: 60000, // 获取连接超时 60 秒
  timeout: 60000, // 查询超时 60 秒
  // SSL 配置
  ssl: {
    rejectUnauthorized: false
  }
};

// 创建连接池
const pool = mysql.createPool(poolConfig);

// 数据库表初始化 SQL
const createTablesSql = `
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(255) PRIMARY KEY COMMENT '用户唯一标识',
  username VARCHAR(100) NOT NULL COMMENT '用户名',
  email VARCHAR(255) NOT NULL UNIQUE COMMENT '邮箱',
  password VARCHAR(500) NOT NULL COMMENT '加密密码',
  salt VARCHAR(255) COMMENT '密码盐值',
  avatar TEXT COMMENT '头像URL',
  sessionToken VARCHAR(255) COMMENT '会话令牌',
  shortId VARCHAR(20) COMMENT '短ID',
  emailVerified BOOLEAN DEFAULT FALSE COMMENT '邮箱是否验证',
  mobilePhoneVerified BOOLEAN DEFAULT FALSE COMMENT '手机是否验证',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否激活',
  ACL TEXT COMMENT '访问控制列表',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_email (email),
  INDEX idx_username (username),
  INDEX idx_shortId (shortId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

CREATE TABLE IF NOT EXISTS api_config (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '自增ID',
  api_name VARCHAR(100) NOT NULL UNIQUE COMMENT 'API名称',
  params TEXT COMMENT '参数配置JSON',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_api_name (api_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API配置表';

CREATE TABLE IF NOT EXISTS blog_posts (
  id VARCHAR(255) PRIMARY KEY COMMENT '文章ID',
  title VARCHAR(500) NOT NULL COMMENT '文章标题',
  content LONGTEXT COMMENT '文章内容',
  excerpt TEXT COMMENT '摘要',
  category VARCHAR(100) COMMENT '分类',
  author VARCHAR(100) COMMENT '作者',
  readTime VARCHAR(50) COMMENT '阅读时间',
  published BOOLEAN DEFAULT FALSE COMMENT '是否发布',
  ACL TEXT COMMENT '访问控制列表',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_category (category),
  INDEX idx_published (published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='博客文章表';

CREATE TABLE IF NOT EXISTS blog_tags (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '标签ID',
  tag_name VARCHAR(100) NOT NULL UNIQUE COMMENT '标签名称',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX idx_tag_name (tag_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='博客标签表';

CREATE TABLE IF NOT EXISTS blog_post_tags (
  post_id VARCHAR(255) COMMENT '文章ID',
  tag_id INT COMMENT '标签ID',
  PRIMARY KEY (post_id, tag_id),
  INDEX idx_post_id (post_id),
  INDEX idx_tag_id (tag_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='文章标签关联表';
`;

// 初始化数据库表
let initialized = false;
export async function initDatabase(): Promise<void> {
  if (initialized) return;
  
  try {
    await pool.execute(createTablesSql);
    console.log('✅ 数据库表初始化成功');
    
    // 插入初始用户数据
    await insertInitialUsers();
    console.log('✅ 初始用户数据插入成功');
    
    initialized = true;
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    throw error;
  }
}

// 插入初始用户数据
async function insertInitialUsers(): Promise<void> {
  const users = [
    {
      id: '69552e55ab078458c940272a',
      username: '迷小龙丶H',
      email: '2488633798@qq.com',
      password: 'EcnXXvpBHlfqo9HC1CM4WG1zFg6PVqkqj0bMA1Os49tGd4zJkehp5SRDqs1ecfLtTM/4sw4fU5I6o0prxq3C0w==',
      salt: 'pz56vb9v1q3quq9mdo6eok8q0xraz01fl81xk2cy2xinu7pf',
      sessionToken: 'txbj8lu8368g2r2w5lrqyyrga',
      shortId: 'kgajgz',
      emailVerified: false,
      mobilePhoneVerified: false,
      ACL: '{"*":{"read":true,"write":true}}',
      is_active: true
    },
    {
      id: '69554f1dab078458c9402af9',
      username: 'admin',
      email: '959855534@qq.com',
      password: 'XF9cGGwR6MW7peYTxJqeC1cYHD6DokUB37iSDdVQxMj2VyDmEiM9r0vxaj8RsHN1/Cz0+tIKrMAzD01ISedhBQ==',
      salt: 'cwbzz4fwlrejndm8bb3hpnkr40oj80myelsarepvpmnp7n09',
      avatar: 'https://lc-gluttony.s3.amazonaws.com/nCNTeAtQVesGL0m9o4jACz3dTTuEvOP5itVJktbe.jpg',
      sessionToken: 'sro5e5d7zdm6ile0prajg2q9q',
      shortId: 'uwyzpd',
      emailVerified: true,
      mobilePhoneVerified: false,
      ACL: '{"*":{"read":true,"write":true}}',
      is_active: true
    },
    {
      id: '6957180554712079f955ffec',
      username: 'apollo',
      email: 'apollo198@qq.com',
      password: 'BUxOZ3GP7g/dFQSOsXdSPS3jSMTmTM92dHg6WOlix17mZ1GyDtpeEK7vMTgr/k+FMHDmQSnk3VtxkNLCO7DrLA==',
      salt: 't9s7822tvsg9jzbc6e9udtcykr5q3ljjl9fzbrg39abcz2xo',
      avatar: 'https://lc-gluttony.s3.amazonaws.com/42F0aJUYCqKfumctXbsQ1cdk4bxY2ABTDFSxAaGi.jpg',
      sessionToken: 'lcfgjfcxeqtbkk7fw7q5ygvpo',
      shortId: 'ikczhy',
      emailVerified: true,
      mobilePhoneVerified: false,
      ACL: '{"*":{"read":true,"write":true}}',
      is_active: true
    }
  ];
  
  for (const user of users) {
    try {
      await pool.execute(
        `INSERT IGNORE INTO users (id, username, email, password, salt, avatar, sessionToken, shortId, emailVerified, mobilePhoneVerified, ACL, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          user.username,
          user.email,
          user.password,
          user.salt,
          user.avatar || null,
          user.sessionToken,
          user.shortId,
          user.emailVerified,
          user.mobilePhoneVerified,
          user.ACL,
          user.is_active
        ]
      );
    } catch (error) {
      console.warn('⚠️  用户数据插入失败（可能已存在）:', user.email, error);
    }
  }
}

/**
 * 获取数据库连接
 */
export async function getConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ 数据库连接成功');
    return connection;
  } catch (error) {
    console.error('❌ 数据库连接失败:', error);
    throw new Error(`数据库连接失败: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 执行查询（带重试机制）
 */
export async function query(sql: string, params?: any[], retries = 3): Promise<any> {
  console.log('Query called with SQL:', sql);
  console.log('Query params:', params, 'type:', typeof params);
  
  for (let i = 0; i < retries; i++) {
    try {
      const [results] = await pool.execute(sql, params);
      return results;
    } catch (error) {
      console.error(`❌ 查询执行失败 (尝试 ${i + 1}/${retries}):`, error);
      
      // 如果是最后一次尝试，抛出错误
      if (i === retries - 1) {
        throw new Error(`查询执行失败: ${error instanceof Error ? error.message : String(error)}`);
      }
      
      // 等待一段时间后重试
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
  
  throw new Error('查询执行失败：重试次数已用尽');
}

/**
 * 测试数据库连接
 */
export async function testConnection(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    return {
      success: true,
      message: '数据库连接成功',
      details: {
        host: dbConfig.host,
        port: dbConfig.port,
        database: dbConfig.database
      }
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ 数据库连接测试失败:', error);
    return {
      success: false,
      message: `数据库连接失败: ${errorMessage}`,
      details: {
        host: dbConfig.host,
        port: dbConfig.port,
        database: dbConfig.database,
        error: errorMessage
      }
    };
  }
}

/**
 * 获取数据库信息
 */
export async function getDatabaseInfo() {
  try {
    const versionResults = await query('SELECT VERSION() as version') as any[];
    const charsetResults = await query('SELECT @@character_set_database as charset') as any[];
    const collationResults = await query('SELECT @@collation_database as collation') as any[];
    
    return {
      version: versionResults[0]?.version,
      charset: charsetResults[0]?.charset,
      collation: collationResults[0]?.collation,
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database
    };
  } catch (error) {
    console.error('❌ 获取数据库信息失败:', error);
    return null;
  }
}

/**
 * 关闭连接池
 */
export async function closePool() {
  try {
    await pool.end();
    console.log('✅ 数据库连接池已关闭');
  } catch (error) {
    console.error('❌ 关闭连接池失败:', error);
  }
}

// 导出连接池，用于需要直接使用连接池的场景
export { pool };

// 默认导出
export default {
  getConnection,
  query,
  testConnection,
  getDatabaseInfo,
  closePool,
  pool
};