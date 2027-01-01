import { NextResponse } from 'next/server';
import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';
import { getSharedAiKey } from '@/lib/ai-keys';

export async function POST(request: Request) {
  try {
    const apiKey = (await getSharedAiKey()) || '';
    const requestBody = await request.json();

    const { prompt, model, width, height, duration, seed, audio, ...rest } = requestBody;

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: '缺少prompt参数' },
        { status: 400 }
      );
    }

    const params = new URLSearchParams();
    if (model) params.set('model', model);
    if (width) params.set('width', width.toString());
    if (height) params.set('height', height.toString());
    if (duration) params.set('duration', duration.toString());
    if (seed && seed !== -1) params.set('seed', seed.toString());
    if (audio) params.set('audio', 'true');

    if (requestBody.image) {
      params.set('image', requestBody.image);
    }

    const response = await fetch(`${AI_GATEWAY_BASE}/video/${encodeURIComponent(prompt)}?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(errorData, { status: response.status });
    }

    const contentType = response.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();
      
      if (data.b64_json) {
        const videoData = `data:video/mp4;base64,${data.b64_json}`;
        return NextResponse.json({
          success: true,
          data: {
            url: videoData
          }
        });
      }
      
      return NextResponse.json(data);
    }

    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const videoData = `data:video/mp4;base64,${base64}`;
    
    return NextResponse.json({
      success: true,
      data: {
        url: videoData
      }
    });
  } catch (error) {
    console.error('Video generation error:', error);
    return NextResponse.json(
      { success: false, error: '视频生成失败' },
      { status: 500 }
    );
  }
}
