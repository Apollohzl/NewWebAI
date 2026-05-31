import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

export async function POST(request: NextRequest) {
  try {
    console.log('正在检查并初始化博客标签相关表...');
    
    // 检查并创建 blog_tags 表
    try {
      await query(`
        CREATE TABLE IF NOT EXISTS blog_tags (
          id INT AUTO_INCREMENT PRIMARY KEY,
          tag_name VARCHAR(255) NOT NULL UNIQUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('blog_tags 表检查/创建成功');
    } catch (error) {
      console.error('创建 blog_tags 表失败:', error);
    }
    
    // 检查并创建 blog_post_tags 表
    try {
      await query(`
        CREATE TABLE IF NOT EXISTS blog_post_tags (
          id INT AUTO_INCREMENT PRIMARY KEY,
          post_id VARCHAR(255) NOT NULL,
          tag_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_post_id (post_id),
          INDEX idx_tag_id (tag_id),
          UNIQUE KEY unique_post_tag (post_id, tag_id)
        )
      `);
      console.log('blog_post_tags 表检查/创建成功');
    } catch (error) {
      console.error('创建 blog_post_tags 表失败:', error);
    }
    
    // 验证表创建成功
    const tablesResult = await query('SHOW TABLES') as any[];
    const tableNames = tablesResult.map((t: any) => Object.values(t)[0]);
    
    const blogTagsExists = tableNames.includes('blog_tags');
    const blogPostTagsExists = tableNames.includes('blog_post_tags');
    
    return NextResponse.json({
      success: true,
      message: '数据库表初始化完成',
      data: {
        blog_tags: blogTagsExists,
        blog_post_tags: blogPostTagsExists,
        all_tables: tableNames
      }
    });
  } catch (error) {
    console.error('初始化数据库表失败:', error);
    return NextResponse.json({
      success: false,
      error: '初始化数据库表失败',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}