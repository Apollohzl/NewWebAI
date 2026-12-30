// 中文塔台指令解析：本地确定性解析优先，授权后可用 YOYO 小灶 GPT 兜底
import { READBACK_CONFIG } from '../config';
import { CALLSIGNS, type Command } from './engine';
import { formatReadback } from './radio';

const CN_DIGIT: Record<string, number> = {
  零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9
};

function cnNumber(raw: string): number {
  const s = raw
    .replace(/([一二两三四五六七八九])千([一二两三四五六七八九])(?![十百千万])/g, '$1千$2百')
    .replace(/([一二两三四五六七八九])万([一二两三四五六七八九])(?![十百千万])/g, '$1万$2千');
  let total = 0;
  let section = 0;
  let num = 0;
  for (const ch of s) {
    if (ch in CN_DIGIT) num = CN_DIGIT[ch];
    else if (ch === '十') { section += (num || 1) * 10; num = 0; }
    else if (ch === '百') { section += (num || 1) * 100; num = 0; }
    else if (ch === '千') { section += (num || 1) * 1000; num = 0; }
    else if (ch === '万') { total += (section + num) * 10000; section = 0; num = 0; }
  }
  return total + section + num;
}

export function normalizeText(raw: string): string {
  let s = raw
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[Ａ-Ｚａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  s = s.replace(/[零〇一二两三四五六七八九十百千万]{1,10}/g, (seg) =>
    /[十百千万]/.test(seg) ? String(cnNumber(seg)) : seg
  );
  s = s.replace(/[零〇一二两三四五六七八九]+/g, (seg) =>
    [...seg].map((c) => String(CN_DIGIT[c])).join('')
  );
  return s;
}

const CALL_PATTERN: Record<string, RegExp> = {
  '白鲸 02': /白鲸\s*0?2|whale\s*(?:2|two|零二)/i,
  '水獭 07': /水獭\s*0?7|otter\s*(?:7|seven|零七)/i,
  '海鹦 05': /海鹦\s*0?5|puffin\s*(?:5|five|零五)/i,
  '海鹦 09': /海鹦\s*0?9|puffin\s*(?:9|nine|零九)/i
};

export function parseCommand(raw: string): Command | null {
  const s = normalizeText(raw);
  let callsign = '';
  for (const cs of CALLSIGNS) {
    if (CALL_PATTERN[cs]?.test(s)) { callsign = cs; break; }
  }
  if (!callsign) return null;
  const rest = s.replace(CALL_PATTERN[callsign], ' ');
  const cmd: Command = { callsign };

  const turn = rest.match(/(左|右)\s*(?:转|舵|偏)/)
    || rest.match(/(?:^|\s)(左|右)(?=\s|$)/)
    || rest.match(/(?:turn\s*)?(left|right)\b/i);
  const dir = turn ? (turn[1] || turn[2] || '').toLowerCase() : '';
  const turnDir = dir === '左' || dir === 'left' ? 'left'
    : dir === '右' || dir === 'right' ? 'right' : '';
  const heading = rest.match(/(?:航向|左转|右转|转向|heading|turn\s*(?:left|right))\s*(\d{1,3})/i)
    || rest.match(/(\d{3})\s*(?:度|°)/);
  if (heading) {
    cmd.heading = Number(heading[1]);
    if (turnDir === 'left' || turnDir === 'right') cmd.turn = turnDir;
  }
  const alt = rest.match(/(?:下降|爬升|上升|保持|维持|高度|至|到|descend|climb|maintain|altitude)\s*(\d{4,5})\s*(?:英尺|feet|ft)?/i)
    || rest.match(/(\d{4,5})\s*(?:英尺|feet|ft)/i);
  if (alt) cmd.altitude = Number(alt[1]);
  const spd = rest.match(/(?:减速|加速|速度|低速|高速|speed|slow|reduce|increase)\s*(?:至|到|to)?\s*(\d{3})(?!\d)/i)
    || rest.match(/(\d{3})(?!\d)\s*(?:节|kt|knots?)/i);
  if (spd) cmd.speed = Number(spd[1]);
  if (/复飞|重飞|go\s*around/i.test(rest)) cmd.go_around = true;
  else if (/(?:允许|可以|获准|批准)?\s*(?:降落|着陆|落地)/.test(rest)) cmd.land = '26 左';

  return Object.keys(cmd).length > 1 ? cmd : null;
}

// 本地解析不了、且已授权 YOYO 小灶时，交给 GPT 做口语兜底解析
export async function parseWithAi(raw: string, token: string): Promise<Command | null> {
  const sys =
    '你是中文空中交通管制指令解析器。把塔台说的话转成严格 JSON，只输出 JSON 对象，不要解释。' +
    '字段：callsign（必须是以下之一：白鲸 02、水獭 07、海鹦 05、海鹦 09）、' +
    'turn（仅 left 或 right，可选）、heading（0-360 整数，可选）、altitude（1000-12000 英尺整数，可选）、' +
    'speed（140-300 整数，可选）、land（"26 左"，仅当许可降落时）、go_around（true，仅当要求复飞时）。' +
    '如果听不出呼号或任何指令，输出 {}。';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch('/api/game/plant/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        action: 'chat',
        model: READBACK_CONFIG.chatModel,
        temperature: 0,
        messages: [{ role: 'system', content: sys }, { role: 'user', content: raw }]
      }),
      signal: controller.signal
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content || '';
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    const obj = JSON.parse(m[0]) as Partial<Command>;
    if (!obj.callsign || !(CALLSIGNS as readonly string[]).includes(obj.callsign)) return null;
    const cmd: Command = { callsign: obj.callsign };
    if (obj.turn === 'left' || obj.turn === 'right') cmd.turn = obj.turn;
    if (typeof obj.heading === 'number' && obj.heading >= 0 && obj.heading <= 360) cmd.heading = Math.round(obj.heading);
    if (typeof obj.altitude === 'number' && obj.altitude >= 1000 && obj.altitude <= 12000) cmd.altitude = Math.round(obj.altitude);
    if (typeof obj.speed === 'number' && obj.speed >= 140 && obj.speed <= 300) cmd.speed = Math.round(obj.speed);
    if (obj.go_around) cmd.go_around = true;
    else if (obj.land) cmd.land = '26 左';
    return Object.keys(cmd).length > 1 ? cmd : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function parseInstruction(raw: string): Command | null {
  return parseCommand(raw);
}

export { formatReadback };
