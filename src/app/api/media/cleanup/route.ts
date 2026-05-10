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

export async function POST(request: NextRequest) {
  try {
    const now = new Date();
    
    // 获取所有过期但未删除的文件
    const expiredRecords = await query(
      `SELECT * FROM media_uploads 
       WHERE delete_at <= ? 
       AND is_deleted = FALSE
       ORDER BY uploaded_at ASC`,
      [now]
    ) as any[];
    
    if (expiredRecords.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No expired files to clean up',
        count: 0
      });
    }
    
    // 记录清理任务开始 - 标记为服务器自动执行
    await logOperation(
      'cleanup',
      `[Server Auto] 开始清理过期文件，共 ${expiredRecords.length} 个文件需要处理`,
      'success'
    );
    
    let successCount = 0;
    let failedCount = 0;
    
    // 处理每个过期文件
    for (const record of expiredRecords) {
      try {
        // Pollinations 会自动处理文件过期，但我们更新数据库记录
        await query(
          'UPDATE media_uploads SET is_deleted = TRUE, deleted_at = ? WHERE id = ?',
          [now, record.id]
        );
        
        successCount++;
        
        // 记录成功清理 - 标记为服务器自动执行
        await logOperation(
          'cleanup',
          `[Server Auto] 成功自动删除过期文件: ${record.file_name} (ID: ${record.id})`,
          'success',
          undefined,
          record.id
        );
        
      } catch (error: any) {
        failedCount++;
        console.error(`Failed to cleanup file ${record.id}:`, error);
        // 记录清理失败 - 标记为服务器自动执行
        await logOperation(
          'cleanup',
          `[Server Auto] 自动删除过期文件失败: ${record.file_name} (ID: ${record.id})`,
          'failed',
          error.message,
          record.id
        );
      }
    }
    
    // 记录清理任务完成 - 标记为服务器自动执行
    await logOperation(
      'cleanup',
      `[Server Auto] 清理任务完成。成功: ${successCount}, 失败: ${failedCount}`,
      'success'
    );
    
    return NextResponse.json({
      success: true,
      message: 'Cleanup completed',
      total: expiredRecords.length,
      successCount: successCount,
      failed: failedCount,
      timestamp: now.toISOString()
    });
    
  } catch (error: any) {
    console.error('Cleanup error:', error);
    // 记录服务器错误 - 标记为服务器自动执行
    await logOperation(
      'cleanup',
      `[Server Auto] 清理任务执行失败: ${error.message}`,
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

// 获取清理统计信息
export async function GET() {
  try {
    const now = new Date();
    
    // 获取即将过期的文件统计
    const soonExpire = await query(
      `SELECT COUNT(*) as count FROM media_uploads 
       WHERE delete_at > ? 
       AND delete_at <= DATE_ADD(?, INTERVAL 30 MINUTE)
       AND is_deleted = FALSE`,
      [now, now]
    ) as any[];
    
    // 获取已过期但未删除的文件统计
    const expired = await query(
      `SELECT COUNT(*) as count FROM media_uploads 
       WHERE delete_at <= ? 
       AND is_deleted = FALSE`,
      [now]
    ) as any[];
    
    // 获取总文件数
    const total = await query(
      `SELECT COUNT(*) as count FROM media_uploads`,
      []
    ) as any[];
    
    return NextResponse.json({
      success: true,
      data: {
        total: total[0]?.count || 0,
        expired: expired[0]?.count || 0,
        soonExpire: soonExpire[0]?.count || 0,
        timestamp: now.toISOString()
      }
    });
    
  } catch (error: any) {
    console.error('Get stats error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}
