'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PLANT_CONFIG } from './config';
import { Icon } from './lib/icons';
import { AiError, chatText, fetchModels, generateImage, parseJsonLoose } from './lib/ai';
import { clearAuth, hasAuth, startAuth } from './lib/oauth';
import {
  addXp, bumpTask, CodexEntry, defaultSave, INSPIRATIONS, loadSave,
  localSpec, makeCodex, makePlant, makeTasks, normalizeSpec, pickRarity, Plant,
  plantSvg, RARITY, Rarity, revivePlant, SaveData, STAGES, svgToDataUrl,
  tickPlant, todayKey, unlockedSlots, writeSave
} from './lib/game';
import './styles.css';

type Tab = 'garden' | 'codex' | 'settings';
type RarityChoice = '' | Rarity;

function errMsg(e: unknown, fallback: string): string {
  return e instanceof Error ? e.message : fallback;
}

const STAGE_ICON: Record<string, React.ComponentType<{ size?: number }>> = {
  seed: Icon.Sprout, sprout: Icon.Sprout, seedling: Icon.Leaf, bud: Icon.Flower, bloom: Icon.Sparkles
};

function PlantArt({ p, className = '' }: { p: Pick<Plant, 'image' | 'palette' | 'shape' | 'rarity' | 'name'>; className?: string }) {
  const svg = svgToDataUrl(plantSvg(p, 220));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.image || svg} alt={p.name} className={`plant-art ${className}`} draggable={false} />
  );
}

function Toast({ text, onClose }: { text: string; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 4200); return () => clearTimeout(t); }, [onClose]);
  return <div className="pg-toast" role="status"><Icon.Sparkles size={17} /><span>{text}</span><button onClick={onClose} aria-label="关闭"><Icon.Close size={15} /></button></div>;
}

export default function PlantGame() {
  const [save, setSave] = useState<SaveData>(() => defaultSave());
  const [tab, setTab] = useState<Tab>('garden');
  const [selected, setSelected] = useState<number>(-1);
  const [seedText, setSeedText] = useState('');
  const [rarityChoice, setRarityChoice] = useState<RarityChoice>('');
  const [busy, setBusy] = useState<string>('');
  const [toast, setToast] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [hybridMode, setHybridMode] = useState(false);
  const [hybridPick, setHybridPick] = useState<number[]>([]);
  const [codexFilter, setCodexFilter] = useState<Rarity | 'all'>('all');
  const [liveModels, setLiveModels] = useState<{ chat: string[]; image: string[] } | null>(null);

  const notify = useCallback((s: string) => setToast(s), []);

  // 初始化：读档、校验授权回调、执行离线生长结算
  useEffect(() => {
    const s = loadSave();
    const now = Date.now();
    for (const p of s.plants) if (p) tickPlant(p, now);
    s.dailyDate = todayKey();
    if (!Array.isArray(s.tasks) || !s.tasks.length) s.tasks = makeTasks();
    const timer = setTimeout(() => {
      setSave(s);
      writeSave(s);
      setAuthorized(hasAuth());
    }, 0);

    // 处理授权回跳 ?authorized=1
    const params = new URLSearchParams(window.location.search);
    if (params.get('authorized') === '1') {
      setTimeout(() => {
        setAuthorized(hasAuth());
        notify('已连接 YOYO 小灶，AI 立绘与灵植对话已解锁');
        window.history.replaceState(null, '', PLANT_CONFIG.homePath);
      }, 0);
    }
    return () => clearTimeout(timer);
  }, [notify]);

  // 每 8 秒推进生长并自动存档
  useEffect(() => {
    const timer = setInterval(() => {
      setSave(prev => {
        const now = Date.now();
        let changed = false;
        const plants = prev.plants.map(p => {
          if (!p) return null;
          const r = tickPlant(p, now);
          if (r.changed) changed = true;
          if (r.justBloomed) {
            changed = true;
            bumpTask(prev, 'bloom');
            addXp(prev, 20);
            notify(`${p.name} 盛放了！可以收获星露或进行授粉杂交`);
          }
          return p;
        });
        if (!changed) return prev;
        const next = { ...prev, plants, lastSavedAt: now };
        writeSave(next);
        return next;
      });
    }, 8000);
    return () => clearInterval(timer);
  }, [notify]);

  const persist = useCallback((updater: (s: SaveData) => void) => {
    setSave(prev => {
      const s: SaveData = { ...prev, plants: prev.plants.slice(), codex: prev.codex.slice(), tasks: prev.tasks.map(t => ({ ...t })), stats: { ...prev.stats } };
      updater(s);
      s.lastSavedAt = Date.now();
      writeSave(s);
      return s;
    });
  }, []);

  const slots = unlockedSlots(save.level);
  const active = selected >= 0 ? save.plants[selected] : null;

  // 播种：AI 生成设定 + 立绘；未授权或失败时自动降级为离线灵植
  async function handlePlant() {
    if (busy) return;
    const slot = save.plants.findIndex((p, i) => i < slots && !p);
    if (slot < 0) { notify('花圃已满，先收获或清理一株灵植吧'); return; }
    const inspiration = seedText.trim();
    setBusy('plant');
    let spec = localSpec(inspiration, rarityChoice || undefined);
    let image: string | undefined;
    try {
      if (hasAuth()) {
        const prompt = `你是一位东方奇幻植物图鉴的设定师。请根据灵感「${inspiration || '随机灵感'}」创造一株独一无二的虚构灵植，${rarityChoice ? `稀有度设为 ${RARITY[rarityChoice].label}(${rarityChoice})，` : ''}用简练优雅的中文回答。
只输出一个 JSON 对象，不要任何额外文字或代码块，字段如下：
{"name":"2-5字中文名","latin":"虚构拉丁风格学名","rarity":"common|uncommon|rare|epic|legendary","flowerLanguage":"不超过16字的花语","description":"不超过60字的外形与气质描写","palette":["#RRGGBB叶片主色","#RRGGBB花朵主色"],"shape":"fern|lotus|star|bell|tree|orchid","careStyle":"湿润|向阳|耐旱|阴凉|沃土","care":{"water":10-95,"light":10-95,"nutrient":10-95},"whisper":"植物轻声说的一句话，不超过24字"}`;
        const raw = await chatText([
          { role: 'system', content: '你是严谨的植物设定生成器，只输出合法 JSON 对象。' },
          { role: 'user', content: prompt }
        ], save.chatModel, 0.9);
        const parsed = parseJsonLoose(raw);
        if (parsed) spec = normalizeSpec(parsed, inspiration, rarityChoice || undefined);
        try {
          const artPrompt = `A single magical botanical specimen, ${spec.name}, ${spec.description}, ${spec.shape} plant with ${spec.palette[0]} foliage and ${spec.palette[1]} blossoms, elegant watercolor botanical illustration, centered on a soft cream background, no text, no frame, no pot, full plant visible`;
          image = await generateImage(artPrompt, save.imageModel);
        } catch (imgErr: unknown) {
          notify('设定已生成，立绘暂用本地手绘风格：' + errMsg(imgErr, '生图不可用'));
        }
      }
    } catch (e: unknown) {
      notify((e instanceof AiError ? e.message : 'AI 暂不可用') + '，已用本地灵感生成灵植');
    }

    const plant = makePlant(spec, { image, seedText: inspiration || '随机灵感' });
    persist(s => {
      s.plants[slot] = plant;
      s.codex.unshift(makeCodex(plant));
      s.stats.planted++;
      addXp(s, 18);
      bumpTask(s, 'plant');
    });
    setSelected(slot);
    setSeedText('');
    if (!busy) notify(`播下「${plant.name}」（${RARITY[plant.rarity].label}）`);
    setBusy('');
  }

  // 照料动作
  function care(kind: 'water' | 'light' | 'nutrient' | 'talk') {
    if (selected < 0 || !active) return;
    if (active.health <= 0) { notify('这株灵植已萎蔫，请先复苏它'); return; }
    if (kind === 'nutrient' && save.dew < 8) { notify('星露不足，施肥需要 8 星露'); return; }
    persist(s => {
      const p = s.plants[selected]!;
      if (kind === 'water') { p.water = Math.min(100, p.water + 28); p.mood = Math.min(100, p.mood + 4); }
      if (kind === 'light') { p.light = Math.min(100, p.light + 28); p.mood = Math.min(100, p.mood + 3); }
      if (kind === 'nutrient') { p.nutrient = Math.min(100, p.nutrient + 30); s.dew -= 8; }
      if (kind === 'talk') { p.mood = Math.min(100, p.mood + 12); p.progress += 8; }
      p.health = Math.min(100, p.health + 4);
      p.lastTickAt = Date.now();
      s.stats.watered++;
      addXp(s, 3);
      bumpTask(s, 'care');
    });
    if (kind === 'talk' && hasAuth() && !busy) {
      setBusy('talk');
      chatText([
        { role: 'system', content: '你是一株有灵性的植物，用温柔简短的中文轻声说话，不超过24字，不要引号和解释。' },
        { role: 'user', content: `植物「${active.name}」：${active.description}。它对照料者轻声说一句：` }
      ], save.chatModel, 0.9).then(text => {
        const whisper = text.replace(/["“”]/g, '').slice(0, 48);
        persist(s => { if (s.plants[selected]) s.plants[selected]!.whisper = whisper; });
        notify(`「${active.name}」：${whisper}`);
      }).catch(() => notify(`「${active.name}」：${active.whisper}`)).finally(() => setBusy(''));
    }
  }

  // 收获
  function handleHarvest() {
    if (selected < 0 || !active || active.stage !== 'bloom' || active.harvested) return;
    const reward = RARITY[active.rarity].reward;
    const name = active.name;
    persist(s => {
      const p = s.plants[selected]!;
      p.harvested = true;
      s.dew += reward;
      s.stats.harvested++;
      addXp(s, 32);
      bumpTask(s, 'bloom');
    });
    notify(`收获「${name}」，获得 ${reward} 星露`);
  }

  // 复苏
  function handleRevive() {
    if (selected < 0 || !active) return;
    persist(s => { revivePlant(s.plants[selected]!); });
    notify(`「${active.name}」已恢复生机`);
  }

  // 移除
  function handleRemove() {
    if (selected < 0 || !active) return;
    const name = active.name;
    persist(s => { s.plants[selected] = null; });
    setSelected(-1);
    notify(`已将「${name}」移出花圃，图鉴记录仍保留`);
  }

  // 杂交授粉
  async function handleHybrid() {
    if (hybridPick.length !== 2 || busy) return;
    const [a, b] = hybridPick.map(i => save.plants[i]!);
    const slot = save.plants.findIndex((p, i) => i < slots && !p);
    if (slot < 0) { notify('需要至少 1 个空花圃格才能播下杂交种子'); return; }
    if (save.dew < 40) { notify('授粉需要 40 星露'); return; }
    setBusy('hybrid');
    let spec = localSpec(`${a.name} × ${b.name}`, pickRarity());
    let image: string | undefined;
    try {
      if (hasAuth()) {
        const rarityOrder: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
        const up = Math.random() < 0.55;
        const targetIdx = Math.min(4, Math.max(rarityOrder.indexOf(a.rarity), rarityOrder.indexOf(b.rarity)) + (up ? 1 : 0));
        const target = rarityOrder[targetIdx];
        const prompt = `将两株灵植「${a.name}」（${a.description}，${RARITY[a.rarity].label}）与「${b.name}」（${b.description}，${RARITY[b.rarity].label}）杂交授粉，创造一株融合双方气质的全新后代，稀有度为 ${RARITY[target].label}(${target})。
只输出 JSON 对象，字段：{"name":"2-5字中文名","latin":"虚构拉丁学名","rarity":"${target}","flowerLanguage":"不超过16字花语","description":"不超过60字外形描写","palette":["#RRGGBB叶片色","#RRGGBB花色"],"shape":"fern|lotus|star|bell|tree|orchid","careStyle":"湿润|向阳|耐旱|阴凉|沃土","care":{"water":10-95,"light":10-95,"nutrient":10-95},"whisper":"不超过24字的低语"}`;
        const raw = await chatText([
          { role: 'system', content: '你是严谨的植物杂交设定生成器，只输出合法 JSON。' },
          { role: 'user', content: prompt }
        ], save.chatModel, 0.9);
        const parsed = parseJsonLoose(raw);
        if (parsed) spec = normalizeSpec(parsed, `${a.name}×${b.name}`, target);
        try {
          image = await generateImage(`A single rare hybrid magical plant, ${spec.name}, ${spec.description}, ${spec.palette[0]} foliage and ${spec.palette[1]} blossoms, elegant watercolor botanical illustration, centered on soft cream background, no text, no frame, no pot`, save.imageModel);
        } catch { /* 立绘降级 */ }
      }
    } catch (e: unknown) {
      notify((e instanceof AiError ? e.message : 'AI 不可用') + '，已用本地杂交规则生成');
    }
    const child = makePlant(spec, {
      image,
      seedText: `${a.name} × ${b.name}`,
      parents: [a.name, b.name],
      generation: Math.max(a.generation, b.generation) + 1
    });
    persist(s => {
      s.plants[slot] = child;
      s.codex.unshift(makeCodex(child));
      s.dew -= 40;
      s.stats.hybrids++;
      addXp(s, 45);
      bumpTask(s, 'bloom');
    });
    setHybridPick([]);
    setHybridMode(false);
    setSelected(slot);
    notify(`杂交成功！诞生了「${child.name}」（第 ${child.generation} 代 · ${RARITY[child.rarity].label}）`);
    setBusy('');
  }

  function toggleHybridPick(i: number) {
    setHybridPick(prev => prev.includes(i) ? prev.filter(x => x !== i) : prev.length < 2 ? [...prev, i] : [prev[1], i]);
  }

  function claimTask(id: string) {
    persist(s => {
      const t = s.tasks.find(x => x.id === id);
      if (!t || t.claimed || t.progress < t.target) return;
      t.claimed = true;
      s.dew += t.reward;
      addXp(s, 15);
      notify(`完成委托「${t.label}」，获得 ${t.reward} 星露`);
    });
  }

  function refreshModels() {
    if (!hasAuth()) { notify('请先连接 YOYO 小灶再刷新模型'); return; }
    setBusy('models');
    fetchModels().then(list => {
      const chat = list.filter(m => m.kind === 'chat' || /^gpt-\d/.test(m.id) && m.kind !== 'image').map(m => m.id);
      const image = list.filter(m => m.kind === 'image').map(m => m.id);
      setLiveModels({ chat, image });
      notify(`已从 YOYO 小灶同步 ${list.length} 个模型`);
    }).catch((e: unknown) => notify(errMsg(e, '模型同步失败'))).finally(() => setBusy(''));
  }

  function doStartAuth() { startAuth(); }
  function doClearAuth() {
    clearAuth();
    setAuthorized(false);
    setLiveModels(null);
    notify('已断开 YOYO 小灶授权');
  }
  function doResetSave() {
    if (!window.confirm('确定清空花房、图鉴与星露吗？此操作不可撤销。')) return;
    const fresh = defaultSave();
    setSave(fresh);
    writeSave(fresh);
    setSelected(-1);
    notify('花房已重置');
  }

  const chatOptions = liveModels?.chat?.length ? liveModels.chat : PLANT_CONFIG.chatModels.map(m => m.id);
  const imageOptions = liveModels?.image?.length ? liveModels.image : PLANT_CONFIG.imageModels.map(m => m.id);
  const codexList = codexFilter === 'all' ? save.codex : save.codex.filter(c => c.rarity === codexFilter);

  return (
    <div className="pg-root">
      <header className="pg-header">
        <div className="pg-header-inner">
          <div className="pg-brand">
            <span className="pg-logo"><Icon.Sprout size={22} /></span>
            <div>
              <div className="pg-brand-name">{PLANT_CONFIG.gameTitle}<span className="pg-brand-tag">灵植图鉴</span></div>
              <a className="pg-brand-sub" href={PLANT_CONFIG.brandUrl} target="_blank" rel="noopener noreferrer">
                Powered by {PLANT_CONFIG.brand} <Icon.External size={12} />
              </a>
            </div>
          </div>
          <div className="pg-header-right">
            <span className="pg-dew" title="星露"><Icon.Drop size={16} /> {save.dew}</span>
            <span className="pg-level">Lv.{save.level}</span>
            <button className={`pg-auth-btn ${authorized ? 'is-on' : ''}`} onClick={authorized ? () => setTab('settings') : doStartAuth}>
              <Icon.Key size={15} /> {authorized ? '已连接 YOYO 小灶' : '连接 YOYO 小灶'}
            </button>
          </div>
        </div>
        <nav className="pg-nav">
          <button className={tab === 'garden' ? 'active' : ''} onClick={() => setTab('garden')}><Icon.Sprout size={17} /> 花房</button>
          <button className={tab === 'codex' ? 'active' : ''} onClick={() => setTab('codex')}><Icon.Book size={17} /> 图鉴 <em>{save.codex.length}</em></button>
          <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}><Icon.Settings size={17} /> 设置</button>
        </nav>
      </header>

      {tab === 'garden' && (
        <main className="pg-main">
          <section className="pg-side">
            <div className="pg-card pg-sow-card">
              <h2><Icon.Sparkles size={18} /> 播下新灵感</h2>
              <p className="pg-hint">写下一句想象，让 AI 为你孕育一株独一无二的灵植；未连接时也能离线培育。</p>
              <textarea value={seedText} onChange={e => setSeedText(e.target.value)} maxLength={80}
                placeholder="例如：会在雨夜发光的蓝色蕨类" rows={3} />
              <div className="pg-rarity-row">
                {(['', ...Object.keys(RARITY)] as RarityChoice[]).map(k => (
                  <button key={k || 'any'} className={`pg-chip ${rarityChoice === k ? 'active' : ''}`}
                    onClick={() => setRarityChoice(k)}>
                    {k ? RARITY[k].label : '随缘'}
                  </button>
                ))}
              </div>
              <button className="pg-primary" disabled={!!busy} onClick={handlePlant}>
                <Icon.Sprout size={17} /> {busy === 'plant' ? '正在孕育…' : '播种灵感'}
              </button>
              <button className="pg-ghost" onClick={() => setSeedText(INSPIRATIONS[Math.floor(Math.random() * INSPIRATIONS.length)])}>
                <Icon.Refresh size={15} /> 换个随机灵感
              </button>
            </div>

            <div className="pg-card pg-tasks-card">
              <h2><Icon.Check size={18} /> 今日委托</h2>
              {save.tasks.map(t => (
                <div key={t.id} className="pg-task">
                  <div className="pg-task-line">
                    <span>{t.label}</span>
                    <span className="pg-task-num">{t.progress}/{t.target}</span>
                  </div>
                  <div className="pg-bar"><i style={{ width: `${Math.min(100, t.progress / t.target * 100)}%` }} /></div>
                  <button className={`pg-task-btn ${t.claimed ? 'done' : ''}`} disabled={t.claimed || t.progress < t.target}
                    onClick={() => claimTask(t.id)}>
                    {t.claimed ? '已领取' : `领取 ${t.reward} 星露`}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="pg-garden-wrap">
            <div className="pg-garden-title">
              <div>
                <h1>我的温室</h1>
                <p>已开启 {slots} / 9 块花圃 · 照料越贴心，生长越迅速</p>
              </div>
              <button className={`pg-outline ${hybridMode ? 'active' : ''}`} onClick={() => { setHybridMode(!hybridMode); setHybridPick([]); }}>
                <Icon.Flower size={16} /> {hybridMode ? '退出授粉' : '杂交授粉'}
              </button>
            </div>
            {hybridMode && (
              <div className="pg-hybrid-bar">
                <Icon.Sparkles size={17} />
                <span>选择两株<b>盛放</b>的灵植进行杂交（消耗 40 星露）：已选 {hybridPick.length}/2</span>
                <button className="pg-primary sm" disabled={hybridPick.length !== 2 || !!busy} onClick={handleHybrid}>
                  {busy === 'hybrid' ? '融合中…' : '开始授粉'}
                </button>
              </div>
            )}
            <div className="pg-garden">
              {save.plants.map((p, i) => {
                const locked = i >= slots;
                const isSel = selected === i;
                const isPick = hybridPick.includes(i);
                if (locked) return <div key={i} className="pg-plot locked"><Icon.Lock size={22} /><span>等级 {i === 6 ? 3 : 5} 解锁</span></div>;
                if (!p) return <button key={i} className={`pg-plot empty ${isSel ? 'sel' : ''}`} onClick={() => setSelected(i)}>
                  <Icon.Sprout size={26} /><span>空花圃 · 点此选中</span>
                </button>;
                const StageIcon = STAGE_ICON[p.stage] || Icon.Sprout;
                const st = STAGES.find(x => x.key === p.stage)!;
                return (
                  <button key={i} className={`pg-plot has ${isSel ? 'sel' : ''} ${isPick ? 'pick' : ''} ${hybridMode && p.stage !== 'bloom' ? 'dim' : ''}`}
                    onClick={() => hybridMode ? (p.stage === 'bloom' && toggleHybridPick(i)) : setSelected(i)}>
                    <span className="pg-rarity-badge" style={{ color: RARITY[p.rarity].color, background: RARITY[p.rarity].bg }}>{RARITY[p.rarity].label}</span>
                    <PlantArt p={p} />
                    <div className="pg-plot-name">{p.name}</div>
                    <div className="pg-plot-stage"><StageIcon size={13} /> {st.label}{p.health <= 0 ? ' · 萎蔫' : ''}</div>
                    {p.stage !== 'bloom' && <div className="pg-bar mini"><i style={{ width: `${Math.min(100, p.progress / st.need * 100)}%` }} /></div>}
                    {isPick && <span className="pg-pick-mark"><Icon.Check size={15} /></span>}
                  </button>
                );
              })}
            </div>
          </section>

          <aside className="pg-detail">
            {active ? (
              <div className="pg-card pg-plant-detail">
                <div className="pg-detail-rarity" style={{ color: RARITY[active.rarity].color, background: RARITY[active.rarity].bg }}>
                  {RARITY[active.rarity].label} · 第 {active.generation} 代
                </div>
                <div className="pg-detail-art"><PlantArt p={active} /></div>
                <h2>{active.name}</h2>
                <div className="pg-latin">{active.latin}</div>
                <blockquote className="pg-flowerlang">「{active.flowerLanguage}」</blockquote>
                <p className="pg-desc">{active.description}</p>
                <div className="pg-stats">
                  {([['water', '水分', Icon.Water], ['light', '光照', Icon.Sun], ['nutrient', '养分', Icon.Leaf], ['mood', '心情', Icon.Heart], ['health', '生机', Icon.Sprout]] as const).map(([key, label, I]) => (
                    <div key={key} className="pg-stat">
                      <span><I size={14} /> {label}</span>
                      <div className="pg-bar"><i style={{ width: `${Math.round(active[key as keyof Plant] as number)}%` }} className={key === 'health' && active.health < 25 ? 'danger' : ''} /></div>
                      <em>{Math.round(active[key as keyof Plant] as number)}</em>
                    </div>
                  ))}
                </div>
                <div className="pg-pref">生长偏好：水 {active.care.water} · 光 {active.care.light} · 肥 {active.care.nutrient}</div>
                <blockquote className="pg-whisper">{active.whisper}</blockquote>
                {active.health <= 0 ? (
                  <button className="pg-primary" onClick={handleRevive}><Icon.Refresh size={16} /> 复苏灵植</button>
                ) : (
                  <>
                    <div className="pg-actions">
                      <button onClick={() => care('water')}><Icon.Water size={16} /> 浇水</button>
                      <button onClick={() => care('light')}><Icon.Sun size={16} /> 日照</button>
                      <button onClick={() => care('nutrient')}><Icon.Leaf size={16} /> 施肥 <small>8</small></button>
                      <button onClick={() => care('talk')}><Icon.Heart size={16} /> 轻语</button>
                    </div>
                    {active.stage === 'bloom' && !active.harvested && (
                      <button className="pg-primary" onClick={handleHarvest}><Icon.Drop size={16} /> 收获 {RARITY[active.rarity].reward} 星露</button>
                    )}
                    {active.stage === 'bloom' && active.harvested && (
                      <div className="pg-done">已收获 · 仍可参与杂交授粉</div>
                    )}
                    {active.parents && <div className="pg-parents">谱系：{active.parents[0]} × {active.parents[1]}</div>}
                    <button className="pg-ghost danger" onClick={handleRemove}>移出花圃</button>
                  </>
                )}
              </div>
            ) : (
              <div className="pg-card pg-empty-detail">
                <Icon.Sprout size={38} />
                <h3>选中一株灵植</h3>
                <p>点击花圃中的植物，查看它的状态、照料它，或等它盛放后收获与杂交。</p>
                {!authorized && (
                  <div className="pg-auth-promo">
                    <b>连接 {PLANT_CONFIG.brand} 解锁完整 AI 玩法</b>
                    <span>用你的小灶账号授权，AI 生成专属灵植设定与立绘，费用由你的额度按次结算。</span>
                    <a href={PLANT_CONFIG.brandUrl} target="_blank" rel="noopener noreferrer">了解 {PLANT_CONFIG.brand} <Icon.External size={13} /></a>
                    <button className="pg-primary" onClick={doStartAuth}><Icon.Key size={16} /> 立即授权</button>
                  </div>
                )}
              </div>
            )}
          </aside>
        </main>
      )}

      {tab === 'codex' && (
        <main className="pg-page">
          <div className="pg-page-head">
            <div><h1>灵植图鉴 <span>{save.codex.length} 种已发现</span></h1><p>每一次播种与杂交，都会被记录在这里</p></div>
            <div className="pg-rarity-row">
              <button className={`pg-chip ${codexFilter === 'all' ? 'active' : ''}`} onClick={() => setCodexFilter('all')}>全部</button>
              {(Object.keys(RARITY) as Rarity[]).map(k => (
                <button key={k} className={`pg-chip ${codexFilter === k ? 'active' : ''}`} onClick={() => setCodexFilter(k)}>{RARITY[k].label}</button>
              ))}
            </div>
          </div>
          {codexList.length === 0 ? <div className="pg-empty-box"><Icon.Book size={34} /><p>还没有记录，去花房播下第一株灵植吧</p></div> : (
            <div className="pg-codex-grid">
              {codexList.map((c: CodexEntry) => (
                <div key={c.id} className="pg-codex-card">
                  <span className="pg-rarity-badge" style={{ color: RARITY[c.rarity].color, background: RARITY[c.rarity].bg }}>{RARITY[c.rarity].label}</span>
                  <PlantArt p={c} />
                  <h3>{c.name}</h3>
                  <div className="pg-latin">{c.latin}</div>
                  <p>{c.description}</p>
                  <div className="pg-codex-foot">「{c.flowerLanguage}」{c.parents && <em> · {c.parents[0]}×{c.parents[1]}</em>}</div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {tab === 'settings' && (
        <main className="pg-page">
          <div className="pg-page-head"><div><h1>设置与授权</h1><p>模型选择、账号授权与本地存档</p></div></div>
          <div className="pg-settings-grid">
            <div className="pg-card">
              <h2><Icon.Key size={18} /> {PLANT_CONFIG.brand} 账号授权</h2>
              <p className="pg-hint">采用 OAuth 授权码 + PKCE 流程，授权后你获得一把专用调用密钥，仅保存在当前浏览器会话中，本站不保存、不转卖你的密钥，AI 消耗由你的小灶额度按次结算。</p>
              <div className="pg-auth-status">
                <span className={authorized ? 'ok' : ''}>{authorized ? '已连接授权密钥' : '尚未连接'}</span>
                <a href={PLANT_CONFIG.brandUrl} target="_blank" rel="noopener noreferrer">前往 {PLANT_CONFIG.brand} <Icon.External size={13} /></a>
              </div>
              {authorized ? (
                <button className="pg-outline" onClick={doClearAuth}><Icon.Close size={16} /> 断开授权</button>
              ) : (
                <button className="pg-primary" onClick={doStartAuth}><Icon.Key size={16} /> 用 {PLANT_CONFIG.brand} 账号授权</button>
              )}
            </div>
            <div className="pg-card">
              <h2><Icon.Sparkles size={18} /> 模型选择</h2>
              <p className="pg-hint">全站使用 {PLANT_CONFIG.brand} 的 GPT 系列模型，授权后可从 /v1/models 实时同步。</p>
              <label className="pg-field"><span>对话与设定模型</span>
                <select value={PLANT_CONFIG.chatModels.some(m => m.id === save.chatModel) || chatOptions.includes(save.chatModel) ? save.chatModel : PLANT_CONFIG.defaultChatModel}
                  onChange={e => persist(s => { s.chatModel = e.target.value; })}>
                  {chatOptions.map(id => <option key={id} value={id}>{id}</option>)}
                </select>
              </label>
              <label className="pg-field"><span>灵植立绘模型</span>
                <select value={imageOptions.includes(save.imageModel) ? save.imageModel : PLANT_CONFIG.defaultImageModel}
                  onChange={e => persist(s => { s.imageModel = e.target.value; })}>
                  {imageOptions.map(id => <option key={id} value={id}>{id}</option>)}
                </select>
              </label>
              <button className="pg-outline" disabled={!!busy} onClick={refreshModels}><Icon.Refresh size={15} /> {busy === 'models' ? '同步中…' : '同步在线模型列表'}</button>
            </div>
            <div className="pg-card">
              <h2><Icon.Bookmark size={18} /> 本地存档与统计</h2>
              <div className="pg-stat-grid">
                <div><b>{save.stats.planted}</b><span>播种次数</span></div>
                <div><b>{save.stats.watered}</b><span>照料次数</span></div>
                <div><b>{save.stats.harvested}</b><span>收获次数</span></div>
                <div><b>{save.stats.hybrids}</b><span>杂交次数</span></div>
              </div>
              <p className="pg-hint">花园与图鉴保存在本机浏览器；授权密钥仅存 sessionStorage，关闭标签页即失效，需重新授权。</p>
              <button className="pg-ghost danger" onClick={doResetSave}>清空本地存档</button>
            </div>
          </div>
        </main>
      )}

      <footer className="pg-footer">
        <span>{PLANT_CONFIG.gameTitle} · 由 <a href={PLANT_CONFIG.brandUrl} target="_blank" rel="noopener noreferrer">{PLANT_CONFIG.brand}</a> 提供 AI 能力</span>
        <span>全 GPT 模型 · 用户自授权 · 中文版</span>
      </footer>
      {toast && <Toast text={toast} onClose={() => setToast('')} />}
    </div>
  );
}
