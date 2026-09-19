/**
 * 建表脚本：handsomeboy
 *
 * 用法：node scripts/create-handsomeboy-table.mjs
 *
 * 从 .env.local / 环境变量读取 SQL_* 配置连接 SQLPub 数据库，
 * 创建 handsomeboy 表（已存在则跳过）。凭据不硬编码在脚本里。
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

const fileEnv = readEnvFile(path.resolve(process.cwd(), '.env.local'));
const pick = (k) => fileEnv[k] || process.env[k];

const cfg = {
  host: pick('SQL_HOST'),
  port: parseInt(pick('SQL_PORT') || '3311', 10),
  user: pick('SQL_USER'),
  password: pick('SQL_PASSWORD'),
  database: pick('SQL_DATABASE'),
  charset: 'utf8mb4',
  timezone: '+08:00',
  ssl: { rejectUnauthorized: false },
};

if (!cfg.host || !cfg.user || !cfg.password || !cfg.database) {
  console.error('❌ 缺少数据库配置（SQL_HOST / SQL_USER / SQL_PASSWORD / SQL_DATABASE）');
  process.exit(1);
}

const DDL = `
CREATE TABLE IF NOT EXISTS handsomeboy (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '自增主键',
  name VARCHAR(20) NOT NULL COMMENT '密匙备注',
  \`key\` VARCHAR(64) NOT NULL COMMENT '完整密匙',
  state TINYINT(1) NOT NULL DEFAULT 1 COMMENT '状态 1=使用中 0=停用',
  \`follow\` VARCHAR(255) NOT NULL DEFAULT '[]' COMMENT '允许的 url 索引列表（JSON 文本，如 [0,1]）',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_name (name),
  UNIQUE KEY uk_key (\`key\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='handsomeboy 工作台密匙表';
`;

let conn;
try {
  conn = await mysql.createConnection(cfg);
  console.log(`✅ 已连接 ${cfg.host}:${cfg.port}/${cfg.database}`);
  await conn.query(DDL);
  console.log('✅ 表 handsomeboy 创建完成（或已存在）');

  const [cols] = await conn.query('SHOW COLUMNS FROM handsomeboy');
  console.log('--- 表结构 ---');
  for (const c of cols) {
    console.log(`  ${c.Field}\t${c.Type}\t${c.Null === 'YES' ? 'NULL' : 'NOT NULL'}\t${c.Key}\t${c.Default ?? ''}`);
  }
  const [cnt] = await conn.query('SELECT COUNT(*) AS n FROM handsomeboy');
  console.log(`--- 当前行数：${cnt[0].n} ---`);

  // 幂等种子：把原先硬编码在 /api/forhandsomeboy 里的两个访问码迁入表内，
  // 保证既有调用方不受影响（如不需要可在工作台里删除）。
  const LEGACY_KEYS = [
    ['密匙a82b10aa', 'a82b10aab173bba42a34d33c02c436bd090a367a7d2e29c4d29f12d26cbb5bf5'],
    ['密匙sk71473c', 'sk-71473c9cd0ff097adf6ed619c71d6dc13ca28a34750953889972c161af53'],
  ];
  let seeded = 0;
  for (const [name, key] of LEGACY_KEYS) {
    const [r] = await conn.execute(
      `INSERT IGNORE INTO handsomeboy (name, \`key\`, state, \`follow\`, create_time, update_time)
       VALUES (?, ?, 1, ?, NOW(), NOW())`,
      [name, key, '[0,1]']
    );
    if (r.affectedRows > 0) seeded++;
  }
  console.log(`✅ 种子密匙写入完成（新增 ${seeded} 条）`);

} catch (err) {
  console.error('❌ 建表失败:', err?.message || err);
  process.exitCode = 1;
} finally {
  if (conn) await conn.end();
}
