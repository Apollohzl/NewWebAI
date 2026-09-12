import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';
import { checkRequestPassword } from '@/lib/handsomeboy';

type Ctx = { params: Promise<{ id: string }> };

/** 解析并校验 id */
function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * PATCH /api/forhandsomeboy/keys/:id
 * Body: { "state": 0 | 1 }   —— 停用/启用
 * 需在请求头携带 x-handsomeboy-password。
 */
export async function PATCH(req: NextRequest, context: Ctx) {
  if (!checkRequestPassword(req)) {
    return NextResponse.json({ success: false, message: '未授权' }, { status: 401 });
  }

  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (id === null) {
      return NextResponse.json({ success: false, message: '无效的 id' }, { status: 400 });
    }

    let body: { state?: unknown } = {};
    try {
      body = await req.json();
    } catch {
      // body 非 JSON
    }

    const raw = body.state;
    let state: number | null = null;
    if (raw === 1 || raw === true || raw === '1' || raw === 'true') state = 1;
    else if (raw === 0 || raw === false || raw === '0' || raw === 'false') state = 0;

    if (state === null) {
      return NextResponse.json({ success: false, message: 'state 只能是 0 或 1' }, { status: 400 });
    }

    const result = (await query(
      'UPDATE handsomeboy SET state = ?, update_time = NOW() WHERE id = ?',
      [state, id]
    )) as { affectedRows?: number };

    if (!result?.affectedRows) {
      return NextResponse.json({ success: false, message: '记录不存在' }, { status: 404 });
    }

    return NextResponse.json({ success: true, state, message: state === 1 ? '已启用' : '已停用' });
  } catch (error) {
    console.error('[forhandsomeboy/keys/:id] PATCH error:', error);
    return NextResponse.json({ success: false, message: '更新失败' }, { status: 500 });
  }
}

/**
 * DELETE /api/forhandsomeboy/keys/:id
 * 需在请求头携带 x-handsomeboy-password。
 */
export async function DELETE(req: NextRequest, context: Ctx) {
  if (!checkRequestPassword(req)) {
    return NextResponse.json({ success: false, message: '未授权' }, { status: 401 });
  }

  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (id === null) {
      return NextResponse.json({ success: false, message: '无效的 id' }, { status: 400 });
    }

    const result = (await query('DELETE FROM handsomeboy WHERE id = ?', [id])) as {
      affectedRows?: number;
    };

    if (!result?.affectedRows) {
      return NextResponse.json({ success: false, message: '记录不存在' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: '已删除' });
  } catch (error) {
    console.error('[forhandsomeboy/keys/:id] DELETE error:', error);
    return NextResponse.json({ success: false, message: '删除失败' }, { status: 500 });
  }
}
