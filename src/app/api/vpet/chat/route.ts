// vpet 对话：用用户 Key 调官方 /v1/chat/completions，支持流式
import { NextRequest } from 'next/server';
import { POLLINATIONS_BASE, getUserKey, missingKeyResponse } from '@/lib/vpet/server';

export async function POST(request: NextRequest) {
  const apiKey = getUserKey(request);
  if (!apiKey) return missingKeyResponse();

  try {
    const body = await request.json();
    const {
      messages,
      model = 'openai',
      temperature = 0.7,
      max_tokens = 2000,
      stream = true,
    } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return Response.json(
        { success: false, error: 'missing_messages', message: 'messages 参数是必需的' },
        { status: 400 }
      );
    }

    const response = await fetch(`${POLLINATIONS_BASE}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model, messages, temperature, max_tokens, stream }),
    });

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

    // 流式：原样透传 SSE
    if (stream) {
      const upstream = new ReadableStream({
        async start(controller) {
          const reader = response.body!.getReader();
          const decoder = new TextDecoder();
          try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              controller.close();
              break;
            }
            controller.enqueue(new TextEncoder().encode(decoder.decode(value, { stream: true })));
          }
          } catch (err) {
            controller.error(err);
          }
        },
      });

      return new Response(upstream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      });
    }

    // 非流式
    const data = await response.json();
    return Response.json({
      success: true,
      data: {
        message: data.choices?.[0]?.message?.content || '',
        model,
        usage: data.usage,
        finishReason: data.choices?.[0]?.finish_reason,
      },
    });
  } catch (error: any) {
    return Response.json(
      { success: false, error: 'internal_error', message: error.message },
      { status: 500 }
    );
  }
}
