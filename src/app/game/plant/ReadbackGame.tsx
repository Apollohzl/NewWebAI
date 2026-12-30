'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { clearAuth, getToken, hasAuth, startAuth } from '@/app/game/garden/lib/oauth';
import { READBACK_CONFIG } from './config';
import { createDemo, type DemoRunner } from './lib/demo';
import {
  deliver, MAX_STRIKES, newShift, RUNWAY, scoreOf, SHIFT_SECONDS, tick,
  WORLD, type Command, type Plane, type Shift
} from './lib/engine';
import { parseCommand, parseWithAi } from './lib/parse';
import { toSpoken } from './lib/radio';
import './styles.css';

type Mode = 'intro' | 'voice' | 'typing' | 'show';
type LogKind = 'me' | 'pilot' | 'arrive' | 'landed' | 'caught' | 'missed' | 'strike' | 'unable' | 'info';
type RadioState = 'idle' | 'talking' | 'waiting' | 'speaking';

interface LogItem { kind: LogKind; text: string; voice?: string }
interface Hud { time: number; landed: number; caught: number; strikes: number }

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const RAD = (RUNWAY.heading * Math.PI) / 180;
const [IX, IY] = [-Math.sin(RAD), Math.cos(RAD)];

function runwayMarkup() {
  const { x, y } = RUNWAY;
  return {
    cone: `M${x + IX * 13 - IY * 3.2} ${y + IY * 13 + IX * 3.2}L${x} ${y}L${x + IX * 13 + IY * 3.2} ${y + IY * 13 - IX * 3.2}Z`,
    line: `M${x} ${y}L${x - IX * 4} ${y - IY * 4}`
  };
}

const MARK = runwayMarkup();

function getRecognitionCtor(): (new () => RecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => RecognitionLike;
    webkitSpeechRecognition?: new () => RecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function cancelSpeech() {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // 部分浏览器在无音频设备时会抛错，忽略即可
  }
}

export default function ReadbackGame() {
  const [mode, setMode] = useState<Mode>('intro');
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [hud, setHud] = useState<Hud>({ time: SHIFT_SECONDS, landed: 0, caught: 0, strikes: 0 });
  const [planes, setPlanes] = useState<Plane[]>([]);
  const [conflicts, setConflicts] = useState<Set<string>>(new Set());
  const [radioState, setRadioState] = useState<RadioState>('idle');
  const [status, setStatus] = useState('');
  const [ended, setEnded] = useState<{ verdict: string; game: Shift } | null>(null);
  const [input, setInput] = useState('');
  const [authorized, setAuthorized] = useState(false);

  const gameRef = useRef<Shift | null>(null);
  const demoRef = useRef<DemoRunner | null>(null);
  const modeRef = useRef<Mode>('intro');
  const cursorRef = useRef(0);
  const accRef = useRef(0);
  const pausedRef = useRef(false);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const recRef = useRef<RecognitionLike | null>(null);
  const talkingRef = useRef(false);
  const logRef = useRef<HTMLOListElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const pushLog = useCallback((kind: LogKind, text: string, voice?: string) => {
    setLogs((prev) => {
      const next = [...prev, { kind, text, voice }];
      return next.length > 48 ? next.slice(-48) : next;
    });
  }, []);

  const speak = useCallback((text: string, role: 0 | 1, onEnd?: () => void) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }
    try {
      const spoken = toSpoken(text);
      const utter = new SpeechSynthesisUtterance(spoken);
      utter.lang = 'zh-CN';
      utter.rate = role === 0 ? 1.15 : 1.3;
      utter.pitch = role === 0 ? 0.9 : 1.15;
      const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('zh'));
      if (voices.length > role) utter.voice = voices[role];
      const done = () => { utter.onend = null; utter.onerror = null; onEnd?.(); };
      utter.onend = done;
      utter.onerror = done;
      if (modeRef.current === 'typing') cancelSpeech();
      window.speechSynthesis.speak(utter);
    } catch {
      // 朗读失败不影响文字日志与游戏推进，语音值班也不会被卡住
      onEnd?.();
    }
  }, []);

  const snapshot = useCallback((g: Shift) => {
    setHud({
      time: Math.max(0, Math.ceil(SHIFT_SECONDS - g.time)),
      landed: g.landed,
      caught: g.caught,
      strikes: g.strikes
    });
    setPlanes(g.planes.map((p) => ({ ...p, trail: [...p.trail] })));
    setConflicts(new Set(g.conflicts));
  }, []);

  const syncEvents = useCallback((g: Shift) => {
    if (cursorRef.current >= g.events.length) return;
    for (let i = cursorRef.current; i < g.events.length; i++) {
      const ev = g.events[i];
      if (ev.type !== 'over') pushLog(ev.type, ev.text);
    }
    cursorRef.current = g.events.length;
  }, [pushLog]);

  const stopLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  }, []);

  const finishShift = useCallback((g: Shift) => {
    stopLoop();
    pausedRef.current = false;
    cancelSpeech();
    recRef.current?.stop();
    setRadioState('idle');
    setEnded({
      verdict: g.strikes >= MAX_STRIKES ? '三次警告，班次结束' : `${scoreOf(g)} 分`,
      game: g
    });
    setHud({
      time: Math.max(0, Math.ceil(SHIFT_SECONDS - g.time)),
      landed: g.landed,
      caught: g.caught,
      strikes: g.strikes
    });
    setPlanes([...g.planes]);
    setConflicts(new Set(g.conflicts));
  }, [stopLoop]);

  const loop = useCallback(function step(now: number) {
    const g = gameRef.current;
    if (!g) return;
    const dt = Math.min(0.25, Math.max(0, (now - lastRef.current) / 1000));
    lastRef.current = now;
    if (!pausedRef.current && !g.over) {
      accRef.current += dt;
      let changed = false;
      while (accRef.current >= 0.05) {
        accRef.current -= 0.05;
        changed = true;
        try {
          if (demoRef.current) {
            const out = demoRef.current.step(0.05);
            if (out.tower) {
              pushLog('me', out.tower);
              speak(out.tower, 0);
            }
            if (out.pilot) {
              pushLog('pilot', out.pilot);
              speak(out.pilot, 1);
            }
          } else {
            tick(g, 0.05);
          }
        } catch {
          // 单步异常不中断整个班次
        }
        if (g.over) break;
      }
      if (changed) {
        syncEvents(g);
        snapshot(g);
      }
      if (g.over) {
        finishShift(g);
        return;
      }
    }
    rafRef.current = requestAnimationFrame(step);
  }, [finishShift, pushLog, snapshot, speak, syncEvents]);

  const beginMode = useCallback((next: Mode) => {
    cancelSpeech();
    recRef.current?.stop();
    talkingRef.current = false;
    pausedRef.current = false;
    accRef.current = 0;
    cursorRef.current = 0;
    lastRef.current = performance.now();
    modeRef.current = next;
    setMode(next);
    setLogs([]);
    setEnded(null);
    setRadioState('idle');
    setStatus('');
    setInput('');

    try {
      if (next === 'show') {
        const demo = createDemo();
        demoRef.current = demo;
        gameRef.current = demo.game;
        setStatus('正在回放一班示范：留意飞行员复述里被悄悄改错的地方。');
      } else {
        demoRef.current = null;
        gameRef.current = newShift((Math.random() * 2 ** 31) | 0);
        if (next === 'voice') {
          const ctor = getRecognitionCtor();
          setStatus(ctor ? '无线电畅通：按住「按住说话」或空格键发令。' : '当前浏览器不支持语音识别，可切换打字练习。');
        }
      }
      snapshot(gameRef.current!);
      syncEvents(gameRef.current!);
      stopLoop();
      rafRef.current = requestAnimationFrame(loop);
      if (next === 'typing') setTimeout(() => inputRef.current?.focus(), 50);
    } catch {
      setStatus('启动班次时出现异常，请再点一次对应模式。');
    }
  }, [loop, snapshot, stopLoop, syncEvents]);

  const sendLine = useCallback(async (raw: string) => {
    const g = gameRef.current;
    const text = raw.trim();
    if (!text || !g || g.over) return;
    pushLog('me', text);
    let cmd: Command | null = parseCommand(text);
    const token = getToken();
    if (!cmd && token && hasAuth()) {
      pausedRef.current = true;
      setRadioState('waiting');
      setStatus('正在请 AI 核对这条口语指令…');
      cmd = await parseWithAi(text, token);
      pausedRef.current = false;
      setRadioState('idle');
    }
    if (!cmd) {
      setStatus('请先报出呼号，再给出航向、高度、速度或降落指令。');
      return;
    }
    if (!g.planes.some((p) => p.callsign === cmd!.callsign)) {
      setStatus('空域里没有这架飞机，请核对呼号。');
      return;
    }
    setStatus('');
    const reply = deliver(g, cmd);
    pushLog('pilot', reply);
    if (modeRef.current === 'voice') {
      pausedRef.current = true;
      setRadioState('speaking');
      setStatus('飞行员正在复述，听完再发令；可直接打断。');
      speak(reply, 1, () => {
        pausedRef.current = false;
        setRadioState('idle');
        setStatus('无线电畅通');
      });
    } else {
      speak(reply, 1);
    }
    syncEvents(g);
    snapshot(g);
  }, [pushLog, snapshot, speak, syncEvents]);

  const startRecognition = useCallback(() => {
    const ctor = getRecognitionCtor();
    if (!ctor || talkingRef.current || modeRef.current !== 'voice') return;
    const rec = new ctor();
    rec.lang = 'zh-CN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      if (transcript.trim()) void sendLine(transcript);
    };
    rec.onerror = (e) => {
      const msg: Record<string, string> = {
        'not-allowed': '麦克风权限被拒绝，请在浏览器中允许麦克风。',
        'no-speech': '没有听到声音，请靠近麦克风再试。',
        'network': '语音识别网络异常，请稍后重试。'
      };
      setStatus(msg[e.error] || '语音识别暂不可用，可改用打字练习。');
      setRadioState('idle');
    };
    rec.onend = () => {
      talkingRef.current = false;
      setRadioState((s) => (s === 'talking' ? 'idle' : s));
    };
    recRef.current = rec;
    talkingRef.current = true;
    cancelSpeech();
    setRadioState('talking');
    setStatus('正在发射…');
    try { rec.start(); } catch { talkingRef.current = false; setRadioState('idle'); }
  }, [sendLine]);

  const stopRecognition = useCallback(() => {
    if (!talkingRef.current) return;
    talkingRef.current = false;
    recRef.current?.stop();
  }, []);

  // 语音值班完全免登录：识别与朗读均由浏览器本地能力完成
  const handleVoice = useCallback(() => {
    beginMode('voice');
  }, [beginMode]);

  // YOYO 小灶授权仅为可选增强（口语指令兜底解析），不授权也能玩全部模式
  const handleConnect = useCallback(async () => {
    if (hasAuth()) {
      clearAuth();
      setAuthorized(false);
      return;
    }
    await startAuth('/game/plant');
  }, []);

  const handleStop = useCallback(() => {
    if (modeRef.current === 'show') {
      cancelSpeech();
      stopLoop();
      gameRef.current = null;
      demoRef.current = null;
      modeRef.current = 'intro';
      setMode('intro');
      setStatus('');
      return;
    }
    setRadioState('idle');
    setStatus('无线电畅通');
  }, [stopLoop]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      setAuthorized(hasAuth());
      if (params.get('authorized') === '1') {
        setAuthorized(true);
        window.history.replaceState(null, '', READBACK_CONFIG.homePath);
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(rafRef.current);
      cancelSpeech();
    };
  }, []);

  useEffect(() => {
    if (logs.length) logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [logs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && modeRef.current === 'voice' && gameRef.current && !gameRef.current.over) {
        e.preventDefault();
        if (!e.repeat) startRecognition();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && modeRef.current === 'voice') {
        e.preventDefault();
        stopRecognition();
      }
    };
    const onBlur = () => stopRecognition();
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKeyUp);
    addEventListener('blur', onBlur);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('keyup', onKeyUp);
      removeEventListener('blur', onBlur);
    };
  }, [startRecognition, stopRecognition]);

  const timeText = `${Math.floor(hud.time / 60)}:${String(hud.time % 60).padStart(2, '0')}`;

  return (
    <div className="rb-root">
      <main className="rb-main">
        <section className="rb-map" aria-label="管制空域">
          <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="空域俯视图与 26 左跑道">
            <defs>
              <linearGradient id="rb-sea" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6b2f5c" />
                <stop offset="1" stopColor="#3a1d4a" />
              </linearGradient>
            </defs>
            <rect width={WORLD.w} height={WORLD.h} fill="url(#rb-sea)" />
            <path d="M0 18C5 15 8 19 13 17S17 8 24 7 33 12 37 9 41 3 44 4V0H0Z" fill="#a4505c" />
            <path d="M0 16C5 13.5 8 17 12.5 15.5S16 7 23.5 6 33 10.5 36.5 7.5 41 2 44 2.5V0H0Z" fill="#c66a5c" />
            <path d="M9 30C12 25 18 27 22 24S30 22 33 25 38 28 39 30Z" fill="#a4505c" />
            <path d="M11 30C14 26.5 18.5 28 22.5 25.5S30 24 32 26.5 36 29 37 30Z" fill="#c66a5c" />

            <path d={MARK.cone} fill="#ffd98a" opacity=".16" />
            <path d={MARK.line} stroke="#24112f" strokeWidth="1.1" />
            <path d={MARK.line} stroke="#ffd98a" strokeWidth=".14" strokeDasharray=".5 .4" />
            <text className="rb-tag" x={RUNWAY.x - 5.2} y={RUNWAY.y + 2.8}>跑道 {RUNWAY.name}</text>

            <g>
              {planes.flatMap((p) =>
                p.trail.map((t, i) => (
                  <circle key={`${p.callsign}-${i}`} cx={t.x} cy={t.y} r=".13" fill={READBACK_CONFIG.colors[p.callsign] || '#fff4ea'} opacity={(i + 1) / 12} />
                ))
              )}
            </g>
            <g>
              {planes.map((p) => {
                const color = READBACK_CONFIG.colors[p.callsign] || '#fff4ea';
                const rightSide = p.x > 37;
                const climbing = p.want.altitude > p.altitude + 20;
                const descending = p.want.altitude < p.altitude - 20;
                const conflict = [...conflicts].some((k) => k.includes(p.callsign));
                return (
                  <g key={p.callsign} transform={`translate(${p.x} ${p.y})`}>
                    {conflict && <circle r="1.7" fill="none" stroke="#ff8360" strokeWidth=".22" />}
                    <path transform={`rotate(${p.heading})`} d="M0-1.05C.2-.8.2-.3.2-.15L1.05.4V.62L.2.35.16.8.42 1V1.12L0 1.02-.42 1.12V1L-.16.8-.2.35-1.05.62V.4L-.2-.15C-.2-.3-.2-.8 0-1.05Z" fill={color} stroke="#24112f" strokeWidth=".08" />
                    <text className="rb-tag" x={rightSide ? -1.4 : 1.4} y="-.2" textAnchor={rightSide ? 'end' : 'start'}>
                      {p.callsign}
                      <tspan className="rb-sub" x={rightSide ? -1.4 : 1.4} dy="1.05">
                        {Math.round(p.altitude / 100) * 100} 英尺 {climbing ? '↑' : descending ? '↓' : ''} {String(Math.round(p.heading) % 360).padStart(3, '0')}°
                      </tspan>
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
          <div className="rb-hud">
            <span><b>{timeText}</b> 剩余</span>
            <span><b>{hud.landed}</b> 已落地</span>
            <span><b>{hud.caught}</b> 已抓错</span>
            <span className="rb-strikes" aria-label={`警告 ${hud.strikes} 次，共 ${MAX_STRIKES} 次`}>
              {Array.from({ length: MAX_STRIKES }, (_, i) => (
                <svg key={i} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <circle cx="7" cy="7" r="5" fill={i < hud.strikes ? '#ff8360' : 'none'} stroke="#ff8360" strokeWidth="1.6" />
                </svg>
              ))}
            </span>
          </div>
        </section>

        <aside className="rb-side">
          <div className="rb-head">
            <h1>复述塔台</h1>
            <p><a href={READBACK_CONFIG.brandUrl} target="_blank" rel="noreferrer">YOYO 小灶</a> · 免登录即玩</p>
          </div>
          <ol className="rb-log" ref={logRef} aria-live="polite">
            {logs.map((item, i) => (
              <li key={i} className={`rb-${item.kind}`} title={item.voice || item.text}>{item.text}</li>
            ))}
          </ol>
          <div className="rb-radio">
            <button
              type="button"
              className={`rb-talk ${radioState === 'talking' ? 'on' : ''}`}
              hidden={mode !== 'voice'}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); startRecognition(); }}
              onPointerUp={stopRecognition}
              onPointerCancel={stopRecognition}
              onClick={(e) => {
                if (e.detail === 0) {
                  if (talkingRef.current) stopRecognition();
                  else startRecognition();
                }
              }}
            >
              <b>按住说话</b>
              <small>或按住空格键</small>
            </button>
            <form
              className="rb-form"
              hidden={mode !== 'typing'}
              onSubmit={(e) => {
                e.preventDefault();
                const line = input.trim();
                if (!line) return;
                setInput('');
                void sendLine(line);
              }}
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                autoComplete="off"
                aria-label="输入管制指令"
                placeholder="海鹦 05，左转航向 320"
              />
              <button type="submit">发送</button>
            </form>
            {mode !== 'intro' && (
              <button type="button" className="rb-stop" onClick={handleStop}>
                {mode === 'show' ? '停止回放，开始值班' : '停止并重新开始'}
              </button>
            )}
            <p className="rb-state" aria-live="polite">{status}</p>
          </div>
        </aside>
      </main>

      {mode === 'intro' && (
        <div className="rb-overlay" role="dialog" aria-modal="true" aria-labelledby="rb-intro-title">
          <div className="rb-dialog">
            <h2 id="rb-intro-title">复述塔台</h2>
            <p>你是塔台管制员。飞机只在你发令时才会动，每位飞行员都会把指令复述一遍。</p>
            <p><strong>有些复述是错的。</strong>什么时候听错由系统决定，你要听出来，并及时纠正，否则会付出代价。</p>
            <ul>
              <li>保持飞机之间 3 英里或 1000 英尺以上的间隔。</li>
              <li>降落条件：从跑道东侧、航向约 260、高度 3000 英尺或以下，然后说「允许降落」。</li>
              <li>累计三次警告，本次值班结束。</li>
            </ul>
            <div className="rb-go">
              <button type="button" className="rb-primary" onClick={handleVoice}>使用语音值班</button>
              <button type="button" onClick={() => beginMode('show')}>先观看一班</button>
              <button type="button" onClick={() => beginMode('typing')}>打字练习</button>
            </div>
            <p className="rb-fine">
              无需登录、无需账号，三种玩法打开即玩。语音识别与飞行员复述由浏览器本地完成；
              <button type="button" className="rb-link" onClick={handleConnect}>
                {authorized ? '已连接 YOYO 小灶（点击断开）' : '可选：连接 YOYO 小灶以增强口语理解'}
              </button>
            </p>
            <p className="rb-fine"><a href={READBACK_CONFIG.brandUrl} target="_blank" rel="noreferrer">Powered by YOYO 小灶</a></p>
          </div>
        </div>
      )}

      {ended && (
        <div className="rb-overlay" role="dialog" aria-modal="true" aria-labelledby="rb-end-title">
          <div className="rb-dialog">
            <h2 id="rb-end-title">{ended.verdict}</h2>
            <dl className="rb-sum">
              <dt>安全落地</dt><dd>{ended.game.landed}</dd>
              <dt>抓出错误复述</dt><dd>{ended.game.caught}</dd>
              <dt>漏掉错误复述</dt><dd>{ended.game.missed}</dd>
              <dt>警告</dt><dd>{ended.game.strikes}</dd>
              <dt>得分</dt><dd>{scoreOf(ended.game)}</dd>
            </dl>
            <div className="rb-go">
              <button type="button" className="rb-primary" onClick={() => {
                if (mode === 'show') {
                  cancelSpeech();
                  gameRef.current = null;
                  demoRef.current = null;
                  modeRef.current = 'intro';
                  setMode('intro');
                  setEnded(null);
                  setStatus('');
                } else if (mode === 'typing') {
                  beginMode('typing');
                } else {
                  handleVoice();
                }
              }}>
                {mode === 'show' ? '现在你来试' : '再来一班'}
              </button>
              <button type="button" onClick={() => {
                cancelSpeech();
                gameRef.current = null;
                demoRef.current = null;
                modeRef.current = 'intro';
                setMode('intro');
                setEnded(null);
                setStatus('');
              }}>返回首页</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
