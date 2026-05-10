import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');
    const operationType = searchParams.get('type');
    const status = searchParams.get('status');
    
    let sql = 'SELECT * FROM operation_logs';
    const params: any[] = [];
    const conditions: string[] = [];
    
    if (operationType) {
      conditions.push('operation_type = ?');
      params.push(operationType);
    }
    
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    
    // MySQL2需要字符串形式的数字参数
    const limitStr = String(limit);
    const offsetStr = String(offset);
    params.push(limitStr, offsetStr);
    
    const results = await query(sql, params);
    
    let countSql = 'SELECT COUNT(*) as total FROM operation_logs';
    const countParams: any[] = [];
    
    if (conditions.length > 0) {
      countSql += ' WHERE ' + conditions.join(' AND ');
      countParams.push(...params.slice(0, -2));
    }
    
    const countResults = await query(countSql, countParams) as any[];
    
    return NextResponse.json({
      success: true,
      data: results,
      pagination: {
        total: countResults[0]?.total || 0,
        limit: limit,
        offset: offset
      }
    });
    
  } catch (error: any) {
    console.error('Get logs error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const olderThan = searchParams.get('olderThan');
    
    if (id) {
      await query('DELETE FROM operation_logs WHERE id = ?', [id]);
      return NextResponse.json({
        success: true,
        message: 'Log deleted successfully'
      });
    } else if (olderThan) {
      await query('DELETE FROM operation_logs WHERE created_at < ?', [olderThan]);
      return NextResponse.json({
        success: true,
        message: 'Old logs deleted successfully'
      });
    } else {
      return NextResponse.json({
        success: false,
        error: 'ID or olderThan parameter is required'
      }, { status: 400 });
    }
    
  } catch (error: any) {
    console.error('Delete logs error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}
