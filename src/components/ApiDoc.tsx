'use client';

import Link from 'next/link';
import { Fragment, useEffect, useMemo, useState } from 'react';
import docJson from '@/config/api-doc.json';

type Row = string[];
type TableDef = { title: string; columns: string[]; rows: Row[] };
type Example = { label: string; code: string };
type Section = {
  id: string;
  kind: 'endpoint' | 'text';
  method?: string;
  path?: string;
  title: string;
  summary?: string;
  lead?: string;
  rules?: boolean;
  notes?: string[];
  bullets?: string[];
  tables?: TableDef[];
  examples?: Example[];
};
type DocData = {
  title: string;
  lead: string;
  facts: [string, string][];
  rules: [string, string][];
  toc: [string, string][];
  sections: Section[];
};

const DATA = docJson as unknown as DocData;

/** 渲染带 `行内代码` 与 __ORIGIN__ 占位符的文本 */
function Rich({ text, origin, host }: { text: string; origin: string; host: string }) {
  const filled = text.replaceAll('__ORIGIN__', origin || 'http://localhost').replaceAll('__HOST__', host || 'localhost');
  const parts = filled.split('`');
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <code key={i} className="inline-code">{part}</code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}

export default function ApiDoc() {
  const [origin, setOrigin] = useState('');
  const [host, setHost] = useState('');
  const [toast, setToast] = useState('');
  const [active, setActive] = useState('overview');

  useEffect(() => {
    setOrigin(window.location.origin);
    setHost(window.location.host);
  }, []);

  useEffect(() => {
    const els = DATA.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => !!el);
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-90px 0px -65% 0px', threshold: 0 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const filled = (code: string) =>
    code.replaceAll('__ORIGIN__', origin || 'http://localhost').replaceAll('__HOST__', host || 'localhost');

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast('已复制');
      setTimeout(() => setToast(''), 1800);
    } catch {
      setToast('复制失败，请手动选择');
      setTimeout(() => setToast(''), 1800);
    }
  };

  const toc = useMemo(() => DATA.toc, []);

  return (
    <main
      className="min-h-screen bg-[#f6f3ec] text-[#17171a] py-6 px-4"
      style={{ fontFamily: 'ui-sans-serif,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif' }}
    >
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between gap-3 flex-wrap mb-1">
          <h1 className="text-2xl font-extrabold tracking-wide">{DATA.title}</h1>
          <span className="text-xs font-bold border-2 border-[#17171a] bg-[#fffdf7] px-2 py-0.5 break-all">
            {(origin || '') + '/api/v1'}
          </span>
        </header>
        <p className="text-[13px] text-[#55555c] max-w-3xl leading-relaxed mb-4">
          <Rich text={DATA.lead} origin={origin} host={host} />
        </p>
        <nav className="flex gap-2.5 flex-wrap mb-5">
          <Link href="/" className="px-4 py-2.5 rounded-xl border-2 border-[#17171a] bg-[#fffdf7] text-[#17171a] font-bold text-[13px] shadow-[3px_3px_0_#17171a] hover:bg-white transition-transform active:translate-x-[2px] active:translate-y-[2px]">← 返回首页</Link>
          <Link href="/test/generations" className="px-4 py-2.5 rounded-xl border-2 border-[#17171a] bg-[#fffdf7] text-[#17171a] font-bold text-[13px] shadow-[3px_3px_0_#17171a] hover:bg-white transition-transform active:translate-x-[2px] active:translate-y-[2px]">文生图测试</Link>
          <Link href="/test/edits" className="px-4 py-2.5 rounded-xl border-2 border-[#17171a] bg-[#fffdf7] text-[#17171a] font-bold text-[13px] shadow-[3px_3px_0_#17171a] hover:bg-white transition-transform active:translate-x-[2px] active:translate-y-[2px]">编辑图片测试</Link>
        </nav>

        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)] gap-5 items-start">
          <aside className="lg:sticky lg:top-4 order-first">
            <div className="toc-box">
              <div className="toc-title">目录</div>
              <ul className="hidden lg:flex flex-col gap-1.5">
                {toc.map(([id, label]) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className={`toc-link ${active === id ? 'on' : ''}`}
                      title={label}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="flex lg:hidden flex-wrap gap-1.5">
                {toc.map(([id, label]) => (
                  <a key={id} href={`#${id}`} className={`toc-chip ${active === id ? 'on' : ''}`}>{label}</a>
                ))}
              </div>
            </div>
            <div className="note-box mt-3 hidden lg:block">
              <b>提示</b>
              <p>接口无需传入任何密钥；参考图可直接使用上传接口返回的本站链接。</p>
            </div>
          </aside>

          <div className="min-w-0">
            {DATA.sections.map((section, idx) => (
              <section key={section.id} id={section.id} className="panel scroll-mt-4">
                <div className="sec-head">
                  <span className="sec-no">{String(idx + 1).padStart(2, '0')}</span>
                  {section.kind === 'endpoint' ? (
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="method-tag">{section.method}</span>
                        <code className="ep-path">{section.path}</code>
                      </div>
                      <h2 className="sec-title">{section.title}</h2>
                    </div>
                  ) : (
                    <h2 className="sec-title !mb-0">{section.title}</h2>
                  )}
                </div>

                {section.lead ? (
                  <p className="text-[13px] text-[#44444c] leading-relaxed mb-3">
                    <Rich text={section.lead} origin={origin} host={host} />
                  </p>
                ) : null}
                {section.summary ? (
                  <p className="text-[13px] text-[#44444c] leading-relaxed mb-3">
                    <Rich text={section.summary} origin={origin} host={host} />
                  </p>
                ) : null}

                {section.rules ? (
                  <div className="rules">
                    {DATA.rules.map(([k, v]) => (
                      <div key={k} className="rule">
                        <div className="rule-k">{k}</div>
                        <div className="rule-v"><Rich text={v} origin={origin} host={host} /></div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {section.notes?.length ? (
                  <ul className="notes">
                    {section.notes.map((n, i) => (
                      <li key={i}><Rich text={n} origin={origin} host={host} /></li>
                    ))}
                  </ul>
                ) : null}

                {section.bullets?.length ? (
                  <ul className="notes">
                    {section.bullets.map((n, i) => (
                      <li key={i}><Rich text={n} origin={origin} host={host} /></li>
                    ))}
                  </ul>
                ) : null}

                {section.tables?.map((t) => (
                  <div key={t.title} className="mt-4">
                    <h3 className="tbl-title">{t.title}<span>{t.rows.length} 项</span></h3>
                    <div className="tbl-wrap">
                      <table className="tbl">
                        <thead>
                          <tr>{t.columns.map((c) => <th key={c}>{c}</th>)}</tr>
                        </thead>
                        <tbody>
                          {t.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className={ci === 0 ? 'w-param' : ''}>
                                  <Rich text={cell} origin={origin} host={host} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {section.examples?.length ? (
                  <div className="mt-4 flex flex-col gap-3">
                    {section.examples.map((ex) => (
                      <div key={ex.label} className="code-card">
                        <div className="code-head">
                          <span>{ex.label}</span>
                          <button type="button" className="small" onClick={() => copy(filled(ex.code))}>复制</button>
                        </div>
                        <pre className="code-body">{filled(ex.code)}</pre>
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            ))}

            <section className="panel">
              <h2 className="sec-title">基础信息</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DATA.facts.map(([k, v]) => (
                  <div key={k} className="fact"><b>{k}</b><span><Rich text={v} origin={origin} host={host} /></span></div>
                ))}
              </div>
              <p className="text-[12px] text-[#8a8a90] mt-4">
                文档基于上游接口规范整理为中文 · 示例中的站点地址会自动替换为当前域名
              </p>
            </section>
          </div>
        </div>
      </div>

      {toast ? <div className="fixed right-4 bottom-4 bg-[#17171a] text-[#fffdf7] border-2 border-[#17171a] px-4 py-2 text-[13px] shadow-[3px_3px_0_#6b6b70] z-50">{toast}</div> : null}

      <style jsx>{`
        .small,button{font:600 14px/1 inherit;padding:11px 14px;border:2px solid #17171a;background:#fffdf7;
          box-shadow:3px 3px 0 #17171a;cursor:pointer;text-decoration:none;color:#17171a;display:inline-block}
        button:hover{background:#fff}
        button.small{font-size:12px;padding:6px 10px;box-shadow:2px 2px 0 #17171a}
        .panel{border:2px solid #17171a;background:#fffdf7;box-shadow:4px 4px 0 #17171a;padding:16px;margin-bottom:16px;min-width:0}
        .toc-box{border:2px solid #17171a;background:#fff;box-shadow:3px 3px 0 #17171a;padding:12px}
        .toc-title{font-size:13px;font-weight:800;letter-spacing:1px;border-bottom:2px solid #17171a;padding-bottom:6px;margin-bottom:9px}
        .toc-link{display:block;font-size:12px;line-height:1.35;padding:6px 7px;border:2px solid transparent;color:#44444c;text-decoration:none;word-break:break-word}
        .toc-link:hover{background:#f6f3ec}
        .toc-link.on{border-color:#17171a;background:#17171a;color:#fffdf7;font-weight:700}
        .toc-chip{font-size:11px;border:2px solid #17171a;padding:4px 7px;background:#fff;color:#17171a;text-decoration:none}
        .toc-chip.on{background:#17171a;color:#fffdf7}
        .note-box{border:2px dashed #17171a;background:#fff;padding:10px;font-size:12px;line-height:1.55;color:#44444c}
        .note-box b{display:block;margin-bottom:4px;color:#17171a}
        .sec-head{display:flex;gap:10px;align-items:flex-start;border-bottom:2px solid #17171a;padding-bottom:10px;margin-bottom:12px}
        .sec-no{font:800 12px/1 ui-monospace,Menlo,Consolas,monospace;border:2px solid #17171a;padding:5px 6px;background:#fff;flex:none}
        .method-tag{font:800 11px/1 ui-monospace,Menlo,Consolas,monospace;border:2px solid #17171a;background:#17171a;color:#fffdf7;padding:5px 7px}
        .ep-path{font:700 13px/1.4 ui-monospace,Menlo,Consolas,monospace;word-break:break-all}
        .sec-title{font-size:18px;font-weight:800;margin:6px 0 0;letter-spacing:.5px}
        .rules{display:flex;flex-direction:column;gap:8px;margin-top:6px}
        .rule{display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px;border:2px solid #17171a;background:#fff;padding:9px 10px;box-shadow:2px 2px 0 #c9c4b8}
        .rule-k{font-weight:800;font-size:12px}
        .rule-v{font-size:12px;line-height:1.6;color:#33333a}
        .fact{display:flex;flex-direction:column;gap:3px;border:2px solid #17171a;background:#fff;padding:8px 10px;font-size:12px;line-height:1.5}
        .fact b{font-size:11px;color:#55555c;letter-spacing:.5px}
        .notes{list-style:none;display:flex;flex-direction:column;gap:6px;margin-top:6px}
        .notes li{position:relative;padding-left:16px;font-size:12.5px;line-height:1.65;color:#33333a}
        .notes li::before{content:"";position:absolute;left:2px;top:7px;width:6px;height:6px;background:#17171a}
        .tbl-title{font-size:13px;font-weight:800;margin-bottom:7px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}
        .tbl-title span{font-weight:400;font-size:11px;color:#6b6b70}
        .tbl-wrap{overflow-x:auto;border:2px solid #17171a;background:#fff}
        .tbl{width:100%;border-collapse:collapse;min-width:560px;font-size:12px;line-height:1.55}
        .tbl th{background:#17171a;color:#fffdf7;text-align:left;padding:8px 9px;font-size:11.5px;white-space:nowrap;position:sticky;top:0}
        .tbl td{border-top:1px solid #d8d3c7;padding:8px 9px;vertical-align:top;color:#2a2a30}
        .tbl tbody tr:nth-child(even) td{background:#faf8f2}
        .tbl .w-param{font-weight:700;white-space:nowrap;font-family:ui-monospace,Menlo,Consolas,monospace;color:#2b5cff}
        .code-card{border:2px solid #17171a;background:#fff;box-shadow:3px 3px 0 #17171a}
        .code-head{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:2px solid #17171a;padding:6px 8px 6px 10px;font-size:12px;font-weight:700;background:#fffdf7}
        .code-body{margin:0;padding:11px 12px;font:12px/1.6 ui-monospace,Menlo,Consolas,monospace;white-space:pre;overflow-x:auto;color:#1c1c22;background:#fff}
        .inline-code{font:11.5px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#ece7da;border:1px solid #c9c4b8;padding:1px 4px;word-break:break-word}
        @media (max-width: 640px){
          .panel{padding:12px}
          .rule{grid-template-columns:1fr;gap:3px}
        }
      `}</style>
    </main>
  );
}
