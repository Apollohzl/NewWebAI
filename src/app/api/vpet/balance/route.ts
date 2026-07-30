// vpet 余额：用用户 Key 查官方账户余额
import { NextRequest } from 'next/server';
import { POLLINATIONS_BASE, getUserKey, missingKeyResponse } from '@/lib/vpet/server';

export async function GET(request: NextRequest) {
  const apiKey = getUserKey(request);
  if (!apiKey) return missingKeyResponse();

  try {
    const response = await fetch(`${POLLINATIONS_BASE}/account/balance`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return Response.json(
        {
          success: false,
          error: 'balance_error',
          message: `查询失败，状态码: ${response.status}（请确认 Key 是否正确）`,
          details: errorText,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return Response.json({ success: true, data: { balance: data.balance } });
  } catch (error: any) {
    return Response.json(
      { success: false, error: 'internal_error', message: error.message },
      { status: 500 }
    );
  }
}
