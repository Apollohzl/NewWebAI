'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaExternalLinkAlt } from 'react-icons/fa';

interface Ad {
  id: string;
  title: string;
  description?: string;
  link_url: string;
  image_url?: string;
  ad_type: string;
  views: number;
  clicks: number;
}

interface AdComponentProps {
  placementId: string;
}

export default function AdComponent({ placementId }: AdComponentProps) {
  const [ad, setAd] = useState<Ad | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAd();
  }, [placementId]);

  const fetchAd = async () => {
    try {
      const response = await fetch(`/api/ads?placement=${placementId}`);
      const ads: Ad[] = await response.json();
      
      if (ads && ads.length > 0) {
        const randomIndex = Math.floor(Math.random() * ads.length);
        const selectedAd = ads[randomIndex];
        setAd(selectedAd);
        
        setTimeout(() => setIsVisible(true), 100);
        
        await fetch(`/api/ads/${selectedAd.id}/view`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pageUrl: typeof window !== 'undefined' ? window.location.href : ''
          })
        });
      }
    } catch (error) {
      console.error('Failed to fetch ads:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = async () => {
    if (!ad) return;
    
    try {
      await fetch(`/api/ads/${ad.id}/click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
    } catch (error) {
      console.error('Failed to record click:', error);
    }
  };

  if (loading) {
    return (
      <motion.div
        className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100 rounded-xl p-6 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center justify-center space-x-2">
          <motion.div
            className="w-3 h-3 bg-purple-400 rounded-full"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <motion.div
            className="w-3 h-3 bg-pink-400 rounded-full"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
          />
          <motion.div
            className="w-3 h-3 bg-purple-400 rounded-full"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
          />
        </div>
        <p className="text-purple-600 text-sm mt-3">广告加载中...</p>
      </motion.div>
    );
  }

  if (!ad) {
    return null;
  }

  return (
    <motion.div
      className="relative group"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 20 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <div className="absolute -top-2 -right-2 z-10">
        <span className="bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs px-2 py-1 rounded-full shadow-sm">
          广告
        </span>
      </div>

      <a
        href={ad.link_url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="block bg-white border border-purple-100 rounded-xl shadow-sm overflow-hidden
                   transition-all duration-300 hover:shadow-lg hover:scale-[1.02] hover:border-purple-200"
      >
        {ad.image_url && (
          <div className="relative overflow-hidden">
            <img
              src={ad.image_url}
              alt={ad.title}
              className="w-full h-36 object-cover transition-transform duration-500 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
        )}
        <div className="p-4">
          <h3 className="font-medium text-gray-800 text-sm group-hover:text-purple-600 transition-colors line-clamp-2">
            {ad.title}
          </h3>
          {ad.description && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
              {ad.description}
            </p>
          )}
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-400 group-hover:text-purple-500 transition-colors">
              点击查看详情
            </span>
            <FaExternalLinkAlt className="text-purple-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-[-8px] group-hover:translate-x-0" />
          </div>
        </div>
      </a>

      <motion.div
        className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full"
        initial={{ width: 0 }}
        whileHover={{ width: '60%' }}
        transition={{ duration: 0.3 }}
      />
    </motion.div>
  );
}
