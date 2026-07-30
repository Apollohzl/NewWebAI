// vpet 视频：用用户 Key 调官方 /video/{prompt}
import { NextRequest } from 'next/server';
import { translateToEnglish } from '@/services/translate';
import { POLLINATIONS_BASE, getUserKey, missingKeyResponse } from '@/lib/vpet/server';

export async function POST(request: NextRequest) {
  const apiKey = getUserKey(request);
  if (!apiKey) return missingKeyResponse();

  try {
    const body = await request.json();
    const { prompt, model, width, height, duration, seed, audio, image } = body;

    if (!prompt) {
      return Response.json(
        { success: false, error: 'missing_prompt', message: 'prompt 参数是必需的' },
        { status: 400 }
      );
    }

    const translatedPrompt = await translateToEnglish(prompt);

    const params = new URLSearchParams();
    params.set('key', apiKey);
    if (model) params.set('model', model);
    if (width) params.set('width', String(width));
    if (height) params.set('height', String(height));
    if (duration) params.set('duration', String(duration));
    if (seed !== undefined && seed !== null && seed !== -1) params.set('seed', String(seed));
    if (audio) params.set('audio', 'true');
    if (image) params.set('image', image);

    const url = `${POLLINATIONS_BASE}/video/${encodeURIComponent(translatedPrompt)}?${params.toString()}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    if (!response.ok) {
      let errBody: any = await response.text();
      try { errBody = JSON.parse(errBody); } catch { /* keep text */ }
      return Response.json(
        { success: false, error: 'ai_service_error', message: `请求失败，状态码: ${response.status}`, details: errBody },
        { status: response.status }
      );
    }

    const contentType = response.headers.get('content-type') || '';

    // 返回 JSON（含 b64_json）
    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (data.b64_json) {
        return Response.json({
          success: true,
          data: { url: `data:video/mp4;base64,${data.b64_json}`, raw: data },
        });
      }
      return Response.json({ success: true, data });
    }

    // 返回二进制视频
    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return Response.json({
      success: true,
      data: { url: `data:video/mp4;base64,${base64}` },
    });
  } catch (error: any) {
    return Response.json(
      { success: false, error: 'internal_error', message: error.message },
      { status: 500 }
    );
  }
}
