// =====================================================
// SQLPub 数据库操作工具函数
// TypeScript 版本
// =====================================================

import { query, getConnection } from './sql';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { User, BlogPost, Product, ApiConfig, ChatMessage } from '@/types';

// 通用查询结果类型
export type QueryResult<T = any> = T[];
export type SingleResult<T = any> = T | null;

/**
 * 解析 tags 或 features 字段
 * 支持 JSON 数组格式和逗号分隔字符串格式
 */
function parseTagsOrFeatures(value: any): string[] {
  if (!value) return [];
  
  // 如果是数组，直接返回
  if (Array.isArray(value)) {
    return value;
  }
  
  // 如果是字符串，尝试解析
  const strValue = String(value);
  
  // 尝试解析为 JSON 数组
  if (strValue.startsWith('[') && strValue.endsWith(']')) {
    try {
      return JSON.parse(strValue as unknown as string);
    } catch (error) {
      // JSON 解析失败，继续使用逗号分隔的方式
    }
  }
  
  // 使用逗号分隔
  return strValue.split(',').map(tag => tag.trim()).filter(tag => tag);
}

/**
 * 用户相关操作
 */
export const UserQueries = {
  // 查找用户（完整字段）
  async findByEmail(email: string): Promise<SingleResult<User>> {
    const results = await query(
      'SELECT * FROM _user WHERE email = ? LIMIT 1',
      [email]
    ) as any[];
    
    if (results.length === 0) return null;
    
    const user = results[0];
    return {
      ...user,
      id: user.id.toString(),
      isActive: user.is_active !== undefined ? user.is_active : true,
      createdAt: user.created_at || new Date().toISOString(),
      updatedAt: user.updated_at || new Date().toISOString(),
      emailVerified: user.emailVerified !== undefined ? user.emailVerified : false,
      mobilePhoneVerified: user.mobilePhoneVerified !== undefined ? user.mobilePhoneVerified : false,
      failedLoginAttempts: user.failed_login_attempts !== undefined ? user.failed_login_attempts : 0
    };
  },

  // 根据ID查找用户（完整字段）
  async findById(id: string): Promise<SingleResult<User>> {
    const results = await query(
      'SELECT * FROM _user WHERE id = ? LIMIT 1',
      [id]
    ) as any[];
    
    if (results.length === 0) return null;
    
    const user = results[0];
    return {
      ...user,
      id: user.id.toString(),
      isActive: user.is_active !== undefined ? user.is_active : true,
      createdAt: user.created_at || new Date().toISOString(),
      updatedAt: user.updated_at || new Date().toISOString(),
      emailVerified: user.emailVerified !== undefined ? user.emailVerified : false,
      mobilePhoneVerified: user.mobilePhoneVerified !== undefined ? user.mobilePhoneVerified : false,
      failedLoginAttempts: user.failed_login_attempts !== undefined ? user.failed_login_attempts : 0
    };
  },

  // 创建用户
  async create(userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    
    await query(
      `INSERT INTO _user (id, username, email, password, salt, avatar, sessionToken, shortId, emailVerified, mobilePhoneVerified, phoneNumber, role, is_active, failed_login_attempts, last_login_at, last_login_ip, password_changed_at, ACL)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userData.username,
        userData.email,
        userData.password,
        userData.salt || null,
        userData.avatar || null,
        userData.sessionToken || null,
        userData.shortId || null,
        userData.emailVerified !== undefined ? userData.emailVerified : false,
        userData.mobilePhoneVerified !== undefined ? userData.mobilePhoneVerified : false,
        userData.phoneNumber || null,
        userData.role || 'user',
        userData.isActive !== undefined ? userData.isActive : true,
        userData.failedLoginAttempts !== undefined ? userData.failedLoginAttempts : 0,
        userData.lastLoginAt || null,
        userData.lastLoginIp || null,
        userData.passwordChangedAt || null,
        userData.ACL || null
      ]
    );

    return {
      id,
      ...userData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as User;
  },

  // 更新用户
  async update(id: string, updates: Partial<User>): Promise<SingleResult<User>> {
    await query(
      `UPDATE _user 
       SET username = ?, avatar = ?, role = ?, is_active = ?
       WHERE id = ?`,
      [
        updates.username,
        updates.avatar || null,
        updates.role || 'user',
        updates.isActive !== undefined ? updates.isActive : true,
        id
      ]
    );

    return this.findById(id);
  },

  // 删除用户
  async delete(id: string): Promise<boolean> {
    const result = await query(
      'DELETE FROM _user WHERE id = ?',
      [id]
    ) as ResultSetHeader;
    return result.affectedRows > 0;
  },

  // 获取所有用户
  async getAll(): Promise<User[]> {
    const results = await query(
      'SELECT * FROM _user ORDER BY created_at DESC'
    ) as any[];
    
    return results.map((user: any) => ({
      ...user,
      id: user.id.toString(),
      isActive: user.is_active !== undefined ? user.is_active : true,
      createdAt: user.created_at || new Date().toISOString(),
      updatedAt: user.updated_at || new Date().toISOString(),
      emailVerified: user.emailVerified !== undefined ? user.emailVerified : false,
      mobilePhoneVerified: user.mobilePhoneVerified !== undefined ? user.mobilePhoneVerified : false,
      failedLoginAttempts: user.failed_login_attempts !== undefined ? user.failed_login_attempts : 0
    }));
  },

  // 根据ID查找用户（完整字段）
  async findByIdFull(id: string): Promise<SingleResult<User>> {
    return this.findById(id);
  },

  // 增加登录失败次数
  async incrementFailedAttempts(userId: string): Promise<void> {
    await query(
      'UPDATE _user SET failed_login_attempts = failed_login_attempts + 1 WHERE id = ?',
      [userId]
    );
  },

  // 重置登录失败次数
  async resetFailedAttempts(userId: string): Promise<void> {
    await query(
      'UPDATE _user SET failed_login_attempts = 0 WHERE id = ?',
      [userId]
    );
  },

  // 更新最后登录信息
  async updateLastLogin(userId: string, ipAddress?: string): Promise<void> {
    if (ipAddress) {
      await query(
        'UPDATE _user SET last_login_at = CURRENT_TIMESTAMP, last_login_ip = ? WHERE id = ?',
        [ipAddress, userId]
      );
    } else {
      await query(
        'UPDATE _user SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?',
        [userId]
      );
    }
  },

  // 更新密码
  async updatePassword(userId: string, newPassword: string): Promise<void> {
    await query(
      'UPDATE _user SET password = ?, password_changed_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newPassword, userId]
    );
  }
};

/**
 * 博客文章相关操作
 */
export const BlogQueries = {
  // 获取博客列表
  async getList(limit: number = 10, skip: number = 0): Promise<BlogPost[]> {
    console.log('BlogQueries.getList called with limit:', limit, 'skip:', skip, 'types:', typeof limit, typeof skip);
    
    const safeLimit = Math.max(1, Math.min(100, parseInt(limit.toString(), 10) || 10));
    const safeSkip = Math.max(0, parseInt(skip.toString(), 10) || 0);
    
    // 先获取文章列表（不带标签）- 直接拼接参数避免参数化问题
    const posts = await query(
      `SELECT * FROM blogposts
       WHERE status = '正常'
       ORDER BY id DESC 
       LIMIT ${safeLimit} OFFSET ${safeSkip}`
    ) as any[];
    
    // 如果有文章，获取标签
    if (posts.length > 0) {
      const postIds = posts.map(p => `'${p.id}'`).join(',');
      const tagRelations = await query(
        `SELECT bpt.post_id, bt.tag_name
         FROM blog_post_tags bpt
         JOIN blog_tags bt ON bpt.tag_id = bt.id
         WHERE bpt.post_id IN (${postIds})`
      ) as any[];
      
      // 将标签关联到文章
      const postTags: Record<string, string[]> = {};
      tagRelations.forEach((rel: any) => {
        if (!postTags[rel.post_id]) {
          postTags[rel.post_id] = [];
        }
        postTags[rel.post_id].push(rel.tag_name);
      });
      
      // 添加标签到文章
      return posts.map((post: any) => ({
        ...post,
        id: post.id.toString(),
        tags: postTags[post.id] || [],
        createdAt: post.created_at || new Date().toISOString(),
        updatedAt: post.updated_at || new Date().toISOString()
      }));
    }
    
    return posts.map((post: any) => ({
      ...post,
      id: post.id.toString(),
      tags: [],
      createdAt: post.created_at || new Date().toISOString(),
      updatedAt: post.updated_at || new Date().toISOString()
    }));
  },

  // 根据ID获取博客文章
  async findById(id: string): Promise<SingleResult<BlogPost>> {
    // 获取文章基本信息
    const results = await query(
      `SELECT * FROM blogposts WHERE id = '${id.replace(/'/g, "\\'")}' LIMIT 1`
    ) as any[];
    
    if (results.length === 0) return null;
    
    const post = results[0];
    
    // 获取文章标签
    const tagResults = await query(
      `SELECT bt.id, bt.tag_name
       FROM blog_post_tags bpt
       JOIN blog_tags bt ON bpt.tag_id = bt.id
       WHERE bpt.post_id = ?`,
      [id]
    ) as any[];
    
    const tags = tagResults.map(t => t.tag_name);
    
    return {
      ...post,
      id: post.id.toString(),
      tags: tags,
      createdAt: post.created_at || new Date().toISOString(),
      updatedAt: post.updated_at || new Date().toISOString()
    };
  },

  // 创建博客文章
  async create(postData: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'>): Promise<BlogPost> {
    const id = Date.now().toString();
    
    // 插入文章基本信息
    await query(
      `INSERT INTO blogposts (id, title, content, excerpt, category, author, read_time, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        postData.title,
        postData.content,
        postData.excerpt || null,
        postData.category || '技术',
        postData.author,
        postData.readTime,
        postData.published !== undefined ? (postData.published ? '正常' : '草稿') : '正常'
      ]
    );

    // 处理标签
    if (postData.tags && Array.isArray(postData.tags) && postData.tags.length > 0) {
      for (const tagName of postData.tags) {
        if (typeof tagName !== 'string' || !tagName.trim()) continue;
        
        // 检查标签是否存在
        const tagResults = await query(
          'SELECT id FROM blog_tags WHERE tag_name = ? LIMIT 1',
          [tagName.trim()]
        ) as any[];
        
        let tagId: number;
        
        if (tagResults.length === 0) {
          // 创建新标签
          const insertResult = await query(
            'INSERT INTO blog_tags (tag_name) VALUES (?)',
            [tagName.trim()]
          ) as any;
          tagId = insertResult.insertId;
        } else {
          tagId = tagResults[0].id;
        }
        
        // 创建文章-标签关联
        await query(
          'INSERT INTO blog_post_tags (post_id, tag_id) VALUES (?, ?)',
          [id, tagId]
        );
      }
    }

    return {
      id,
      ...postData
    } as BlogPost;
  },

  // 更新博客文章
  async update(id: string, updates: Partial<BlogPost>): Promise<SingleResult<BlogPost>> {
    // 更新文章基本信息
    await query(
      `UPDATE blogposts 
       SET title = ?, content = ?, excerpt = ?, category = ?, author = ?, read_time = ?, status = ?
       WHERE id = ?`,
      [
        updates.title,
        updates.content,
        updates.excerpt,
        updates.category,
        updates.author,
        updates.readTime,
        updates.published !== undefined ? (updates.published ? '正常' : '草稿') : '正常',
        id
      ]
    );

    // 处理标签更新
    if (updates.tags !== undefined) {
      // 删除旧的标签关联
      await query(
        'DELETE FROM blog_post_tags WHERE post_id = ?',
        [id]
      );

      // 创建新的标签关联
      if (Array.isArray(updates.tags) && updates.tags.length > 0) {
        for (const tagName of updates.tags) {
          if (typeof tagName !== 'string' || !tagName.trim()) continue;
          
          // 检查标签是否存在
          const tagResults = await query(
            'SELECT id FROM blog_tags WHERE tag_name = ? LIMIT 1',
            [tagName.trim()]
          ) as any[];
          
          let tagId: number;
          
          if (tagResults.length === 0) {
            // 创建新标签
            const insertResult = await query(
              'INSERT INTO blog_tags (tag_name) VALUES (?)',
              [tagName.trim()]
            ) as any;
            tagId = insertResult.insertId;
          } else {
            tagId = tagResults[0].id;
          }
          
          // 创建文章-标签关联
          await query(
            'INSERT INTO blog_post_tags (post_id, tag_id) VALUES (?, ?)',
            [id, tagId]
          );
        }
      }
    }

    return this.findById(id);
  },

  // 删除博客文章
  async delete(id: string): Promise<boolean> {
    const result = await query(
      'DELETE FROM blogposts WHERE id = ?',
      [id]
    ) as ResultSetHeader;
    return result.affectedRows > 0;
  },

  // 根据作者获取博客文章
  async getByAuthor(author: string, limit: number = 10): Promise<BlogPost[]> {
      const safeLimit = Math.max(1, Math.min(100, parseInt(limit.toString(), 10) || 10));
      const safeAuthor = author.replace(/'/g, "\\'");
      
      const posts = await query(
        `SELECT * FROM blogposts
         WHERE author = '${safeAuthor}' AND status = '正常'
         ORDER BY id DESC 
         LIMIT ${safeLimit}`
      ) as any[];
    
    return posts.map((post: any) => ({
      ...post,
      id: post.id.toString(),
      tags: Array.isArray(post.tags) ? post.tags : (post.tags ? post.tags.split(',') : []),
      createdAt: post.created_at || new Date().toISOString(),
      updatedAt: post.updated_at || new Date().toISOString()
    }));
  }
};

/**
 * 聊天消息相关操作
 */
export const ChatQueries = {
  // 保存聊天消息
  async create(messageData: Omit<ChatMessage, 'id' | 'createdAt'>): Promise<ChatMessage> {
    const id = Date.now().toString();
    
    await query(
      `INSERT INTO chat_messages (id, user_id, role, content, thinking_content, model, session_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        messageData.userId || null,
        messageData.role,
        messageData.content,
        messageData.thinkingContent || null,
        messageData.model || null,
        messageData.sessionId || null
      ]
    );

    return {
      id,
      ...messageData
    } as ChatMessage;
  },

  // 获取用户聊天历史
  async getHistory(userId: string, limit: number = 50): Promise<ChatMessage[]> {
    const results = await query(
      `SELECT * FROM chat_messages 
       WHERE user_id = ? 
       ORDER BY id DESC 
       LIMIT ?`,
      [userId, limit]
    ) as ChatMessage[];
    
    return results.map((msg: any) => ({
      ...msg,
      id: msg.id.toString(),
      createdAt: msg.createdAt || new Date().toISOString()
    }));
  },

  // 获取会话消息
  async getSessionMessages(sessionId: string): Promise<ChatMessage[]> {
    const results = await query(
      `SELECT * FROM chat_messages 
       WHERE session_id = ? 
       ORDER BY id ASC`,
      [sessionId]
    ) as ChatMessage[];
    
    return results.map((msg: any) => ({
      ...msg,
      id: msg.id.toString(),
      createdAt: msg.createdAt || new Date().toISOString()
    }));
  }
};

/**
 * 产品相关操作
 */
export const ProductQueries = {
  // 获取所有产品
  async getAll(): Promise<Product[]> {
    const results = await query(
      'SELECT * FROM products WHERE in_stock = TRUE ORDER BY id DESC'
    ) as Product[];
    
    return results.map((product: any) => ({
      ...product,
      createdAt: product.created_at || new Date().toISOString(),
      updatedAt: product.updated_at || new Date().toISOString(),
      tags: parseTagsOrFeatures(product.tags),
      features: parseTagsOrFeatures(product.features)
    }));
  },

  // 根据ID获取产品
  async findById(id: number): Promise<SingleResult<Product>> {
    const results = await query(
      'SELECT * FROM products WHERE id = ? LIMIT 1',
      [id]
    ) as Product[];
    
    if (results.length === 0) return null;
    
    const product = results[0];
    return {
      ...product,
      tags: parseTagsOrFeatures(product.tags),
      features: parseTagsOrFeatures(product.features),
      createdAt: product.created_at || new Date().toISOString(),
      updatedAt: product.updated_at || new Date().toISOString()
    } as Product;
  }
};

/**
 * API配置相关操作
 */
export const ApiQueries = {
  // 获取所有API配置
  async getAll(): Promise<ApiConfig[]> {
    const results = await query(
      'SELECT * FROM apis ORDER BY visits DESC'
    ) as ApiConfig[];
    
    return results.map((api: any) => ({
      ...api,
      tags: parseTagsOrFeatures(api.tags),
      methods: parseTagsOrFeatures(api.methods),
      createdAt: api.created_at || new Date().toISOString(),
      updatedAt: api.updated_at || new Date().toISOString()
    }));
  },

  // 根据分类获取API配置
  async getByCategory(category: string): Promise<ApiConfig[]> {
    const results = await query(
      'SELECT * FROM apis WHERE category = ? ORDER BY visits DESC',
      [category]
    ) as ApiConfig[];
    
    return results.map((api: any) => ({
      ...api,
      tags: parseTagsOrFeatures(api.tags),
      methods: parseTagsOrFeatures(api.methods),
      createdAt: api.created_at || new Date().toISOString(),
      updatedAt: api.updated_at || new Date().toISOString()
    }));
  }
};

/**
 * 数据库初始化和健康检查
 */
export const DatabaseUtils = {
  // 初始化数据库
  async initialize(): Promise<boolean> {
    try {
      console.log('🔄 正在初始化数据库...');
      
      // 测试连接
      const connection = await getConnection();
      await connection.ping();
      connection.release();
      
      // 检查必要表是否存在
      const tablesResult = await query('SHOW TABLES') as any[];
      const tableNames = tablesResult.map((t: any) => Object.values(t)[0]);
      
      const requiredTables = ['users', 'blogposts', 'chat_messages', 'products'];
      const missingTables = requiredTables.filter(t => !tableNames.includes(t));
      
      if (missingTables.length > 0) {
        console.warn('⚠️  缺少必要表:', missingTables);
        return false;
      }
      
      console.log('✅ 数据库初始化成功');
      return true;
    } catch (error) {
      console.error('❌ 数据库初始化失败:', error);
      return false;
    }
  },

  // 健康检查
  async healthCheck(): Promise<{ status: string; database: any; tables: any[] }> {
    try {
      const versionResult = await query('SELECT VERSION() as version') as any[];
      const tablesResult = await query('SHOW TABLES') as any[];
      
      return {
        status: 'healthy',
        database: {
          version: versionResult[0]?.version,
          host: process.env.SQL_HOST,
          database: process.env.SQL_DATABASE
        },
        tables: tablesResult.map((t: any) => ({
          name: Object.values(t)[0],
          status: 'active'
        }))
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        database: null,
        tables: []
      };
    }
  }
};