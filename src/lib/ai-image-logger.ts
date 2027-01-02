// 生图成功后异步记录：请求模型、返回图片 URL、usage
import { after } from 'next/server';
import { query } from '@/lib/sql';

interface SuccessItem {
  url?: unknown;
  usage?: unknown;
}

interface SuccessPayload {
  data?: unknown;
  usage?: unknown;
}

/**
 * 在响应返回后异步写入 image_generation_logs 表。
 * 只处理 2xx 且响应体为 OpenAI 风格 JSON 的结果，失败不影响主响应。
 */
export function scheduleImageGenerationLog(model: string, responseText: string): void {
  let payload: unknown;
  try {
    payload = JSON.parse(responseText);
  } catch {
    return;
  }
  if (!payload || typeof payload !== 'object') return;

  const body = payload as SuccessPayload;
  if (!Array.isArray(body.data)) return;

  const rows: Array<{ url: string; usage: string | null }> = [];
  for (const item of body.data) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as SuccessItem;
    if (typeof entry.url !== 'string' || !entry.url) continue;
    const usage = entry.usage ?? body.usage;
    rows.push({
      url: entry.url,
      usage: usage === undefined || usage === null ? null : JSON.stringify(usage),
    });
  }
  if (!rows.length) return;

  after(async () => {
    for (const row of rows) {
      try {
        await query(
          'INSERT INTO image_generation_logs (`model`, `url`, `usage`) VALUES (?, ?, ?)',
          [model, row.url, row.usage]
        );
      } catch (error) {
        console.error('[image_generation_logs] 写入失败:', error);
      }
    }
  });
}
