// 小灶花房 · 玩法核心（纯逻辑，无 UI 依赖）
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type Stage = 'seed' | 'sprout' | 'seedling' | 'bud' | 'bloom';

export const RARITY: Record<Rarity, { label: string; color: string; bg: string; reward: number; weight: number }> = {
  common:    { label: '凡品', color: '#5c6b58', bg: '#e8eee3', reward: 18, weight: 46 },
  uncommon:  { label: '清品', color: '#2f7d5b', bg: '#dcf1e5', reward: 30, weight: 28 },
  rare:      { label: '灵品', color: '#2c6fb0', bg: '#dceaf7', reward: 50, weight: 16 },
  epic:      { label: '秘品', color: '#8254b8', bg: '#ece1f8', reward: 85, weight: 8 },
  legendary: { label: '传说', color: '#c07916', bg: '#fae9cf', reward: 150, weight: 2 }
};

export const STAGES: { key: Stage; label: string; need: number }[] = [
  { key: 'seed',     label: '播种', need: 90 },
  { key: 'sprout',   label: '萌芽', need: 130 },
  { key: 'seedling', label: '幼苗', need: 180 },
  { key: 'bud',      label: '含苞', need: 240 },
  { key: 'bloom',    label: '盛放', need: 0 }
];

export interface PlantSpec {
  name: string;
  latin: string;
  rarity: Rarity;
  flowerLanguage: string;
  description: string;
  palette: [string, string];
  shape: 'fern' | 'lotus' | 'star' | 'bell' | 'tree' | 'orchid';
  care: { water: number; light: number; nutrient: number };
  whisper: string;
}

export interface Plant extends PlantSpec {
  id: string;
  stage: Stage;
  progress: number;       // 当前阶段累计生长点
  water: number;          // 0-100
  light: number;          // 0-100
  nutrient: number;       // 0-100
  mood: number;           // 0-100
  health: number;         // 0-100，低于 15 会枯萎
  image?: string;         // 压缩后的 data URL，缺省用程序化 SVG
  bornAt: number;
  lastTickAt: number;
  seedText: string;
  parents?: [string, string];
  generation: number;
  harvested: boolean;
}

export interface CodexEntry extends PlantSpec {
  id: string;
  image?: string;
  discoveredAt: number;
  seedText: string;
  parents?: [string, string];
  generation: number;
}

export interface DailyTask {
  id: string;
  label: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface SaveData {
  version: number;
  dew: number;            // 星露（货币）
  xp: number;
  level: number;
  plants: (Plant | null)[];
  codex: CodexEntry[];
  stats: { planted: number; watered: number; bloomed: number; harvested: number; hybrids: number };
  dailyDate: string;
  tasks: DailyTask[];
  chatModel: string;
  imageModel: string;
  lastSavedAt: number;
}

export const SAVE_KEY = 'yoyo_plant_save_v1';
const SLOT_UNLOCK = [6, 8, 9]; // 等级 1/2/3+ 解锁花圃格数

export function unlockedSlots(level: number): number {
  return level >= 5 ? SLOT_UNLOCK[2] : level >= 3 ? SLOT_UNLOCK[1] : SLOT_UNLOCK[0];
}

export function levelFromXp(xp: number): number {
  return Math.min(9, 1 + Math.floor(Math.sqrt(xp / 60)));
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function makeTasks(): DailyTask[] {
  return [
    { id: 'plant', label: '播下 1 粒新种子', target: 1, progress: 0, reward: 25, claimed: false },
    { id: 'care', label: '照料灵植 3 次', target: 3, progress: 0, reward: 30, claimed: false },
    { id: 'bloom', label: '收获或杂交 1 次', target: 1, progress: 0, reward: 40, claimed: false }
  ];
}

export function defaultSave(): SaveData {
  return {
    version: 1,
    dew: 120,
    xp: 0,
    level: 1,
    plants: Array(9).fill(null),
    codex: [],
    stats: { planted: 0, watered: 0, bloomed: 0, harvested: 0, hybrids: 0 },
    dailyDate: todayKey(),
    tasks: makeTasks(),
    chatModel: 'gpt-6-luna',
    imageModel: 'gpt-image-2',
    lastSavedAt: Date.now()
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const d = JSON.parse(raw);
    if (!d || d.version !== 1 || !Array.isArray(d.plants)) return defaultSave();
    const base = defaultSave();
    const s: SaveData = { ...base, ...d, stats: { ...base.stats, ...(d.stats || {}) } };
    s.plants = Array.from({ length: 9 }, (_, i) => d.plants[i] || null);
    s.codex = Array.isArray(d.codex) ? d.codex : [];
    s.level = levelFromXp(s.xp || 0);
    if (s.dailyDate !== todayKey()) {
      s.dailyDate = todayKey();
      s.tasks = makeTasks();
    }
    return s;
  } catch {
    return defaultSave();
  }
}

export function writeSave(s: SaveData): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch {
    // 配额不足时裁剪图鉴中最老的图片再试
    try {
      const trimmed = { ...s, codex: s.codex.map((c, i) => i < 25 ? c : { ...c, image: undefined }) };
      localStorage.setItem(SAVE_KEY, JSON.stringify(trimmed));
      return true;
    } catch {
      return false;
    }
  }
}

export function addXp(s: SaveData, amount: number) {
  s.xp += amount;
  s.level = levelFromXp(s.xp);
}

export function bumpTask(s: SaveData, id: string, n = 1) {
  const t = s.tasks.find(x => x.id === id);
  if (t && !t.claimed) t.progress = Math.min(t.target, t.progress + n);
}

export function uid(): string {
  return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

export function pickRarity(bias?: Rarity): Rarity {
  if (bias && Math.random() < 0.72) return bias;
  const r = Math.random() * 100;
  let acc = 0;
  for (const k of Object.keys(RARITY) as Rarity[]) {
    acc += RARITY[k].weight;
    if (r <= acc) return k;
  }
  return 'common';
}

const CARE_HINTS: Record<string, { water: number; light: number; nutrient: number }> = {
  湿润: { water: 72, light: 38, nutrient: 55 },
  向阳: { water: 42, light: 82, nutrient: 48 },
  耐旱: { water: 28, light: 70, nutrient: 35 },
  阴凉: { water: 62, light: 24, nutrient: 52 },
  沃土: { water: 58, light: 55, nutrient: 82 }
};

// 保障 AI 返回结构合法并补齐缺省字段
export function normalizeSpec(raw: unknown, seedText: string, forced?: Rarity): PlantSpec {
  const o: Record<string, unknown> = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const rarity: Rarity = o.rarity && RARITY[o.rarity as Rarity] ? o.rarity as Rarity : (forced || pickRarity());
  const pal = Array.isArray(o.palette) ? o.palette : [];
  const hex = (v: unknown, fallback: string) => /^#[0-9a-fA-F]{6}$/.test(String(v)) ? String(v) : fallback;
  const shapes: PlantSpec['shape'][] = ['fern', 'lotus', 'star', 'bell', 'tree', 'orchid'];
  const careHint = CARE_HINTS[String(o.careStyle || '')] || CARE_HINTS['湿润'];
  const care = o.care && typeof o.care === 'object' ? o.care as Record<string, unknown> : {};
  return {
    name: String(o.name || '未名灵植').slice(0, 18),
    latin: String(o.latin || 'Herba ignota').slice(0, 40),
    rarity,
    flowerLanguage: String(o.flowerLanguage || '静默生长，温柔相伴').slice(0, 40),
    description: String(o.description || '一株从灵感里生出的独特植物。').slice(0, 120),
    palette: [hex(pal[0], '#4f9a6e'), hex(pal[1], '#f2c14e')],
    shape: shapes.includes(o.shape as PlantSpec['shape']) ? o.shape as PlantSpec['shape'] : shapes[Math.floor(Math.random() * shapes.length)],
    care: {
      water: clampNum(care.water, careHint.water),
      light: clampNum(care.light, careHint.light),
      nutrient: clampNum(care.nutrient, careHint.nutrient)
    },
    whisper: String(o.whisper || '……今天的风很轻。').slice(0, 48)
  };
}

function clampNum(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(10, Math.min(95, Math.round(n))) : fallback;
}

export function makePlant(spec: PlantSpec, opts?: { image?: string; seedText?: string; parents?: [string, string]; generation?: number }): Plant {
  const now = Date.now();
  return {
    ...spec,
    id: uid(),
    stage: 'seed',
    progress: 0,
    water: 64,
    light: 62,
    nutrient: 62,
    mood: 72,
    health: 100,
    image: opts?.image,
    seedText: opts?.seedText || '',
    parents: opts?.parents,
    generation: opts?.generation || 1,
    harvested: false,
    bornAt: now,
    lastTickAt: now
  };
}

export function makeCodex(p: Plant): CodexEntry {
  return {
    id: p.id,
    name: p.name,
    latin: p.latin,
    rarity: p.rarity,
    flowerLanguage: p.flowerLanguage,
    description: p.description,
    palette: p.palette,
    shape: p.shape,
    care: p.care,
    whisper: p.whisper,
    image: p.image,
    discoveredAt: Date.now(),
    seedText: p.seedText,
    parents: p.parents,
    generation: p.generation
  };
}

// 依真实时间结算生长与消耗（离线期间也生效，单次最多结算 12 小时）
export function tickPlant(p: Plant, now = Date.now()): { changed: boolean; justBloomed: boolean; died: boolean } {
  const dtMin = Math.min(720, Math.max(0, (now - (p.lastTickAt || now)) / 60000));
  if (dtMin < 0.05) return { changed: false, justBloomed: false, died: false };
  p.lastTickAt = now;
  const { water, light, nutrient } = p.care;
  // 偏好越贴合、状态越饱满，成长越快；偏离偏好会缓慢消耗
  const drain = (cur: number, want: number) => 0.16 + Math.abs(cur - want) / 280;
  p.water = Math.max(0, p.water - drain(p.water, water) * dtMin);
  p.light = Math.max(0, p.light - (0.10 + Math.abs(p.light - light) / 340) * dtMin);
  p.nutrient = Math.max(0, p.nutrient - 0.08 * dtMin);
  p.mood = Math.max(0, p.mood - 0.06 * dtMin);

  const avg = (p.water + p.light + p.nutrient) / 3;
  const fit = (1 - Math.abs(p.water - water) / 100) + (1 - Math.abs(p.light - light) / 100) + (1 - Math.abs(p.nutrient - nutrient) / 100);
  const healthDelta = avg < 15 ? -0.5 : avg > 40 ? 0.08 : -0.05;
  p.health = Math.max(0, Math.min(100, p.health + healthDelta * dtMin * (fit > 1.2 ? 1.4 : 0.8)));
  if (p.health <= 0) return { changed: true, justBloomed: false, died: true };

  let justBloomed = false;
  if (p.stage !== 'bloom' && p.health > 12) {
    const stage = STAGES.find(s => s.key === p.stage)!;
    const quality = Math.max(0.15, (fit / 3) * (p.health / 100) * (p.mood / 70));
    p.progress += dtMin * 2.1 * quality;
    if (p.progress >= stage.need) {
      p.progress = 0;
      const idx = STAGES.findIndex(s => s.key === p.stage);
      const next = STAGES[idx + 1];
      p.stage = next.key;
      if (next.key === 'bloom') justBloomed = true;
    }
  }
  return { changed: true, justBloomed, died: false };
}

export function revivePlant(p: Plant) {
  p.health = 60;
  p.water = 55;
  p.light = 55;
  p.nutrient = 55;
  p.mood = 70;
  p.lastTickAt = Date.now();
  if (p.stage === 'bloom') p.stage = 'bud';
  p.progress = 0;
}

// 程序化 SVG 灵植插画（离线体验与 AI 生图缺省兜底，零外部资源）
export function plantSvg(p: Pick<PlantSpec, 'palette' | 'shape' | 'rarity' | 'name'>, size = 220): string {
  const [leaf, bloom] = p.palette;
  const glow = RARITY[p.rarity].color;
  const id = 'g' + Math.random().toString(36).slice(2, 7);
  let head = '';
  switch (p.shape) {
    case 'lotus':
      head = `<path d="M110 128 C72 112 76 76 110 56 C144 76 148 112 110 128Z" fill="${bloom}"/>
        <path d="M110 128 C60 128 52 96 82 78 C96 96 104 114 110 128Z" fill="${bloom}" opacity=".82"/>
        <path d="M110 128 C160 128 168 96 138 78 C124 96 116 114 110 128Z" fill="${bloom}" opacity=".82"/>
        <circle cx="110" cy="100" r="10" fill="#fff8dd"/>`;
      break;
    case 'star':
      head = Array.from({ length: 6 }, (_, i) => {
        const a = i * 60 * Math.PI / 180;
        const x = 110 + Math.cos(a) * 42, y = 90 + Math.sin(a) * 42;
        return `<path d="M110 90 Q${110 + Math.cos(a + .35) * 20} ${90 + Math.sin(a + .35) * 20} ${x.toFixed(1)} ${y.toFixed(1)} Q${110 + Math.cos(a - .35) * 20} ${90 + Math.sin(a - .35) * 20} 110 90Z" fill="${bloom}"/>`;
      }).join('') + '<circle cx="110" cy="90" r="12" fill="#fff6d4"/>';
      break;
    case 'bell':
      head = `<path d="M76 62 Q110 40 144 62 L152 112 Q110 132 68 112Z" fill="${bloom}"/>
        <path d="M84 112 Q90 132 96 112 M106 118 Q110 138 114 118 M128 112 Q134 132 138 112" stroke="${bloom}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      break;
    case 'tree':
      head = `<circle cx="110" cy="74" r="46" fill="${leaf}"/><circle cx="76" cy="96" r="32" fill="${leaf}" opacity=".9"/><circle cx="144" cy="96" r="32" fill="${leaf}" opacity=".9"/>
        ${[0,1,2,3,4].map(i => `<circle cx="${82 + i * 14}" cy="${64 + (i % 2) * 22}" r="6" fill="${bloom}"/>`).join('')}`;
      break;
    case 'orchid':
      head = `<path d="M110 118 C70 100 66 62 92 50 C106 66 110 92 110 118Z" fill="${bloom}"/>
        <path d="M110 118 C150 100 154 62 128 50 C114 66 110 92 110 118Z" fill="${bloom}"/>
        <path d="M110 116 C88 82 98 44 110 36 C122 44 132 82 110 116Z" fill="${bloom}" opacity=".88"/>
        <circle cx="110" cy="96" r="9" fill="#fff5cf"/>`;
      break;
    default: // fern
      head = Array.from({ length: 5 }, (_, i) => {
        const y = 52 + i * 18, w = 26 + i * 5;
        return `<path d="M110 ${y + 12} Q${110 - w} ${y} ${110 - w * 1.2} ${y - 14} Q${110 - w * .4} ${y - 2} 110 ${y + 12}Z" fill="${leaf}"/>
          <path d="M110 ${y + 12} Q${110 + w} ${y} ${110 + w * 1.2} ${y - 14} Q${110 + w * .4} ${y - 2} 110 ${y + 12}Z" fill="${leaf}"/>`;
      }).join('') + `<circle cx="110" cy="44" r="9" fill="${bloom}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="${size}" height="${size}">
    <defs><radialGradient id="${id}"><stop offset="0" stop-color="${glow}" stop-opacity=".22"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
    <rect width="220" height="220" rx="18" fill="#fbf8ef"/>
    <circle cx="110" cy="102" r="92" fill="url(#${id})"/>
    <path d="M110 198 L110 128" stroke="${leaf}" stroke-width="7" stroke-linecap="round"/>
    <path d="M110 168 Q82 156 72 140 Q96 146 110 162Z" fill="${leaf}" opacity=".85"/>
    <path d="M110 158 Q138 146 148 130 Q124 136 110 152Z" fill="${leaf}" opacity=".85"/>
    ${head}
    <ellipse cx="110" cy="202" rx="46" ry="7" fill="#e6e0cd"/>
  </svg>`;
}

export function svgToDataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// 本地离线灵感设定（未授权或 AI 不可用时使用）
const LOCAL_PREFIX = ['晨露', '星屑', '月影', '青岚', '琥珀', '苔语', '霜铃', '萤火', '潮汐', '云栖', '绯霞', '雾凇'];
const LOCAL_NOUN = ['蕨', '莲', '星兰', '风铃草', '小乔木', '月见', '铃兰', '鸢尾', '夜昙', '绒苔'];
const LOCAL_TRAILS = ['在夜色里会浮起淡淡微光', '叶片上凝着不化的晨露', '花开时会有细碎的风铃声', '只对温柔的人舒展花瓣', '随月光轻轻改变花色', '呼吸间散出湿润的草木香'];

export function localSpec(seedText: string, rarity?: Rarity): PlantSpec {
  const r = rarity || pickRarity();
  const h = Array.from(seedText || '小灶').reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
  const p = LOCAL_PREFIX[Math.abs(h) % LOCAL_PREFIX.length];
  const n = LOCAL_NOUN[Math.abs(h >> 3) % LOCAL_NOUN.length];
  const palettes: [string, string][] = [
    ['#4f9a6e', '#f2c14e'], ['#3e7fa8', '#b8e3f5'], ['#8b5ea6', '#f6b8d9'],
    ['#c06c4b', '#f7d58b'], ['#4d8a8a', '#c9f0dc'], ['#a85467', '#ffd9c2']
  ];
  const shapes: PlantSpec['shape'][] = ['fern', 'lotus', 'star', 'bell', 'tree', 'orchid'];
  return {
    name: seedText.trim() ? `${p}·${n}` : `${p}${n}`,
    latin: `Herba ${p.replace(/\s/g, '')}ensis`,
    rarity: r,
    flowerLanguage: LOCAL_TRAILS[Math.abs(h >> 5) % LOCAL_TRAILS.length],
    description: `从「${seedText.trim() || '一缕随机的灵感'}」中诞生的灵植，${LOCAL_TRAILS[Math.abs(h >> 7) % LOCAL_TRAILS.length]}。`,
    palette: palettes[Math.abs(h >> 2) % palettes.length],
    shape: shapes[Math.abs(h >> 4) % shapes.length],
    care: { water: 45 + (Math.abs(h) % 35), light: 40 + (Math.abs(h >> 6) % 45), nutrient: 45 + (Math.abs(h >> 8) % 35) },
    whisper: LOCAL_TRAILS[Math.abs(h >> 9) % LOCAL_TRAILS.length] + '。'
  };
}

export const INSPIRATIONS = [
  '会在雨夜发光的蓝色蕨类',
  '花瓣像折纸的月光莲花',
  '结出琥珀色小铃铛的树',
  '叶脉里流动着星屑的兰草',
  '冬天也会开花的暖绒蒲公英',
  '带着淡淡茶香的银边风铃草',
  '一碰就泛起涟漪的镜面睡莲',
  '被晚风托起的橘色绒球花'
];
