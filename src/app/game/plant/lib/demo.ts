// 示范班次：完整展示正常复述、听错与纠正的流程
import { deliver, newShift, tick, type Shift } from './engine';
import { parseCommand } from './parse';

export type DemoOrder = [number, string];

export const DEMO_SEED = 906;
export const DEMO_ORDERS: DemoOrder[] = [
  [2, '海鹦 05，左转航向 320，下降至 3000 英尺'],
  [27.5, '海鹦 05，右转航向 030'],
  [36, '海鹦 05，右转航向 050'],
  [44.5, '不对，海鹦 05，右转航向 050'],
  [53, '海鹦 05，右转航向 080'],
  [61.5, '不对，海鹦 05，右转航向 080'],
  [70, '海鹦 05，左转航向 280'],
  [78.5, '海鹦 05，左转航向 260'],
  [87, '海鹦 05，允许降落 26 左'],
  [95.5, '白鲸 02，右转航向 270，下降至 3000 英尺'],
  [104, '海鹦 09，下降至 4000 英尺'],
  [112.5, '不对，海鹦 09，下降至 4000 英尺'],
  [121, '白鲸 02，允许降落 26 左'],
  [129.5, '海鹦 09，下降至 3000 英尺'],
  [138, '不对，海鹦 09，下降至 3000 英尺'],
  [146.5, '海鹦 09，左转航向 280'],
  [155, '海鹦 09，允许降落 26 左'],
  [163.5, '海鹦 05，下降至 3000 英尺'],
  [172, '不对，海鹦 05，下降至 3000 英尺'],
  [180.5, '海鹦 05，左转航向 280'],
  [189, '海鹦 05，允许降落 26 左'],
  [197.5, '白鲸 02，右转航向 250，下降至 3000 英尺'],
  [206, '不对，白鲸 02，右转航向 250，下降至 3000 英尺'],
  [214.5, '水獭 07，右转航向 100，下降至 4000 英尺'],
  [223, '不对，水獭 07，右转航向 100，下降至 4000 英尺']
];

export interface DemoRunner {
  game: Shift;
  step: (dt: number) => { tower?: string; pilot?: string };
}

export function createDemo(): DemoRunner {
  const game = newShift(DEMO_SEED);
  const orders = DEMO_ORDERS.map(([at, text]) => ({ at, text }));
  let pending: { at: number; call: ReturnType<typeof parseCommand> } | null = null;
  const step = (dt: number) => {
    tick(game, dt);
    const out: { tower?: string; pilot?: string } = {};
    if (game.over) return out;
    if (pending && game.time >= pending.at) {
      if (pending.call) out.pilot = deliver(game, pending.call);
      pending = null;
    }
    if (!pending && orders.length && game.time >= orders[0].at) {
      const next = orders.shift()!;
      out.tower = next.text;
      pending = { at: game.time + 4.6, call: parseCommand(next.text) };
    }
    return out;
  };
  return { game, step };
}
