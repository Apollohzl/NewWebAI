import { NextRequest, NextResponse } from 'next/server';
import { AdQueries } from '@/lib/sqlDatabase';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const stats = await AdQueries.getStats(id);
    if (!stats) {
      return NextResponse.json({ error: 'Ad not found' }, { status: 404 });
    }
    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching ad stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
