import { NextRequest } from 'next/server';
import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';

const BASE_URL = AI_GATEWAY_BASE;

export async function GET(request: NextRequest) {
  try {
    const response = await fetch(`${BASE_URL}/audio/models`);
    
    if (!response.ok) {
      const errorText = await response.text();
      return Response.json({
        success: false,
        error: 'Failed to fetch audio models',
        message: `请求失败，状态码: ${response.status}`,
        details: errorText
      }, { status: response.status });
    }
    
    const data = await response.json();
    
    return Response.json({
      success: true,
      data: data,
      timestamp: new Date().toISOString()
    });
    
  } catch (error: any) {
    console.error('Audio Models API Error:', error);
    return Response.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}