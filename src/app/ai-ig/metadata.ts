import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '墨希AI图像生成 - 免费AI生图工具 | 无限制多模型图像合成 API',
  description: '墨希AI图像生成提供免费的AI图片生成服务，支持多种风格模型，高清无水印，无限制使用。支持文生图、图生图等多种模式，适合创作者和设计师使用。',
  keywords: 'AI生图, AI图像生成, 免费AI绘图, 文生图, 图生图, 多模型AI, 墨希AI, 图像合成, AI绘画',
  openGraph: {
    title: '墨希AI图像生成 - 免费AI生图工具',
    description: '免费使用多种AI图像生成模型，支持多种风格，高清无水印。',
    type: 'website',
    locale: 'zh_CN',
    url: 'https://hzliflow.ken520.top/ai-ig',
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
    title: '墨希AI图像生成 - 免费AI生图工具',
    description: '免费使用多种AI图像生成模型，支持多种风格，高清无水印。',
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
    canonical: 'https://hzliflow.ken520.top/ai-ig',
  },
};
