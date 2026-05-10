'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface UploadResult {
  id: string;
  url: string;
  fileName: string;
  contentType: string;
  size: number;
  duplicate?: boolean;
}

export default function MediaUploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // 处理文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setUploadResult(null);
    }
  };

  // 处理拖放
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
      setUploadResult(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  // 复制链接
  const copyUrl = () => {
    if (uploadResult?.url) {
      navigator.clipboard.writeText(uploadResult.url)
        .then(() => alert('链接已复制到剪贴板'))
        .catch(() => alert('复制失败'));
    }
  };

  // 处理上传
  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      setError(null);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append('file', selectedFile);

      // 模拟进度
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 15, 85));
      }, 150);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const result = await response.json();

      if (result.success) {
        setUploadResult(result.data);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        throw new Error(result.error || '上传失败');
      }
    } catch (err: any) {
      setError(err.message || '上传失败，请重试');
    } finally {
      setIsUploading(false);
    }
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  // 获取文件类型图标
  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return '🖼️';
    if (type.startsWith('audio/')) return '🎵';
    if (type.startsWith('video/')) return '🎬';
    return '📄';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-12 px-4">
      {/* 返回按钮 */}
      <div className="max-w-2xl mx-auto mb-8">
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
        >
          <span>←</span>
          <span>返回首页</span>
        </button>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* 标题 */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-white mb-3">媒体文件上传</h1>
          <p className="text-white/60">支持图片、音频、视频，最大 10MB</p>
        </div>

        {/* 上传区域 */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative bg-white/5 backdrop-blur-lg border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ${
            isDragging
              ? 'border-purple-400 bg-purple-500/10'
              : 'border-white/20 hover:border-purple-400/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,audio/*,video/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {!selectedFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer"
            >
              <div className="text-6xl mb-4">📁</div>
              <p className="text-white text-lg mb-2">
                点击或拖放文件到此处
              </p>
              <p className="text-white/40 text-sm">
                支持 JPG, PNG, GIF, MP3, MP4 等格式
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 文件预览 */}
              <div className="flex items-center justify-center gap-4">
                <div className="text-5xl">{getFileIcon(selectedFile.type)}</div>
                <div className="text-left">
                  <p className="text-white font-medium">{selectedFile.name}</p>
                  <p className="text-white/50 text-sm">{formatFileSize(selectedFile.size)}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="ml-4 text-white/40 hover:text-red-400 transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* 上传进度 */}
              {isUploading && (
                <div className="max-w-xs mx-auto">
                  <div className="w-full bg-white/10 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-white/60 text-sm mt-2">
                    {uploadProgress < 100 ? `上传中... ${uploadProgress}%` : '处理中...'}
                  </p>
                </div>
              )}

              {/* 上传按钮 */}
              <button
                onClick={handleUpload}
                disabled={isUploading}
                className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium rounded-full hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-purple-500/25"
              >
                {isUploading ? '上传中...' : '开始上传'}
              </button>
            </div>
          )}
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-center">
            {error}
          </div>
        )}

        {/* 上传成功结果 */}
        {uploadResult && (
          <div className="mt-8 bg-white/5 backdrop-blur-lg rounded-2xl p-8 border border-white/10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                <span className="text-green-400 text-xl">✓</span>
              </div>
              <h2 className="text-xl font-semibold text-white">上传成功</h2>
            </div>

            {/* 预览 */}
            <div className="bg-black/20 rounded-xl p-4 mb-6">
              {uploadResult.contentType.startsWith('image/') && (
                <img
                  src={uploadResult.url}
                  alt={uploadResult.fileName}
                  className="max-h-64 mx-auto rounded-lg"
                />
              )}
              {uploadResult.contentType.startsWith('audio/') && (
                <div className="text-center py-4">
                  <div className="text-4xl mb-3">🎵</div>
                  <audio
                    src={uploadResult.url}
                    controls
                    className="w-full max-w-md mx-auto"
                  />
                </div>
              )}
              {uploadResult.contentType.startsWith('video/') && (
                <video
                  src={uploadResult.url}
                  controls
                  className="max-h-64 mx-auto rounded-lg"
                />
              )}
            </div>

            {/* 文件信息 */}
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-white/50">文件名</span>
                <span className="text-white">{uploadResult.fileName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/50">类型</span>
                <span className="text-white">{uploadResult.contentType}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/50">大小</span>
                <span className="text-white">{formatFileSize(uploadResult.size)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/50">重复文件</span>
                <span className="text-white">{uploadResult.duplicate ? '是' : '否'}</span>
              </div>
            </div>

            {/* 链接 */}
            <div className="space-y-3">
              <label className="text-sm text-white/50">文件链接</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={uploadResult.url}
                  readOnly
                  className="flex-1 bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white text-sm"
                />
                <button
                  onClick={copyUrl}
                  className="px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                >
                  复制
                </button>
              </div>
            </div>

            {/* 再次上传 */}
            <button
              onClick={() => setUploadResult(null)}
              className="w-full mt-6 py-3 border border-white/20 text-white/80 rounded-lg hover:bg-white/5 transition-colors"
            >
              继续上传
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
