/**
 * 迁移脚本：给 handsomeboy 表新增 follow 列
 *
 * 用法：node scripts/add-handsomeboy-follow-column.mjs
 *
 * - follow 存 JSON 文本（索引列表，如 [0,1]），对应 config.forhandsomeboyapireturn 数组中允许的 url 索引
 * - 幂等：列已存在则跳过 ALTER
 * - 执行后把所有已存在行的 follow 置为 [0,1]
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

const DEFAULT_FOLLOW = '[0,1]';

let conn;
try {
  conn = await mysql.createConnection(cfg);
  console.log(`✅ 已连接 ${cfg.host}:${cfg.port}/${cfg.database}`);

  // 1. 列是否已存在
  const [cols] = await conn.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = ? AND table_name = 'handsomeboy' AND column_name = 'follow'`,
    [cfg.database]
  );

  if (cols.length > 0) {
    console.log('ℹ️  follow 列已存在，跳过 ALTER');
  } else {
    await conn.query(
      "ALTER TABLE handsomeboy ADD COLUMN `follow` VARCHAR(255) NOT NULL DEFAULT '[]' COMMENT '允许的 url 索引列表（JSON 文本，如 [0,1]）'"
    );
    console.log('✅ follow 列新增完成');
  }

  // 2. 所有已存在行的 follow 置为 [0,1]
  const [upd] = await conn.execute('UPDATE handsomeboy SET `follow` = ?', [DEFAULT_FOLLOW]);
  console.log(`✅ 已把所有行 follow 置为 ${DEFAULT_FOLLOW}（影响 ${upd.affectedRows} 行）`);

  // 3. 输出结果
  const [rows] = await conn.query('SELECT id, name, state, `follow` FROM handsomeboy ORDER BY id');
  console.log('--- 当前数据 ---');
  for (const r of rows) {
    console.log(`  id=${r.id}\tname=${r.name}\tstate=${r.state}\tfollow=${r.follow}`);
  }

  const [cols2] = await conn.query('SHOW COLUMNS FROM handsomeboy');
  console.log('--- 表结构 ---');
  console.log('  ' + cols2.map((c) => c.Field).join(' | '));
} catch (err) {
  console.error('❌ 迁移失败:', err?.message || err);
  process.exitCode = 1;
} finally {
  if (conn) await conn.end();
}
