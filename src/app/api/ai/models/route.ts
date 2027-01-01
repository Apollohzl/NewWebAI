import { NextRequest, NextResponse } from 'next/server';
import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';

const BASE_URL = AI_GATEWAY_BASE;

export async function GET() {
  try {
    const response = await fetch(`${BASE_URL}/text/models`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({
        error: 'Failed to fetch models',
        message: `请求失败，状态码: ${response.status}`,
        details: errorText
      }, { status: response.status });
    }
    
    const data = await response.json();
    
    return NextResponse.json({
      success: true,
      data: data,
      timestamp: new Date().toISOString()
    });
    
  } catch (error: any) {
    console.error('AI Models API Error:', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}