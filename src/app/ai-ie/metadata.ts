import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '墨希AI图像编辑 - 免费AI修图工具 | 无限制图片编辑美化 API',
  description: '墨希AI图像编辑提供免费的AI修图服务，图片美化、风格转换、尺寸调整、智能增强，让你的图片更专业，无水印无限制使用。',
  keywords: 'AI修图, 图像编辑, AI图片美化, 图生图, 图片处理, 多模型AI, 墨希AI, 智能修图',
  openGraph: {
    title: '墨希AI图像编辑 - 免费AI修图工具',
    description: '免费使用AI图像编辑，图片美化、风格转换、智能增强，让你的图片更专业。',
    type: 'website',
    locale: 'zh_CN',
    url: 'https://hzliflow.ken520.top/ai-ie',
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
    title: '墨希AI图像编辑 - 免费AI修图工具',
    description: '免费使用AI图像编辑，图片美化、风格转换、智能增强，让你的图片更专业。',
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
    canonical: 'https://hzliflow.ken520.top/ai-ie',
  },
};
