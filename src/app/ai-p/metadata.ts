import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '墨希AI工具平台 - 免费AI对话/图像/视频/音频生成 | 无限制多模型AI API',
  description: '墨希AI工具平台提供免费的AI对话、AI图像生成、AI视频生成、AI音频合成等多功能AI服务。无限制使用，多模型支持，无水印无审核，适合创作者和开发者使用。支持API接口调用。',
  keywords: 'AI工具, 免费AI, AI对话, AI图像生成, AI视频生成, AI音频合成, 多模型AI, AI API, 无限制AI, 墨希AI, 人工智能平台, AI免费使用',
  openGraph: {
    title: '墨希AI工具平台 - 免费AI对话/图像/视频/音频生成',
    description: '免费使用多种AI工具，包括AI对话、图像生成、视频生成、音频合成等。无限制、多模型、无水印。',
    type: 'website',
    locale: 'zh_CN',
    url: 'https://hzliflow.ken520.top/ai-p',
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
    title: '墨希AI工具平台 - 免费AI多工具集合',
    description: '免费使用AI对话、图像生成、视频生成、音频合成等工具。无限制、多模型、无水印。',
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
    canonical: 'https://hzliflow.ken520.top/ai-p',
  },
};
