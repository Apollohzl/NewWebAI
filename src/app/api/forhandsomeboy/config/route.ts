import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';
import { checkRequestPassword } from '@/lib/handsomeboy';

/** 默认操作的配置键 */
const DEFAULT_CONFIG_KEY = 'forhandsomeboyapireturn';

/** 读取配置原始值；不存在返回 null */
async function readConfigValue(key: string): Promise<string | null> {
  const rows = (await query('SELECT `value` FROM config WHERE `key` = ? LIMIT 1', [key])) as Array<{
    value: string;
  }>;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows[0].value;
}

/**
 * GET /api/forhandsomeboy/config?key=forhandsomeboyapireturn
 *
 * 读取 config 表中指定 key 的 value。
 * 返回 { success, key, raw（原始字符串）, data（解析后的 JSON，解析失败为 null）, parseError }
 * 需在请求头携带 x-handsomeboy-password。
 */
export async function GET(req: NextRequest) {
  if (!checkRequestPassword(req)) {
    return NextResponse.json({ success: false, message: '未授权' }, { status: 401 });
  }

  try {
    const key = (req.nextUrl.searchParams.get('key') || DEFAULT_CONFIG_KEY).trim();
    if (!key) {
      return NextResponse.json({ success: false, message: '缺少 key' }, { status: 400 });
    }

    const raw = await readConfigValue(key);
    if (raw === null) {
      return NextResponse.json({ success: false, message: '配置不存在' }, { status: 404 });
    }

    let data: unknown = null;
    let parseError = false;
    try {
      data = JSON.parse(raw);
    } catch {
      parseError = true;
    }

    return NextResponse.json({ success: true, key, raw, data, parseError });
  } catch (error) {
    console.error('[forhandsomeboy/config] GET error:', error);
    return NextResponse.json({ success: false, message: '读取配置失败' }, { status: 500 });
  }
}

/**
 * PUT /api/forhandsomeboy/config
 * Body: { "key"?: string, "value": string | object }
 *
 * value 传字符串时必须是合法 JSON；传对象时自动格式化。
 * 通过 UPSERT 写入/更新 config 表。
 * 需在请求头携带 x-handsomeboy-password。
 */
export async function PUT(req: NextRequest) {
  if (!checkRequestPassword(req)) {
    return NextResponse.json({ success: false, message: '未授权' }, { status: 401 });
  }

  try {
    let body: { key?: unknown; value?: unknown } = {};
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ success: false, message: '请求体不是合法 JSON' }, { status: 400 });
    }

    const key =
      typeof body.key === 'string' && body.key.trim() ? body.key.trim() : DEFAULT_CONFIG_KEY;

    let value: string;
    if (typeof body.value === 'string') {
      value = body.value;
    } else if (body.value !== undefined && body.value !== null) {
      value = JSON.stringify(body.value, null, 2);
    } else {
      return NextResponse.json({ success: false, message: '缺少 value' }, { status: 400 });
    }

    // 校验 value 必须是合法 JSON，避免写入后发放接口解析失败
    try {
      JSON.parse(value);
    } catch {
      return NextResponse.json({ success: false, message: 'value 不是合法的 JSON' }, { status: 400 });
    }

    await query(
      'INSERT INTO config (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
      [key, value]
    );

    return NextResponse.json({ success: true, key, message: '保存成功' });
  } catch (error) {
    console.error('[forhandsomeboy/config] PUT error:', error);
    return NextResponse.json({ success: false, message: '保存配置失败' }, { status: 500 });
  }
}
