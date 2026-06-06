import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '墨希AI对话 - 免费多模型AI聊天工具 | 无限制智能对话 API',
  description: '墨希AI对话提供免费的多模型AI聊天服务，支持GPT、Claude等主流模型，智能对话、写作助手、代码编程、翻译等多种功能，无限制使用。',
  keywords: 'AI对话, AI聊天, 免费AI, 多模型AI, GPT, Claude, 墨希AI, 智能助手, AI写作, AI编程',
  openGraph: {
    title: '墨希AI对话 - 免费多模型AI聊天工具',
    description: '免费使用多模型AI对话，支持GPT、Claude等主流模型，智能对话、写作助手、代码编程。',
    type: 'website',
    locale: 'zh_CN',
    url: 'https://hzliflow.ken520.top/new-chat',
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
    title: '墨希AI对话 - 免费多模型AI聊天工具',
    description: '免费使用多模型AI对话，支持GPT、Claude等主流模型，智能对话、写作助手、代码编程。',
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
    canonical: 'https://hzliflow.ken520.top/new-chat',
  },
};
