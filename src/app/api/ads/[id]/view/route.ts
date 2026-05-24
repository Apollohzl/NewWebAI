import { NextRequest, NextResponse } from 'next/server';
import { AdQueries } from '@/lib/sqlDatabase';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const data = await request.json();
    
    const ip = request.headers.get('x-forwarded-for') || '';
    const userAgent = request.headers.get('user-agent') || '';
    
    await AdQueries.recordView(
      id,
      data.userId,
      ip,
      userAgent,
      data.pageUrl
    );
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error recording ad view:', error);
    return NextResponse.json({ error: 'Failed to record view' }, { status: 500 });
  }
}
