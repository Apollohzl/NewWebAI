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
  } catch (error: any) {
    console.error('Error fetching ads:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage
    });
    return NextResponse.json({ 
      error: 'Failed to fetch ads',
      details: error.message || 'Unknown error',
      code: error.code || 'UNKNOWN'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    const ad = await AdQueries.create(data);
    return NextResponse.json(ad, { status: 201 });
  } catch (error: any) {
    console.error('Error creating ad:', error);
    return NextResponse.json({ 
      error: 'Failed to create ad',
      details: error.message || 'Unknown error'
    }, { status: 500 });
  }
}
