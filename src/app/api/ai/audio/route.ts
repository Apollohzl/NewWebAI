import { NextRequest } from 'next/server';
import { AI_GATEWAY_BASE } from '@/lib/ai-gateway';
import { getSharedAiKey } from '@/lib/ai-keys';

const BASE_URL = AI_GATEWAY_BASE;

// TTS 模型
const TTS_MODELS = ['elevenlabs', 'qwen-tts', 'qwen-tts-instruct'];
// 音乐生成模型
const MUSIC_MODELS = ['elevenmusic', 'acestep'];
// 语音转文字模型
const STT_MODELS = ['whisper', 'scribe', 'universal-2', 'universal-3-pro'];

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const text = searchParams.get('text');
  const model = searchParams.get('model') || 'elevenlabs';
  const voice = searchParams.get('voice') || 'alloy';
  const speed = searchParams.get('speed');
  const response_format = searchParams.get('response_format') || 'mp3';
  const temperature = searchParams.get('temperature');
  const seed = searchParams.get('seed');
  const duration = searchParams.get('duration');
  const input = searchParams.get('input');
  
  try {
    // 确定模式
    const isTTS = TTS_MODELS.includes(model);
    const isMusic = MUSIC_MODELS.includes(model);
    const isSTT = STT_MODELS.includes(model);

    if (isTTS) {
      // TTS 模式
      if (!text) {
        return Response.json({
          success: false,
          error: 'Missing required parameter',
          message: 'text参数是必需的'
        }, { status: 400 });
      }

      // 构建 TTS URL
      let audioUrl = `${BASE_URL}/audio/${encodeURIComponent(text)}?key=${(await getSharedAiKey()) || ''}&model=${model}`;
      
      if (voice) audioUrl += `&voice=${voice}`;
      if (speed) audioUrl += `&speed=${speed}`;
      if (response_format) audioUrl += `&response_format=${response_format}`;
      if (temperature) audioUrl += `&temperature=${temperature}`;
      if (seed) audioUrl += `&seed=${seed}`;

      // 调用 AI 服务生成音频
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
          text: text,
          voice: voice,
          speed: speed,
          response_format: response_format,
          temperature: temperature,
          seed: seed,
          mimeType: mimeType
        },
        timestamp: new Date().toISOString()
      });
    } else if (isMusic) {
      // 音乐生成模式
      if (!text && !input) {
        return Response.json({
          success: false,
          error: 'Missing required parameter',
          message: 'text或input参数是必需的'
        }, { status: 400 });
      }

      const prompt = (text || input) || '';

      // 构建音乐生成 URL
      let audioUrl = `${BASE_URL}/audio/${encodeURIComponent(prompt)}?key=${(await getSharedAiKey()) || ''}&model=${model}`;
      
      if (duration) audioUrl += `&duration=${duration}`;
      if (seed) audioUrl += `&seed=${seed}`;
      if (temperature) audioUrl += `&temperature=${temperature}`;

      // 调用 AI 服务生成音乐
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
          text: prompt,
          duration: duration,
          seed: seed,
          temperature: temperature,
          mimeType: mimeType
        },
        timestamp: new Date().toISOString()
      });
    } else if (isSTT) {
      // STT 模式 - 使用 POST 方法
      return Response.json({
        success: false,
        error: 'Method not allowed',
        message: '语音转文字请使用 POST 方法'
      }, { status: 405 });
    } else {
      return Response.json({
        success: false,
        error: 'Invalid model',
        message: `不支持的模型: ${model}`
      }, { status: 400 });
    }

  } catch (error: any) {
    console.error('Audio API Error:', error);
    return Response.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      model = 'elevenlabs',
      text,
      input,
      voice,
      speed,
      response_format = 'mp3',
      temperature,
      seed,
      duration,
      // OpenAI 兼容格式
      voice_id,
      output_format,
      stability,
      similarity_boost,
      style,
      use_speaker_boost
    } = body;

    // 确定模式
    const isTTS = TTS_MODELS.includes(model);
    const isMusic = MUSIC_MODELS.includes(model);
    const isSTT = STT_MODELS.includes(model);

    if (isTTS) {
      // TTS 模式
      const prompt = text || input;
      if (!prompt) {
        return Response.json({
          success: false,
          error: 'Missing required parameter',
          message: 'text或input参数是必需的'
        }, { status: 400 });
      }

      // 使用 voice_id 作为备选参数
      const selectedVoice = voice || voice_id || 'alloy';
      const format = response_format || output_format || 'mp3';

      // 构建 TTS URL
      let audioUrl = `${BASE_URL}/audio/${encodeURIComponent(prompt)}?key=${(await getSharedAiKey()) || ''}&model=${model}`;
      
      if (selectedVoice) audioUrl += `&voice=${selectedVoice}`;
      if (speed) audioUrl += `&speed=${speed}`;
      if (format) audioUrl += `&response_format=${format}`;
      if (temperature) audioUrl += `&temperature=${temperature}`;
      if (seed) audioUrl += `&seed=${seed}`;
      if (stability) audioUrl += `&stability=${stability}`;
      if (similarity_boost) audioUrl += `&similarity_boost=${similarity_boost}`;
      if (style) audioUrl += `&style=${style}`;
      if (use_speaker_boost !== undefined) audioUrl += `&use_speaker_boost=${use_speaker_boost}`;

      // 调用 AI 服务生成音频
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
          text: prompt,
          voice: selectedVoice,
          speed: speed,
          response_format: format,
          temperature: temperature,
          seed: seed,
          stability: stability,
          similarity_boost: similarity_boost,
          style: style,
          use_speaker_boost: use_speaker_boost,
          mimeType: mimeType
        },
        timestamp: new Date().toISOString(),
        method: 'POST'
      });
    } else if (isMusic) {
      // 音乐生成模式
      const prompt = text || input;
      if (!prompt) {
        return Response.json({
          success: false,
          error: 'Missing required parameter',
          message: 'text或input参数是必需的'
        }, { status: 400 });
      }

      // 构建音乐生成 URL
      let audioUrl = `${BASE_URL}/audio/${encodeURIComponent(prompt)}?key=${(await getSharedAiKey()) || ''}&model=${model}`;
      
      if (duration) audioUrl += `&duration=${duration}`;
      if (seed) audioUrl += `&seed=${seed}`;
      if (temperature) audioUrl += `&temperature=${temperature}`;
      if (style) audioUrl += `&style=${encodeURIComponent(style)}`;

      // 调用 AI 服务生成音乐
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
          text: prompt,
          duration: duration,
          seed: seed,
          temperature: temperature,
          style: style,
          mimeType: mimeType
        },
        timestamp: new Date().toISOString(),
        method: 'POST'
      });
    } else if (isSTT) {
      // STT 模式
      const audioInput = input || body.audio;
      if (!audioInput) {
        return Response.json({
          success: false,
          error: 'Missing required parameter',
          message: 'input或audio参数是必需的'
        }, { status: 400 });
      }

      // 构建语音转文字请求 - 使用 OpenAI 兼容格式
      let sttUrl = `${BASE_URL}/v1/audio/transcriptions`;
      
      // 对于文件上传，需要构建 multipart/form-data
      if (audioInput.startsWith('data:')) {
        // 处理 base64 音频
        const [header, data] = audioInput.split(',');
        const mimeType = header.match(/data:([^;]+);/)?.[1] || 'audio/wav';
        const format = response_format || 'json';
        
        const formData = new FormData();
        formData.append('model', model);
        // 将 base64 转换为 Blob
        const binaryData = Buffer.from(data, 'base64');
        const blob = new Blob([binaryData], { type: mimeType });
        formData.append('file', blob as any, `audio.${mimeType.split('/')[1]}`);
        formData.append('response_format', format);
        
        const response = await fetch(sttUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${(await getSharedAiKey()) || ''}`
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

        const result = await response.json();
        return Response.json({
          success: true,
          data: {
            text: result.text,
            model: model,
            response_format: format,
            raw_result: result
          },
          timestamp: new Date().toISOString(),
          method: 'POST'
        });
      } else {
        // 对于 URL 输入
        return Response.json({
          success: false,
          error: 'Not implemented',
          message: 'URL 输入暂不支持，请上传音频文件'
        }, { status: 501 });
      }
    } else {
      return Response.json({
        success: false,
        error: 'Invalid model',
        message: `不支持的模型: ${model}`
      }, { status: 400 });
    }

  } catch (error: any) {
    console.error('Audio API Error:', error);
    return Response.json({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, { status: 500 });
  }
}
