import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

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

async function getGitHubDownloadUrl(owner: string, repo: string, path: string, branch: string = 'main'): Promise<string> {
  const token = process.env.GITHUB_TOKEN;
  
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`;
  
  const headers: HeadersInit = {
    'Accept': 'application/vnd.github.v3+json'
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(url, { headers });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }
  
  const data = await response.json();
  return data.download_url;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const username = formData.get('username') as string;
    const id = formData.get('id') as string;
    const email = formData.get('email') as string;
    const file = formData.get('file') as File;

    if (!username || !id || !email || !file) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数' },
        { status: 400 }
      );
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { success: false, error: '只支持图片文件' },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: '头像大小不能超过 5MB' },
        { status: 400 }
      );
    }

    const userResults = await query(
      'SELECT * FROM _user WHERE id = ? AND username = ? AND email = ?',
      [String(id), username, email]
    );

    if (!userResults || userResults.length === 0) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 }
      );
    }

    if (userResults.length > 1) {
      return NextResponse.json(
        { success: false, error: '用户数据异常，请联系管理员' },
        { status: 500 }
      );
    }

    const githubToken = process.env.GITHUB_TOKEN;
    const githubOwner = process.env.GITHUB_OWNER || 'Apollohzl';
    const githubRepo = process.env.GITHUB_REPO || 'UserImg';
    const githubBranch = process.env.GITHUB_BRANCH || 'main';
    const githubFolder = 'avatars';

    if (!githubToken) {
      return NextResponse.json(
        { success: false, error: 'GitHub Token 未配置' },
        { status: 500 }
      );
    }

    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const ext = file.name.split('.').pop() || 'png';
    const fileName = `avatar_${timestamp}_${randomStr}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const base64Content = Buffer.from(arrayBuffer).toString('base64');

    const path = `${githubFolder}/${fileName}`;
    const url = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents/${path}`;

    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${githubToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: JSON.stringify({
        message: `Update avatar: ${fileName}`,
        content: base64Content,
        branch: githubBranch
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'GitHub 上传失败');
    }

    const data = await response.json();
    
    const hashId = await generateUniqueHash();
    const shortUrl = `https://hzliflow.ken520.top/img/${hashId}`;
    
    const githubPath = `${githubOwner}/${githubRepo}/${path}`;

    console.log('存储github_path:', githubPath);

    const clientIp = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    await query(
      `INSERT INTO user_images (id, github_path, proxy_url, original_name, file_size, mime_type, uploader_ip, storage_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [hashId, githubPath, shortUrl, file.name, file.size, file.type, clientIp, 'github']
    );

    await query(
      'UPDATE _user SET avatar = ? WHERE id = ?',
      [String(shortUrl), String(id)]
    );

    return NextResponse.json({
      success: true,
      data: {
        avatar: shortUrl,
        hashId: hashId,
        message: '头像上传成功'
      }
    });
  } catch (error: any) {
    console.error('头像上传错误:', error);
    return NextResponse.json(
      { success: false, error: error.message || '上传失败' },
      { status: 500 }
    );
  }
}
