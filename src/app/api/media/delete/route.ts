import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

const POLLINATIONS_MEDIA_URL = 'https://media.pollinations.ai';
const API_KEY = 'sk_lP8NdaqOKvbNPB8n1ApyB2UQcsVwcT7B';

// 日志记录函数
async function logOperation(
  operationType: string,
  operationDetail: string,
  status: 'success' | 'failed',
  errorMessage?: string,
  relatedId?: string
) {
  try {
    await query(
      'INSERT INTO operation_logs (operation_type, operation_detail, status, error_message, related_id) VALUES (?, ?, ?, ?, ?)',
      [operationType, operationDetail, status, errorMessage || null, relatedId || null]
    );
  } catch (error) {
    console.error('Failed to log operation:', error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'ID is required'
      }, { status: 400 });
    }
    
    // 获取文件记录
    const records = await query(
      'SELECT * FROM media_uploads WHERE id = ? AND is_deleted = FALSE',
      [id]
    ) as any[];
    
    if (records.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'File not found'
      }, { status: 404 });
    }
    
    const record = records[0];
    
    // 删除 Pollinations 上的文件（通过调用 metadata 检查存在性，但 Pollinations 没有直接删除 API）
    // Pollinations Media Storage 没有明确的删除 API，文件会自动过期
    
    // 更新数据库记录为已删除
    const now = new Date();
    await query(
      'UPDATE media_uploads SET is_deleted = TRUE, deleted_at = ? WHERE id = ?',
      [now, id]
    );
    
    // 记录日志
    await logOperation(
      'delete',
      `File marked as deleted: ${record.file_name}`,
      'success',
      undefined,
      id
    );
    
    return NextResponse.json({
      success: true,
      message: 'File deleted successfully'
    });
    
  } catch (error: any) {
    console.error('Delete error:', error);
    await logOperation(
      'delete',
      'Server error during file deletion',
      'failed',
      error.message
    );
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}
