import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '墨希AI视频生成 - 免费AI短视频制作工具 | 无限制视频合成 API',
  description: '墨希AI视频生成提供免费的AI视频创作服务，文生视频、图生视频，多种时长和尺寸，无水印无限制，让创意一键生成精彩视频。',
  keywords: 'AI视频, AI视频生成, 文生视频, 短视频生成, 免费AI视频, 多模型AI, 墨希AI, 视频合成',
  openGraph: {
    title: '墨希AI视频生成 - 免费AI短视频制作工具',
    description: '免费使用AI视频生成，文生视频、图生视频，多种时长和尺寸。',
    type: 'website',
    locale: 'zh_CN',
    url: 'https://hzliflow.ken520.top/ai-v',
    siteName: '墨希AI',
    images: [
      {
        url: 'https://hzliflow.ken520.top/logo.png',
        width: 800,
        height: 600,
        alt: '墨希AI Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '墨希AI视频生成 - 免费AI短视频制作工具',
    description: '免费使用AI视频生成，文生视频、图生视频，多种时长和尺寸。',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://hzliflow.ken520.top/ai-v',
  },
};
