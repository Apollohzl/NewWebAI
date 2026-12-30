import type { Metadata } from 'next';
import PlantGame from './PlantGame';

export const metadata: Metadata = {
  title: { absolute: '小灶花房 · 灵植图鉴 | YOYO 小灶' },
  description: '由 YOYO 小灶提供 AI 能力的中文灵植培育游戏：播下灵感、照料成长、收获星露、杂交解锁新物种。'
};

export default function Page() {
  return <PlantGame />;
}
