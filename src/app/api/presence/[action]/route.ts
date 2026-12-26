// 番茄钟「实时专注同行」Presence API —— 复用 hzliflow 已绑定的 SQLPub MySQL
// 路径：/api/presence/heartbeat | /api/presence/online | /api/presence/leave
// 存储：table `toy_presence`（首次访问自动建表，幂等）；45s 心跳 TTL
import { query } from '@/lib/sql';

export const dynamic = 'force-dynamic';

const TTL = 45000;
const TABLE = 'toy_presence';

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
};

let tableReady: Promise<void> | null = null;
function ensureTable() {
  if (!tableReady) {
    tableReady = query(
      `CREATE TABLE IF NOT EXISTS ${TABLE} (
        room VARCHAR(64) NOT NULL,
        uid VARCHAR(64) NOT NULL,
        avatar VARCHAR(512) NOT NULL DEFAULT '',
        nickname VARCHAR(64) NOT NULL DEFAULT '',
        mode VARCHAR(16) NOT NULL DEFAULT 'focus',
        focusing TINYINT(1) NOT NULL DEFAULT 1,
        heartbeat BIGINT NOT NULL,
        PRIMARY KEY (room, uid),
        INDEX idx_room_hb (room, heartbeat)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      []
    ).then(() => undefined).catch(e => { tableReady = null; throw e; });
  }
  return tableReady;
}

function parseBody(raw: unknown): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    // sendBeacon 发来的是 text/plain JSON 字符串
    try { return JSON.parse(raw); } catch { return {}; }
  }
  if (typeof raw === 'object') return raw as Record<string, any>;
  return {};
}

function cleanUrl(u: unknown): string {
  const s = String(u || '');
  return /^(https?:)?\/\//.test(s) ? s.slice(0, 512) : '';
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: CORS });
}

function dispatch(
  method: string,
  action: string,
  room: string,
  body: Record<string, any>,
  q: (sql: string, params?: any[]) => Promise<any>,
  now: number
): Promise<{ status: number; data: unknown }> {
  const cutoff = now - TTL;
  if (action === 'heartbeat' && method === 'POST') {
    const id = String(body.id || '').slice(0, 64);
    if (!id) return Promise.resolve({ status: 400, data: { error: 'need id' } });
    const avatar = cleanUrl(body.avatar);
    const nickname = String(body.nickname || '匿名专注者').slice(0, 32);
    const mode = ['focus', 'short', 'long'].includes(body.mode) ? body.mode : 'focus';
    const focusing = body.focusing !== false ? 1 : 0;
    return q(
      `INSERT INTO ${TABLE} (room, uid, avatar, nickname, mode, focusing, heartbeat)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         avatar=VALUES(avatar), nickname=VALUES(nickname), mode=VALUES(mode),
         focusing=VALUES(focusing), heartbeat=VALUES(heartbeat)`,
      [room, id, avatar, nickname, mode, focusing, now]
    ).then(() => q(`DELETE FROM ${TABLE} WHERE room=? AND heartbeat<?`, [room, cutoff]))
     .then(() => ({ status: 200, data: { ok: true } }));
  }

  if (action === 'online' && method === 'GET') {
    return q(`DELETE FROM ${TABLE} WHERE room=? AND heartbeat<?`, [room, cutoff])
      .then(() => q(
        `SELECT uid, avatar, nickname, mode, focusing FROM ${TABLE}
         WHERE room=? AND heartbeat>=? ORDER BY heartbeat DESC LIMIT 200`,
        [room, cutoff]
      ))
      .then((rows: any[]) => ({
        status: 200,
        data: {
          users: (rows || []).map(r => ({
            id: r.uid,
            avatar: r.avatar || '',
            nickname: r.nickname || '匿名专注者',
            mode: r.mode || 'focus',
            focusing: r.focusing !== 0
          }))
        }
      }));
  }

  if (action === 'leave' && method === 'POST') {
    const id = String(body.id || '').slice(0, 64);
    if (!id) return Promise.resolve({ status: 200, data: { ok: true } });
    return q(`DELETE FROM ${TABLE} WHERE room=? AND uid=?`, [room, id])
      .then(() => ({ status: 200, data: { ok: true } }));
  }

  return Promise.resolve({ status: 404, data: { error: 'not found' } });
}

async function handle(req: Request, ctx: { params: Promise<{ action: string }> }) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const { action } = await ctx.params;
  const url = new URL(req.url);
  let room = String(url.searchParams.get('room') || 'pomodoro-focus').slice(0, 64);

  let body: Record<string, any> = {};
  if (req.method === 'POST') {
    const text = await req.text();
    body = parseBody(text);
    // heartbeat/leave 的 room 放在 body 里，优先采用
    if (body.room) room = String(body.room).slice(0, 64);
  }

  try {
    await ensureTable();
    const out = await dispatch(req.method || '', action, room, body, query, Date.now());
    return json(out.data, out.status);
  } catch (e: any) {
    console.error('[presence] error:', e);
    return json({ error: 'server_error', message: String(e && e.message || e) }, 500);
  }
}

export const GET = handle;
export const POST = handle;
export const OPTIONS = handle;
