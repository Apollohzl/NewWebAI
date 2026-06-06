import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '墨希AI音频生成 - 免费AI文字转语音/音乐/语音识别 | 无限制音频合成 API',
  description: '墨希AI音频生成提供免费的AI音频服务：文字转语音（TTS）、AI音乐生成、语音识别（STT），多模型支持，高质量输出，无限制使用。',
  keywords: 'AI音频, AI语音, 文字转语音, TTS, 语音合成, AI音乐, 语音识别, STT, 多模型AI, 墨希AI',
  openGraph: {
    title: '墨希AI音频生成 - 免费AI文字转语音/音乐/语音识别',
    description: '免费使用AI音频生成：文字转语音、AI音乐生成、语音识别，多模型支持。',
    type: 'website',
    locale: 'zh_CN',
    url: 'https://hzliflow.ken520.top/ai-a',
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
    title: '墨希AI音频生成 - 免费AI文字转语音/音乐/语音识别',
    description: '免费使用AI音频生成：文字转语音、AI音乐生成、语音识别，多模型支持。',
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
    canonical: 'https://hzliflow.ken520.top/ai-a',
  },
};
