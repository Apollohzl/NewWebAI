// vpet 模型列表：用用户 Key 拉取官方 text/image/audio 模型 + 静态视频模型
import { NextRequest } from 'next/server';
import { POLLINATIONS_BASE, getUserKey, missingKeyResponse } from '@/lib/vpet/server';
import { videoModels } from '@/config/videoModels';

export async function GET(request: NextRequest) {
  const apiKey = getUserKey(request);
  if (!apiKey) return missingKeyResponse();

  try {
    const [textRes, imageRes, audioRes] = await Promise.all([
      fetch(`${POLLINATIONS_BASE}/text/models`, {
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      }),
      fetch(`${POLLINATIONS_BASE}/image/models?key=${encodeURIComponent(apiKey)}`),
      fetch(`${POLLINATIONS_BASE}/audio/models`, {
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      }),
    ]);

    const text = textRes.ok ? await textRes.json() : [];
    const image = imageRes.ok ? await imageRes.json() : [];
    const audio = audioRes.ok ? await audioRes.json() : [];

    return Response.json({
      success: true,
      data: { text, image, audio, video: videoModels },
    });
  } catch (error: any) {
    return Response.json(
      { success: false, error: 'models_error', message: error.message },
      { status: 500 }
    );
  }
}
