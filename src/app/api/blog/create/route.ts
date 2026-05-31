import { NextRequest, NextResponse } from 'next/server';
import { BlogQueries } from '@/lib/sqlDatabase';
import { query } from '@/lib/sql';

// 移除HTML标签的辅助函数
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

// 初始化标签表的函数
async function initTagTables() {
  try {
    console.log('检查标签表...');
    await query(`
      CREATE TABLE IF NOT EXISTS blog_tags (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tag_name VARCHAR(255) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    await query(`
      CREATE TABLE IF NOT EXISTS blog_post_tags (
        id INT AUTO_INCREMENT PRIMARY KEY,
        post_id VARCHAR(255) NOT NULL,
        tag_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_post_id (post_id),
        INDEX idx_tag_id (tag_id)
      )
    `);
    console.log('标签表初始化完成');
  } catch (error) {
    console.error('初始化标签表失败:', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { title, content, excerpt, category, tags, author, readTime } = await request.json();
    
    console.log('收到创建博客请求:', { title, author, tags });

    // 验证必填字段
    if (!title || !content || !author) {
      return NextResponse.json(
        { error: '标题、内容和作者不能为空' },
        { status: 400 }
      );
    }

    // 初始化标签表
    await initTagTables();

    // 创建博客文章
    const blogPost = {
      title,
      content,
      excerpt: excerpt || stripHtml(content).substring(0, 150) + '...',
      category: category || '技术',
      tags: tags || [],
      author,
      readTime: readTime || '5 分钟阅读',
      status: '正常',
      published: true
    };

    console.log('准备创建博客，tags:', blogPost.tags);
    const newPost = await BlogQueries.create(blogPost);

    if (!newPost) {
      return NextResponse.json(
        { error: '创建博客文章失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '博客文章发布成功',
      post: newPost
    });
  } catch (error: any) {
    console.error('创建博客文章错误:', error);
    return NextResponse.json(
      { error: error.message || '发布失败，请重试' },
      { status: 500 }
    );
  }
}