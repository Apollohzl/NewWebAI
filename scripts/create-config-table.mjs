/**
 * 建表脚本：config（通用配置表）
 *
 * 用法：node scripts/create-config-table.mjs
 *
 * 结构：`key`（唯一标识，VARCHAR(191)）+ `value`（不限长度，LONGTEXT）
 * 建表后幂等写入 forhandsomeboyapireturn 配置。
 * 从 .env.local / 环境变量读取 SQL_* 配置，凭据不硬编码。
 */
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

/** 解析 .env.local（只取简单 KEY=VALUE，值去掉首尾引号） */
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
  console.error('❌ 缺少数据库配置（SQL_HOST / SQL_USER / SQL_PASSWORD / SQL_DATABASE）');
  process.exit(1);
}

const DDL = `
CREATE TABLE IF NOT EXISTS config (
  \`key\` VARCHAR(191) NOT NULL COMMENT '配置键',
  \`value\` LONGTEXT NOT NULL COMMENT '配置值（任意内容，不限长度）',
  PRIMARY KEY (\`key\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='通用配置表';
`;

/** 待写入的配置：键 → 值（JSON 文本，数组结构：每项含 url + key1..keyN） */
const CONFIG_KEY = 'forhandsomeboyapireturn';
const CONFIG_VALUE = `[
  {
    "url": "https://api.miofog.top/v1",
    "key1": "sk-71473c9cd0ff097adf6ed619c71d6dc13ca28a34750953889972c161af53a159"
  },
  {
    "url": "https://api.ltzy.top/v1",
    "key1": "sk-f9064ac4c0b5bf1e379f84675332e1ce246d57313af4d286",
    "key2": "sk-2c6e24acd789416211e88e90173f84acbccb6e51f3472e0f",
    "key3": "sk-4a1a80be816af884e6dbbe07561619f50b8e841496ca8fa0",
    "key4": "sk-eb315266b3e161392a2411dee0faf9d7d38a8a052d1977ba"
  }
]`;

let conn;
try {
  conn = await mysql.createConnection(cfg);
  console.log(`✅ 已连接 ${cfg.host}:${cfg.port}/${cfg.database}`);

  await conn.query(DDL);
  console.log('✅ 表 config 创建完成（或已存在）');

  // 幂等写入：存在则更新 value
  const [r] = await conn.execute(
    'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
    [CONFIG_KEY, CONFIG_VALUE]
  );
  console.log(`✅ 配置写入完成：${CONFIG_KEY}（affectedRows=${r.affectedRows}）`);

  const [cols] = await conn.query('SHOW COLUMNS FROM config');
  console.log('--- 表结构 ---');
  for (const c of cols) {
    console.log(`  ${c.Field}\t${c.Type}\t${c.Null === 'YES' ? 'NULL' : 'NOT NULL'}\t${c.Key}`);
  }

  const [rows] = await conn.query('SELECT `key`, LENGTH(`value`) AS len FROM config');
  console.log('--- 当前内容 ---');
  for (const row of rows) console.log(`  ${row.key}\t(${row.len} 字节)`);
} catch (err) {
  console.error('❌ 执行失败:', err?.message || err);
  process.exitCode = 1;
} finally {
  if (conn) await conn.end();
}
