// =====================================================
// SQLPub 数据库连接配置
// =====================================================

import mysql from 'mysql2/promise';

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
  connectTimeout: 60000,
  acquireTimeout: 60000,
  timeout: 60000,
  ssl: {
    rejectUnauthorized: false
  }
};

// 创建连接池
const pool = mysql.createPool(poolConfig);

// 获取数据库连接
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

// 执行查询（带重试机制）
export async function query(sql: string, params?: any[], retries = 3): Promise<any> {
  console.log('Query called with SQL:', sql);
  if (params && params.length > 0) {
    console.log('Query params:', params, 'type:', typeof params);
  }

  for (let attempt = 0; attempt < retries; attempt++) {
    const connection = await pool.getConnection();
    try {
      const [results] = await connection.execute(sql, params);
      return results;
    } catch (error) {
      console.error(`查询失败 (尝试 ${attempt + 1}/${retries}):`, error);
      if (attempt === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    } finally {
      connection.release();
    }
  }
  throw new Error('查询失败');
}

// 测试连接
export async function testConnection(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    const connection = await pool.getConnection();
    connection.release();
    return { success: true, message: '数据库连接成功', details: { host: dbConfig.host, database: dbConfig.database } };
  } catch (error: any) {
    return { success: false, message: '数据库连接失败', details: error.message };
  }
}

// 获取数据库信息
export async function getDatabaseInfo(): Promise<{ tables: string[] }> {
  try {
    const connection = await pool.getConnection();
    try {
      const [results] = await connection.execute(
        "SELECT table_name FROM information_schema.tables WHERE table_schema = ?",
        [dbConfig.database]
      );
      const tables = (results as any[]).map(row => row.table_name);
      return { tables };
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取数据库信息失败:', error);
    return { tables: [] };
  }
}
