'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaExternalLinkAlt, FaTimes } from 'react-icons/fa';

interface AdItem {
  id: string;
  title: string;
  url: string;
  cover?: string;
}

export default function AdComponent() {
  const [ad, setAd] = useState<AdItem | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const fetchAd = async () => {
      try {
        const response = await fetch('/api/ads');
        const ads: AdItem[] = await response.json();
        if (ads && ads.length > 0) {
          const randomIndex = Math.floor(Math.random() * ads.length);
          setAd(ads[randomIndex]);
          setTimeout(() => setIsVisible(true), 100);
        }
      } catch (error) {
        console.error('Failed to load ads:', error);
      }
    };

    fetchAd();
  }, []);

  if (!ad) {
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
        <p className="text-purple-600 text-sm mt-3">加载广告中...</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="relative group"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 20 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <div className="absolute -top-2 -right-2 z-10">
        <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-2 py-1 rounded-full">
          广告
        </span>
      </div>

      <a
        href={ad.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block bg-white border border-purple-100 rounded-xl shadow-md overflow-hidden
                   transition-all duration-300 hover:shadow-xl hover:scale-[1.02] hover:border-purple-200"
      >
        {ad.cover && (
          <div className="relative overflow-hidden">
            <img
              src={ad.cover}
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
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-400 group-hover:text-purple-500 transition-colors">
              点击查看详情
            </span>
            <FaExternalLinkAlt className="text-purple-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-[-8px] group-hover:translate-x-0" />
          </div>
        </div>
      </a>

      <motion.div
        className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
        initial={{ width: 0 }}
        whileHover={{ width: '60%' }}
        transition={{ duration: 0.3 }}
      />
    </motion.div>
  );
}
