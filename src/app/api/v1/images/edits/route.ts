import { NextRequest } from 'next/server';
import { passthroughAiRequest } from '@/lib/ai-proxy';
import { scheduleImageGenerationLog } from '@/lib/ai-image-logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST /api/v1/images/edits —— OpenAI 兼容图片编辑，请求与响应全量透传 */
export async function POST(request: NextRequest) {
  return passthroughAiRequest(request, {
    upstreamPath: '/v1/images/edits',
    maskMediaOrigin: true,
    restoreReferenceImages: true,
    onSuccess: ({ model, responseText }) => scheduleImageGenerationLog(model, responseText),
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
