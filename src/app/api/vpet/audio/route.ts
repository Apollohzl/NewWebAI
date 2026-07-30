// vpet 音频：用用户 Key 调官方 /audio/{prompt}（TTS / 音乐生成）
import { NextRequest } from 'next/server';
import { POLLINATIONS_BASE, getUserKey, missingKeyResponse } from '@/lib/vpet/server';

const TTS_MODELS = ['elevenlabs', 'qwen-tts', 'qwen-tts-instruct'];
const MUSIC_MODELS = ['elevenmusic', 'acestep'];

export async function POST(request: NextRequest) {
  const apiKey = getUserKey(request);
  if (!apiKey) return missingKeyResponse();

  try {
    const body = await request.json();
    const {
      model = 'elevenlabs',
      text,
      input,
      voice = 'alloy',
      speed,
      response_format = 'mp3',
      temperature,
      seed,
      duration,
      style,
    } = body;

    const prompt = text || input;
    if (!prompt) {
      return Response.json(
        { success: false, error: 'missing_text', message: 'text 或 input 参数是必需的' },
        { status: 400 }
      );
    }

    const isTTS = TTS_MODELS.includes(model);
    const isMusic = MUSIC_MODELS.includes(model);
    if (!isTTS && !isMusic) {
      return Response.json(
        { success: false, error: 'invalid_model', message: `不支持的音频模型: ${model}` },
        { status: 400 }
      );
    }

    const params = new URLSearchParams();
    params.set('key', apiKey);
    params.set('model', model);
    if (isTTS) {
      params.set('voice', voice);
      if (speed) params.set('speed', String(speed));
      params.set('response_format', response_format);
      if (temperature) params.set('temperature', String(temperature));
      if (seed !== undefined && seed !== null && seed !== -1) params.set('seed', String(seed));
    } else {
      if (duration) params.set('duration', String(duration));
      if (seed !== undefined && seed !== null && seed !== -1) params.set('seed', String(seed));
      if (temperature) params.set('temperature', String(temperature));
      if (style) params.set('style', style);
    }

    const audioUrl = `${POLLINATIONS_BASE}/audio/${encodeURIComponent(prompt)}?${params.toString()}`;
    const response = await fetch(audioUrl);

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
    const mimeType = response.headers.get('content-type') || 'audio/mpeg';

    return Response.json({
      success: true,
      data: {
        audioData: `data:${mimeType};base64,${base64Data}`,
        audioUrl,
        model,
        text: prompt,
        voice: isTTS ? voice : undefined,
        speed,
        response_format,
        temperature,
        seed,
        duration,
        style,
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
