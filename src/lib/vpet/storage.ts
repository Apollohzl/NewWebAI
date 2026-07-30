// vpet 浏览器端存储：所有用户数据只存浏览器 localStorage，不用数据库
'use client';

const KEY_STORAGE = 'vpet_api_key';
const CHAT_STORAGE = 'vpet_chat_messages';
const SETTINGS_STORAGE = 'vpet_settings';

/* ---------- API Key ---------- */
export function getApiKey(): string | null {
  if (typeof window === 'undefined') return null;
  const k = localStorage.getItem(KEY_STORAGE);
  return k && k.trim() ? k.trim() : null;
}

export function setApiKey(key: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY_STORAGE, key.trim());
}

export function clearApiKey(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEY_STORAGE);
}

/** 脱敏显示 Key，仅保留前4位和后4位 */
export function maskKey(key: string | null): string {
  if (!key) return '';
  if (key.length <= 10) return key.slice(0, 4) + '****';
  return key.slice(0, 6) + '****' + key.slice(-4);
}

/* ---------- 对话历史（单会话） ---------- */
export interface VpetChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking?: string;
  model?: string;
  ts: number;
}

export function getChatMessages(): VpetChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(CHAT_STORAGE) || '[]');
  } catch {
    return [];
  }
}

export function setChatMessages(msgs: VpetChatMessage[]): void {
  if (typeof window === 'undefined') return;
  // 防止 localStorage 溢出，最多保留最近 100 条
  const trimmed = msgs.slice(-100);
  try {
    localStorage.setItem(CHAT_STORAGE, JSON.stringify(trimmed));
  } catch {
    // 溢出则只保留最近 40 条
    localStorage.setItem(CHAT_STORAGE, JSON.stringify(msgs.slice(-40)));
  }
}

export function clearChatMessages(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(CHAT_STORAGE);
}

/* ---------- 通用设置 ---------- */
export interface VpetSettings {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export function getSettings(): VpetSettings {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_STORAGE) || '{}');
  } catch {
    return {};
  }
}

export function setSettings(s: VpetSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SETTINGS_STORAGE, JSON.stringify(s));
}
