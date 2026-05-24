'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/SimpleAuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FaUser, FaEnvelope, FaLock, FaCamera, FaCheck, FaTimes } from 'react-icons/fa';

export default function ProfilePage() {
  const { user, token, updateUser } = useAuth();
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    username: '',
    email: '',
  });

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: 'success' as 'success' | 'error' });
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.push('/login');
      return;
    }

    setFormData({
      username: user.username || '',
      email: user.email || '',
    });

    setAvatarPreview(user.avatar || '/user0.svg');
  }, [user, loading, router]);

  const showMessage = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: 'success' }), 4000);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        showMessage('头像文件只支持 PNG、JPG、WebP、GIF 格式', 'error');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        showMessage('头像文件大小不能超过 5MB', 'error');
        return;
      }

      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarUpload = async () => {
    if (!avatarFile) {
      showMessage('请选择要上传的头像', 'error');
      return;
    }

    if (!token || !user) {
      showMessage('登录状态已过期，请重新登录', 'error');
      router.push('/login');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('username', user.username);
      formData.append('id', user.id);
      formData.append('email', user.email);
      formData.append('file', avatarFile);

      const response = await fetch('/api/upload_user_head', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        updateUser({ avatar: data.data.avatar });
        setAvatarPreview(data.data.avatar);
        showMessage('头像上传成功', 'success');
        setAvatarFile(null);
      } else {
        showMessage(data.error || '头像上传失败', 'error');
      }
    } catch {
      showMessage('网络错误，请重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      showMessage('登录状态已过期，请重新登录', 'error');
      router.push('/login');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/update-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        updateUser(data.user);
        showMessage('个人信息更新成功', 'success');
      } else {
        showMessage(data.error || '更新失败', 'error');
      }
    } catch {
      showMessage('网络错误，请重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordResetRequest = async () => {
    if (!token) {
      showMessage('登录状态已过期，请重新登录', 'error');
      router.push('/login');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/request-password-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: user?.email,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        showMessage('重置密码邮件已发送，请查收邮件', 'success');
      } else {
        showMessage(data.error || '发送邮件失败', 'error');
      }
    } catch {
      showMessage('网络错误，请重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return '未设置';
    return new Date(dateString).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50">
        <div className="text-center">
          <p className="text-gray-600 mb-4">请先登录</p>
          <Link href="/login" className="text-purple-600 hover:text-purple-700 font-medium">
            前往登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      {/* 顶部导航 */}
      <div className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-3 hover:opacity-80 transition">
              <img src="/logo.png" alt="Moxi" className="h-10 w-10 rounded-xl shadow-lg" />
              <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                墨希 (Moxi)
              </span>
            </Link>
            <div className="flex items-center space-x-4">
              <Link href="/ai-p" className="text-gray-600 hover:text-purple-600 transition">
                AI 工具
              </Link>
              <Link href="/blog" className="text-gray-600 hover:text-purple-600 transition">
                博客
              </Link>
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-white text-sm font-medium">
                {user.username?.charAt(0).toUpperCase() || 'U'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 消息提示 */}
      {message.text && (
        <div className={`fixed top-20 right-6 z-50 p-4 rounded-xl shadow-xl max-w-sm animate-pulse ${
          message.type === 'success'
            ? 'bg-green-50 text-green-800 border border-green-200'
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center space-x-3">
            {message.type === 'success' ? (
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                <FaCheck className="text-green-600" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                <FaTimes className="text-red-600" />
              </div>
            )}
            <span className="font-medium">{message.text}</span>
          </div>
        </div>
      )}

      {/* 主内容 */}
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* 左侧侧边栏 */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl shadow-xl shadow-purple-500/10 p-6 border border-purple-100/30 sticky top-28">
              {/* 用户头像卡片 */}
              <div className="text-center mb-6">
                <div className="relative inline-block">
                  <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-gradient-to-r from-purple-400 to-blue-400 shadow-lg mx-auto">
                    <img
                      src={avatarPreview}
                      alt="头像"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute bottom-1 right-1 w-9 h-9 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform"
                  >
                    <FaCamera className="text-sm" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>
                <h2 className="mt-4 text-xl font-bold text-gray-900">{user.username}</h2>
                <p className="text-sm text-gray-500">{user.email}</p>
                <div className="mt-2">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                    user.isActive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {user.isActive ? '已激活' : '未激活'}
                  </span>
                </div>
              </div>

              {/* 上传按钮 */}
              {avatarFile && (
                <div className="mb-6 p-4 bg-purple-50 rounded-xl border border-purple-100">
                  <p className="text-sm text-purple-700 mb-3 text-center">
                    已选择新头像
                  </p>
                  <button
                    onClick={handleAvatarUpload}
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/30 transition-all disabled:opacity-50"
                  >
                    {loading ? '上传中...' : '确认上传'}
                  </button>
                </div>
              )}

              {/* 导航菜单 */}
              <nav className="space-y-2">
                <button
                  onClick={() => setActiveTab('profile')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                    activeTab === 'profile'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/30'
                      : 'text-gray-600 hover:bg-purple-50'
                  }`}
                >
                  <FaUser className={activeTab === 'profile' ? 'text-white' : 'text-purple-500'} />
                  <span className="font-medium">个人信息</span>
                </button>
                <button
                  onClick={() => setActiveTab('security')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                    activeTab === 'security'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/30'
                      : 'text-gray-600 hover:bg-purple-50'
                  }`}
                >
                  <FaLock className={activeTab === 'security' ? 'text-white' : 'text-purple-500'} />
                  <span className="font-medium">安全设置</span>
                </button>
                <button
                  onClick={() => setActiveTab('account')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                    activeTab === 'account'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/30'
                      : 'text-gray-600 hover:bg-purple-50'
                  }`}
                >
                  <FaEnvelope className={activeTab === 'account' ? 'text-white' : 'text-purple-500'} />
                  <span className="font-medium">账户信息</span>
                </button>
              </nav>
            </div>
          </div>

          {/* 右侧内容区 */}
          <div className="lg:col-span-3">
            {/* 个人信息 */}
            {activeTab === 'profile' && (
              <div className="bg-white rounded-3xl shadow-xl shadow-purple-500/10 p-8 border border-purple-100/30">
                <div className="flex items-center space-x-4 mb-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-purple-500/30">
                    <FaUser />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">个人信息</h2>
                    <p className="text-gray-500">管理您的个人资料信息</p>
                  </div>
                </div>

                <form onSubmit={handleProfileUpdate} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        用户名
                      </label>
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-100 outline-none transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        邮箱地址
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-400 focus:ring-2 focus:ring-purple-100 outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-8 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/30 transition-all disabled:opacity-50"
                    >
                      {loading ? '更新中...' : '保存修改'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* 安全设置 */}
            {activeTab === 'security' && (
              <div className="bg-white rounded-3xl shadow-xl shadow-purple-500/10 p-8 border border-purple-100/30">
                <div className="flex items-center space-x-4 mb-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-purple-500/30">
                    <FaLock />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">安全设置</h2>
                    <p className="text-gray-500">管理您的账户安全</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* 密码重置 */}
                  <div className="p-6 bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl border border-purple-100/50">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center">
                        <FaLock className="text-purple-500 text-xl" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">密码修改</h3>
                        <p className="text-gray-600 text-sm mb-4">
                          为了账户安全，密码修改需要通过邮件验证。我们会发送一封包含重置链接的邮件到您的邮箱。
                        </p>
                        <button
                          onClick={handlePasswordResetRequest}
                          disabled={loading}
                          className="px-6 py-2.5 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-purple-500/30 transition-all disabled:opacity-50"
                        >
                          {loading ? '发送中...' : '发送重置邮件'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 账户状态 */}
                  <div className="p-6 bg-gray-50 rounded-2xl">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center">
                        <FaUser className="text-blue-500 text-xl" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">账户状态</h3>
                        <div className="space-y-2 mt-3">
                          <div className="flex items-center justify-between py-2 border-b border-gray-200">
                            <span className="text-gray-600">邮箱验证</span>
                            <span className={`font-medium ${user.emailVerified ? 'text-green-600' : 'text-yellow-600'}`}>
                              {user.emailVerified ? '已验证' : '未验证'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between py-2">
                            <span className="text-gray-600">账户状态</span>
                            <span className={`font-medium ${user.isActive ? 'text-green-600' : 'text-yellow-600'}`}>
                              {user.isActive ? '正常' : '待激活'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 账户信息 */}
            {activeTab === 'account' && (
              <div className="bg-white rounded-3xl shadow-xl shadow-purple-500/10 p-8 border border-purple-100/30">
                <div className="flex items-center space-x-4 mb-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-purple-500/30">
                    <FaEnvelope />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">账户信息</h2>
                    <p className="text-gray-500">查看您的账户详细信息</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-5 bg-gray-50 rounded-2xl">
                    <p className="text-sm text-gray-500 mb-1">用户ID</p>
                    <p className="font-mono text-sm text-gray-900 break-all">{user.id}</p>
                  </div>
                  <div className="p-5 bg-gray-50 rounded-2xl">
                    <p className="text-sm text-gray-500 mb-1">短ID</p>
                    <p className="font-mono text-sm text-gray-900">{user.shortId || '未设置'}</p>
                  </div>
                  <div className="p-5 bg-gray-50 rounded-2xl">
                    <p className="text-sm text-gray-500 mb-1">手机号</p>
                    <p className="font-mono text-sm text-gray-900">{user.phoneNumber || '未绑定'}</p>
                  </div>
                  <div className="p-5 bg-gray-50 rounded-2xl">
                    <p className="text-sm text-gray-500 mb-1">邮箱验证</p>
                    <p className="font-medium text-gray-900">{user.emailVerified ? '已验证' : '未验证'}</p>
                  </div>
                  <div className="p-5 bg-gray-50 rounded-2xl">
                    <p className="text-sm text-gray-500 mb-1">创建时间</p>
                    <p className="font-medium text-gray-900">{formatDate(user.createdAt)}</p>
                  </div>
                  <div className="p-5 bg-gray-50 rounded-2xl">
                    <p className="text-sm text-gray-500 mb-1">最后更新</p>
                    <p className="font-medium text-gray-900">{formatDate(user.updatedAt)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
