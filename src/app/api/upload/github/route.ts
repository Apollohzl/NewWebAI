import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_OWNER = process.env.GITHUB_OWNER || 'Apollohzl';
const GITHUB_REPO = process.env.GITHUB_REPO || 'UserImg';
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';
const GITHUB_FOLDER = process.env.GITHUB_FOLDER || 'upphotos';

function generateHashId(length: number = 10): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

async function isHashExists(hash: string): Promise<boolean> {
  try {
    const results = await query('SELECT id FROM user_images WHERE id = ?', [hash]);
    return results.length > 0;
  } catch {
    return false;
  }
}

async function generateUniqueHash(): Promise<string> {
  let hash = generateHashId(10);
  let attempts = 0;
  while (await isHashExists(hash) && attempts < 100) {
    hash = generateHashId(10 + Math.floor(attempts / 10));
    attempts++;
  }
  if (attempts >= 100) {
    throw new Error('无法生成唯一哈希ID');
  }
  return hash;
}

async function uploadToGitHub(file: File, fileName: string): Promise<string> {
  if (!GITHUB_TOKEN) {
    throw new Error('GitHub Token 未配置');
  }

  const arrayBuffer = await file.arrayBuffer();
  const base64Content = Buffer.from(arrayBuffer).toString('base64');

  const path = `${GITHUB_FOLDER}/${fileName}`;
  const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${path}`;

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${GITHUB_TOKEN}`,
      'Content-Type': 'application/json',
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    body: JSON.stringify({
      message: `Upload image: ${fileName}`,
      content: base64Content,
      branch: GITHUB_BRANCH
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'GitHub 上传失败');
  }

  const data = await response.json();
  return data.content.download_url;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { success: false, error: '请选择文件' },
        { status: 400 }
      );
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { success: false, error: '只支持图片文件' },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: '文件大小不能超过 10MB' },
        { status: 400 }
      );
    }

    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const ext = file.name.split('.').pop() || 'png';
    const fileName = `${timestamp}_${randomStr}.${ext}`;

    const githubUrl = await uploadToGitHub(file, fileName);

    const hashId = await generateUniqueHash();

    const proxyUrl = `https://hzliflow.ken520.top/api/cors?url=${encodeURIComponent(githubUrl)}`;
    const shortUrl = `https://hzliflow.ken520.top/img/${hashId}`;

    const clientIp = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    await query(
      `INSERT INTO user_images (id, github_url, proxy_url, original_name, file_size, mime_type, uploader_ip)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [hashId, githubUrl, proxyUrl, file.name, file.size, file.type, clientIp]
    );

    return NextResponse.json({
      success: true,
      data: {
        id: hashId,
        url: shortUrl,
        githubUrl: githubUrl,
        originalName: file.name,
        fileSize: file.size,
        mimeType: file.type
      }
    });
  } catch (error: any) {
    console.error('GitHub 上传错误:', error);
    return NextResponse.json(
      { success: false, error: error.message || '上传失败' },
      { status: 500 }
    );
  }
}
