import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/SimpleAuthContext";
import '@/lib/autoBlogScheduler';
import GoogleAnalytics from '@/components/GoogleAnalytics';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "墨希の工作室 - Moxi",
    template: "%s | 墨希AI",
  },
  description: "墨希の工作室是一个基于Next.js框架的智能网站，提供AI驱动的博客、产品和服务",
  authors: [{ name: "墨希の工作室" }],
  keywords: ["AI", "Next.js", "智能网站", "博客", "产品展示", "墨希の工作室", "免费AI", "免费AI生图", "免费AI编辑图片", "免费AI视频生成", "免费AI对话", "免费AI音乐生成", "免费API"],
  verification: {
    other: {
      'msvalidate.01': '3F9D7E326332108DCA8DE3E19A88BEA9'
    }
  },
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "墨希の工作室 - Moxi",
    description: "墨希の工作室是一个基于Next.js框架的智能网站，提供AI驱动的博客、产品和服务",
    type: "website",
    locale: "zh_CN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Google tag (gtag.js) */}
        {process.env.NEXT_PUBLIC_GA_ID && <GoogleAnalytics GA_MEASUREMENT_ID={process.env.NEXT_PUBLIC_GA_ID} />}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          <CartProvider>
            {children}
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
