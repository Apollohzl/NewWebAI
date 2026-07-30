'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { getApiKey, getChatMessages, setChatMessages, clearChatMessages, type VpetChatMessage } from '@/lib/vpet/storage';

interface ModelInfo {
  id?: string;
  name?: string;
  model?: string;
  input_modalities?: string[];
  vision?: boolean;
}

function pickModelId(m: ModelInfo | string): string {
  if (typeof m === 'string') return m;
  return m.name || m.id || m.model || '';
}

export default function VpetChat() {
  const [ready, setReady] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [model, setModel] = useState('openai');
  const [messages, setMessages] = useState<VpetChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [temp, setTemp] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2000);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const k = getApiKey();
    if (!k) return;
    setReady(true);
    setMessages(getChatMessages());
    fetch('/api/vpet/models', { headers: { 'x-api-key': k } })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.text)) {
          setModels(d.data.text);
          if (d.data.text.length) setModel(pickModelId(d.data.text[0]));
        }
      })
      .catch(() => {});
    refreshBalance(k);
  }, []);

  async function refreshBalance(k?: string) {
    const key = k || getApiKey();
    if (!key) return;
    try {
      const res = await fetch('/api/vpet/balance', { headers: { 'x-api-key': key } });
      const d = await res.json();
      if (d.success) setBalance(d.data.balance);
    } catch {}
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  function persist(msgs: VpetChatMessage[]) {
    setMessages(msgs);
    setChatMessages(msgs);
  }

  async function send() {
    const key = getApiKey();
    if (!key) return;
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: VpetChatMessage = { role: 'user', content: text, ts: Date.now() };
    const assistantMsg: VpetChatMessage = { role: 'assistant', content: '', thinking: '', model, ts: Date.now() };
    const base = [...messages, userMsg];
    persist([...base, assistantMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/vpet/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify({
          messages: base.map((m) => ({ role: m.role, content: m.content })),
          model,
          temperature: temp,
          max_tokens: maxTokens,
          stream: true,
        }),
      });

      if (!res.ok || !res.body) {
        const err = await res.text();
        assistantMsg.content = `请求失败：${res.status} ${err}`;
        persist([...base, assistantMsg]);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let content = '';
      let thinking = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const payload = t.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const json = JSON.parse(payload);
            const delta = json.choices?.[0]?.delta || {};
            if (delta.reasoning_content) thinking += delta.reasoning_content;
            if (delta.content) content += delta.content;
          } catch {}
        }
        assistantMsg.content = content;
        assistantMsg.thinking = thinking || undefined;
        persist([...base, { ...assistantMsg }]);
      }

      refreshBalance(key);
    } catch (e: any) {
      assistantMsg.content = `发生错误：${e.message}`;
      persist([...base, assistantMsg]);
    } finally {
      setLoading(false);
    }
  }

  function clearAll() {
    if (!confirm('清空全部对话历史？')) return;
    clearChatMessages();
    setMessages([]);
  }

  if (!ready) return <p className="text-sm text-gray-500">请先在首页保存 API Key。</p>;

  return (
    <div className="flex h-[calc(100vh-110px)] flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="rounded border border-gray-300 px-2 py-1"
        >
          {models.length === 0 && <option value={model}>{model}</option>}
          {models.map((m, i) => {
            const id = pickModelId(m);
            const label = typeof m === 'string' ? m : m.name || m.id || m.model || id;
            return <option key={id + i} value={id}>{label}</option>;
          })}
        </select>
        <label className="text-xs text-gray-500">
          温度
          <input type="number" step="0.1" min="0" max="2" value={temp} onChange={(e) => setTemp(parseFloat(e.target.value))} className="ml-1 w-14 rounded border border-gray-300 px-1 py-0.5" />
        </label>
        <label className="text-xs text-gray-500">
          最大Token
          <input type="number" step="100" min="100" value={maxTokens} onChange={(e) => setMaxTokens(parseInt(e.target.value) || 2000)} className="ml-1 w-20 rounded border border-gray-300 px-1 py-0.5" />
        </label>
        <span className="ml-auto text-xs text-gray-500">余额: {balance ?? '—'}</span>
        <button onClick={() => refreshBalance()} className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:bg-gray-50">刷新</button>
        <button onClick={clearAll} className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:bg-gray-50">清空</button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-auto rounded border border-gray-200 bg-white p-3">
        {messages.length === 0 && <p className="text-sm text-gray-400">输入消息开始对话，历史保存在你的浏览器本地。</p>}
        {messages.map((m, i) => (
          <div key={i} className={`mb-3 ${m.role === 'user' ? 'text-right' : ''}`}>
            {m.thinking && (
              <details className="mb-1 rounded bg-gray-50 p-2 text-xs text-gray-400">
                <summary className="cursor-pointer">思考过程</summary>
                <div className="whitespace-pre-wrap">{m.thinking}</div>
              </details>
            )}
            <div className={`inline-block max-w-[85%] rounded px-3 py-2 text-sm ${
              m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'
            }`}>
              {m.role === 'assistant' ? (
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{m.content || '…'}</ReactMarkdown>
                </div>
              ) : (
                <span className="whitespace-pre-wrap">{m.content}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={2}
          placeholder="输入消息，Enter 发送，Shift+Enter 换行"
          className="flex-1 resize-none rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <button
          onClick={send}
          disabled={loading}
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? '生成中…' : '发送'}
        </button>
      </div>
    </div>
  );
}
