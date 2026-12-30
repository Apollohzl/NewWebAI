'use client';

import React, { useEffect, useRef, useState } from 'react';
import { finishAuth, getAuthReturn } from '@/app/game/garden/lib/oauth';
import { Icon } from '@/app/game/garden/lib/icons';
import '@/app/game/garden/styles.css';

export default function CallbackPage() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('正在完成 YOYO 小灶账号授权…');
  const [returnTo, setReturnTo] = useState('/game/garden');
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const back = getAuthReturn();
    setReturnTo(back);
    const label = back === '/game/plant' ? '复述塔台' : '小灶花房';
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code') || '';
    const state = params.get('state') || '';
    const err = params.get('error');
    if (err) {
      setTimeout(() => {
        setStatus('error');
        setMessage('授权未完成：' + (params.get('error_description') || err));
      }, 0);
      return;
    }
    finishAuth(code, state).then(() => {
      setStatus('ok');
      setMessage('授权成功，正在返回' + label + '…');
      setTimeout(() => window.location.replace(back + '?authorized=1'), 650);
    }).catch((e: unknown) => {
      setStatus('error');
      setMessage(e instanceof Error ? e.message : '授权失败，请返回重试');
    });
  }, []);

  return (
    <div className="pg-root" style={{ display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="pg-card" style={{ maxWidth: 420, textAlign: 'center', padding: 28 }}>
        <span className="pg-logo" style={{ margin: '0 auto 14px' }}>
          {status === 'error' ? <Icon.Close size={22} /> : <Icon.Key size={22} />}
        </span>
        <h1 style={{ fontSize: 20, fontWeight: 900 }}>YOYO 小灶 · 账号授权</h1>
        <p style={{ fontSize: 13, color: '#6b7a6e', margin: '10px 0 18px' }}>{message}</p>
        {status === 'error' && (
          <a className="pg-primary" style={{ width: '100%' }} href={returnTo}>
            返回{returnTo === '/game/plant' ? '复述塔台' : '小灶花房'}
          </a>
        )}
      </div>
    </div>
  );
}
