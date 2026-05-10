import { NextRequest } from 'next/server';

const API_KEY = 'sk_lP8NdaqOKvbNPB8n1ApyB2UQcsVwcT7B';
const BASE_URL = 'https://gen.pollinations.ai';

// TTS 模型
const TTS_MODELS = ['elevenlabs', 'qwen-tts', 'qwen-tts-instruct'];
// 音乐生成模型
const MUSIC_MODELS = ['elevenmusic', 'acestep'];
// 语音转文字模型
const STT_MODELS = ['whisper', 'scribe', 'universal-2', 'universal-3-pro'];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { model, input, voice, prompt, duration } = body;

    if (!model) {
      return Response.json({
        success: false,
        error: 'Missing required parameter',
        message: 'model参数是必需的'
      }, { status: 400 });
    }

    // 确定模型类型
    const isTTS = TTS_MODELS.includes(model);
    const isMusic = MUSIC_MODELS.includes(model);
    const isSTT = STT_MODELS.includes(model);

    // TTS 或音乐生成
    if (isTTS || isMusic) {
      if (!input && !prompt) {
        return Response.json({
          success: false,
          error: 'Missing required parameter',
          message: 'input或prompt参数是必需的'
        }, { status: 400 });
      }

      const text = input || prompt;
      let audioUrl = `${BASE_URL}/audio/${encodeURIComponent(text)}?model=${model}&key=${API_KEY}`;

      if (voice && isTTS) {
        audioUrl += `&voice=${voice}`;
      }
      if (duration) {
        audioUrl += `&duration=${duration}`;
      }

      // 调用 Pollination AI 生成音频
      const response = await fetch(audioUrl);

      if (!response.ok) {
        const errorText = await response.text();
        return Response.json({
          success: false,
          error: 'AI service error',
          message: `请求失败，状态码: ${response.status}`,
          details: errorText
        }, { status: response.status });
      }

      // 获取音频数据
      const dataBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(dataBuffer).toString('base64');
      const mimeType = response.headers.get('content-type') || 'audio/mpeg';

      return Response.json({
        success: true,
        data: {
          audioUrl: audioUrl,
          audioData: `data:${mimeType};base64,${base64Data}`,
          model: model,
          prompt: text,
          voice: voice,
          mimeType: mimeType
        },
        timestamp: new Date().toISOString()
      });
    }

    // 语音转文字
    if (isSTT) {
      if (!input) {
        return Response.json({
          success: false,
          error: 'Missing required parameter',
          message: 'input参数是必需的（音频文件URL或base64）'
        }, { status: 400 });
      }

      // 构建语音转文字请求
      const formData = new FormData();
      formData.append('model', model);
      formData.append('input', input);

      const response = await fetch(`${BASE_URL}/audio/transcriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_KEY}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        return Response.json({
          success: false,
          error: 'AI service error',
          message: `请求失败，状态码: ${response.status}`,
          details: errorText
        }, { status: response.status });
      }

      const data = await response.json();

      return Response.json({
        success: true,
        data: {
          text: data.text || data,
          model: model
        },
        timestamp: new Date().toISOString()
      });
    }

    return Response.json({
      success: false,
      error: 'Invalid model',
      message: `不支持的模型: ${model}`
    }, { status: 400 });

  } catch (error: any) {
    console.error('Audio Generation API Error:', error);
    return Response.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}