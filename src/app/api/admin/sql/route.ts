// =====================================================
// SQL 管理 API 路由
// 提供数据库结构查询和 SQL 执行功能
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

interface TableInfo {
  table_name: string;
  table_comment?: string;
  row_count?: number;
}

interface ColumnInfo {
  column_name: string;
  data_type: string;
  column_type: string;
  is_nullable: string;
  column_key: string;
  column_default?: any;
  extra: string;
  column_comment?: string;
}

// 获取数据库所有表和列信息
export async function GET(request: NextRequest) {
  try {
    const dbName = process.env.SQL_DATABASE || 'hzliflow';
    
    // 获取所有表信息 - 不使用参数绑定，避免 undefined 问题
    const tables = await query(
      `SELECT table_name, table_comment 
       FROM information_schema.tables 
       WHERE table_schema = '${dbName}' 
       ORDER BY table_name`
    ) as TableInfo[];

    // 获取每个表的列信息
    const tablesWithColumns = await Promise.all(
      tables.map(async (table) => {
        const safeTableName = table.table_name || '';
        
        const columns = await query(
          `SELECT column_name, data_type, column_type, is_nullable, column_key, column_default, extra, column_comment
           FROM information_schema.columns 
           WHERE table_schema = '${dbName}' AND table_name = '${safeTableName}'
           ORDER BY ordinal_position`
        ) as ColumnInfo[];

        // 获取表的行数
        let rowCount = 0;
        try {
          const countResult = await query(
            `SELECT COUNT(*) as row_count FROM \`${safeTableName}\``
          ) as any[];
          rowCount = countResult[0]?.row_count || 0;
        } catch (e) {
          // 忽略获取行数的错误
          rowCount = 0;
        }

        return {
          tableName: safeTableName,
          tableComment: table.table_comment || '',
          rowCount,
          columns: columns.map(col => ({
            columnName: col.column_name,
            dataType: col.data_type,
            columnType: col.column_type,
            nullable: col.is_nullable === 'YES',
            isPrimaryKey: col.column_key === 'PRI',
            isUnique: col.column_key === 'UNI',
            defaultValue: col.column_default,
            extra: col.extra,
            comment: col.column_comment || ''
          }))
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        database: dbName,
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
