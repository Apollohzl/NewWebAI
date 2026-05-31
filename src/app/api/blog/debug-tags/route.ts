import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

export async function GET(request: NextRequest) {
  try {
    // 检查 blog_tags 表是否存在
    const tablesResult = await query('SHOW TABLES LIKE ?', ['blog_tags']) as any[];
    const tableExists = tablesResult.length > 0;
    
    if (!tableExists) {
      return NextResponse.json({
        success: false,
        error: 'blog_tags 表不存在',
        details: '需要创建博客标签表'
      });
    }
    
    // 检查 blog_post_tags 表是否存在
    const tagPostTables = await query('SHOW TABLES LIKE ?', ['blog_post_tags']) as any[];
    const tagPostTableExists = tagPostTables.length > 0;
    
    if (!tagPostTableExists) {
      return NextResponse.json({
        success: false,
        error: 'blog_post_tags 表不存在',
        details: '需要创建博客文章标签关联表'
      });
    }
    
    // 查看现有标签
    const existingTags = await query('SELECT * FROM blog_tags LIMIT 10') as any[];
    
    return NextResponse.json({
      success: true,
      data: {
        tableExists,
        tagPostTableExists,
        existingTags,
        tableCount: existingTags.length
      }
    });
  } catch (error) {
    console.error('检查标签表失败:', error);
    return NextResponse.json({
      success: false,
      error: '检查标签表失败',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}