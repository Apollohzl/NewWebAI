import { NextRequest, NextResponse } from 'next/server';
import { AdQueries } from '@/lib/sqlDatabase';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const placementId = searchParams.get('placement');
    const page = searchParams.get('page');
    
    if (placementId) {
      const ads = await AdQueries.getAdsByPlacement(placementId);
      return NextResponse.json(ads);
    }
    
    if (page) {
      const placements = await AdQueries.getPlacementsByPage(page);
      const result: any = {};
      
      for (const placement of placements) {
        const ads = await AdQueries.getAdsByPlacement(placement.id, placement.max_ads);
        result[placement.id] = ads;
      }
      
      return NextResponse.json(result);
    }
    
    const ads = await AdQueries.getAll();
    return NextResponse.json(ads);
  } catch (error) {
    console.error('Error fetching ads:', error);
    return NextResponse.json({ error: 'Failed to fetch ads' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    const ad = await AdQueries.create(data);
    return NextResponse.json(ad, { status: 201 });
  } catch (error) {
    console.error('Error creating ad:', error);
    return NextResponse.json({ error: 'Failed to create ad' }, { status: 500 });
  }
}
