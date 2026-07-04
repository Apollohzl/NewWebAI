import { NextRequest, NextResponse } from 'next/server';

const POLLINATIONS_MEDIA_URL = 'https://media.pollinations.ai';
const API_KEY = 'sk_lP8NdaqOKvbNPB8n1ApyB2UQcsVwcT7B';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    // 获取 API_Key 参数，如果存在且不为空则使用，否则使用默认值
    const apiKeyParam = formData.get('API_Key') as string | null;
    const apiKey = apiKeyParam && apiKeyParam.trim() !== '' ? apiKeyParam : API_KEY;
    
    if (!file) {
      return NextResponse.json({
        success: false,
        error: 'No file provided'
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
    
    // 检查文件类型
    const allowedTypes = ['image/', 'audio/', 'video/'];
    const isAllowed = allowedTypes.some(type => file.type.startsWith(type));
    
    if (!isAllowed) {
      return NextResponse.json({
        success: false,
        error: 'Invalid file type. Only images, audio, and video are allowed.'
      }, { status: 400 });
    }
    
    // 准备上传到 Pollinations
    const pollinationsFormData = new FormData();
    pollinationsFormData.append('file', file);
    
    // 调用 Pollinations Media Storage API
    const uploadResponse = await fetch(`${POLLINATIONS_MEDIA_URL}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: pollinationsFormData
    });
    
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      return NextResponse.json({
        success: false,
        error: 'Failed to upload file to storage',
        details: errorText
      }, { status: uploadResponse.status });
    }
    
    const uploadResult = await uploadResponse.json();
    
    // 返回上传结果
    return NextResponse.json({
      success: true,
      data: {
        id: uploadResult.id,
        url: uploadResult.url,
        fileName: file.name,
        contentType: uploadResult.contentType || file.type,
        size: file.size,
        duplicate: uploadResult.duplicate
      }
    });
    
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}
