import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ hash: string }> }
) {
  try {
    const { hash } = await params;

    if (!hash || hash.length < 5 || hash.length > 20) {
      return NextResponse.json(
        { error: '无效的图片ID' },
        { status: 400 }
      );
    }

    const results = await query(
      'SELECT * FROM user_images WHERE id = ? LIMIT 1',
      [String(hash)]
    );

    if (!results || results.length === 0) {
      return NextResponse.json(
        { error: '图片不存在', hash: hash },
        { status: 404 }
      );
    }

    const imageRecord = results[0] as any;

    await query(
      'UPDATE user_images SET views = views + 1 WHERE id = ?',
      [String(hash)]
    );

    const imageResponse = await fetch("https://hzliflow.ken520.top/api/cors?url="+imageRecord.github_url);

    if (!imageResponse.ok) {
      return NextResponse.json(
        { error: '获取图片失败' },
        { status: 500 }
      );
    }

    const imageBuffer = await imageResponse.arrayBuffer();

    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': imageRecord.mime_type || 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Disposition': `inline; filename="${imageRecord.original_name || hash}"`,
        'X-Image-ID': hash
      }
    });
  } catch (error: any) {
    console.error('图片获取错误:', error);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}
