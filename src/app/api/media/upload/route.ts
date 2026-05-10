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

// 获取媒体类型
function getMediaType(contentType: string): 'image' | 'audio' | 'video' {
  if (contentType.startsWith('image/')) return 'image';
  if (contentType.startsWith('audio/')) return 'audio';
  if (contentType.startsWith('video/')) return 'video';
  return 'image'; // 默认类型
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({
        success: false,
        error: 'File is required'
      }, { status: 400 });
    }
    
    // 检查文件大小 (最大 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({
        success: false,
        error: 'File too large. Maximum size is 10MB.'
      }, { status: 413 });
    }
    
    // 准备上传到 Pollinations
    const pollinationsFormData = new FormData();
    pollinationsFormData.append('file', file);
    
    // 调用 Pollinations Media Storage API
    const uploadResponse = await fetch(`${POLLINATIONS_MEDIA_URL}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`
      },
      body: pollinationsFormData
    });
    
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      await logOperation(
        'upload',
        `Failed to upload file: ${file.name}`,
        'failed',
        errorText
      );
      return NextResponse.json({
        success: false,
        error: 'Failed to upload file to Pollinations',
        details: errorText
      }, { status: uploadResponse.status });
    }
    
    const uploadResult = await uploadResponse.json();
    
    // 计算删除时间（上传时间 + 20分钟）
    const now = new Date();
    const deleteAt = new Date(now.getTime() + 20 * 60 * 1000);
    
    // 生成记录 ID
    const recordId = `media_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // 获取媒体类型
    const mediaType = getMediaType(uploadResult.contentType || file.type);
    
    // 保存到数据库
    await query(
      `INSERT INTO media_uploads 
       (id, file_hash, file_url, file_name, file_type, file_size, media_type, uploaded_at, delete_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        recordId,
        uploadResult.id,
        uploadResult.url,
        file.name,
        uploadResult.contentType || file.type,
        file.size,
        mediaType,
        now,
        deleteAt
      ]
    );
    
    // 记录日志
    await logOperation(
      'upload',
      `File uploaded successfully: ${file.name} (${file.size} bytes)`,
      'success',
      undefined,
      recordId
    );
    
    return NextResponse.json({
      success: true,
      data: {
        id: recordId,
        pollinationsId: uploadResult.id,
        url: uploadResult.url,
        fileName: file.name,
        contentType: uploadResult.contentType || file.type,
        size: file.size,
        mediaType: mediaType,
        uploadedAt: now.toISOString(),
        deleteAt: deleteAt.toISOString(),
        duplicate: uploadResult.duplicate
      }
    });
    
  } catch (error: any) {
    console.error('Upload error:', error);
    await logOperation(
      'upload',
      'Server error during file upload',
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

// 获取上传文件列表
export async function GET() {
  try {
    const results = await query(
      `SELECT * FROM media_uploads 
       WHERE is_deleted = FALSE 
       ORDER BY uploaded_at DESC`
    );
    
    return NextResponse.json({
      success: true,
      data: results
    });
  } catch (error: any) {
    console.error('Get list error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}
