import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const apiKey = 'sk_lP8NdaqOKvbNPB8n1ApyB2UQcsVwcT7B';
    const url = new URL(request.url);
    const prompt = url.searchParams.get('prompt');
    const model = url.searchParams.get('model');
    const duration = url.searchParams.get('duration');
    const aspectRatio = url.searchParams.get('aspectRatio');
    const seed = url.searchParams.get('seed');
    const audio = url.searchParams.get('audio');
    const image0 = url.searchParams.get('image[0]');
    const image1 = url.searchParams.get('image[1]');

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: '缺少prompt参数' },
        { status: 400 }
      );
    }

    const params = new URLSearchParams();
    if (model) params.set('model', model);
    if (duration) params.set('duration', duration);
    if (aspectRatio) params.set('aspectRatio', aspectRatio);
    if (seed) params.set('seed', seed);
    if (audio === 'true') params.set('audio', 'true');
    if (image0) params.set('image[0]', image0);
    if (image1) params.set('image[1]', image1);

    const response = await fetch(`https://gen.pollinations.ai/video/${encodeURIComponent(prompt)}?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(errorData, { status: response.status });
    }

    const blob = await response.blob();
    return new NextResponse(blob, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="generated-video.mp4"'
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