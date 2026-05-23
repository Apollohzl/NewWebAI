'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface UploadResult {
  id: string;
  url: string;
  githubUrl: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
}

export default function GitHubUploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError('文件大小不能超过 10MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError('只支持图片文件');
        return;
      }
      setSelectedFile(file);
      setError(null);
      setUploadResult(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError('文件大小不能超过 10MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError('只支持图片文件');
        return;
      }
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

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url)
      .then(() => alert('链接已复制到剪贴板'))
      .catch(() => alert('复制失败'));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      setError(null);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append('file', selectedFile);

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 80));
      }, 200);

      const response = await fetch('/api/upload/github', {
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

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-12 px-4">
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
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-white mb-3">图片上传 (GitHub)</h1>
          <p className="text-white/60">上传图片到 GitHub 仓库，最大 10MB</p>
        </div>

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
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {!selectedFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer"
            >
              <div className="text-6xl mb-4">🖼️</div>
              <p className="text-white text-lg mb-2">
                点击或拖放图片到此处
              </p>
              <p className="text-white/40 text-sm">
                支持 JPG, PNG, GIF, WebP 等格式，最大 10MB
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-center gap-4">
                <div className="text-5xl">🖼️</div>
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

        {error && (
          <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-center">
            {error}
          </div>
        )}

        {uploadResult && (
          <div className="mt-8 bg-white/5 backdrop-blur-lg rounded-2xl p-8 border border-white/10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                <span className="text-green-400 text-xl">✓</span>
              </div>
              <h2 className="text-xl font-semibold text-white">上传成功</h2>
            </div>

            <div className="bg-black/20 rounded-xl p-4 mb-6">
              <img
                src={uploadResult.url}
                alt={uploadResult.originalName}
                className="max-h-64 mx-auto rounded-lg"
              />
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-white/50">文件名</span>
                <span className="text-white">{uploadResult.originalName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/50">大小</span>
                <span className="text-white">{formatFileSize(uploadResult.fileSize)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/50">哈希ID</span>
                <span className="text-white font-mono">{uploadResult.id}</span>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm text-white/50">短链接（推荐）</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={uploadResult.url}
                  readOnly
                  className="flex-1 bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white text-sm"
                />
                <button
                  onClick={() => copyUrl(uploadResult.url)}
                  className="px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                >
                  复制
                </button>
              </div>

              <label className="text-sm text-white/50">GitHub 原始链接</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={uploadResult.githubUrl}
                  readOnly
                  className="flex-1 bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white/60 text-sm"
                />
                <button
                  onClick={() => copyUrl(uploadResult.githubUrl)}
                  className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
                >
                  复制
                </button>
              </div>
            </div>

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
