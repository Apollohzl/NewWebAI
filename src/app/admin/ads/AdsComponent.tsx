'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaPlus, FaEdit, FaTrash, FaToggleOn, FaToggleOff } from 'react-icons/fa';

interface Ad {
  id: string;
  title: string;
  description?: string;
  link_url: string;
  image_url?: string;
  ad_type: string;
  placement_id?: string;
  priority: number;
  start_time?: string;
  end_time?: string;
  is_active: boolean;
  is_premium: boolean;
  views: number;
  clicks: number;
  ctr: number;
  advertiser_name?: string;
  advertiser_email?: string;
  budget?: number;
  spent: number;
  created_at: string;
  updated_at: string;
}

interface AdPlacement {
  id: string;
  name: string;
  description?: string;
  page: string;
  position: string;
  max_ads: number;
  is_active: boolean;
}

export default function AdsComponent() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [placements, setPlacements] = useState<AdPlacement[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);
  const [formData, setFormData] = useState<Partial<Ad>>({
    title: '',
    description: '',
    link_url: '',
    image_url: '',
    ad_type: 'banner',
    placement_id: '',
    priority: 0,
    is_active: true,
    is_premium: false
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [adsRes, placementsRes] = await Promise.all([
        fetch('/api/ads'),
        fetch('/api/ad-placements')
      ]);
      
      const adsData = await adsRes.json();
      const placementsData = await placementsRes.json();
      
      setAds(adsData);
      setPlacements(placementsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingAd) {
        await fetch(`/api/ads/${editingAd.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      } else {
        await fetch('/api/ads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
      }
      
      setShowModal(false);
      setEditingAd(null);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving ad:', error);
    }
  };

  const handleEdit = (ad: Ad) => {
    setEditingAd(ad);
    setFormData(ad);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个广告吗？')) return;
    
    try {
      await fetch(`/api/ads/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (error) {
      console.error('Error deleting ad:', error);
    }
  };

  const handleToggleActive = async (ad: Ad) => {
    try {
      await fetch(`/api/ads/${ad.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !ad.is_active })
      });
      fetchData();
    } catch (error) {
      console.error('Error toggling ad:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      link_url: '',
      image_url: '',
      ad_type: 'banner',
      placement_id: '',
      priority: 0,
      is_active: true,
      is_premium: false
    });
  };

  const getPlacementName = (id?: string) => {
    return placements.find(p => p.id === id)?.name || '未分配';
  };

  const stats = [
    { label: '总广告数', value: ads.length, color: 'text-purple-400' },
    { label: '活跃广告', value: ads.filter(a => a.is_active).length, color: 'text-green-400' },
    { label: '总展示', value: ads.reduce((sum, a) => sum + a.views, 0).toLocaleString(), color: 'text-blue-400' },
    { label: '总点击', value: ads.reduce((sum, a) => sum + a.clicks, 0).toLocaleString(), color: 'text-orange-400' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">广告管理</h2>
          <p className="text-gray-400 mt-1">管理您的广告投放</p>
        </div>
        <button
          onClick={() => {
            setEditingAd(null);
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl font-medium transition-all"
        >
          <FaPlus />
          添加广告
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl p-6"
          >
            <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-gray-400 mt-1">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700/30">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">广告</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">投放位置</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">类型</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">展示</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">点击</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">CTR</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">状态</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/30">
              {ads.map((ad) => (
                <motion.tr
                  key={ad.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="hover:bg-gray-700/20 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {ad.image_url && (
                        <img
                          src={ad.image_url}
                          alt={ad.title}
                          className="w-12 h-12 object-cover rounded-lg"
                        />
                      )}
                      <div>
                        <div className="font-medium text-white">{ad.title}</div>
                        {ad.description && (
                          <div className="text-sm text-gray-400 truncate max-w-xs">
                            {ad.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-400">
                    {getPlacementName(ad.placement_id)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      ad.ad_type === 'banner' ? 'bg-blue-500/20 text-blue-400' :
                      ad.ad_type === 'image' ? 'bg-green-500/20 text-green-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {ad.ad_type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-300">{ad.views.toLocaleString()}</td>
                  <td className="px-6 py-4 text-gray-300">{ad.clicks.toLocaleString()}</td>
                  <td className="px-6 py-4 text-gray-300">{ad.ctr}%</td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggleActive(ad)}
                      className={`p-2 rounded-lg transition-colors ${
                        ad.is_active 
                          ? 'text-green-400 hover:bg-green-500/20' 
                          : 'text-gray-500 hover:bg-gray-500/20'
                      }`}
                    >
                      {ad.is_active ? <FaToggleOn size={24} /> : <FaToggleOff size={24} />}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(ad)}
                        className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors"
                        title="编辑"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => handleDelete(ad.id)}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                        title="删除"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-gray-700">
              <h3 className="text-xl font-bold text-white">
                {editingAd ? '编辑广告' : '添加广告'}
              </h3>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  广告标题 *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                  placeholder="输入广告标题"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  广告描述
                </label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                  rows={3}
                  placeholder="输入广告描述"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  跳转链接 *
                </label>
                <input
                  type="url"
                  required
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                  placeholder="https://example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  图片URL
                </label>
                <input
                  type="url"
                  value={formData.image_url || ''}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    广告类型
                  </label>
                  <select
                    value={formData.ad_type}
                    onChange={(e) => setFormData({ ...formData, ad_type: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                  >
                    <option value="banner">横幅</option>
                    <option value="image">图片</option>
                    <option value="text">文字</option>
                    <option value="video">视频</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    投放位置
                  </label>
                  <select
                    value={formData.placement_id || ''}
                    onChange={(e) => setFormData({ ...formData, placement_id: e.target.value || undefined })}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                  >
                    <option value="">未分配</option>
                    {placements.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.page})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    优先级
                  </label>
                  <input
                    type="number"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    广告预算
                  </label>
                  <input
                    type="number"
                    value={formData.budget || ''}
                    onChange={(e) => setFormData({ ...formData, budget: parseFloat(e.target.value) || undefined })}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:border-purple-500 focus:outline-none"
                    placeholder="可选"
                  />
                </div>
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-sm text-gray-300">立即启用</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_premium || false}
                    onChange={(e) => setFormData({ ...formData, is_premium: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-sm text-gray-300">高级广告</span>
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingAd(null);
                    resetForm();
                  }}
                  className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all"
                >
                  {editingAd ? '保存修改' : '创建广告'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
