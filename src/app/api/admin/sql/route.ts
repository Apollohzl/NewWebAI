// =====================================================
// SQL 管理 API 路由
// 提供数据库结构查询和 SQL 执行功能
// =====================================================

import { NextRequest, NextResponse } from 'next/server';
import { getConnection } from '@/lib/sql';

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
    const connection = await getConnection();
    
    // 获取所有表信息
    const [tables] = await connection.execute(
      `SELECT table_name, table_comment 
       FROM information_schema.tables 
       WHERE table_schema = DATABASE() 
       ORDER BY table_name`
    ) as [TableInfo[], any];

    // 获取每个表的列信息
    const tablesWithColumns = await Promise.all(
      tables.map(async (table) => {
        const [columns] = await connection.execute(
          `SELECT column_name, data_type, column_type, is_nullable, column_key, column_default, extra, column_comment
           FROM information_schema.columns 
           WHERE table_schema = DATABASE() AND table_name = ?
           ORDER BY ordinal_position`,
          [table.table_name]
        ) as [ColumnInfo[], any];

        // 获取表的行数
        const [countResult] = await connection.execute(
          `SELECT COUNT(*) as row_count FROM \`${table.table_name}\``
        ) as [any[], any];

        return {
          tableName: table.table_name,
          tableComment: table.table_comment || '',
          rowCount: countResult[0]?.row_count || 0,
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

    connection.release();

    return NextResponse.json({
      success: true,
      data: {
        database: process.env.SQL_DATABASE,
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

    const connection = await getConnection();

    // 判断 SQL 类型
    const sqlTrimmed = sql.trim().toUpperCase();
    const isSelect = sqlTrimmed.startsWith('SELECT') || sqlTrimmed.startsWith('SHOW') || sqlTrimmed.startsWith('DESCRIBE') || sqlTrimmed.startsWith('EXPLAIN');
    const isDescribe = sqlTrimmed.startsWith('DESCRIBE') || sqlTrimmed.startsWith('SHOW COLUMNS FROM');

    let result: any;
    let columns: any[] = [];

    if (isDescribe) {
      // DESCRIBE/SHOW COLUMNS 命令
      const [rows, fields] = await connection.execute(sql) as [any[], any];
      columns = fields.map((f: any) => f.name);
      result = { rows, fields: columns, type: 'table' };
    } else if (isSelect) {
      // SELECT 查询
      const [rows, fields] = await connection.execute(sql) as [any[], any];
      columns = fields.map((f: any) => f.name);
      result = { 
        rows, 
        fields: columns, 
        type: 'table',
        totalRows: Array.isArray(rows) ? rows.length : 0
      };
    } else {
      // INSERT/UPDATE/DELETE 等
      const [info] = await connection.execute(sql) as [any, any];
      result = {
        type: 'result',
        affectedRows: info.affectedRows || 0,
        insertId: info.insertId || null,
        warningCount: info.warningCount || 0,
        message: info.message || ''
      };
    }

    connection.release();

    return NextResponse.json({
      success: true,
      data: result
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
