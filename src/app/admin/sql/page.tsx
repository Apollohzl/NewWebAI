'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  FaDatabase, 
  FaTable, 
  FaColumns, 
  FaPlay, 
  FaSync, 
  FaChevronDown, 
  FaChevronRight,
  FaKey,
  FaInfoCircle,
  FaArrowLeft,
  FaArrowRight,
  FaChevronLeft,
  FaChevronRight as FaChevronRightIcon
} from 'react-icons/fa';
import SQLAutocomplete from '@/components/SQLAutocomplete';

// 类型定义
interface ColumnInfo {
  columnName: string;
  dataType: string;
  columnType: string;
  nullable: boolean;
  isPrimaryKey: boolean;
  isUnique: boolean;
  defaultValue: any;
  extra: string;
  comment: string;
}

interface TableInfo {
  tableName: string;
  tableComment: string;
  rowCount: number;
  columns: ColumnInfo[];
}

interface QueryResult {
  type: 'table' | 'result';
  rows?: any[];
  fields?: string[];
  totalRows?: number;
  affectedRows?: number;
  insertId?: number | null;
  warningCount?: number;
  message?: string;
}

export default function SQLManager() {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());
  const [expandedColumns, setExpandedColumns] = useState<Set<string>>(new Set());
  
  // 数据库树折叠状态
  const [treeCollapsed, setTreeCollapsed] = useState(false);
  
  const [sqlInput, setSqlInput] = useState('');
  const [executing, setExecuting] = useState(false);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  
  // 分页状态
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [paginatedRows, setPaginatedRows] = useState<any[]>([]);
  
  const resultRef = useRef<HTMLDivElement>(null);
  
  // AI 助手状态
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiGeneratedSQL, setAiGeneratedSQL] = useState('');
  
  // 自动补全所需的表名和列名
  const tableNames = tables.map(t => t.tableName);
  const columnNames = tables.reduce((acc, table) => {
    acc[table.tableName] = table.columns.map(c => c.columnName);
    return acc;
  }, {} as Record<string, string[]>);

  // 加载数据库结构
  const loadDatabaseStructure = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/admin/sql');
      const data = await response.json();
      
      if (data.success) {
        setTables(data.data.tables);
      } else {
        throw new Error(data.error?.message || '获取数据库结构失败');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatabaseStructure();
  }, []);

  // 切换表展开/折叠
  const toggleTable = (tableName: string) => {
    const newExpanded = new Set(expandedTables);
    if (newExpanded.has(tableName)) {
      newExpanded.delete(tableName);
    } else {
      newExpanded.add(tableName);
    }
    setExpandedTables(newExpanded);
  };

  // 切换列展开/折叠
  const toggleColumn = (columnKey: string) => {
    const newExpanded = new Set(expandedColumns);
    if (newExpanded.has(columnKey)) {
      newExpanded.delete(columnKey);
    } else {
      newExpanded.add(columnKey);
    }
    setExpandedColumns(newExpanded);
  };

  // 处理树节点点击
  const handleNodeClick = (type: 'database' | 'table' | 'column', name: string, tableName?: string) => {
    let sql = '';
    
    if (type === 'database') {
      sql = `SELECT * FROM ${name} LIMIT 100`;
    } else if (type === 'table') {
      sql = `SELECT * FROM \`${name}\` LIMIT 100`;
    } else if (type === 'column' && tableName) {
      sql = `SELECT ${name} FROM \`${tableName}\` LIMIT 100`;
    }
    
    if (sql) {
      setSqlInput(sql);
      executeQuery(sql);
    }
  };

  // 执行 SQL 查询
  const executeQuery = async (sqlToExecute?: string) => {
    const sql = sqlToExecute || sqlInput.trim();
    if (!sql) return;
    
    let data: any;
    
    try {
      setExecuting(true);
      setQueryError(null);
      setQueryResult(null);
      
      const response = await fetch('/api/admin/sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
      });
      
      data = await response.json();
      
      if (data.success) {
        setQueryResult(data.data);
        
        // 处理分页
        if (data.data.type === 'table' && data.data.rows) {
          const total = data.data.rows.length;
          const totalPages = Math.ceil(total / pageSize);
          setTotalPages(totalPages);
          setCurrentPage(1);
          setPaginatedRows(data.data.rows.slice(0, pageSize));
        }
        
        // 滚动到结果区域
        setTimeout(() => {
          resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } else {
        throw new Error(data.error?.message || 'SQL 执行失败');
      }
    } catch (err) {
      setQueryError(err instanceof Error ? err.message : String(err));
      // 对于非查询操作也显示结果
      if (data?.data?.type === 'result') {
        setQueryResult(data.data);
      }
    } finally {
      setExecuting(false);
    }
  };

  // AI 助手生成 SQL 命令
  const generateSQLWithAI = async () => {
    if (!sqlInput.trim()) return;
    
    setShowAIModal(true);
    setAiLoading(true);
    setAiGeneratedSQL('');
    
    try {
      // 构建数据库架构信息
      const dbSchema = JSON.stringify(tables, null, 2);
      
      // 构建用户消息
      const userMessage = `现在你是一个SQL命令执行助手，你将严格按照用户输入的自然语言描述，结合当前SQL数据库的结构生成一段标准的SQL命令，输出要求，纯文本，不使用任何md语法，直接输出命令内容。
这是数据库架构：${dbSchema}
这是用户的命令：${sqlInput}`;
      
      // 调用 AI API
      const aiResponse = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: userMessage }
          ],
          model: 'openai',
          temperature: 0.7,
          max_tokens: 2000,
          stream: true,
          stream_options: { include_usage: true }
        })
      });
      
      if (!aiResponse.ok) {
        throw new Error('AI 请求失败');
      }
      
      const reader = aiResponse.body?.getReader();
      if (!reader) {
        throw new Error('获取响应流失败');
      }
      
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        buffer += decoder.decode(value);
        let lines = buffer.split('\n');
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine || !trimmedLine.startsWith('data: ')) continue;
          
          const dataStr = trimmedLine.slice(6);
          if (dataStr === '[DONE]') continue;
          
          try {
            const data = JSON.parse(dataStr);
            const delta = data.choices?.[0]?.delta;
            const content = delta?.content || '';
            
            if (content) {
              setAiGeneratedSQL(prev => prev + content);
            }
          } catch (e) {
            console.error('Error parsing stream data:', e);
          }
        }
      }
    } catch (err) {
      console.error('AI 生成 SQL 失败:', err);
      setQueryError(err instanceof Error ? err.message : String(err));
      setShowAIModal(false);
    } finally {
      setAiLoading(false);
    }
  };

  // 执行 AI 生成的命令
  const executeAISQL = () => {
    if (aiGeneratedSQL.trim()) {
      executeQuery(aiGeneratedSQL.trim());
      setShowAIModal(false);
      setAiGeneratedSQL('');
    }
  };

  // 取消 AI 模态框
  const cancelAIModal = () => {
    setShowAIModal(false);
    setAiGeneratedSQL('');
    setAiLoading(false);
  };

  // 分页处理
  useEffect(() => {
    if (queryResult?.type === 'table' && queryResult.rows) {
      const start = (currentPage - 1) * pageSize;
      const end = start + pageSize;
      setPaginatedRows(queryResult.rows.slice(start, end));
    }
  }, [currentPage, queryResult, pageSize]);

  // 格式化单元格值
  const formatCellValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'NULL';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  // 复制到剪贴板
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* 顶部标题栏 */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <FaDatabase className="text-purple-400 text-xl" />
          <h1 className="text-xl font-bold">数据库管理器</h1>
          <span className="text-sm text-gray-400 hidden sm:inline">
            {tables.length} 个表
          </span>
        </div>
        <button
          onClick={loadDatabaseStructure}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
        >
          <FaSync className={`${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">刷新</span>
        </button>
      </div>

      {/* 主内容区域 */}
      <div className="flex flex-col lg:flex-row">
        {/* 左侧：数据库树 */}
        <div className={`
          ${treeCollapsed ? 'w-0 lg:w-12' : 'w-full lg:w-80'}
          border-b lg:border-b-0 lg:border-r border-gray-800
          ${treeCollapsed ? 'hidden lg:block' : ''}
          transition-all duration-300
        `}>
          {!treeCollapsed ? (
            <>
              <div className="bg-gray-900/50 px-4 py-2 border-b border-gray-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-300">数据库结构</h2>
                <button
                  onClick={() => setTreeCollapsed(true)}
                  className="lg:hidden p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white"
                >
                  <FaChevronDown />
                </button>
              </div>
              
              <div className="p-4 space-y-1">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-500 border-t-transparent"></div>
                  </div>
                ) : error ? (
                  <div className="text-red-400 text-sm p-4 bg-red-500/10 rounded-lg">
                    {error}
                  </div>
                ) : (
                  <>
                    {/* 数据库节点 */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 px-3 py-2 bg-purple-500/10 hover:bg-purple-500/20 rounded-lg cursor-pointer transition-colors">
                        <FaDatabase className="text-purple-400" />
                        <span className="font-semibold text-purple-300">数据库</span>
                      </div>
                      
                      {/* 表节点 */}
                      {tables.map((table) => (
                        <div key={table.tableName} className="ml-4">
                          <div 
                            className="flex items-center gap-2 px-3 py-2 hover:bg-gray-800/50 rounded-lg cursor-pointer transition-colors group"
                            onClick={() => toggleTable(table.tableName)}
                          >
                            {expandedTables.has(table.tableName) ? (
                              <FaChevronDown className="text-xs text-gray-500" />
                            ) : (
                              <FaChevronRight className="text-xs text-gray-500" />
                            )}
                            <FaTable className="text-blue-400 text-sm" />
                            <div className="flex-1 min-w-0">
                              <div 
                                className="font-medium text-sm truncate hover:text-blue-400"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNodeClick('table', table.tableName);
                                }}
                              >
                                {table.tableName}
                              </div>
                              <div className="text-xs text-gray-500 flex items-center gap-2">
                                <span>{table.rowCount} 行</span>
                                {table.tableComment && (
                                  <span className="truncate">{table.tableComment}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          {/* 列节点 */}
                          {expandedTables.has(table.tableName) && (
                            <div className="ml-4 space-y-1 mt-1">
                              {table.columns.map((column) => (
                                <div key={column.columnName}>
                                  <div 
                                    className="flex items-center gap-2 px-3 py-1.5 hover:bg-gray-800/30 rounded cursor-pointer transition-colors"
                                    onClick={() => toggleColumn(`${table.tableName}.${column.columnName}`)}
                                  >
                                    {expandedColumns.has(`${table.tableName}.${column.columnName}`) ? (
                                      <FaChevronDown className="text-xs text-gray-500" />
                                    ) : (
                                      <FaChevronRight className="text-xs text-gray-500" />
                                    )}
                                    {column.isPrimaryKey ? (
                                      <FaKey className="text-yellow-400 text-xs" />
                                    ) : (
                                      <FaColumns className="text-gray-500 text-xs" />
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <div 
                                        className="text-sm truncate hover:text-blue-400 flex items-center gap-2"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleNodeClick('column', column.columnName, table.tableName);
                                        }}
                                      >
                                        {column.columnName}
                                        {column.isPrimaryKey && (
                                          <span className="text-xs bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded">PK</span>
                                        )}
                                        {column.isUnique && !column.isPrimaryKey && (
                                          <span className="text-xs bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">UQ</span>
                                        )}
                                        {column.comment && (
                                          <span className="text-xs text-purple-400 truncate max-w-[120px]" title={column.comment}>
                                            — {column.comment}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-xs text-gray-500 truncate">
                                        {column.dataType}
                                        {column.nullable && <span className="text-gray-600"> | NULL</span>}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {/* 列详情 */}
                                  {expandedColumns.has(`${table.tableName}.${column.columnName}`) && (
                                    <div className="ml-12 p-3 bg-gray-900/50 rounded-lg text-xs space-y-2">
                                      {column.comment && (
                                        <div className="flex items-start gap-2">
                                          <FaInfoCircle className="text-blue-400 mt-0.5" />
                                          <span className="text-gray-400">{column.comment}</span>
                                        </div>
                                      )}
                                      <div className="grid grid-cols-2 gap-2 text-gray-400">
                                        <div>
                                          <span className="text-gray-500">类型：</span>
                                          <span className="font-mono">{column.columnType}</span>
                                        </div>
                                        <div>
                                          <span className="text-gray-500">默认值：</span>
                                          <span className="font-mono">{column.defaultValue ?? 'NULL'}</span>
                                        </div>
                                        {column.extra && (
                                          <div className="col-span-2">
                                            <span className="text-gray-500">额外：</span>
                                            <span className="font-mono text-purple-400">{column.extra}</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            // 折叠状态下的按钮
            <div className="p-2">
              <button
                onClick={() => setTreeCollapsed(false)}
                className="w-full p-3 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white flex flex-col items-center gap-2"
              >
                <FaChevronRightIcon className="text-lg" />
                <span className="text-xs">显示</span>
              </button>
            </div>
          )}
        </div>

        {/* 移动端折叠/展开按钮 */}
        {!treeCollapsed && (
          <div className="lg:hidden px-4 py-2 border-b border-gray-800 bg-gray-900">
            <button
              onClick={() => setTreeCollapsed(true)}
              className="w-full py-2 text-sm text-gray-400 hover:text-white flex items-center justify-center gap-2"
            >
              <FaChevronUp />
              <span>收起数据库结构</span>
            </button>
          </div>
        )}
        {treeCollapsed && (
          <div className="lg:hidden px-4 py-2 border-b border-gray-800 bg-gray-900">
            <button
              onClick={() => setTreeCollapsed(false)}
              className="w-full py-2 text-sm text-gray-400 hover:text-white flex items-center justify-center gap-2"
            >
              <FaChevronDown />
              <span>显示数据库结构</span>
            </button>
          </div>
        )}

        {/* 右侧：SQL 编辑器和结果 */}
        <div className="flex-1">
          {/* SQL 编辑器 */}
          <div className="bg-gray-900 border-b border-gray-800 p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-gray-300">SQL 查询</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={generateSQLWithAI}
                  disabled={aiLoading || !sqlInput.trim()}
                  className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
                >
                  <span className={aiLoading ? 'animate-pulse' : ''}>🤖</span>
                  <span className="hidden sm:inline">{aiLoading ? 'AI 生成中...' : 'AI 帮忙'}</span>
                  <span className="sm:hidden">{aiLoading ? '...' : 'AI'}</span>
                </button>
                <button
                  onClick={() => executeQuery()}
                  disabled={executing || !sqlInput.trim()}
                  className="flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
                >
                  <FaPlay className={executing ? 'animate-pulse' : ''} />
                  <span className="hidden sm:inline">{executing ? '执行中...' : '执行'}</span>
                  <span className="sm:hidden">{executing ? '...' : '执行'}</span>
                </button>
              </div>
            </div>
            <SQLAutocomplete
              value={sqlInput}
              onChange={setSqlInput}
              tables={tableNames}
              columns={columnNames}
              onExecute={executeQuery}
            />
          </div>

          {/* 查询结果 */}
          <div ref={resultRef} className="p-4">
            {queryError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <div className="text-red-400 text-xl">✕</div>
                  <div className="flex-1">
                    <h3 className="text-red-400 font-semibold mb-1">查询错误</h3>
                    <p className="text-red-300 text-sm">{queryError}</p>
                  </div>
                </div>
              </div>
            )}

            {queryResult && (
              <div className="bg-black border border-white rounded-lg overflow-hidden">
                {/* 结果头部 */}
                <div className="bg-black px-4 py-3 border-b border-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-white">
                      {queryResult.type === 'table' ? '查询结果' : '执行结果'}
                    </span>
                    {queryResult.type === 'table' && (
                      <span className="text-xs text-gray-400">
                        {queryResult.totalRows} 行
                      </span>
                    )}
                  </div>
                </div>

                {/* 结果内容 */}
                <div className="overflow-x-auto">
                  {queryResult.type === 'table' && queryResult.rows && queryResult.rows.length > 0 ? (
                    <>
                      <table className="w-full text-sm border-collapse">
                        <thead className="bg-black">
                          <tr>
                            <th className="px-3 py-2 sm:px-4 sm:py-3 text-left font-semibold text-white border border-white sticky top-0 bg-black text-xs sm:text-sm">
                              #
                            </th>
                            {queryResult.fields?.map((field, idx) => (
                              <th 
                                key={idx} 
                                className="px-3 py-2 sm:px-4 sm:py-3 text-left font-semibold text-white border border-white sticky top-0 bg-black cursor-pointer hover:text-purple-400 select-none text-xs sm:text-sm"
                                onClick={() => copyToClipboard(field)}
                                onTouchStart={() => copyToClipboard(field)}
                                title="点击/长按复制字段名"
                              >
                                {field}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedRows.map((row, rowIdx) => (
                            <tr key={rowIdx} className="bg-black border-b border-white">
                              <td className="px-3 py-2 sm:px-4 sm:py-3 text-white border border-white select-none text-xs sm:text-sm">
                                {(currentPage - 1) * pageSize + rowIdx + 1}
                              </td>
                              {queryResult.fields?.map((field, colIdx) => (
                                <td 
                                  key={colIdx} 
                                  className="px-3 py-2 sm:px-4 sm:py-3 font-mono text-xs sm:text-sm text-white border border-white max-w-[150px] truncate hover:bg-gray-900 cursor-pointer select-none"
                                  onClick={() => copyToClipboard(formatCellValue(row[field]))}
                                  onTouchStart={() => copyToClipboard(formatCellValue(row[field]))}
                                  title={formatCellValue(row[field])}
                                >
                                  <span className={row[field] === null ? 'text-gray-500 italic' : ''}>
                                    {formatCellValue(row[field])}
                                  </span>
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {/* 分页控制 - 移动端优化 */}
                      {totalPages > 1 && (
                        <div className="bg-black px-3 py-3 sm:px-4 border-t border-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                          <div className="text-xs sm:text-sm text-gray-400 text-center sm:text-left">
                            显示 {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, queryResult.totalRows || 0)} / {queryResult.totalRows} 行
                          </div>
                          <div className="flex items-center justify-center gap-1 sm:gap-2">
                            <button
                              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                              disabled={currentPage === 1}
                              className="px-2 py-1.5 sm:px-3 bg-black border border-white text-white hover:bg-gray-900 disabled:bg-gray-900 disabled:text-gray-600 disabled:cursor-not-allowed rounded transition-colors flex items-center gap-1 text-xs sm:text-sm"
                            >
                              <FaArrowLeft className="text-xs" />
                              <span className="hidden xs:inline">上一页</span>
                            </button>
                            <div className="flex items-center gap-1">
                              {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
                                let pageNum;
                                if (totalPages <= 3) {
                                  pageNum = i + 1;
                                } else if (currentPage <= 2) {
                                  pageNum = i + 1;
                                } else if (currentPage >= totalPages - 1) {
                                  pageNum = totalPages - 2 + i;
                                } else {
                                  pageNum = currentPage - 1 + i;
                                }
                                return (
                                  <button
                                    key={pageNum}
                                    onClick={() => setCurrentPage(pageNum)}
                                    className={`px-2 py-1.5 sm:px-3 rounded transition-colors border border-white text-xs sm:text-sm ${
                                      currentPage === pageNum
                                        ? 'bg-white text-black'
                                        : 'bg-black text-white hover:bg-gray-900'
                                    }`}
                                  >
                                    {pageNum}
                                  </button>
                                );
                              })}
                            </div>
                            <button
                              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                              disabled={currentPage === totalPages}
                              className="px-2 py-1.5 sm:px-3 bg-black border border-white text-white hover:bg-gray-900 disabled:bg-gray-900 disabled:text-gray-600 disabled:cursor-not-allowed rounded transition-colors flex items-center gap-1 text-xs sm:text-sm"
                            >
                              <span className="hidden xs:inline">下一页</span>
                              <FaArrowRight className="text-xs" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : queryResult.type === 'table' && queryResult.rows?.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <div className="text-4xl mb-4">📭</div>
                      <p>查询结果为空</p>
                    </div>
                  ) : (
                    <div className="p-6">
                      <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <div className="text-green-400 text-xl">✓</div>
                          <div className="flex-1 space-y-2">
                            <h3 className="text-green-400 font-semibold">执行成功</h3>
                            {queryResult.affectedRows !== undefined && (
                              <p className="text-green-300 text-sm">
                                影响行数：{queryResult.affectedRows}
                              </p>
                            )}
                            {queryResult.insertId !== null && queryResult.insertId !== undefined && (
                              <p className="text-green-300 text-sm">
                                新增 ID：{queryResult.insertId}
                              </p>
                            )}
                            {queryResult.message && (
                              <p className="text-green-300 text-sm font-mono">
                                {queryResult.message}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!queryResult && !queryError && (
              <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                <div className="text-6xl mb-4 opacity-50">🗄️</div>
                <p className="text-lg">输入 SQL 语句并点击执行</p>
                <p className="text-sm mt-2">或在左侧点击表名查看数据</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI 助手模态框 */}
      {showAIModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-black border-2 border-white rounded-lg max-w-4xl w-full max-h-[80vh] flex flex-col overflow-hidden">
            {/* 模态框头部 */}
            <div className="bg-gray-900 px-6 py-4 border-b border-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🤖</span>
                <div>
                  <h3 className="text-white font-bold text-lg">AI 推荐的命令</h3>
                  <p className="text-gray-400 text-sm">基于您的自然语言描述生成</p>
                </div>
              </div>
              <button
                onClick={cancelAIModal}
                className="text-gray-400 hover:text-white transition-colors text-2xl"
              >
                ✕
              </button>
            </div>

            {/* 模态框内容 */}
            <div className="flex-1 overflow-auto p-6">
              <textarea
                value={aiGeneratedSQL}
                readOnly
                placeholder={aiLoading ? '🤖 AI 正在生成 SQL 命令...' : '等待生成...'}
                className="w-full h-64 bg-black border border-white text-white font-mono text-sm p-4 rounded-lg resize-none focus:outline-none"
                style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
              />
            </div>

            {/* 模态框底部 */}
            <div className="bg-gray-900 px-6 py-4 border-t border-white flex items-center justify-end gap-3">
              <button
                onClick={cancelAIModal}
                className="px-6 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={executeAISQL}
                disabled={!aiGeneratedSQL.trim() || aiLoading}
                className="px-6 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <FaPlay />
                执行
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}