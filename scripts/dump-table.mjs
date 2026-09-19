/**
 * 导出指定表的全部内容
 *
 * 用法：node scripts/dump-table.mjs <表名>
 * 例：  node scripts/dump-table.mjs handsomeboy
 *
 * 从 .env.local / 环境变量读取 SQL_* 配置，凭据不硬编码。
 * 表名仅允许字母数字下划线，防止注入。
 */
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const table = process.argv[2];
if (!table || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) {
  console.error('用法：node scripts/dump-table.mjs <表名>（表名仅限字母/数字/下划线）');
  process.exit(1);
}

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
  console.log(`✅ 已连接 ${cfg.host}:${cfg.port}/${cfg.database}，导出表 ${table}\n`);

  const [rows] = await conn.query(`SELECT * FROM \`${table}\``);
  console.log(`共 ${rows.length} 行\n`);

  if (rows.length > 0) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    console.log('（表为空）');
  }
} catch (err) {
  console.error('❌ 查询失败:', err?.message || err);
  process.exitCode = 1;
} finally {
  if (conn) await conn.end();
}
