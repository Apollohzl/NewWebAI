import { NextResponse } from 'next/server';
import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';
import { getSharedAiKey } from '@/lib/ai-keys';

export async function POST(request: Request) {
  try {
    const apiKey = (await getSharedAiKey()) || '';
    const requestBody = await request.json();

    const response = await fetch(`${AI_GATEWAY_BASE}/v1/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();
    
    if (data.data && data.data[0]?.b64_json) {
      const imageData = `data:image/png;base64,${data.data[0].b64_json}`;
      return NextResponse.json({
        success: true,
        data: [{
          url: imageData,
          revised_prompt: data.data[0].revised_prompt
        }]
      }, { status: response.status });
    }
    
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json(
      { success: false, error: '图像生成失败' },
      { status: 500 }
    );
  }
}