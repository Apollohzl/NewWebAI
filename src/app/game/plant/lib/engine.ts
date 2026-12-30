// 复述塔台核心引擎：空域、指令、复述听错、间隔与降落判定
// 规则与数值严格对齐经典塔台复述玩法（4 分钟班次、3 次警告、3 英里 / 950 英尺间隔）
import { READBACK_CONFIG } from '../config';
import { formatReadback } from './radio';

export const WORLD = { w: 44, h: 30 } as const;
export const RUNWAY = { name: '26 左', x: 20, y: 15, heading: 260 } as const;
export const CALLSIGNS = READBACK_CONFIG.callsigns;
export const SHIFT_SECONDS = 240;
export const MAX_STRIKES = 3;
export const SEP_MILES = 3;
export const SEP_FEET = 950;
export const TURN_RATE = 14;      // 度/秒
export const CLIMB_RATE = 260;    // 英尺/秒
export const SPEED_RATE = 12;     // 节/秒
export const DIST_SCALE = 4;      // 空域比例系数
export const SLIP_SECONDS = 14;   // 错误复述的纠正窗口

export interface Command {
  callsign: string;
  turn?: 'left' | 'right';
  heading?: number;
  altitude?: number;
  speed?: number;
  land?: string;
  go_around?: boolean;
}

export interface Plane {
  callsign: string;
  x: number;
  y: number;
  heading: number;
  altitude: number;
  speed: number;
  trail: { x: number; y: number }[];
  want: { heading: number; altitude: number; speed: number; turn: 'left' | 'right' | null };
  landing: boolean;
}

export interface GameEvent {
  at: number;
  type: 'arrive' | 'unable' | 'landed' | 'caught' | 'strike' | 'missed' | 'over';
  text: string;
  callsign?: string;
}

export interface Shift {
  seed: number;
  time: number;
  over: boolean;
  strikes: number;
  landed: number;
  caught: number;
  missed: number;
  planes: Plane[];
  events: GameEvent[];
  conflicts: Set<string>;
  slip: { callsign: string; call: Command; until: number } | null;
  calls: number;
  nextArrival: number;
  rng: () => number;
}

const ENTRIES = [
  { x: 43, y: 5, heading: 235 },
  { x: 43, y: 25, heading: 300 },
  { x: 30, y: 0.5, heading: 170 },
  { x: 34, y: 29.5, heading: 345 },
  { x: 1, y: 9, heading: 75 }
];

const LIMITS: Record<'heading' | 'altitude' | 'speed', [number, number]> = {
  heading: [0, 360],
  altitude: [1000, 12000],
  speed: [140, 300]
};

export const normDeg = (d: number) => ((d % 360) + 360) % 360;
export const angDiff = (a: number, b: number) => ((b - a + 540) % 360) - 180;
const approach = (cur: number, target: number, maxDelta: number) =>
  Math.abs(target - cur) <= maxDelta ? target : cur + Math.sign(target - cur) * maxDelta;
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const bearing = (from: { x: number; y: number }, to: { x: number; y: number }) =>
  normDeg((Math.atan2(to.x - from.x, from.y - from.y) * 180) / Math.PI);

function mulberry32(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (n + 1831565813) >>> 0;
    let t = n;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pushEvent(s: Shift, type: GameEvent['type'], text: string, callsign?: string) {
  s.events.push({ at: s.time, type, text, callsign });
}

export function spawnPlane(s: Shift) {
  const freeCalls = CALLSIGNS.filter((c) => !s.planes.some((p) => p.callsign === c));
  const freeEntries = ENTRIES.filter((e) => s.planes.every((p) => dist(p, e) > 8));
  if (!freeCalls.length || !freeEntries.length) return;
  const callsign = freeCalls[Math.floor(s.rng() * freeCalls.length)];
  const entry = freeEntries[Math.floor(s.rng() * freeEntries.length)];
  const altitude = 5000 + 1000 * Math.floor(s.rng() * 3);
  s.planes.push({
    callsign, ...entry, altitude, speed: 220, trail: [],
    want: { heading: entry.heading, altitude, speed: 220, turn: null },
    landing: false
  });
  s.nextArrival = s.time + Math.max(26, 38 - 3 * s.landed);
  pushEvent(s, 'arrive', `${callsign} 进入空域，高度 ${altitude} 英尺`, callsign);
}

export function newShift(seed: number): Shift {
  const s: Shift = {
    seed, time: 0, over: false, strikes: 0, landed: 0, caught: 0, missed: 0,
    planes: [], events: [], conflicts: new Set(), slip: null, calls: 0,
    nextArrival: 0, rng: mulberry32(seed)
  };
  spawnPlane(s);
  return s;
}

export function landingProblem(p: Plane): string | null {
  if (dist(p, RUNWAY) > 13) return '距离跑道太远';
  if (p.x < RUNWAY.x) return '还在跑道西侧';
  if (Math.abs(angDiff(p.heading, RUNWAY.heading)) > 45) return '未对准 260 航向';
  if (Math.abs(angDiff(p.heading, bearing(p, RUNWAY))) > 40) return '没有指向跑道';
  if (p.altitude > 3000) return '高度过高，需在 3000 英尺或以下';
  return null;
}

export function issue(s: Shift, callsign: string, cmd: Command, { slip = false } = {}): { ok: boolean; reason?: string } {
  const p = s.planes.find((x) => x.callsign === callsign);
  if (!p || s.over) return { ok: false, reason: '没有这架飞机' };
  for (const [key, [lo, hi]] of Object.entries(LIMITS)) {
    const v = cmd[key as 'heading' | 'altitude' | 'speed'];
    if (v !== undefined && !(v >= lo && v <= hi)) return { ok: false, reason: `${key} 超出范围` };
  }
  s.calls++;
  const pending = s.slip;
  if (pending?.callsign === p.callsign && !slip) {
    const c = pending.call;
    const contradicts =
      (cmd.turn && c.turn && cmd.turn !== c.turn) ||
      (cmd.heading !== undefined && c.heading !== undefined && cmd.heading !== c.heading) ||
      (cmd.altitude !== undefined && c.altitude !== undefined && cmd.altitude !== c.altitude) ||
      (cmd.speed !== undefined && c.speed !== undefined && cmd.speed !== c.speed);
    if (contradicts) {
      s.caught++;
      s.slip = null;
      pushEvent(s, 'caught', `你抓出了 ${p.callsign} 的错误复述`, p.callsign);
    }
  }
  if (cmd.heading !== undefined) {
    p.want.heading = normDeg(cmd.heading);
    p.want.turn = cmd.turn ?? null;
    p.landing = false;
  }
  if (cmd.altitude !== undefined) p.want.altitude = cmd.altitude;
  if (cmd.speed !== undefined) p.want.speed = cmd.speed;
  if (cmd.go_around) {
    p.landing = false;
    p.want.altitude = Math.max(p.want.altitude, 4000);
  }
  if (cmd.land && !cmd.go_around) {
    const problem = landingProblem(p);
    if (problem) {
      pushEvent(s, 'unable', `${p.callsign} 无法执行：${problem}`, p.callsign);
      return { ok: false, reason: problem };
    }
    p.landing = true;
  }
  if (slip) s.slip = { callsign: p.callsign, call: cmd, until: s.time + SLIP_SECONDS };
  return { ok: true };
}

export function stepPlane(p: Plane, dt: number) {
  if (p.landing) {
    p.want.heading = bearing(p, RUNWAY);
    p.want.turn = null;
    p.want.altitude = Math.min(p.altitude, dist(p, RUNWAY) * 320);
    p.want.speed = 160;
  }
  let delta = angDiff(p.heading, p.want.heading);
  if (p.want.turn === 'left' && delta > 0.01) delta -= 360;
  if (p.want.turn === 'right' && delta < -0.01) delta += 360;
  const maxTurn = TURN_RATE * dt;
  p.heading = Math.abs(delta) <= maxTurn ? p.want.heading : normDeg(p.heading + Math.sign(delta) * maxTurn);
  p.altitude = approach(p.altitude, p.want.altitude, CLIMB_RATE * dt);
  p.speed = approach(p.speed, p.want.speed, SPEED_RATE * dt);
  const step = (p.speed / 3600) * DIST_SCALE * dt;
  const rad = (p.heading * Math.PI) / 180;
  p.x += Math.sin(rad) * step;
  p.y -= Math.cos(rad) * step;
}

const strike = (s: Shift, text: string) => {
  s.strikes++;
  pushEvent(s, 'strike', text);
};

export function tick(s: Shift, dt: number) {
  if (s.over) return;
  s.time += dt;
  for (const p of s.planes) {
    stepPlane(p, dt);
    const last = p.trail.at(-1);
    if (!last || dist(last, p) > 0.9) p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 9) p.trail.shift();
  }
  for (const p of [...s.planes]) {
    const landed = p.landing && dist(p, RUNWAY) < 0.6;
    const out = p.x < -1 || p.y < -1 || p.x > WORLD.w + 1 || p.y > WORLD.h + 1;
    if (!landed && !out) continue;
    s.planes.splice(s.planes.indexOf(p), 1);
    if (landed) {
      s.landed++;
      pushEvent(s, 'landed', `${p.callsign} 安全落地`, p.callsign);
    } else {
      strike(s, `${p.callsign} 飞出了管制空域`);
    }
  }
  for (let i = 0; i < s.planes.length; i++) {
    for (let j = i + 1; j < s.planes.length; j++) {
      const [a, b] = [s.planes[i], s.planes[j]];
      const key = [a.callsign, b.callsign].sort().join(' 和 ');
      const close = dist(a, b) < SEP_MILES && Math.abs(a.altitude - b.altitude) < SEP_FEET;
      if (close && !s.conflicts.has(key)) {
        s.conflicts.add(key);
        strike(s, `${key} 间隔不足`);
      } else if (!close && dist(a, b) > 4) {
        s.conflicts.delete(key);
      }
    }
  }
  if (s.slip && s.time > s.slip.until) {
    s.missed++;
    pushEvent(s, 'missed', `${s.slip.callsign} 复述了你没有说过的指令`, s.slip.callsign);
    s.slip = null;
  }
  if (s.time >= s.nextArrival && s.time < SHIFT_SECONDS - 45) spawnPlane(s);
  if (s.strikes >= MAX_STRIKES || s.time >= SHIFT_SECONDS) {
    s.over = true;
    pushEvent(s, 'over', s.strikes >= MAX_STRIKES ? '三次警告，你被撤换了。' : '班次结束。');
  }
}

export function scoreOf(s: Shift): number {
  return Math.max(0, s.landed * 100 + s.caught * 50 - s.missed * 25 - s.strikes * 60);
}

export function willMishear(s: Shift): boolean {
  return s.calls >= 2 && !s.slip && s.rng() < 0.3;
}

export function mishear(cmd: Command): Command | null {
  if (cmd.turn) return { ...cmd, turn: cmd.turn === 'left' ? 'right' : 'left' };
  if (cmd.altitude !== undefined) return { ...cmd, altitude: cmd.altitude + 2000 };
  return null;
}

export function deliver(s: Shift, cmd: Command): string {
  const wrong = willMishear(s) ? mishear(cmd) : null;
  const spoken = wrong ?? cmd;
  issue(s, spoken.callsign, spoken, { slip: !!wrong });
  return formatReadback(spoken);
}
