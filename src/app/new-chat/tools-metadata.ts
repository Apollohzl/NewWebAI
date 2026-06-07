// 工具元数据和模型信息管理

export interface AIModel {
  name: string;
  description?: string;
  input_modalities?: string[];
  output_modalities?: string[];
}

// 图片编辑模型列表
let imageEditModels: AIModel[] = [];
let videoModels: AIModel[] = [];

// 获取模型列表
export async function fetchModels(): Promise<{
  imageModels: AIModel[];
  videoModels: AIModel[];
}> {
  try {
    const response = await fetch('/api/ai/image-models');
    const data = await response.json();
    
    if (data.success && data.data) {
      // 图片编辑模型
      imageEditModels = data.data.filter((m: AIModel) =>
        m.output_modalities?.includes('image')
      );
      
      // 视频模型
      videoModels = data.data.filter((m: AIModel) =>
        m.output_modalities?.includes('video')
      );
      
      return {
        imageModels: imageEditModels,
        videoModels: videoModels
      };
    }
  } catch (error) {
    console.error('Failed to fetch models:', error);
  }
  
  return { imageModels: [], videoModels: [] };
}

// 获取支持参考图片的图片模型
export function getImageModelsSupportingReference(): AIModel[] {
  return imageEditModels.filter(m => m.input_modalities?.includes('image'));
}

// 获取不支持参考图片的图片模型
export function getImageModelsNotSupportingReference(): AIModel[] {
  return imageEditModels.filter(m => !m.input_modalities?.includes('image'));
}

// 获取支持首尾帧的视频模型
export function getVideoModelsSupportingFrames(): AIModel[] {
  return videoModels.filter(m => m.input_modalities?.includes('image'));
}

// 获取不支持首尾帧的视频模型
export function getVideoModelsNotSupportingFrames(): AIModel[] {
  return videoModels.filter(m => !m.input_modalities?.includes('image'));
}

// 生成工具描述
export function generateToolsDescription(): string {
  const imageModelsWithRef = getImageModelsSupportingReference();
  const imageModelsWithoutRef = getImageModelsNotSupportingReference();
  const videoModelsWithRef = getVideoModelsSupportingFrames();
  const videoModelsWithoutRef = getVideoModelsNotSupportingFrames();
  
  let desc = '\n\n## 可用模型信息\n\n';
  
  // 图片模型描述
  desc += '### 图片编辑模型\n';
  if (imageModelsWithRef.length > 0) {
    desc += '**支持参考图片的模型：** ' + imageModelsWithRef.map(m => `${m.name}${m.description ? ` (${m.description})` : ''}`).join(', ') + '\n';
  }
  if (imageModelsWithoutRef.length > 0) {
    desc += '**不支持参考图片的模型：** ' + imageModelsWithoutRef.map(m => `${m.name}${m.description ? ` (${m.description})` : ''}`).join(', ') + '\n';
  }
  
  // 视频模型描述
  desc += '\n### 视频生成模型\n';
  if (videoModelsWithRef.length > 0) {
    desc += '**支持首尾帧的模型：** ' + videoModelsWithRef.map(m => `${m.name}${m.description ? ` (${m.description})` : ''}`).join(', ') + '\n';
  }
  if (videoModelsWithoutRef.length > 0) {
    desc += '**不支持首尾帧的模型：** ' + videoModelsWithoutRef.map(m => `${m.name}${m.description ? ` (${m.description})` : ''}`).join(', ') + '\n';
  }
  
  return desc;
}

// 工具定义
export const tools = [
  {
    type: 'function',
    function: {
      name: 'generate_image',
      description: `生成一张图片。使用此工具创建AI生成的图像。

**参数说明：**
- prompt: 图片生成的描述文本（必填）
- model: 使用的模型名称（必填），可用模型见下方
- style: 图片风格，如 realistic, cartoon, anime 等（可选）
- width: 图片宽度，Max: 2048（可选，默认1024）
- height: 图片高度，Max: 2048（可选，默认1024）
- image: 参考图片链接，多个用逗号分隔，最多5张（可选，仅部分模型支持）

**可用模型：**
{image_models_info}

**使用示例：**
- 简单生成：{"prompt": "一只可爱的猫咪", "model": "flux"}
- 带风格：{"prompt": "风景画", "model": "flux", "style": "realistic"}
- 带参考图：{"prompt": "参考这张图生成类似风格", "model": "sana", "image": "https://example.com/ref.jpg"}`,
      parameters: {
        type: 'object',
        properties: {
          prompt: {
            type: 'string',
            description: '图片生成的描述文本'
          },
          model: {
            type: 'string',
            description: '使用的模型名称'
          },
          style: {
            type: 'string',
            description: '图片风格，如: realistic, cartoon, anime 等',
            default: ''
          },
          width: {
            type: 'string',
            description: '图片宽度，Max: 2048',
            default: '1024'
          },
          height: {
            type: 'string',
            description: '图片高度，Max: 2048',
            default: '1024'
          },
          image: {
            type: 'string',
            description: '参考图片链接，多个用逗号分隔，最多5张，仅部分模型支持',
            default: ''
          }
        },
        required: ['prompt', 'model']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'generate_video',
      description: `生成一段视频。使用此工具创建AI生成的短视频。

**参数说明：**
- prompt: 视频生成的描述文本（必填）
- model: 使用的模型名称（必填），可用模型见下方
- width: 视频宽度（可选，默认1280）
- height: 视频高度（可选，默认720）
- duration: 视频时长，支持4至10秒（可选，默认4）
- image: 首帧和尾帧图片链接，用逗号分隔，最多2张（可选，仅部分模型支持）

**可用模型：**
{video_models_info}

**使用示例：**
- 简单生成：{"prompt": "日落时分海浪拍打沙滩", "model": "ltx-video"}
- 带尺寸：{"prompt": "城市夜景", "model": "ltx-video", "width": "1920", "height": "1080"}
- 带首尾帧：{"prompt": "花朵绽放的过程", "model": "minimax", "image": "https://example.com/first.jpg,https://example.com/last.jpg"}`,
      parameters: {
        type: 'object',
        properties: {
          prompt: {
            type: 'string',
            description: '视频生成的描述文本'
          },
          model: {
            type: 'string',
            description: '使用的模型名称'
          },
          width: {
            type: 'string',
            description: '视频宽度',
            default: '1280'
          },
          height: {
            type: 'string',
            description: '视频高度',
            default: '720'
          },
          duration: {
            type: 'string',
            description: '视频时长，支持4至10秒',
            default: '4'
          },
          image: {
            type: 'string',
            description: '首帧和尾帧图片链接，用逗号分隔，最多2张，仅部分模型支持',
            default: ''
          }
        },
        required: ['prompt', 'model']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: '查询天气预报信息，支持查询城市天气、生活指数、逐小时预报、多日预报等',
      parameters: {
        type: 'object',
        properties: {
          city: {
            type: 'string',
            description: '城市名称，支持中文（如北京）或英文（如Tokyo），必填参数'
          },
          lang: {
            type: 'string',
            description: '返回语言，zh为中文（默认），en为英文',
            default: 'zh'
          },
          extended: {
            type: 'boolean',
            description: '返回扩展气象字段（体感温度、能见度、气压、紫外线、降水量、云量、空气质量等）'
          },
          forecast: {
            type: 'boolean',
            description: '返回多天预报数据（最多7天），包含每天的最高温度、最低温度、天气、风向等'
          },
          hourly: {
            type: 'boolean',
            description: '返回逐小时预报（24小时），包含每小时温度、天气、降水概率等'
          },
          minutely: {
            type: 'boolean',
            description: '返回分钟级降水预报（仅国内城市），精确到2分钟'
          },
          indices: {
            type: 'boolean',
            description: '返回18项生活指数（穿衣、紫外线、洗车、晾晒、空调、感冒、运动、舒适度、出行、钓鱼、过敏、防晒、心情、啤酒、雨伞、交通、空气净化器、花粉）'
          }
        },
        required: ['city']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'generate_music',
      description: '生成音乐，使用acestep模型',
      parameters: {
        type: 'object',
        properties: {
          prompt: {
            type: 'string',
            description: '歌词文本，描述你想要生成的音乐歌词内容，仅限输入歌词，禁止进行歌曲描述'
          },
          duration: {
            type: 'string',
            description: '音乐时长（秒），默认30秒',
            default: '30'
          },
          temperature: {
            type: 'string',
            description: '温度参数，控制音乐的随机性，范围0.0-2.0，默认0.7',
            default: '0.7'
          },
          seed: {
            type: 'string',
            description: '随机种子，-1为随机，使用相同种子可获得相同结果',
            default: '-1'
          },
          style: {
            type: 'string',
            description: '音乐风格/流派标签（仅acestep模型支持），如 pop, rock, jazz, electronic 等'
          }
        },
        required: ['prompt']
      }
    }
  }
];

// 获取带模型信息的工具定义
export function getTools() {
  const imageModelsWithRef = getImageModelsSupportingReference();
  const imageModelsWithoutRef = getImageModelsNotSupportingReference();
  const videoModelsWithRef = getVideoModelsSupportingFrames();
  const videoModelsWithoutRef = getVideoModelsNotSupportingFrames();
  
  // 生成图片模型信息
  let imageModelsInfo = '';
  if (imageModelsWithRef.length > 0) {
    imageModelsInfo += '\n支持参考图片的模型：' + imageModelsWithRef.map(m => `${m.name}${m.description ? ` - ${m.description}` : ''}`).join('；') + '\n';
  }
  if (imageModelsWithoutRef.length > 0) {
    imageModelsInfo += '\n不支持参考图片的模型：' + imageModelsWithoutRef.map(m => `${m.name}${m.description ? ` - ${m.description}` : ''}`).join('；');
  }
  
  // 生成视频模型信息
  let videoModelsInfo = '';
  if (videoModelsWithRef.length > 0) {
    videoModelsInfo += '\n支持首尾帧的模型：' + videoModelsWithRef.map(m => `${m.name}${m.description ? ` - ${m.description}` : ''}`).join('；') + '\n';
  }
  if (videoModelsWithoutRef.length > 0) {
    videoModelsInfo += '\n不支持首尾帧的模型：' + videoModelsWithoutRef.map(m => `${m.name}${m.description ? ` - ${m.description}` : ''}`).join('；');
  }
  
  // 复制工具定义并替换占位符
  return tools.map(tool => {
    if (tool.function.name === 'generate_image') {
      return {
        type: tool.type,
        function: {
          name: tool.function.name,
          description: tool.function.description.replace('{image_models_info}', imageModelsInfo || '（暂无模型信息，请先调用获取模型列表）'),
          parameters: tool.function.parameters
        }
      };
    } else if (tool.function.name === 'generate_video') {
      return {
        type: tool.type,
        function: {
          name: tool.function.name,
          description: tool.function.description.replace('{video_models_info}', videoModelsInfo || '（暂无模型信息，请先调用获取模型列表）'),
          parameters: tool.function.parameters
        }
      };
    }
    return tool;
  });
}
