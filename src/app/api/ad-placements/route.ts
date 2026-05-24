import { NextRequest, NextResponse } from 'next/server';
import { AdQueries } from '@/lib/sqlDatabase';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = searchParams.get('page');
    const active = searchParams.get('active');
    
    if (page) {
      const placements = await AdQueries.getPlacementsByPage(page);
      return NextResponse.json(placements);
    }
    
    if (active === 'true') {
      const placements = await AdQueries.getActivePlacements();
      return NextResponse.json(placements);
    }
    
    const placements = await AdQueries.getAllPlacements();
    return NextResponse.json(placements);
  } catch (error) {
    console.error('Error fetching ad placements:', error);
    return NextResponse.json({ error: 'Failed to fetch ad placements' }, { status: 500 });
  }
}
