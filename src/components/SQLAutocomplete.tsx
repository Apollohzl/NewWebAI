'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { FaCheck, FaDatabase, FaTable, FaColumns } from 'react-icons/fa';

interface AutocompleteItem {
  label: string;
  value: string;
  type: 'keyword' | 'table' | 'column' | 'function';
  description?: string;
}

interface SQLAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  tables: string[];
  columns: Record<string, string[]>;
  onExecute?: () => void;
}

// SQL 关键字列表
const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'LIKE', 'BETWEEN',
  'ORDER BY', 'GROUP BY', 'HAVING', 'LIMIT', 'OFFSET',
  'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
  'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE', 'TRUNCATE',
  'JOIN', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL OUTER JOIN',
  'ON', 'AS', 'DISTINCT', 'COUNT', 'SUM', 'AVG', 'MAX', 'MIN',
  'ASC', 'DESC', 'NULL', 'IS NULL', 'IS NOT NULL',
  'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT',
  'EXISTS', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
  'PRIMARY KEY', 'FOREIGN KEY', 'REFERENCES', 'CONSTRAINT',
  'INDEX', 'UNIQUE', 'DEFAULT', 'AUTO_INCREMENT',
  'SHOW TABLES', 'SHOW COLUMNS', 'DESCRIBE', 'EXPLAIN'
];

// SQL 函数
const SQL_FUNCTIONS = [
  'CONCAT', 'SUBSTRING', 'UPPER', 'LOWER', 'TRIM', 'LENGTH',
  'DATE', 'TIME', 'DATETIME', 'TIMESTAMP', 'YEAR', 'MONTH', 'DAY', 'HOUR', 'MINUTE', 'SECOND',
  'IFNULL', 'COALESCE', 'IF', 'NULLIF',
  'CAST', 'CONVERT', 'ROUND', 'FLOOR', 'CEIL', 'ABS',
  'GROUP_CONCAT', 'JSON_EXTRACT', 'JSON_OBJECT'
];

export default function SQLAutocomplete({ 
  value, 
  onChange, 
  tables, 
  columns,
  onExecute 
}: SQLAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [cursorPosition, setCursorPosition] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // 获取当前输入的单词
  const getCurrentWord = useCallback((text: string, position: number): string => {
    const before = text.substring(0, position);
    const match = before.match(/[\w*]+$/);
    return match ? match[0] : '';
  }, []);

  // 获取上下文（当前是在 FROM 后面还是 SELECT 后面等）
  const getContext = useCallback((text: string, position: number): string => {
    const before = text.substring(0, position).toUpperCase();
    
    if (/FROM\s+[\w]*$/i.test(before)) return 'after_from';
    if (/SELECT\s+[\w\s,.*]*$/i.test(before) && !before.includes('FROM')) return 'after_select';
    if (/WHERE\s+[\w\s=><!']*$/i.test(before)) return 'after_where';
    if (/JOIN\s+[\w]*$/i.test(before)) return 'after_join';
    if (/ORDER BY\s+[\w\s,]*$/i.test(before)) return 'after_order_by';
    if (/GROUP BY\s+[\w\s,]*$/i.test(before)) return 'after_group_by';
    if (/ON\s+[\w\s=><!'.]*$/i.test(before)) return 'after_on';
    
    return 'default';
  }, []);

  // 生成建议列表
  const generateSuggestions = useCallback((word: string, context: string) => {
    if (!word || word.length === 0) {
      // 如果没有输入，根据上下文显示默认建议
      if (context === 'after_from') {
        return tables.map(table => ({
          label: table,
          value: table,
          type: 'table' as const,
          description: '表名'
        }));
      }
      return [];
    }

    const wordLower = word.toLowerCase();
    const suggestions: AutocompleteItem[] = [];

    // 根据上下文添加建议
    if (context === 'after_from' || context === 'after_join') {
      // 表名建议
      tables.forEach(table => {
        if (table.toLowerCase().includes(wordLower)) {
          suggestions.push({
            label: table,
            value: table,
            type: 'table',
            description: '表名'
          });
        }
      });
    } else if (context === 'after_select' || context === 'after_order_by' || context === 'after_group_by') {
      // 列名建议（需要知道当前是哪个表）
      const lastTable = extractLastTable(value);
      if (lastTable && columns[lastTable]) {
        columns[lastTable].forEach(col => {
          if (col.toLowerCase().includes(wordLower)) {
            suggestions.push({
              label: col,
              value: col,
              type: 'column',
              description: `${lastTable} 表的列`
            });
          }
        });
      }
    }

    // 关键字建议
    SQL_KEYWORDS.forEach(keyword => {
      if (keyword.toLowerCase().startsWith(wordLower) && !suggestions.find(s => s.value === keyword)) {
        suggestions.push({
          label: keyword,
          value: keyword,
          type: 'keyword',
          description: 'SQL 关键字'
        });
      }
    });

    // 函数建议
    SQL_FUNCTIONS.forEach(func => {
      if (func.toLowerCase().startsWith(wordLower)) {
        suggestions.push({
          label: `${func}()`,
          value: func,
          type: 'function',
          description: 'SQL 函数'
        });
      }
    });

    return suggestions;
  }, [tables, columns, value]);

  // 从 SQL 中提取最后一个表名
  const extractLastTable = (sql: string): string | null => {
    const match = sql.match(/FROM\s+([`"']?[\w]+[`"']?)(?:\s+WHERE|\s+GROUP|\s+ORDER|\s*$)/i);
    return match ? match[1].replace(/[`"']/g, '') : null;
  };

  // 处理输入变化
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const newPosition = e.target.selectionStart;
    
    onChange(newValue);
    setCursorPosition(newPosition);
    
    const currentWord = getCurrentWord(newValue, newPosition);
    const context = getContext(newValue, newPosition);
    const newSuggestions = generateSuggestions(currentWord, context);
    
    setSuggestions(newSuggestions);
    setShowSuggestions(newSuggestions.length > 0);
    setSelectedIndex(-1);
  };

  // 处理键盘事件
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggestions) {
      if (e.key === 'Tab' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        onExecute?.();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, suggestions.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
        break;
      case 'Enter':
      case 'Tab':
        e.preventDefault();
        if (selectedIndex >= 0 && suggestions[selectedIndex]) {
          insertSuggestion(suggestions[selectedIndex]);
        } else if (suggestions.length > 0) {
          insertSuggestion(suggestions[0]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
    }
  };

  // 插入建议
  const insertSuggestion = (item: AutocompleteItem) => {
    const before = value.substring(0, cursorPosition);
    const after = value.substring(cursorPosition);
    
    // 找到当前单词的起始位置
    const match = before.match(/[\w*]+$/);
    const wordStart = match ? before.length - match[0].length : before.length;
    
    // 构建新文本
    let insertValue = item.value;
    
    // 如果是函数，添加括号
    if (item.type === 'function' && !item.value.includes('(')) {
      insertValue = `${item.value}()`;
    }
    
    const newValue = before.substring(0, wordStart) + insertValue + after;
    onChange(newValue);
    
    // 设置光标位置
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = wordStart + insertValue.length;
        textareaRef.current.setSelectionRange(newPosition, newPosition);
        textareaRef.current.focus();
      }
    }, 0);
    
    setShowSuggestions(false);
    setSelectedIndex(-1);
  };

  // 获取类型图标
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'keyword':
        return <span className="text-purple-400 text-xs font-mono">K</span>;
      case 'table':
        return <FaTable className="text-blue-400 text-sm" />;
      case 'column':
        return <FaColumns className="text-green-400 text-sm" />;
      case 'function':
        return <span className="text-yellow-400 text-xs font-mono">f()</span>;
      default:
        return null;
    }
  };

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          const currentWord = getCurrentWord(value, cursorPosition);
          const context = getContext(value, cursorPosition);
          const newSuggestions = generateSuggestions(currentWord, context);
          setSuggestions(newSuggestions);
          setShowSuggestions(newSuggestions.length > 0);
        }}
        onBlur={() => {
          setTimeout(() => setShowSuggestions(false), 200);
        }}
        placeholder="输入 SQL 查询语句...

示例：
• SELECT * FROM table_name
• SHOW TABLES
• DESCRIBE table_name"
        className="w-full h-32 bg-black border-2 border-white text-white font-mono text-sm p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none placeholder-gray-600"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />

      {/* 快捷键提示 */}
      <div className="absolute bottom-2 right-2 text-xs text-gray-600 space-x-2">
        <span>↑↓ 导航</span>
        <span>Tab 补全</span>
        <span>Ctrl+Enter 执行</span>
      </div>

      {/* 建议列表 */}
      {showSuggestions && suggestions.length > 0 && (
        <div 
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-1 bg-black border-2 border-white rounded-lg overflow-hidden shadow-xl max-h-64 overflow-y-auto"
          style={{ top: '100%' }}
        >
          <div className="text-xs text-gray-400 px-3 py-2 bg-gray-900 border-b border-white">
            智能提示 ({suggestions.length})
          </div>
          {suggestions.map((item, index) => (
            <div
              key={`${item.type}-${item.value}`}
              onClick={() => {
                setSelectedIndex(index);
                insertSuggestion(item);
              }}
              onMouseEnter={() => setSelectedIndex(index)}
              className={`px-4 py-3 cursor-pointer flex items-center justify-between transition-colors ${
                selectedIndex === index 
                  ? 'bg-gray-800 border-l-4 border-purple-500' 
                  : 'hover:bg-gray-900 border-l-4 border-transparent'
              }`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {getTypeIcon(item.type)}
                <div className="flex-1 min-w-0">
                  <div className="text-white font-mono text-sm font-medium truncate">
                    {item.label}
                  </div>
                  {item.description && (
                    <div className="text-xs text-gray-500 truncate">
                      {item.description}
                    </div>
                  )}
                </div>
              </div>
              {selectedIndex === index && (
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <FaCheck className="text-purple-400" />
                  <span className="text-gray-500">Tab</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
