// 内联 SVG 图标（零 emoji、零外部字体）
import React from 'react';

type IconProps = { size?: number; className?: string; strokeWidth?: number };
function Svg({ size = 20, className, strokeWidth = 1.9, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

export const Icon = {
  Sprout: (p: IconProps) => <Svg {...p}><path d="M7 20h10"/><path d="M12 20V10"/><path d="M12 10C12 6 9 4 5 4c0 4 2 6 7 6Z"/><path d="M12 12c0-3.5 2.5-5.5 7-5.5 0 3.5-2 5.5-7 5.5Z"/></Svg>,
  Water: (p: IconProps) => <Svg {...p}><path d="M12 2.5C9 6.5 5 10.6 5 14.5a7 7 0 0 0 14 0c0-3.9-4-8-7-12Z"/></Svg>,
  Sun: (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></Svg>,
  Leaf: (p: IconProps) => <Svg {...p}><path d="M20 4C11 4 4 8 4 16a4 4 0 0 0 4 4c8 0 12-7 12-16Z"/><path d="M4 20c3-4 7-7 12-10"/></Svg>,
  Sparkles: (p: IconProps) => <Svg {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/></Svg>,
  Book: (p: IconProps) => <Svg {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></Svg>,
  Settings: (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1-2 2-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21h-2.8v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1-2-2 .1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3v-2.8h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1 2-2 .1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3h2.8v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1 2 2-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21v2.8h-.1a1.7 1.7 0 0 0-1.5 1Z"/></Svg>,
  User: (p: IconProps) => <Svg {...p}><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.6 3.6-6 8-6s8 2.4 8 6"/></Svg>,
  Key: (p: IconProps) => <Svg {...p}><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l2 2M14 9l2 2"/></Svg>,
  Refresh: (p: IconProps) => <Svg {...p}><path d="M20 11a8 8 0 1 0-2.3 6.2"/><path d="M20 4v7h-7"/></Svg>,
  Heart: (p: IconProps) => <Svg {...p}><path d="M12 20s-7-4.4-9-8.4C1.3 8.3 3.4 5 6.7 5c2 0 3.6 1 5.3 3 1.7-2 3.3-3 5.3-3 3.3 0 5.4 3.3 3.7 6.6-2 4-9 8.4-9 8.4Z"/></Svg>,
  Close: (p: IconProps) => <Svg {...p}><path d="M5 5l14 14M19 5L5 19"/></Svg>,
  Arrow: (p: IconProps) => <Svg {...p}><path d="M5 12h14M13 6l6 6-6 6"/></Svg>,
  Drop: (p: IconProps) => <Svg {...p}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/></Svg>,
  Lock: (p: IconProps) => <Svg {...p}><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></Svg>,
  Check: (p: IconProps) => <Svg {...p}><path d="M5 12l4.5 4.5L19 7"/></Svg>,
  Flower: (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="3"/><path d="M12 9c0-3 2-5 4-5 0 2-1 4-4 5ZM15 12c3 0 5 2 5 4-2 0-4-1-5-4ZM12 15c0 3-2 5-4 5 0-2 1-4 4-5ZM9 12c-3 0-5-2-5-4 2 0 4 1 5 4Z"/></Svg>,
  Bookmark: (p: IconProps) => <Svg {...p}><path d="M6 3h12v18l-6-4-6 4V3Z"/></Svg>,
  External: (p: IconProps) => <Svg {...p}><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></Svg>
};
