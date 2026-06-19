import { NextRequest } from 'next/server';

const API_KEY = 'sk_lP8NdaqOKvbNPB8n1ApyB2UQcsVwcT7B';
const BASE_URL = 'https://gen.pollinations.ai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 从请求体中提取 API_Key 参数，如果存在且不为空则使用，否则使用默认值
    const apiKey = body.API_Key && body.API_Key.trim() !== '' ? body.API_Key : API_KEY;

    // 如果 body 中包含 API_Key 参数，在转发前删除它，避免传递给上游 API
    if (body.API_Key !== undefined) {
      delete body.API_Key;
    }

    // 构建请求到 Pollinations API
    const response = await fetch(`${BASE_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(errorText, {
        status: response.status,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    // 如果是流式响应，直接转发
    if (body.stream) {
      return new Response(response.body, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }

    // 非流式响应，直接转发
    const data = await response.json();
    return new Response(JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error: any) {
    console.error('V1 Chat API Error:', error);
    return new Response(
      JSON.stringify({
        error: {
          message: error.message,
          type: 'internal_server_error',
          code: 'internal_server_error',
        },
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}
