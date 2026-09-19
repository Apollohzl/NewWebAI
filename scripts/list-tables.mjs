/**
 * 列出数据库全部表（含行数与备注）
 *
 * 用法：node scripts/list-tables.mjs
 * 从 .env.local / 环境变量读取 SQL_* 配置，凭据不硬编码。
 */
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

function readEnvFile(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (/^\s*#/.test(line) || !line.trim()) continue;
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

const env = { ...readEnvFile(path.resolve(process.cwd(), '.env.local')) };
for (const [k, v] of Object.entries(process.env)) if (!(k in env)) env[k] = v;

const cfg = {
  host: env.SQL_HOST,
  port: parseInt(env.SQL_PORT || '3311', 10),
  user: env.SQL_USER,
  password: env.SQL_PASSWORD,
  database: env.SQL_DATABASE,
  charset: 'utf8mb4',
  timezone: '+08:00',
  ssl: { rejectUnauthorized: false },
};

if (!cfg.host || !cfg.user || !cfg.password || !cfg.database) {
  console.error('❌ 缺少数据库配置（SQL_*）');
  process.exit(1);
}

let conn;
try {
  conn = await mysql.createConnection(cfg);
  console.log(`✅ 已连接 ${cfg.host}:${cfg.port}/${cfg.database}\n`);

  const [tables] = await conn.query(
    `SELECT table_name AS name, table_rows AS approx_rows, table_comment AS comment
     FROM information_schema.tables
     WHERE table_schema = ?
     ORDER BY table_name`,
    [cfg.database]
  );

  if (tables.length === 0) {
    console.log('（该库没有任何表）');
  }

  console.log(`共 ${tables.length} 张表：\n`);
  console.log('表名'.padEnd(28) + '行数(约)'.padEnd(12) + '备注');
  console.log('-'.repeat(60));

  for (const t of tables) {
    // information_schema 的行数是估算值，逐表取精确行数
    let exact = '';
    try {
      const [r] = await conn.query(`SELECT COUNT(*) AS n FROM \`${t.name}\``);
      exact = String(r[0].n);
    } catch {
      exact = '?';
    }
    console.log(
      String(t.name).padEnd(28) + exact.padEnd(12) + (t.comment || '')
    );
  }
} catch (err) {
  console.error('❌ 查询失败:', err?.message || err);
  process.exitCode = 1;
} finally {
  if (conn) await conn.end();
}
