import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';
import { checkRequestPassword, normalizeFollow, parseFollow } from '@/lib/handsomeboy';

/** 备注名最大长度 */
const MAX_NAME_LEN = 20;
/** 密匙最大长度（对应表结构 VARCHAR(64)） */
const MAX_KEY_LEN = 64;
/** 默认每页行数 */
const DEFAULT_PAGE_SIZE = 20;

const SELECT_FIELDS = `
  id, name, \`key\`, state, \`follow\`,
  DATE_FORMAT(create_time, '%Y-%m-%d %H:%i:%s') AS create_time,
  DATE_FORMAT(update_time, '%Y-%m-%d %H:%i:%s') AS update_time
`;

/**
 * GET /api/forhandsomeboy/keys?page=1&pageSize=20&q=关键词
 *
 * 分页返回 handsomeboy 全表数据；q 同时匹配 name 与 key，
 * 排序时 name 命中优先于 key 命中。
 * 需在请求头携带 x-handsomeboy-password。
 */
export async function GET(req: NextRequest) {
  if (!checkRequestPassword(req)) {
    return NextResponse.json({ success: false, message: '未授权' }, { status: 401 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(sp.get('pageSize') || String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
    );
    const q = (sp.get('q') || '').trim();
    const offset = (page - 1) * pageSize;

    let where = '';
    let orderBy = 'create_time DESC, id DESC';
    const countParams: string[] = [];
    const listParams: string[] = [];

    if (q) {
      const like = `%${q}%`;
      where = 'WHERE (name LIKE ? OR `key` LIKE ?)';
      // name 命中排在前（0），key 命中排在后（1）
      orderBy = 'CASE WHEN name LIKE ? THEN 0 ELSE 1 END, create_time DESC, id DESC';
      countParams.push(like, like);
      listParams.push(like, like, like);
    }

    // pageSize / offset 已做整数校验，直接内联以避开 LIMIT 预处理限制
    const countRows = (await query(
      `SELECT COUNT(*) AS total FROM handsomeboy ${where}`,
      countParams
    )) as Array<{ total: number }>;

    const rows = (await query(
      `SELECT ${SELECT_FIELDS} FROM handsomeboy ${where} ORDER BY ${orderBy} LIMIT ${pageSize} OFFSET ${offset}`,
      listParams
    )) as Array<Record<string, unknown>>;

    const total = Number(countRows?.[0]?.total ?? 0);

    // follow 存的是 JSON 文本，输出时解析成索引数组
    const data = rows.map((r) => ({ ...r, follow: parseFollow(r.follow) }));

    return NextResponse.json({
      success: true,
      data,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)) || 1,
    });
  } catch (error) {
    console.error('[forhandsomeboy/keys] GET error:', error);
    return NextResponse.json({ success: false, message: '查询失败' }, { status: 500 });
  }
}

/**
 * POST /api/forhandsomeboy/keys
 * Body: { "name": "备注", "key": "密匙" }
 *
 * 备注名重复 → 409；密匙重复 → 409；否则插入新行（state=1）。
 * 需在请求头携带 x-handsomeboy-password。
 */
export async function POST(req: NextRequest) {
  if (!checkRequestPassword(req)) {
    return NextResponse.json({ success: false, message: '未授权' }, { status: 401 });
  }

  try {
    let body: { name?: unknown; key?: unknown; follow?: unknown } = {};
    try {
      body = await req.json();
    } catch {
      // body 非 JSON
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const key = typeof body.key === 'string' ? body.key.trim() : '';

    if (!name) {
      return NextResponse.json({ success: false, message: '备注名不能为空' }, { status: 400 });
    }
    if (name.length > MAX_NAME_LEN) {
      return NextResponse.json(
        { success: false, message: `备注名不能超过 ${MAX_NAME_LEN} 个字符` },
        { status: 400 }
      );
    }
    if (!key) {
      return NextResponse.json({ success: false, message: '密匙不能为空' }, { status: 400 });
    }
    if (key.length > MAX_KEY_LEN) {
      return NextResponse.json(
        { success: false, message: `密匙不能超过 ${MAX_KEY_LEN} 个字符` },
        { status: 400 }
      );
    }

    // follow：允许的 url 索引列表，缺省为空数组
    const follow = normalizeFollow(body.follow);
    if (follow === null) {
      return NextResponse.json(
        { success: false, message: 'follow 必须是索引数组或 JSON 数组字符串' },
        { status: 400 }
      );
    }

    // 备注名查重
    const dupName = (await query('SELECT id FROM handsomeboy WHERE name = ? LIMIT 1', [name])) as Array<{
      id: number;
    }>;
    if (Array.isArray(dupName) && dupName.length > 0) {
      return NextResponse.json({ success: false, message: '备注名已存在' }, { status: 409 });
    }

    try {
      const result = (await query(
        'INSERT INTO handsomeboy (name, `key`, state, `follow`, create_time, update_time) VALUES (?, ?, 1, ?, NOW(), NOW())',
        [name, key, follow]
      )) as { insertId?: number };

      return NextResponse.json({ success: true, id: result?.insertId ?? null, message: '创建成功' });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'ER_DUP_ENTRY') {
        return NextResponse.json({ success: false, message: '密匙已存在' }, { status: 409 });
      }
      throw err;
    }
  } catch (error) {
    console.error('[forhandsomeboy/keys] POST error:', error);
    return NextResponse.json({ success: false, message: '创建失败' }, { status: 500 });
  }
}
