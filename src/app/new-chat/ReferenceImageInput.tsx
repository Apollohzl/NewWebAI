// 参考图链接输入组件
'use client';

import React, { useState } from 'react';

interface ReferenceImage {
  id: string;
  url: string;
  type: 'reference' | 'frame';
}

interface ReferenceImageInputProps {
  type: 'reference' | 'frame';
  maxImages: number;
  onChange: (urls: string[]) => void;
}

export default function ReferenceImageInput({ type, maxImages, onChange }: ReferenceImageInputProps) {
  const [images, setImages] = useState<ReferenceImage[]>([]);
  const [inputUrl, setInputUrl] = useState('');

  const handleAddImage = () => {
    if (!inputUrl.trim()) return;
    if (images.length >= maxImages) {
      alert(`最多只能添加${maxImages}张图片`);
      return;
    }
    
    // 验证URL格式
    try {
      new URL(inputUrl);
    } catch {
      alert('请输入有效的URL');
      return;
    }

    const newImage: ReferenceImage = {
      id: Date.now().toString(),
      url: inputUrl.trim(),
      type
    };

    const newImages = [...images, newImage];
    setImages(newImages);
    onChange(newImages.map(img => img.url));
    setInputUrl('');
  };

  const handleRemoveImage = (id: string) => {
    const newImages = images.filter(img => img.id !== id);
    setImages(newImages);
    onChange(newImages.map(img => img.url));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddImage();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={type === 'reference' 
            ? '输入参考图链接（最多5张）' 
            : '输入首尾帧链接（最多2张）'}
          className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button
          onClick={handleAddImage}
          disabled={images.length >= maxImages}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          添加
        </button>
      </div>

      {images.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs text-slate-400">
            已添加 {images.length}/{maxImages} 张图片
          </div>
          <div className="flex flex-wrap gap-2">
            {images.map((img, index) => (
              <div
                key={img.id}
                className="relative group bg-slate-700 rounded-lg overflow-hidden border border-slate-600"
              >
                <img
                  src={img.url}
                  alt={`参考图 ${index + 1}`}
                  className="w-16 h-16 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI4IiBjeT0iOCIgcj0iOCIgZmlsbD0iI2MzYzRjNCIvPjx0c3BhbmUgeD0iMiIgeT0iNSIgZmlsbD0id2hpdGUiIHN0eWxlPSJmb250LWZhbWlseTogc2Fucy1zZXJpZjsiPkVycm9yPC90c3BhbmU+PC9zdmc+';
                  }}
                />
                <button
                  onClick={() => handleRemoveImage(img.id)}
                  className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs text-center py-0.5">
                  {type === 'frame' ? (index === 0 ? '首帧' : '尾帧') : index + 1}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-xs text-slate-500">
        💡 {type === 'reference' 
          ? '提示：参考图链接将作为参考图片参数传递给AI模型（仅部分模型支持）'
          : '提示：首尾帧链接将作为视频生成的首帧和尾帧参数（仅部分模型支持）'}
      </div>
    </div>
  );
}
