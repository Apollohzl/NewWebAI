import { NextRequest } from 'next/server';
import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';
import { getSharedAiKey } from '@/lib/ai-keys';

export async function GET(request: NextRequest) {
  try {
    // 从查询参数中提取 API_Key，如果存在且不为空则使用，否则使用默认值
    const url = new URL(request.url);
    const apiKeyParam = url.searchParams.get('API_Key');
    const apiKey = apiKeyParam && apiKeyParam.trim() !== '' ? apiKeyParam : ((await getSharedAiKey()) || '');

    // 向 AI 服务请求余额
    const response = await fetch(`${AI_GATEWAY_BASE}/account/balance`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`AI 服务网关错误: ${response.statusText}`);
    }

    const data = await response.json();
    
    return Response.json({ 
      balance: data.balance 
    });
  } catch (error: any) {
    console.error('Error fetching balance:', error);
    return Response.json({ 
      error: error.message || 'Failed to fetch balance' 
    }, { status: 500 });
  }
}