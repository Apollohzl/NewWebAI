'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getApiKey, setApiKey, clearApiKey, maskKey } from '@/lib/vpet/storage';
import { startAuthorize, parseFragment, verifyState, buildDesktopDeepLink } from '@/lib/vpet/byop';

export default function VpetHome() {
  const [ready, setReady] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  // 桌面端 OAuth code 流桥接：检测到 ?code= 时转发到 newwebai:// 深链
  const [bridge, setBridge] = useState<{ code?: string; state?: string; error?: string } | null>(null);

  useEffect(() => {
    // 0. 桌面端「授权码 + PKCE」回跳：?code=...&state=... 或 ?error=...
    //    转发到桌面应用深链 newwebai://auth?code=...&state=...
    const sp = new URLSearchParams(window.location.search);
    const deskCode = sp.get('code');
    const deskState = sp.get('state');
    const deskError = sp.get('error');
    if (deskCode || deskError) {
      const payload = {
        code: deskCode || undefined,
        state: deskState || undefined,
        error: deskError || undefined,
      };
      setBridge(payload);
      setReady(true);
      // 自动跳转深链（浏览器会唤起桌面应用，当前页保持可见作为过渡屏）
      window.location.href = buildDesktopDeepLink(payload);
      return;
    }

    let oauthHandled = false;
    // 1. 处理 OAuth 回跳 fragment：#api_key=sk_...&state=... 或 #error=...
    if (typeof window !== 'undefined' && window.location.hash) {
      const frag = parseFragment(window.location.hash);
      if (frag.apiKey) {
        oauthHandled = true;
        if (!verifyState(frag.state)) {
          setErr('授权校验失败（state 不匹配），请重新授权');
        } else {
          setApiKey(frag.apiKey);
          setKey(frag.apiKey);
          setErr('');
          window.dispatchEvent(new Event('vpet-key-change'));
          verify(frag.apiKey);
        }
        // 清掉 hash，避免刷新反复触发
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } else if (frag.error) {
        oauthHandled = true;
        setErr(`授权失败：${frag.error}`);
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
    // 2. 非 OAuth 回跳：读已存 key
    if (!oauthHandled) {
      const k = getApiKey();
      setKey(k);
      if (k) verify(k);
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verify(k: string) {
    setChecking(true);
    setErr('');
    try {
      const res = await fetch('/api/vpet/balance', { headers: { 'x-api-key': k } });
      const data = await res.json();
      if (res.ok && data.success) {
        setBalance(data.data.balance);
      } else {
        setErr(data.message || 'Key 验证失败');
        setBalance(null);
      }
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setChecking(false);
    }
  }

  function save() {
    const k = input.trim();
    if (!k) {
      setErr('请输入 API Key');
      return;
    }
    setApiKey(k);
    setKey(k);
    window.dispatchEvent(new Event('vpet-key-change'));
    setInput('');
    verify(k);
  }

  function logout() {
    clearApiKey();
    setKey(null);
    setBalance(null);
    setErr('');
    window.dispatchEvent(new Event('vpet-key-change'));
  }

  async function copyKey() {
    if (!key) return;
    try {
      await navigator.clipboard.writeText(key);
    } catch {
      // 降级：clipboard 不可用时用隐藏 textarea
      const ta = document.createElement('textarea');
      ta.value = key;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!ready) return null;

  // 桌面端桥接过渡屏
  if (bridge) {
    const link = buildDesktopDeepLink(bridge);
    return (
      <div className="mx-auto max-w-md space-y-4 pt-16 text-center">
        <h1 className="text-lg font-medium">正在返回 NewWebAI 桌面应用…</h1>
        <p className="text-sm text-gray-500">
          {bridge.error ? `授权失败：${bridge.error}` : '授权完成，正在把结果传回桌面应用。'}
        </p>
        <a
          href={link}
          className="inline-block rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          如果桌面应用没有自动打开，点这里手动返回
        </a>
        <p className="text-xs text-gray-400">请保持桌面应用处于打开状态。可关闭此浏览器标签页。</p>
      </div>
    );
  }

  // 已登录：功能 Hub
  if (key) {
    return (
      <div className="space-y-6">
        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h1 className="text-lg font-medium">已连接 Pollinations</h1>
          <p className="mt-1 text-sm text-gray-500">
            Key: {maskKey(key)}{' '}
            {balance !== null && <span className="text-green-600">· 余额: {balance}</span>}
            {err && <span className="text-red-600">· {err}</span>}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => verify(key)}
              disabled={checking}
              className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {checking ? '验证中…' : '刷新余额'}
            </button>
            <button
              onClick={copyKey}
              className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50"
            >
              {copied ? '已复制！' : '点击复制密匙'}
            </button>
            <button
              onClick={logout}
              className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
            >
              断开连接
            </button>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { href: '/vpet/chat', label: '对话', desc: 'AI 聊天' },
            { href: '/vpet/image', label: '绘画', desc: 'AI 图像' },
            { href: '/vpet/video', label: '视频', desc: 'AI 视频' },
            { href: '/vpet/audio', label: '音频', desc: '语音/音乐' },
          ].map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="rounded-lg border border-gray-200 bg-white p-4 hover:border-blue-400 hover:shadow-sm"
            >
              <div className="text-base font-medium">{c.label}</div>
              <div className="text-xs text-gray-500">{c.desc}</div>
            </Link>
          ))}
        </section>
      </div>
    );
  }

  // 未登录：OAuth 授权为主，手动粘贴为备用
  return (
    <div className="mx-auto max-w-md space-y-4 pt-8">
      <h1 className="text-xl font-medium">授权登录</h1>
      <p className="text-sm text-gray-500">
        用你的 Pollinations 账户授权登录，AI 调用费用从你自己的余额扣除。密钥只存在你的浏览器本地，不上传任何数据库。
      </p>

      {/* OAuth 主入口 */}
      <button
        onClick={() => startAuthorize()}
        className="w-full rounded bg-blue-600 px-3 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
      >
        用 Pollinations 授权登录
      </button>
      {err && <p className="text-sm text-red-600">{err}</p>}

      {/* 手动粘贴备用 */}
      <details className="rounded border border-gray-200 bg-gray-50 p-3">
        <summary className="cursor-pointer text-sm text-gray-600">或手动粘贴密钥（sk_）</summary>
        <div className="mt-3 space-y-2">
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            placeholder="sk_xxxxxxxxxxxxxxxx"
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          <button
            onClick={save}
            className="w-full rounded bg-gray-700 px-3 py-2 text-sm text-white hover:bg-gray-800"
          >
            保存并进入
          </button>
        </div>
      </details>

      {/* 帮助 */}
      <div className="rounded border border-gray-200 bg-gray-50 p-3 text-xs text-gray-500">
        <p className="font-medium text-gray-600">两种登录方式</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          <li>授权登录：跳转 Pollinations → GitHub 登录 → 自动拿到限权密钥，最省事。</li>
          <li>手动粘贴：去 enter.pollinations.ai → Keys → 新建，复制 sk_ 开头密钥。</li>
        </ul>
        <p className="mt-2 text-gray-400">所有请求由后端用你的密钥调用官方 API，费用从你自己的余额扣除。</p>
      </div>
    </div>
  );
}
