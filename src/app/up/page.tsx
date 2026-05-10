'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface MediaFile {
  id: string;
  file_hash: string;
  file_url: string;
  file_name: string;
  file_type: string;
  file_size: number;
  media_type: 'image' | 'audio' | 'video';
  uploaded_at: string;
  delete_at: string;
}

export default function MediaUploadPage() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // 显示通知
  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  // 加载文件列表
  const loadFiles = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/media/upload');
      const data = await response.json();
      if (data.success) {
        setMediaFiles(data.data);
        setLastRefresh(new Date());
      }
    } catch (error) {
      console.error('Failed to load files:', error);
      showNotification('error', '加载文件列表失败');
    } finally {
      setIsLoading(false);
    }
  };

  // 初始化加载和自动刷新
  useEffect(() => {
    loadFiles();
    
    // 每60秒自动刷新
    const interval = setInterval(() => {
      loadFiles();
    }, 60000);
    
    return () => clearInterval(interval);
  }, []);

  // 处理文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
  };

  // 处理拖放
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0] || null;
    setSelectedFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // 处理上传
  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append('file', selectedFile);

      // 模拟上传进度
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData
      });

      clearInterval(progressInterval);

      const result = await response.json();

      if (result.success) {
        setUploadProgress(100);
        showNotification('success', '文件上传成功！');
        setSelectedFile(null);
        
        // 重置进度并重新加载文件列表
        setTimeout(() => {
          setUploadProgress(0);
          loadFiles();
        }, 1000);
      } else {
        throw new Error(result.error || '上传失败');
      }
    } catch (error: any) {
      console.error('Upload failed:', error);
      showNotification('error', error.message || '上传失败');
    } finally {
      setIsUploading(false);
    }
  };

  // 删除文件
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个文件吗？')) return;

    try {
      setDeleteLoading(id);
      const response = await fetch(`/api/media/delete?id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const result = await response.json();

      if (result.success) {
        showNotification('success', '文件已删除');
        loadFiles();
      } else {
        throw new Error(result.error || '删除失败');
      }
    } catch (error: any) {
      console.error('Delete failed:', error);
      showNotification('error', error.message || '删除失败');
    } finally {
      setDeleteLoading(null);
    }
  };

  // 复制链接
  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url)
      .then(() => showNotification('success', '链接已复制到剪贴板'))
      .catch(() => showNotification('error', '复制链接失败'));
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  // 格式化时间
  const formatTime = (time: string): string => {
    return new Date(time).toLocaleString('zh-CN');
  };

  // 计算剩余时间
  const getTimeLeft = (deleteAt: string): string => {
    const now = new Date();
    const deleteTime = new Date(deleteAt);
    const diff = deleteTime.getTime() - now.getTime();

    if (diff <= 0) return '已过期';

    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}天 ${hours % 24}小时`;
    if (hours > 0) return `${hours}小时 ${minutes % 60}分钟`;
    return `${minutes}分钟`;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      {/* 顶部导航 */}
      <header className="bg-white shadow-sm mb-8">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="text-gray-600 hover:text-gray-900"
          >
            ← 返回首页
          </button>
          <div className="flex items-center space-x-2">
            <img src="/logo.png" alt="NewWebAI" className="h-7 w-7" />
            <h1 className="text-2xl font-bold text-black">文件上传</h1>
          </div>
          <button
            onClick={() => router.push('/sqllog')}
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm"
          >
            查看日志
          </button>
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
        {/* 上传区域 */}
        <div className="bg-white rounded-lg shadow p-8 mb-8">
          <h2 className="text-xl font-semibold text-black mb-4">上传文件</h2>
          
          {!selectedFile ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => document.getElementById('file-input')?.click()}
              className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
            >
              <input
                id="file-input"
                type="file"
                accept="image/*,audio/*,video/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="text-4xl mb-4">📁</div>
              <p className="text-gray-600 mb-2">点击或拖放文件到此处上传</p>
              <p className="text-sm text-gray-400">支持图片、音频、视频，最大 10MB</p>
            </div>
          ) : (
            <div className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="text-3xl">
                    {selectedFile.type.startsWith('image/') && '🖼️'}
                    {selectedFile.type.startsWith('audio/') && '🎵'}
                    {selectedFile.type.startsWith('video/') && '🎬'}
                  </div>
                  <div>
                    <p className="font-medium text-black">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500">{formatFileSize(selectedFile.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedFile(null)}
                  className="text-gray-500 hover:text-red-500"
                >
                  ✕
                </button>
              </div>

              {/* 上传进度 */}
              {isUploading && (
                <div className="mb-4">
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-blue-600 h-2.5 rounded-full transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-500 mt-1 text-center">
                    {uploadProgress < 100 ? `上传中... ${uploadProgress}%` : '处理中...'}
                  </p>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="flex-1 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {isUploading ? '上传中...' : '开始上传'}
                </button>
                <button
                  onClick={() => setSelectedFile(null)}
                  disabled={isUploading}
                  className="px-6 py-3 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:cursor-not-allowed"
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 文件列表 */}
        <div className="bg-white rounded-lg shadow p-8">
          <h2 className="text-xl font-semibold text-black mb-6">已上传文件</h2>
          
          {isLoading ? (
            <div className="text-center py-12 text-gray-500">
              加载中...
            </div>
          ) : mediaFiles.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <div className="text-4xl mb-4">📭</div>
              <p>暂无已上传文件</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mediaFiles.map((file) => (
                <div key={file.id} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                  {/* 预览区域 */}
                  <div className="bg-gray-100 aspect-video flex items-center justify-center">
                    {file.media_type === 'image' && (
                      <img
                        src={file.file_url}
                        alt={file.file_name}
                        className="max-h-full max-w-full object-contain"
                      />
                    )}
                    {file.media_type === 'audio' && (
                      <div className="text-center">
                        <div className="text-4xl mb-2">🎵</div>
                        <audio
                          src={file.file_url}
                          controls
                          className="w-full px-4"
                        />
                      </div>
                    )}
                    {file.media_type === 'video' && (
                      <video
                        src={file.file_url}
                        controls
                        className="max-h-full max-w-full"
                      />
                    )}
                  </div>

                  {/* 文件信息 */}
                  <div className="p-4">
                    <h3 className="font-medium text-black truncate mb-1" title={file.file_name}>
                      {file.file_name}
                    </h3>
                    <div className="text-sm text-gray-500 space-y-1">
                      <p>大小：{formatFileSize(file.file_size)}</p>
                      <p>类型：{file.media_type}</p>
                      <p>上传时间：{formatTime(file.uploaded_at)}</p>
                      <p className="text-orange-600">
                        剩余时间：{getTimeLeft(file.delete_at)}
                      </p>
                    </div>

                    {/* 操作按钮 */}
                    <div className="flex space-x-2 mt-4">
                      <button
                        onClick={() => copyUrl(file.file_url)}
                        className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm"
                      >
                        复制链接
                      </button>
                      <button
                        onClick={() => handleDelete(file.id)}
                        disabled={deleteLoading === file.id}
                        className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:bg-red-300 text-sm"
                      >
                        {deleteLoading === file.id ? '删除中' : '删除'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 刷新按钮 */}
          <div className="mt-6 text-center">
            <div className="mb-2 flex items-center justify-center gap-4">
              <button
                onClick={loadFiles}
                className="px-6 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
              >
                🔄 刷新列表
              </button>
              {lastRefresh && (
                <span className="text-sm text-gray-500">
                  上次刷新: {new Date(lastRefresh).toLocaleTimeString('zh-CN')}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400">
              ⚙️ 列表每60秒自动刷新
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
