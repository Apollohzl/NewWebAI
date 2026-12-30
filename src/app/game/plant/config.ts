// 复述塔台 · 公开配置（不含任何私密密钥）
export const READBACK_CONFIG = {
  brand: 'YOYO 小灶',
  brandUrl: 'https://zao1.yoyoz.xyz',
  authOrigin: 'https://zao1.yoyoz.xyz',
  clientId: 'ys_60b1eb9472b2d4ea8d0ffc55eccca60e133534e569261399',
  redirectUri: 'https://hzliflow.ken520.top/game/plant/callback',
  homePath: '/game/plant',
  scope: 'usage',
  chatModel: 'gpt-6-luna',
  callsigns: ['白鲸 02', '水獭 07', '海鹦 05', '海鹦 09'] as const,
  colors: {
    '白鲸 02': '#ffd98a',
    '水獭 07': '#8fd8d2',
    '海鹦 05': '#ff9d7e',
    '海鹦 09': '#fff4ea'
  } as Record<string, string>
} as const;
