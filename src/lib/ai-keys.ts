// 统一 AI 服务密钥读取：密钥集中存放在数据库 config 表中
import { query } from '@/lib/sql';

const CONFIG_KEY = 'free_key';
const CACHE_TTL_MS = 60_000;

let cached: { value: string; expires: number } | null = null;

/**
 * 读取调用所有 AI 服务共用的 API Key。
 * 优先读数据库 config 表，数据库异常时回退到环境变量。
 */
export async function getSharedAiKey(): Promise<string | null> {
  if (cached && cached.expires > Date.now()) return cached.value;

  try {
    const rows = (await query(
      "SELECT `value` FROM config WHERE `key` IN ('free_key', 'ai_service_api_key') ORDER BY FIELD(`key`, 'free_key', 'ai_service_api_key') LIMIT 1"
    )) as Array<{ value: string }>;
    const value = Array.isArray(rows) && rows[0]?.value ? String(rows[0].value).trim() : '';
    if (value) {
      cached = { value, expires: Date.now() + CACHE_TTL_MS };
      return value;
    }
  } catch (error) {
    console.error('[ai-keys] 读取数据库密钥失败:', error instanceof Error ? error.message : error);
  }

  return process.env.AI_SERVICE_API_KEY?.trim() || null;
}
