'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getApiKey, clearApiKey, maskKey } from '@/lib/vpet/storage';

const NAV = [
  { href: '/vpet', label: '首页' },
  { href: '/vpet/chat', label: '对话' },
  { href: '/vpet/image', label: '绘画' },
  { href: '/vpet/video', label: '视频' },
  { href: '/vpet/audio', label: '音频' },
];

export default function VpetLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [key, setKey] = useState<string | null>(null);

  useEffect(() => {
    const k = getApiKey();
    setKey(k);
    // 守卫：子页面无 Key 则跳回登录页
    const isLogin = pathname === '/vpet' || pathname === '/vpet/';
    if (!isLogin && !k) {
      router.replace('/vpet');
    }
    setReady(true);
  }, [pathname, router]);

  // 监听 Key 变化（退出/重新登录后刷新导航）
  useEffect(() => {
    const sync = () => setKey(getApiKey());
    window.addEventListener('storage', sync);
    window.addEventListener('vpet-key-change', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('vpet-key-change', sync);
    };
  }, []);

  if (!ready) return null;

  const isLogin = pathname === '/vpet' || pathname === '/vpet/';

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-2">
          <span className="mr-2 text-sm font-medium text-gray-700">vpet</span>
          {NAV.map((n) => {
            const active = pathname === n.href || (n.href !== '/vpet' && !!pathname && pathname.startsWith(n.href));
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded px-3 py-1 text-sm ${
                  active ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {n.label}
              </Link>
            );
          })}
          <div className="ml-auto flex items-center gap-3 text-xs text-gray-500">
            {key && <span title="当前 Key">Key: {maskKey(key)}</span>}
            {key && !isLogin && (
              <button
                onClick={() => {
                  clearApiKey();
                  window.dispatchEvent(new Event('vpet-key-change'));
                  router.replace('/vpet');
                }}
                className="rounded border border-gray-300 px-2 py-1 text-gray-600 hover:bg-gray-100"
              >
                退出
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-4">{children}</main>
    </div>
  );
}
