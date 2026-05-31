// =====================================================
// SQL 管理 API 路由
// 提供数据库结构查询和 SQL 执行功能
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

// 获取数据库所有表和列信息
export async function GET(request: NextRequest) {
  try {
    // 首先获取所有表名
    const tablesResult = await query("SHOW TABLES") as any[];
    
    // 解析表名（处理不同的键名）
    const tables: string[] = tablesResult.map(row => {
      const keys = Object.keys(row);
      return row[keys[0]] || '';
    }).filter(tableName => tableName);
    
    // 为每个表获取详细信息
    const tablesWithColumns = await Promise.all(
      tables.map(async (tableName) => {
        try {
          // 获取表的列信息
          const columnsResult = await query(`SHOW COLUMNS FROM \`${tableName}\``) as any[];
          
          // 获取表的行数
          let rowCount = 0;
          try {
            const countResult = await query(`SELECT COUNT(*) as count FROM \`${tableName}\``) as any[];
            rowCount = countResult[0]?.count || countResult[0]?.['COUNT(*)'] || 0;
          } catch {
            rowCount = 0;
          }
          
          // 格式化列信息
          const columns = columnsResult.map(col => ({
            columnName: col.Field || col.field || '',
            dataType: col.Type || col.type || '',
            columnType: col.Type || col.type || '',
            nullable: col.Null === 'YES' || col.null === 'YES',
            isPrimaryKey: col.Key === 'PRI' || col.key === 'PRI',
            isUnique: col.Key === 'UNI' || col.key === 'UNI',
            defaultValue: col.Default || col.default || null,
            extra: col.Extra || col.extra || '',
            comment: col.Comment || col.comment || ''
          }));
          
          return {
            tableName,
            tableComment: '',
            rowCount,
            columns
          };
        } catch {
          // 单个表查询失败时返回空信息
          return {
            tableName,
            tableComment: '',
            rowCount: 0,
            columns: []
          };
        }
      })
    );
    
    return NextResponse.json({
      success: true,
      data: {
        database: process.env.SQL_DATABASE || 'hzliflow',
        tables: tablesWithColumns,
        totalTables: tablesWithColumns.length
      }
    });
  } catch (error) {
    console.error('获取数据库结构失败:', error);
    return NextResponse.json({
      success: false,
      error: {
        message: '获取数据库结构失败',
        details: error instanceof Error ? error.message : String(error)
      }
    }, { status: 500 });
  }
}

// 执行 SQL 命令
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sql } = body;

    if (!sql || typeof sql !== 'string') {
      return NextResponse.json({
        success: false,
        error: {
          message: 'SQL 语句不能为空'
        }
      }, { status: 400 });
    }

    // 判断 SQL 类型
    const sqlTrimmed = sql.trim().toUpperCase();
    const isSelect = sqlTrimmed.startsWith('SELECT') || sqlTrimmed.startsWith('SHOW') || sqlTrimmed.startsWith('DESCRIBE') || sqlTrimmed.startsWith('EXPLAIN');

    const result = await query(sql);
    
    let responseData: any;
    if (isSelect && Array.isArray(result)) {
      const fields = result.length > 0 ? Object.keys(result[0]) : [];
      responseData = {
        type: 'table',
        rows: result,
        fields,
        totalRows: result.length
      };
    } else {
      const info = result as any;
      responseData = {
        type: 'result',
        affectedRows: info?.affectedRows || 0,
        insertId: info?.insertId || null,
        warningCount: info?.warningCount || 0,
        message: info?.message || ''
      };
    }

    return NextResponse.json({
      success: true,
      data: responseData
    });
  } catch (error) {
    console.error('执行 SQL 失败:', error);
    return NextResponse.json({
      success: false,
      error: {
        message: 'SQL 执行失败',
        details: error instanceof Error ? error.message : String(error)
      }
    }, { status: 500 });
  }
}
