import { NextRequest } from 'next/server';
import { passthroughAiRequest } from '@/lib/ai-proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/v1/upload —— 上传图片等媒体并返回公开 URL
 * 支持 multipart/form-data(file)、application/json(base64 data)、原始二进制流
 * 返回的 url 可直接作为 image / image[] / image_url 参考图传给生图与编辑接口
 */
export async function POST(request: NextRequest) {
  return passthroughAiRequest(request, {
    target: 'media',
    upstreamPath: '/upload',
    maskMediaOrigin: true,
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    },
  });
}
