// 小灶花房 · 公开配置（不含任何私密密钥）
export const PLANT_CONFIG = {
  brand: 'YOYO 小灶',
  brandUrl: 'https://zao1.yoyoz.xyz',
  gameTitle: '小灶花房',
  authOrigin: 'https://zao1.yoyoz.xyz',
  clientId: 'ys_60b1eb9472b2d4ea8d0ffc55eccca60e133534e569261399',
  redirectUri: 'https://hzliflow.ken520.top/game/plant/callback',
  homePath: '/game/garden',
  scope: 'usage',
  // 模型列表来自 YOYO 小灶 /v1/models（全 GPT 系列），授权后可动态刷新
  chatModels: [
    { id: 'gpt-6-luna', label: 'GPT-6 Luna', desc: '轻快省额度，适合生成设定与低语' },
    { id: 'gpt-6.1-sol', label: 'GPT-6.1 Sol', desc: '均衡对话' },
    { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', desc: '均衡对话' },
    { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra', desc: '更强推理与文采' },
    { id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra', desc: '旗舰，支持视频理解' },
    { id: 'gpt-6-astra', label: 'GPT-6 Astra', desc: '旗舰对话' }
  ],
  imageModels: [
    { id: 'gpt-image-2', label: 'GPT Image 2', desc: '标准植物立绘' },
    { id: 'gpt-image-2.5-flare', label: 'GPT Image 2.5 Flare', desc: '明亮通透风格' },
    { id: 'gpt-image-2.5-sunburst', label: 'GPT Image 2.5 Sunburst', desc: '暖阳色调' },
    { id: 'gpt-image-2.6-flare', label: 'GPT Image 2.6 Flare', desc: '新一代立绘' },
    { id: 'gpt-image-2.6-sunburst', label: 'GPT Image 2.6 Sunburst', desc: '新一代暖色立绘' }
  ],
  defaultChatModel: 'gpt-6-luna',
  defaultImageModel: 'gpt-image-2'
} as const;
