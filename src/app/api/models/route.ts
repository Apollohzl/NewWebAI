import { NextRequest } from 'next/server';
import { passthroughAiRequest } from '@/lib/ai-proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/models —— 图片与视频模型列表，转发上游 /image/models，直接透传客户端 Bearer 鉴权，查询参数全量透传 */
export async function GET(request: NextRequest) {
  return passthroughAiRequest(request, { upstreamPath: '/image/models' });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    },
  });
}
