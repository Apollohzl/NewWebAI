'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface LogEntry {
  id: number;
  operation_type: string;
  operation_detail: string;
  status: 'success' | 'failed';
  error_message: string | null;
  related_id: string | null;
  created_at: string;
}

export default function LogViewerPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [cleanupStats, setCleanupStats] = useState<any>(null);
  const [isRunningCleanup, setIsRunningCleanup] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const logsPerPage = 20;

  // 显示通知
  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  // 加载日志
  const loadLogs = async () => {
    try {
      setIsLoading(true);
      const offset = (currentPage - 1) * logsPerPage;
      
      let url = `/api/media/logs?limit=${logsPerPage}&offset=${offset}`;
      if (filterType) url += `&type=${encodeURIComponent(filterType)}`;
      if (filterStatus) url += `&status=${encodeURIComponent(filterStatus)}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        setLogs(data.data);
        setTotalLogs(data.pagination.total);
      }
    } catch (error) {
      console.error('Failed to load logs:', error);
      showNotification('error', '加载日志失败');
    } finally {
      setIsLoading(false);
    }
  };

  // 加载清理统计
  const loadCleanupStats = async () => {
    try {
      const response = await fetch('/api/media/cleanup');
      const data = await response.json();
      if (data.success) {
        setCleanupStats(data.data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  // 运行清理任务
  const runCleanup = async () => {
    if (!confirm('确定要运行清理任务吗？')) return;

    try {
      setIsRunningCleanup(true);
      const response = await fetch('/api/media/cleanup', {
        method: 'POST'
      });
      const result = await response.json();

      if (result.success) {
        showNotification('success', result.message || '清理任务完成');
        loadLogs();
        loadCleanupStats();
      } else {
        throw new Error(result.error || '清理失败');
      }
    } catch (error: any) {
      console.error('Cleanup failed:', error);
      showNotification('error', error.message || '清理任务失败');
    } finally {
      setIsRunningCleanup(false);
    }
  };

  // 删除单条日志
  const deleteLog = async (id: number) => {
    if (!confirm('确定要删除这条日志吗？')) return;

    try {
      const response = await fetch(`/api/media/logs?id=${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();

      if (result.success) {
        showNotification('success', '日志已删除');
        loadLogs();
      } else {
        throw new Error(result.error || '删除失败');
      }
    } catch (error: any) {
      console.error('Delete log failed:', error);
      showNotification('error', error.message || '删除日志失败');
    }
  };

  // 删除旧日志
  const deleteOldLogs = async () => {
    if (!confirm('确定要删除7天前的所有日志吗？')) return;

    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const response = await fetch(`/api/media/logs?olderThan=${encodeURIComponent(sevenDaysAgo)}`, {
        method: 'DELETE'
      });
      const result = await response.json();

      if (result.success) {
        showNotification('success', '旧日志已删除');
        loadLogs();
      } else {
        throw new Error(result.error || '删除失败');
      }
    } catch (error: any) {
      console.error('Delete old logs failed:', error);
      showNotification('error', error.message || '删除旧日志失败');
    }
  };

  // 初始化
  useEffect(() => {
    loadLogs();
    loadCleanupStats();
    
    // 每60秒自动刷新日志
    const interval = setInterval(() => {
      loadLogs();
      loadCleanupStats();
    }, 60000);
    
    return () => clearInterval(interval);
  }, [currentPage, filterType, filterStatus]);

  // 格式化时间
  const formatTime = (time: string): string => {
    return new Date(time).toLocaleString('zh-CN');
  };

  // 获取操作类型图标
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'upload': return '📤';
      case 'delete': return '🗑️';
      case 'cleanup': return '🧹';
      case 'error': return '⚠️';
      default: return '📝';
    }
  };

  // 获取状态颜色
  const getStatusClass = (status: string) => {
    return status === 'success' 
      ? 'bg-green-100 text-green-800' 
      : 'bg-red-100 text-red-800';
  };

  const totalPages = Math.ceil(totalLogs / logsPerPage);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      {/* 顶部导航 */}
      <header className="bg-white shadow-sm mb-8">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => router.push('/up')}
            className="text-gray-600 hover:text-gray-900"
          >
            ← 返回文件上传
          </button>
          <div className="flex items-center space-x-2">
            <img src="/logo.png" alt="NewWebAI" className="h-7 w-7" />
            <h1 className="text-2xl font-bold text-black">操作日志</h1>
          </div>
          <div className="w-32"></div>
        </div>
      </header>

      {/* 通知 */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg ${
          notification.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {notification.message}
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4">
        {/* 统计卡片 */}
        {cleanupStats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-black mb-2">总文件数</h3>
              <p className="text-3xl font-bold text-blue-600">{cleanupStats.total}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-black mb-2">已过期待清理</h3>
              <p className="text-3xl font-bold text-red-600">{cleanupStats.expired}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-black mb-2">即将过期</h3>
              <p className="text-3xl font-bold text-orange-600">{cleanupStats.soonExpire}</p>
            </div>
          </div>
        )}

        {/* 操作栏 */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-4">
              {/* 类型筛选 */}
              <select
                value={filterType}
                onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
                className="px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">所有类型</option>
                <option value="upload">上传</option>
                <option value="delete">删除</option>
                <option value="cleanup">清理</option>
                <option value="error">错误</option>
              </select>

              {/* 状态筛选 */}
              <select
                value={filterStatus}
                onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
                className="px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">所有状态</option>
                <option value="success">成功</option>
                <option value="failed">失败</option>
              </select>
            </div>

            <div className="flex gap-3">
              <button
                onClick={runCleanup}
                disabled={isRunningCleanup}
                className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:bg-orange-300"
              >
                {isRunningCleanup ? '清理中...' : '🧹 立即清理'}
              </button>
              <button
                onClick={deleteOldLogs}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                删除旧日志
              </button>
              <button
                onClick={loadLogs}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                🔄 刷新
              </button>
            </div>
          </div>
        </div>

        {/* 日志列表 */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {isLoading ? (
            <div className="text-center py-12 text-gray-500">
              加载中...
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-4">📭</div>
              <p>暂无日志记录</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        时间
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        类型
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        详情
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        状态
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        关联ID
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {formatTime(log.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-lg mr-2">
                            {getTypeIcon(log.operation_type)}
                          </span>
                          <span className="text-sm font-medium text-gray-900">
                            {log.operation_type}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {log.operation_detail}
                          </div>
                          {log.error_message && (
                            <div className="text-xs text-red-600 mt-1">
                              错误: {log.error_message}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(log.status)}`}>
                            {log.status === 'success' ? '成功' : '失败'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {log.related_id || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => deleteLog(log.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            删除
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 分页 */}
              {totalPages > 1 && (
                <div className="bg-white px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                  <div className="text-sm text-gray-500">
                    共 {totalLogs} 条日志，第 {currentPage} / {totalPages} 页
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      上一页
                    </button>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      下一页
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
