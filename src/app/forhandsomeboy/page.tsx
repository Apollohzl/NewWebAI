'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const PW_HEADER = 'x-handsomeboy-password';
const PAGE_SIZE = 20;

type Row = {
  id: number;
  name: string;
  key: string;
  state: number;
  create_time: string;
  update_time: string;
  /** 允许的 url 索引（对应 config 数组下标） */
  follow: number[];
};

/** 生成 32 位随机密匙（base64url 字母表，URL/SQL 安全，64 整除 256 无取模偏差） */
function randomKey(len = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
  return out;
}

/** 只显示前 10 位，其余打码 */
function maskPrefix(key: string): string {
  return `${key.slice(0, 10)}****`;
}

// —— 返回配置 ——
const RETURN_CONFIG_KEY = 'forhandsomeboyapireturn';

type ReturnEntry = { url: string; keys: string[] };

/** 把 config 的 JSON 值解析成可编辑结构（兼容旧的 { url: {key1..} } 对象格式） */
function toEntries(value: unknown): ReturnEntry[] {
  const pickKeys = (obj: Record<string, unknown>): string[] =>
    Object.keys(obj)
      .filter((k) => /^key\d+$/.test(k))
      .sort((a, b) => Number(a.slice(3)) - Number(b.slice(3)))
      .map((k) => String(obj[k] ?? ''));

  if (Array.isArray(value)) {
    return value.map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      return { url: typeof obj.url === 'string' ? obj.url : '', keys: pickKeys(obj) };
    });
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).map(([url, v]) => ({
      url,
      keys: pickKeys((v ?? {}) as Record<string, unknown>),
    }));
  }
  return [];
}

/** 可编辑结构 → 存储用的 JSON 文本 */
function toJsonValue(entries: ReturnEntry[]): string {
  const arr = entries.map((e) => {
    const o: Record<string, string> = { url: e.url };
    e.keys.forEach((v, i) => {
      o[`key${i + 1}`] = v;
    });
    return o;
  });
  return JSON.stringify(arr, null, 2);
}

export default function ForHandsomeBoy() {
  // —— 密码门 ——
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState('');
  const [checking, setChecking] = useState(false);
  const [authErr, setAuthErr] = useState('');
  const passwordRef = useRef('');

  // —— 列表 ——
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  // —— 提示 ——
  const [msg, setMsg] = useState('');
  const msgTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flash = useCallback((text: string) => {
    setMsg(text);
    if (msgTimer.current) clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsg(''), 2500);
  }, []);

  // —— 创建模态框 ——
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newFollow, setNewFollow] = useState<number[]>([]);
  const [urlQuery, setUrlQuery] = useState('');
  const [saving, setSaving] = useState(false);

  // —— 查看模态框 ——
  const [viewRow, setViewRow] = useState<Row | null>(null);

  // —— 返回配置 ——
  const [cfgEntries, setCfgEntries] = useState<ReturnEntry[]>([]);
  const [cfgLoading, setCfgLoading] = useState(false);
  const [cfgSaving, setCfgSaving] = useState(false);
  const [cfgDirty, setCfgDirty] = useState(false);

  const authHeaders = useCallback(
    (json = false) => {
      const h: Record<string, string> = { [PW_HEADER]: passwordRef.current };
      if (json) h['Content-Type'] = 'application/json';
      return h;
    },
    []
  );

  /** 复制到剪贴板（带降级） */
  const copy = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
        } catch {
          /* 忽略 */
        }
        document.body.removeChild(ta);
      }
      flash('已复制到剪贴板');
    },
    [flash]
  );

  /** 拉取列表 */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/forhandsomeboy/keys?page=${page}&pageSize=${PAGE_SIZE}&q=${encodeURIComponent(q)}`,
        { headers: authHeaders() }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setRows(Array.isArray(data.data) ? data.data : []);
        setTotal(Number(data.total) || 0);
        setTotalPages(Number(data.totalPages) || 1);
      } else if (res.status === 401) {
        setAuthed(false);
        setAuthErr('密码已失效，请重新输入');
      } else {
        flash(data.message || '加载失败');
      }
    } catch {
      flash('网络错误，加载失败');
    } finally {
      setLoading(false);
    }
  }, [page, q, authHeaders, flash]);

  // 搜索防抖：输入停止 300ms 后生效并回到第 1 页
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(qInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [qInput]);

  /** 拉取「返回配置」 */
  const loadConfig = useCallback(async () => {
    setCfgLoading(true);
    try {
      const res = await fetch(`/api/forhandsomeboy/config?key=${RETURN_CONFIG_KEY}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCfgEntries(toEntries(data.data));
        setCfgDirty(false);
      } else {
        flash(data.message || '读取配置失败');
      }
    } catch {
      flash('网络错误，读取配置失败');
    } finally {
      setCfgLoading(false);
    }
  }, [authHeaders, flash]);

  /** 保存「返回配置」到数据库 */
  async function saveConfig() {
    setCfgSaving(true);
    try {
      const res = await fetch('/api/forhandsomeboy/config', {
        method: 'PUT',
        headers: authHeaders(true),
        body: JSON.stringify({ key: RETURN_CONFIG_KEY, value: toJsonValue(cfgEntries) }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        flash('配置已保存，接口立即生效');
        setCfgDirty(false);
      } else {
        flash(data.message || '保存失败');
      }
    } catch {
      flash('网络错误，保存失败');
    } finally {
      setCfgSaving(false);
    }
  }

  // —— 配置编辑操作（改动即标记未保存） ——
  function mutateEntries(next: (prev: ReturnEntry[]) => ReturnEntry[]) {
    setCfgEntries(next);
    setCfgDirty(true);
  }
  function updateEntryUrl(ei: number, url: string) {
    mutateEntries((prev) => prev.map((e, i) => (i === ei ? { ...e, url } : e)));
  }
  function updateKey(ei: number, ki: number, val: string) {
    mutateEntries((prev) =>
      prev.map((e, i) => (i === ei ? { ...e, keys: e.keys.map((k, j) => (j === ki ? val : k)) } : e))
    );
  }
  function addKey(ei: number) {
    mutateEntries((prev) => prev.map((e, i) => (i === ei ? { ...e, keys: [...e.keys, ''] } : e)));
  }
  function removeKey(ei: number, ki: number) {
    mutateEntries((prev) =>
      prev.map((e, i) => (i === ei ? { ...e, keys: e.keys.filter((_, j) => j !== ki) } : e))
    );
  }
  function addEntry() {
    mutateEntries((prev) => [...prev, { url: '', keys: [''] }]);
  }
  function removeEntry(ei: number) {
    mutateEntries((prev) => prev.filter((_, i) => i !== ei));
  }

  useEffect(() => {
    if (authed) {
      load();
      loadConfig();
    }
  }, [authed, load, loadConfig]);

  /** 提交密码 */
  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!pw) {
      setAuthErr('请输入密码');
      return;
    }
    setChecking(true);
    setAuthErr('');
    try {
      const res = await fetch('/api/forhandsomeboy/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        passwordRef.current = pw;
        setPw('');
        setAuthed(true);
      } else {
        setAuthErr(data.message || '密码错误');
      }
    } catch {
      setAuthErr('网络错误，请重试');
    } finally {
      setChecking(false);
    }
  }

  /** 打开创建框：备注默认时间戳，随机密匙，url 默认全选 */
  function openCreate() {
    setNewName(String(Date.now()));
    setNewKey(randomKey(32));
    setNewFollow(cfgEntries.map((_, i) => i));
    setUrlQuery('');
    setCreateOpen(true);
  }

  /** 切换某个 url 索引的选中状态 */
  function toggleFollow(i: number) {
    setNewFollow((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i].sort((a, b) => a - b)
    );
  }

  /** 关闭创建框时顺便复制密匙 */
  function closeCreate() {
    if (newKey) copy(newKey);
    setCreateOpen(false);
  }

  /** 提交创建 */
  async function doCreate() {
    const name = newName.trim();
    if (!name) {
      flash('备注名不能为空');
      return;
    }
    if (name.length > 20) {
      flash('备注名不能超过 20 个字符');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/forhandsomeboy/keys', {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({ name, key: newKey, follow: newFollow }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        // 先复制，再关框并刷新
        await copy(newKey);
        setCreateOpen(false);
        setPage(1);
        load();
      } else {
        flash(data.message || '创建失败');
      }
    } catch {
      flash('网络错误，创建失败');
    } finally {
      setSaving(false);
    }
  }

  /** 停用 / 启用 */
  async function toggleState(row: Row) {
    const next = row.state === 1 ? 0 : 1;
    try {
      const res = await fetch(`/api/forhandsomeboy/keys/${row.id}`, {
        method: 'PATCH',
        headers: authHeaders(true),
        body: JSON.stringify({ state: next }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        flash(data.message || '已更新');
        load();
      } else {
        flash(data.message || '更新失败');
      }
    } catch {
      flash('网络错误，更新失败');
    }
  }

  /** 删除 */
  async function removeRow(row: Row) {
    if (!window.confirm(`确定删除「${row.name}」？该操作不可撤销。`)) return;
    try {
      const res = await fetch(`/api/forhandsomeboy/keys/${row.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        flash('已删除');
        // 删掉当前页最后一条时回退一页
        if (rows.length === 1 && page > 1) setPage(page - 1);
        else load();
      } else {
        flash(data.message || '删除失败');
      }
    } catch {
      flash('网络错误，删除失败');
    }
  }

  // ============ 密码门 ============
  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf7f1] p-4">
        <form
          onSubmit={submitPassword}
          className="w-full max-w-xs rounded-lg border border-[#e8e0d0] bg-[#fffdf9] p-5"
        >
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="请输入密码"
            autoFocus
            className="w-full rounded border border-[#ddd3c0] bg-[#fffefb] px-3 py-2 text-sm text-[#3d3830] outline-none focus:border-[#8a7a5c]"
          />
          <button
            type="submit"
            disabled={checking}
            className="mt-3 w-full rounded bg-[#6b5b3e] px-3 py-2 text-sm text-[#fdfbf6] hover:bg-[#5c4d34] disabled:opacity-60"
          >
            {checking ? '验证中…' : '进入'}
          </button>
          {authErr && <p className="mt-2 text-xs text-[#b4534b]">{authErr}</p>}
        </form>
      </div>
    );
  }

  // ============ 工作台 ============
  return (
    <div className="min-h-screen bg-[#faf7f1] text-[#3d3830]">
      <div className="mx-auto max-w-6xl p-3 sm:p-5">
        {/* 工具栏 */}
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="搜索备注或密匙…"
            className="w-full rounded border border-[#ddd3c0] bg-[#fffefb] px-3 py-2 text-sm outline-none focus:border-[#8a7a5c] sm:w-72"
          />
          <button
            onClick={openCreate}
            className="w-full rounded bg-[#6b5b3e] px-4 py-2 text-sm text-[#fdfbf6] hover:bg-[#5c4d34] sm:w-auto"
          >
            创建
          </button>
        </div>

        {/* 提示条 */}
        <div className="mb-2 h-5 text-xs text-[#8a7a5c]">{msg}</div>

        {/* 表格 */}
        <div className="overflow-x-auto rounded-lg border border-[#e8e0d0] bg-[#fffdf9]">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-[#e8e0d0] bg-[#f3eee2] text-left text-[#6b5b3e]">
                <th className="px-3 py-2 font-medium">密匙前缀</th>
                <th className="px-3 py-2 font-medium">备注</th>
                <th className="px-3 py-2 font-medium">状态</th>
                <th className="px-3 py-2 font-medium">创建时间</th>
                <th className="px-3 py-2 font-medium">工具</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-[#a49a86]">
                    {loading ? '加载中…' : '暂无数据'}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-b border-[#f0ebdf] last:border-0">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{maskPrefix(row.key)}</td>
                    <td className="max-w-[160px] truncate px-3 py-2" title={row.name}>
                      {row.name}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {row.state === 1 ? (
                        <span className="text-[#2f7d4f]">使用中</span>
                      ) : (
                        <span className="text-[#b4534b]">停用中</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-[#6f6757]">{row.create_time}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        <button
                          onClick={() => setViewRow(row)}
                          className="rounded bg-[#3b6ea5] px-2 py-1 text-xs text-white hover:bg-[#335f8e]"
                        >
                          查看
                        </button>
                        <button
                          onClick={() => copy(row.key)}
                          className="rounded bg-[#4a8f6a] px-2 py-1 text-xs text-white hover:bg-[#3f7c5b]"
                        >
                          复制
                        </button>
                        <button
                          onClick={() => toggleState(row)}
                          className={`rounded px-2 py-1 text-xs text-white ${
                            row.state === 1
                              ? 'bg-[#c08a3e] hover:bg-[#a87733]'
                              : 'bg-[#4a8f6a] hover:bg-[#3f7c5b]'
                          }`}
                        >
                          {row.state === 1 ? '停用' : '启用'}
                        </button>
                        <button
                          onClick={() => removeRow(row)}
                          className="rounded bg-[#b4534b] px-2 py-1 text-xs text-white hover:bg-[#9d463f]"
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 分页 */}
        <div className="mt-3 flex items-center justify-between text-xs text-[#6f6757]">
          <span>共 {total} 条</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="rounded border border-[#ddd3c0] px-2 py-1 hover:bg-[#f3eee2] disabled:opacity-40"
            >
              上一页
            </button>
            <span>
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="rounded border border-[#ddd3c0] px-2 py-1 hover:bg-[#f3eee2] disabled:opacity-40"
            >
              下一页
            </button>
          </div>
        </div>
        {/* 返回配置 */}
        <section className="mt-6 rounded-lg border border-[#e8e0d0] bg-[#fffdf9] p-3 sm:p-4">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm font-medium text-[#6b5b3e]">
              【返回配置】
              <span className="ml-2 text-xs font-normal text-[#a49a86]">
                接口返回内容 · {RETURN_CONFIG_KEY}
                {cfgDirty && <span className="ml-2 text-[#c08a3e]">· 有未保存的修改</span>}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={addEntry}
                className="rounded border border-[#ddd3c0] px-3 py-1.5 text-xs hover:bg-[#f3eee2]"
              >
                添加条目
              </button>
              <button
                onClick={loadConfig}
                disabled={cfgLoading}
                className="rounded border border-[#ddd3c0] px-3 py-1.5 text-xs hover:bg-[#f3eee2] disabled:opacity-50"
              >
                {cfgLoading ? '加载中…' : '重新加载'}
              </button>
              <button
                onClick={saveConfig}
                disabled={cfgSaving}
                className="rounded bg-[#6b5b3e] px-3 py-1.5 text-xs text-[#fdfbf6] hover:bg-[#5c4d34] disabled:opacity-60"
              >
                {cfgSaving ? '保存中…' : '保存'}
              </button>
            </div>
          </div>

          {cfgLoading ? (
            <p className="py-6 text-center text-xs text-[#a49a86]">加载中…</p>
          ) : cfgEntries.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#a49a86]">
              暂无配置，点「添加条目」开始
            </p>
          ) : (
            <div className="space-y-3">
              {cfgEntries.map((entry, ei) => (
                <div key={ei} className="rounded border border-[#eee7d8] bg-[#fffefb] p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <span className="w-14 shrink-0 text-xs text-[#a49a86]">url</span>
                    <input
                      value={entry.url}
                      onChange={(e) => updateEntryUrl(ei, e.target.value)}
                      placeholder="https://api.example.com/v1"
                      className="w-full rounded border border-[#ddd3c0] bg-[#fffefb] px-3 py-1.5 font-mono text-xs outline-none focus:border-[#8a7a5c]"
                    />
                    <button
                      onClick={() => removeEntry(ei)}
                      className="shrink-0 rounded border border-[#e2b8b3] px-3 py-1.5 text-xs text-[#b4534b] hover:bg-[#fdf2f1]"
                    >
                      删除条目
                    </button>
                  </div>
                  <div className="mt-2 space-y-2">
                    {entry.keys.map((k, ki) => (
                      <div key={ki} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <span className="w-14 shrink-0 font-mono text-xs text-[#a49a86]">{`key${ki + 1}`}</span>
                        <input
                          value={k}
                          onChange={(e) => updateKey(ei, ki, e.target.value)}
                          className="w-full rounded border border-[#ddd3c0] bg-[#fffefb] px-3 py-1.5 font-mono text-xs outline-none focus:border-[#8a7a5c]"
                        />
                        <button
                          onClick={() => removeKey(ei, ki)}
                          className="shrink-0 rounded border border-[#ddd3c0] px-3 py-1.5 text-xs hover:bg-[#f3eee2]"
                        >
                          删除
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => addKey(ei)}
                      className="rounded border border-[#ddd3c0] px-3 py-1.5 text-xs hover:bg-[#f3eee2]"
                    >
                      + 添加 key
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="mt-3 text-xs text-[#a49a86]">
            保存后立即生效：接口 /api/forhandsomeboy 每次请求都会返回这里的最新内容。
          </p>
        </section>
      </div>

      {/* 创建模态框 */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-[#e8e0d0] bg-[#fffdf9] p-5">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-[#6f6757]">密匙备注</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={20}
                  className="w-full rounded border border-[#ddd3c0] bg-[#fffefb] px-3 py-2 text-sm outline-none focus:border-[#8a7a5c]"
                />
                <p className="mt-1 text-right text-xs text-[#a49a86]">{newName.length}/20</p>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6f6757]">密匙（32 位随机）</label>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={newKey}
                    onFocus={(e) => e.target.select()}
                    className="w-full rounded border border-[#ddd3c0] bg-[#f7f3e9] px-3 py-2 font-mono text-xs outline-none"
                  />
                  <button
                    onClick={() => setNewKey(randomKey(32))}
                    className="shrink-0 rounded border border-[#ddd3c0] px-3 py-2 text-xs hover:bg-[#f3eee2]"
                  >
                    重新生成
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#a49a86]">关闭本窗口时会自动复制该密匙</p>
              </div>

              {/* 允许的 URL */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs text-[#6f6757]">
                    允许的 URL（已选 {newFollow.length}/{cfgEntries.length}）
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setNewFollow(cfgEntries.map((_, i) => i))}
                      className="rounded border border-[#ddd3c0] px-2 py-0.5 text-xs hover:bg-[#f3eee2]"
                    >
                      全部选择
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewFollow([])}
                      className="rounded border border-[#ddd3c0] px-2 py-0.5 text-xs hover:bg-[#f3eee2]"
                    >
                      全部取消
                    </button>
                  </div>
                </div>
                <input
                  value={urlQuery}
                  onChange={(e) => setUrlQuery(e.target.value)}
                  placeholder="搜索 url…"
                  className="mb-2 w-full rounded border border-[#ddd3c0] bg-[#fffefb] px-3 py-1.5 text-xs outline-none focus:border-[#8a7a5c]"
                />
                {cfgEntries.length === 0 ? (
                  <p className="rounded border border-dashed border-[#ddd3c0] px-3 py-3 text-center text-xs text-[#a49a86]">
                    暂无 URL，请先在下方【返回配置】里添加
                  </p>
                ) : (
                  <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                    {cfgEntries
                      .map((entry, i) => ({ entry, i }))
                      .filter(({ entry }) =>
                        entry.url.toLowerCase().includes(urlQuery.trim().toLowerCase())
                      )
                      .map(({ entry, i }) => {
                        const on = newFollow.includes(i);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => toggleFollow(i)}
                            className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-xs ${
                              on
                                ? 'border-[#8a7a5c] bg-[#f3eee2] text-[#3d3830]'
                                : 'border-[#ddd3c0] bg-[#fffefb] text-[#a49a86]'
                            }`}
                          >
                            <span className="w-8 shrink-0 font-mono">#{i}</span>
                            <span className="truncate">{entry.url || '(空)'}</span>
                            <span className="ml-auto shrink-0">{on ? '已选' : '未选'}</span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={closeCreate}
                className="rounded border border-[#ddd3c0] px-4 py-2 text-sm hover:bg-[#f3eee2]"
              >
                关闭
              </button>
              <button
                onClick={doCreate}
                disabled={saving}
                className="rounded bg-[#6b5b3e] px-4 py-2 text-sm text-[#fdfbf6] hover:bg-[#5c4d34] disabled:opacity-60"
              >
                {saving ? '创建中…' : '创建'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 查看模态框 */}
      {viewRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-[#e8e0d0] bg-[#fffdf9] p-5">
            <div className="mb-2 text-xs text-[#6f6757]">备注：{viewRow.name}</div>
            <div className="break-all rounded border border-[#ddd3c0] bg-[#f7f3e9] p-3 font-mono text-xs">
              {viewRow.key}
            </div>

            {/* 允许的 URL */}
            <div className="mt-3">
              <div className="mb-1 text-xs text-[#6f6757]">
                允许的 URL（{viewRow.follow?.length ?? 0}）
              </div>
              {viewRow.follow && viewRow.follow.length > 0 ? (
                <ul className="space-y-1">
                  {viewRow.follow.map((i) => (
                    <li
                      key={i}
                      className="flex items-center gap-2 rounded border border-[#eee7d8] bg-[#f7f3e9] px-2 py-1 text-xs"
                    >
                      <span className="w-8 shrink-0 font-mono text-[#a49a86]">#{i}</span>
                      <span className="truncate font-mono">
                        {cfgEntries[i]?.url ?? '(索引已失效，请检查返回配置)'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#a49a86]">未配置任何 URL</p>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => copy(viewRow.key)}
                className="rounded bg-[#4a8f6a] px-4 py-2 text-sm text-white hover:bg-[#3f7c5b]"
              >
                复制
              </button>
              <button
                onClick={() => setViewRow(null)}
                className="rounded border border-[#ddd3c0] px-4 py-2 text-sm hover:bg-[#f3eee2]"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
