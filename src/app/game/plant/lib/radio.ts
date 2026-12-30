// 飞行员复述文本与中文航空无线电读法
import type { Command } from './engine';

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

export function digitsZh(n: number | string, pad = 0): string {
  let s = String(n);
  while (pad && s.length < pad) s = '0' + s;
  return [...s].map((c) => (/\d/.test(c) ? DIGITS[Number(c)] : c)).join(' ').trim();
}

export function altitudeZh(n: number): string {
  const w = Math.floor(n / 10000);
  const q = Math.floor((n % 10000) / 1000);
  const b = Math.floor((n % 1000) / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  let s = '';
  if (w) s += (w === 1 ? '一' : DIGITS[w]) + '万';
  if (q) s += (q === 1 ? '一' : DIGITS[q]) + '千';
  if (b) s += (b === 1 ? '一' : DIGITS[b]) + '百';
  if (t) s += (t === 1 ? '一' : DIGITS[t]) + '十';
  if (o) s += DIGITS[o];
  return s || '零';
}

export function formatReadback(cmd: Command): string {
  const parts: string[] = [];
  if (cmd.go_around) parts.push('复飞');
  if (cmd.heading !== undefined) {
    const dir = cmd.turn === 'left' ? '左转' : cmd.turn === 'right' ? '右转' : '航向';
    parts.push(`${dir} ${String(Math.round(cmd.heading)).padStart(3, '0')}`);
  }
  if (cmd.altitude !== undefined) parts.push(`${cmd.altitude} 英尺`);
  if (cmd.speed !== undefined) parts.push(`速度 ${cmd.speed} 节`);
  if (cmd.land && !cmd.go_around) parts.push(`允许降落 ${cmd.land}`);
  return parts.length ? `${parts.join('，')}，${cmd.callsign}。` : `${cmd.callsign}，请讲。`;
}

// 把屏幕文本转为适合中文语音合成的航空读法
export function toSpoken(text: string): string {
  let s = text;
  s = s.replace(/(白鲸|水獭|海鹦)\s*(\d{2})/g, (_m, name: string, num: string) =>
    `${name} ${digitsZh(num).replace(/ /g, '')}`);
  s = s.replace(/(航向|左转|右转)\s*(\d{1,3})(?!\d)/g, (_m, dir: string, n: string) =>
    `${dir} ${digitsZh(n, 3)}`);
  s = s.replace(/(\d{4,5})\s*英尺/g, (_m, n: string) => `${altitudeZh(Number(n))}英尺`);
  s = s.replace(/(速度\s*)(\d{3})(?!\d)/g, (_m, p: string, n: string) => `${p}${digitsZh(n)}节`);
  s = s.replace(/(\d{3})\s*节/g, (_m, n: string) => `${digitsZh(n)}节`);
  s = s.replace(/(\d{2})\s*左/g, (_m, n: string) => `${digitsZh(n)} 左`);
  return s;
}
