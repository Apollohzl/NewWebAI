import { NextRequest } from 'next/server';
import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';
import { getSharedAiKey } from '@/lib/ai-keys';

const BASE_URL = AI_GATEWAY_BASE;

function convertMessageFormat(message: any): any {
  const result: any = {};
  
  if (message.role !== undefined) {
    result.role = message.role;
  } else if (message.Role !== undefined) {
    result.role = message.Role;
  }
  
  if (message.content !== undefined) {
    result.content = message.content;
  } else if (message.Content !== undefined) {
    result.content = message.Content;
  }
  
  if (message.name !== undefined) {
    result.name = message.name;
  } else if (message.Name !== undefined) {
    result.name = message.Name;
  }
  
  if (message.tool_call_id !== undefined) {
    result.tool_call_id = message.tool_call_id;
  } else if (message.ToolCallId !== undefined) {
    result.tool_call_id = message.ToolCallId;
  }
  
  if (message.tool_calls !== undefined) {
    result.tool_calls = message.tool_calls;
  } else if (message.ToolCalls !== undefined) {
    result.tool_calls = message.ToolCalls;
  }
  
  if (message.function_call !== undefined) {
    result.function_call = message.function_call;
  } else if (message.FunctionCall !== undefined) {
    result.function_call = message.FunctionCall;
  }
  
  if (message.tool_content !== undefined) {
    result.content = message.tool_content;
  } else if (message.ToolContent !== undefined) {
    result.content = message.ToolContent;
  }
  
  return result;
}

function convertToolFormat(tool: any): any {
  const result: any = {};
  
  if (tool.type !== undefined) {
    result.type = tool.type;
  } else if (tool.Type !== undefined) {
    result.type = tool.Type;
  }
  
  if (tool.function !== undefined) {
    result.function = tool.function;
  } else if (tool.Function !== undefined) {
    result.function = tool.Function;
  }
  
  return result;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 从请求体中提取 API_Key 参数，如果存在且不为空则使用，否则使用默认值
    const apiKey = body.API_Key && body.API_Key.trim() !== '' ? body.API_Key : ((await getSharedAiKey()) || '');

    // 如果 body 中包含 API_Key 参数，在转发前删除它，避免传递给上游 API
    if (body.API_Key !== undefined) {
      delete body.API_Key;
    }

    // 转换 messages 格式（兼容大写和小写字段名）
    if (body.messages && Array.isArray(body.messages)) {
      body.messages = body.messages.map(convertMessageFormat);
    }

    // 转换 tools 格式（兼容大写和小写字段名）
    if (body.tools && Array.isArray(body.tools)) {
      body.tools = body.tools.map(convertToolFormat);
    }

    // 构建请求到 AI 服务网关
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
