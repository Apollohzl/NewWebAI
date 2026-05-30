import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/sql';

async function getGitHubDownloadUrl(owner: string, repo: string, path: string, branch: string = 'main'): Promise<string> {
  const token = process.env.GITHUB_TOKEN;
  
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`;
  
  console.log('正在获取GitHub下载链接:', { owner, repo, path, branch, url });
  
  const headers: HeadersInit = {
    'Accept': 'application/vnd.github.v3+json'
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(url, { headers });
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error('GitHub API错误:', {
      status: response.status,
      url,
      error: errorText
    });
    throw new Error(`GitHub API error: ${response.status}`);
  }
  
  const data = await response.json();
  console.log('GitHub API响应成功，download_url:', data.download_url);
  return data.download_url;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ hash: string }> }
) {
  try {
    const { hash } = await params;

    if (!hash || hash.length < 5 || hash.length > 20) {
      return NextResponse.json(
        { error: '无效的图片ID' },
        { status: 400 }
      );
    }

    const results = await query(
      'SELECT * FROM user_images WHERE id = ? LIMIT 1',
      [String(hash)]
    );

    if (!results || results.length === 0) {
      return NextResponse.json(
        { error: '图片不存在' },
        { status: 404 }
      );
    }

    const imageRecord = results[0] as any;

    await query(
      'UPDATE user_images SET views = views + 1 WHERE id = ?',
      [String(hash)]
    );

    if (imageRecord.github_path) {
      const pathParts = imageRecord.github_path.split('/');
      
      console.log('解析github_path:', {
        fullPath: imageRecord.github_path,
        parts: pathParts
      });
      
      if (pathParts.length >= 3) {
        const owner = pathParts[0];
        const repo = pathParts[1];
        const filePath = pathParts.slice(2).join('/');
        
        console.log('提取的信息:', { owner, repo, filePath });
        
        try {
          const downloadUrl = await getGitHubDownloadUrl(owner, repo, filePath);
          const imageResponse = await fetch(downloadUrl);

          if (!imageResponse.ok) {
            console.error('下载图片失败:', {
              status: imageResponse.status,
              downloadUrl
            });
            return NextResponse.json(
              { error: '获取图片失败' },
              { status: 500 }
            );
          }

          const imageBuffer = await imageResponse.arrayBuffer();

          return new NextResponse(imageBuffer, {
            status: 200,
            headers: {
              'Content-Type': imageRecord.mime_type || 'image/png',
              'Cache-Control': 'public, max-age=31536000, immutable',
              'Content-Disposition': `inline; filename="${imageRecord.original_name || hash}"`,
              'X-Image-ID': hash
            }
          });
        } catch (githubError: any) {
          console.error('GitHub获取图片失败:', githubError);
          return NextResponse.json(
            { error: `从GitHub获取图片失败: ${githubError.message}` },
            { status: 500 }
          );
        }
      }
    }

    if (imageRecord.image_data) {
      const imageBuffer = Buffer.from(imageRecord.image_data, 'base64');

      return new NextResponse(imageBuffer, {
        status: 200,
        headers: {
          'Content-Type': imageRecord.mime_type || 'image/png',
          'Cache-Control': 'public, max-age=31536000, immutable',
          'Content-Disposition': `inline; filename="${imageRecord.original_name || hash}"`,
          'Content-Length': imageBuffer.length.toString(),
          'X-Image-ID': hash
        }
      });
    }

    return NextResponse.json(
      { error: '图片数据不可用' },
      { status: 500 }
    );
  } catch (error: any) {
    console.error('图片获取错误:', error);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}
