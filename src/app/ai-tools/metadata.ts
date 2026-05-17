import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI 工具箱 - 墨希 | Moxi',
  description: '墨希の工作室提供一整套AI驱动的专业工具，包括AI对话、图像生成、视频生成等，助力您的工作与创作。',
  keywords: 'AI工具, 人工智能工具, AI对话, AI图像生成, AI视频生成, 智能工具箱, AI应用, Moxi, 墨希',
  openGraph: {
    title: 'AI 工具箱 - 墨希 | Moxi',
    description: '墨希の工作室提供一整套AI驱动的专业工具，包括AI对话、图像生成、视频生成等，助力您的工作与创作。',
    type: 'website',
    locale: 'zh_CN',
    url: 'https://hzliflow.ken520.top/ai-tools',
    siteName: '墨希 | Moxi',
    images: [
      {
        url: 'https://hzliflow.ken520.top/logo.png',
        width: 800,
        height: 600,
        alt: 'AI Tools Interface',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI 工具箱 - 墨希 | Moxi',
    description: '墨希の工作室提供一整套AI驱动的专业工具，包括AI对话、图像生成、视频生成等，助力您的工作与创作。',
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: 'https://hzliflow.ken520.top/ai-tools',
  },
};
