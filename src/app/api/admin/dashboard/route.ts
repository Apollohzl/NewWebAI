// =====================================================
// 仪表盘数据 API
// 提供博客文章、广告、API 请求等统计数据
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

export async function GET(request: NextRequest) {
  try {
    // 获取博客文章数量
    const blogPostsResult = await query('SELECT COUNT(*) as count FROM blogposts') as any[];
    const totalPosts = blogPostsResult[0]?.count || 0;

    // 获取活跃广告数量
    const activeAdsResult = await query('SELECT COUNT(*) as count FROM ads WHERE is_active = TRUE') as any[];
    const activeAds = activeAdsResult[0]?.count || 0;

    // 获取 API 配置数量
    const apiConfigsResult = await query('SELECT COUNT(*) as count FROM apis') as any[];
    const apiConfigs = apiConfigsResult[0]?.count || 0;

    // 获取用户数量
    const usersResult = await query('SELECT COUNT(*) as count FROM _user') as any[];
    const totalUsers = usersResult[0]?.count || 0;

    // 获取数据库表数量
    const tablesResult = await query('SHOW TABLES') as any[];
    const totalTables = tablesResult.length || 0;

    // 获取最近 7 天的博客文章
    const recentPostsResult = await query(
      'SELECT id, title, created_at FROM blogposts ORDER BY created_at DESC LIMIT 5'
    ) as any[];

    // 获取最近的广告
    const recentAdsResult = await query(
      'SELECT id, title, is_active, created_at FROM ads ORDER BY created_at DESC LIMIT 5'
    ) as any[];

    // 获取数据库健康状态
    let dbStatus = '正常';
    try {
      await query('SELECT 1');
    } catch {
      dbStatus = '异常';
    }

    // 计算系统可用性（这里简化处理，实际可以根据数据库连接时间等计算）
    const uptime = dbStatus === '正常' ? '99.9%' : '0%';

    return NextResponse.json({
      success: true,
      data: {
        totalPosts,
        activeAds,
        apiConfigs,
        totalUsers,
        totalTables,
        uptime,
        dbStatus,
        recentPosts: recentPostsResult,
        recentAds: recentAdsResult
      }
    });
  } catch (error) {
    console.error('获取仪表盘数据失败:', error);
    return NextResponse.json({
      success: false,
      error: {
        message: '获取仪表盘数据失败',
        details: error instanceof Error ? error.message : String(error)
      }
    }, { status: 500 });
  }
}
