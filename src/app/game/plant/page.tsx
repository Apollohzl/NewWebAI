import type { Metadata } from 'next';
import ReadbackGame from './ReadbackGame';

export const metadata: Metadata = {
  title: { absolute: '复述塔台 · 空中交通管制 | YOYO 小灶' },
  description: '中文塔台复述核对游戏：用语音或打字指挥飞机，听出飞行员复述里的错误并及时纠正。由 YOYO 小灶提供 AI 能力。'
};

export default function Page() {
  return <ReadbackGame />;
}
