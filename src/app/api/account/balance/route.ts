import { NextRequest } from 'next/server';
import { passthroughAiRequest } from '@/lib/ai-proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/account/balance —— 账户余额查询，自动附带 free_key 的 Bearer 鉴权，响应原样透传 */
export async function GET(request: NextRequest) {
  return passthroughAiRequest(request, { upstreamPath: '/account/balance' });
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
