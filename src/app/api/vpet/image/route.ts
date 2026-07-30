// vpet 绘画：用用户 Key 调官方 /image/{prompt}，自动翻译中文提示词
import { NextRequest } from 'next/server';
import { translateToEnglish } from '@/services/translate';
import { POLLINATIONS_BASE, getUserKey, missingKeyResponse } from '@/lib/vpet/server';

export async function POST(request: NextRequest) {
  const apiKey = getUserKey(request);
  if (!apiKey) return missingKeyResponse();

  try {
    const body = await request.json();
    const {
      prompt,
      model = 'flux',
      width = 1024,
      height = 1024,
      seed,
      enhance = false,
      negative_prompt = 'worst quality, blurry',
      safe = false,
      quality = 'medium',
      transparent = false,
      nologo = true,
    } = body;

    if (!prompt) {
      return Response.json(
        { success: false, error: 'missing_prompt', message: 'prompt 参数是必需的' },
        { status: 400 }
      );
    }

    const translatedPrompt = await translateToEnglish(prompt);
    const translatedNegative = negative_prompt
      ? await translateToEnglish(negative_prompt)
      : 'worst quality, blurry';

    const params = new URLSearchParams();
    params.set('key', apiKey);
    params.set('model', model);
    params.set('width', String(width));
    params.set('height', String(height));
    params.set('enhance', String(enhance));
    params.set('negative_prompt', translatedNegative);
    params.set('safe', String(safe));
    params.set('quality', quality);
    params.set('transparent', String(transparent));
    params.set('nologo', String(nologo));
    if (seed !== undefined && seed !== null && seed !== -1) params.set('seed', String(seed));

    const imageUrl = `${POLLINATIONS_BASE}/image/${encodeURIComponent(translatedPrompt)}?${params.toString()}`;
    const response = await fetch(imageUrl);

    if (!response.ok) {
      const errorText = await response.text();
      return Response.json(
        {
          success: false,
          error: 'ai_service_error',
          message: `请求失败，状态码: ${response.status}`,
          details: errorText,
        },
        { status: response.status }
      );
    }

    const dataBuffer = await response.arrayBuffer();
    const base64Data = Buffer.from(dataBuffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/png';

    return Response.json({
      success: true,
      data: {
        imageData: `data:${mimeType};base64,${base64Data}`,
        imageUrl,
        prompt,
        translatedPrompt,
        model,
        width,
        height,
        seed,
        enhance,
        negative_prompt,
        safe,
        quality,
        transparent,
        mimeType,
      },
    });
  } catch (error: any) {
    return Response.json(
      { success: false, error: 'internal_error', message: error.message },
      { status: 500 }
    );
  }
}
