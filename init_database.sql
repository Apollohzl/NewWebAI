-- =====================================================
-- SQLPub 数据库初始化文件
-- 基于安全架构设计
-- =====================================================
-- 使用方法：
-- 1. 确保已创建数据库（hzliflow）
-- 2. 执行此文件初始化表结构
-- 3. 然后执行 import_data.sql 导入数据

-- 设置字符集
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- =====================================================
-- 删除现有表（如果需要重新初始化）
-- =====================================================
-- DROP TABLE IF EXISTS blog_post_tags;
-- DROP TABLE IF EXISTS blog_tags;
-- DROP TABLE IF EXISTS blog_posts;
-- DROP TABLE IF EXISTS api_configs;
-- DROP TABLE IF EXISTS products;
-- DROP TABLE IF EXISTS _user;

-- =====================================================
-- 用户表 (_user)
-- 采用高安全性设计：
-- - 使用 bcrypt 哈希密码（自动加盐）
-- - 存储密码哈希和盐值（bcrypt自动处理，但保留字段便于调试）
-- - 添加安全相关字段
-- =====================================================
CREATE TABLE IF NOT EXISTS _user (
  id VARCHAR(36) PRIMARY KEY COMMENT '用户唯一标识（UUID格式）',
  username VARCHAR(100) NOT NULL COMMENT '用户名',
  email VARCHAR(255) NOT NULL UNIQUE COMMENT '邮箱',
  password VARCHAR(60) NOT NULL COMMENT 'bcrypt加密密码（60字符固定长度）',
  salt VARCHAR(255) COMMENT '密码盐值（bcrypt内置，但保留此字段）',
  avatar TEXT COMMENT '头像URL',
  sessionToken VARCHAR(255) COMMENT '会话令牌',
  shortId VARCHAR(20) COMMENT '短ID',
  emailVerified BOOLEAN DEFAULT FALSE COMMENT '邮箱是否验证',
  mobilePhoneVerified BOOLEAN DEFAULT FALSE COMMENT '手机是否验证',
  phoneNumber VARCHAR(20) COMMENT '手机号码',
  role VARCHAR(20) DEFAULT 'user' COMMENT '用户角色：user/admin',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否激活',
  failed_login_attempts INT DEFAULT 0 COMMENT '登录失败次数',
  last_login_at DATETIME COMMENT '最后登录时间',
  last_login_ip VARCHAR(50) COMMENT '最后登录IP',
  password_changed_at DATETIME COMMENT '密码最后修改时间',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  ACL TEXT COMMENT '访问控制列表',
  INDEX idx_email (email),
  INDEX idx_username (username),
  INDEX idx_shortId (shortId),
  INDEX idx_is_active (is_active),
  INDEX idx_role (role),
  INDEX idx_created_at (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- =====================================================
-- 邮箱验证临时表 (email_verification)
-- 用于存储验证码和验证令牌，支持账户激活、密码重置等场景
-- =====================================================
CREATE TABLE IF NOT EXISTS email_verification (
  id VARCHAR(36) PRIMARY KEY COMMENT '记录ID（UUID格式）',
  email VARCHAR(255) NOT NULL COMMENT '目标邮箱',
  token VARCHAR(64) NOT NULL UNIQUE COMMENT '验证令牌',
  code VARCHAR(6) NOT NULL COMMENT '6位验证码',
  type VARCHAR(20) DEFAULT 'register' COMMENT '验证类型：register/reset_password',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_email (email),
  INDEX idx_token (token),
  INDEX idx_created_at (created_at DESC),
  INDEX idx_email_type (email, type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='邮箱验证临时表';

-- =====================================================
-- 博客文章表 (blog_posts)
-- =====================================================
CREATE TABLE IF NOT EXISTS blog_posts (
  id VARCHAR(36) PRIMARY KEY COMMENT '文章ID（UUID格式）',
  title VARCHAR(500) NOT NULL COMMENT '文章标题',
  content TEXT NOT NULL COMMENT '文章内容',
  excerpt TEXT COMMENT '文章摘要',
  category VARCHAR(100) COMMENT '分类',
  author VARCHAR(255) COMMENT '作者',
  readTime VARCHAR(50) COMMENT '阅读时间',
  published TINYINT(1) DEFAULT 1 COMMENT '是否发布',
  ACL TEXT COMMENT '访问控制列表',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_category (category),
  INDEX idx_author (author),
  INDEX idx_published (published),
  INDEX idx_created_at (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='博客文章表';

-- =====================================================
-- 博客标签表 (blog_tags)
-- =====================================================
CREATE TABLE IF NOT EXISTS blog_tags (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '标签ID',
  tag_name VARCHAR(100) NOT NULL UNIQUE COMMENT '标签名称',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX idx_tag_name (tag_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='博客标签表';

-- =====================================================
-- 博客文章标签关联表 (blog_post_tags)
-- =====================================================
CREATE TABLE IF NOT EXISTS blog_post_tags (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT '关联ID',
  post_id VARCHAR(36) NOT NULL COMMENT '文章ID',
  tag_id INT NOT NULL COMMENT '标签ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES blog_tags(id) ON DELETE CASCADE,
  UNIQUE KEY uk_post_tag (post_id, tag_id),
  INDEX idx_post_id (post_id),
  INDEX idx_tag_id (tag_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='博客文章标签关联表';

-- =====================================================
-- API配置表 (apis)
-- =====================================================
CREATE TABLE IF NOT EXISTS apis (
  id VARCHAR(36) PRIMARY KEY COMMENT 'API ID（UUID格式）',
  name VARCHAR(255) NOT NULL COMMENT 'API名称',
  name_v2 VARCHAR(255) NOT NULL COMMENT 'API名称_v2',
  description TEXT COMMENT 'API描述',
  category VARCHAR(100) COMMENT '分类',
  tags JSON COMMENT '标签数组',
  requestUrl VARCHAR(500) COMMENT '请求URL',
  methods JSON COMMENT '支持的方法数组',
  icon VARCHAR(50) COMMENT '图标',
  status VARCHAR(50) DEFAULT '正常' COMMENT '状态',
  visits INT DEFAULT 0 COMMENT '访问次数',
  ACL TEXT COMMENT '访问控制列表',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_category (category),
  INDEX idx_status (status),
  INDEX idx_visits (visits DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API配置表';

-- =====================================================
-- API参数配置表 (api_config)
-- =====================================================
CREATE TABLE IF NOT EXISTS api_config (
  api_name VARCHAR(255) PRIMARY KEY COMMENT 'API名称',
  params JSON COMMENT 'API参数配置',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API参数配置表';

-- =====================================================
-- 产品表 (products)
-- =====================================================
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(36) PRIMARY KEY COMMENT '产品ID（UUID格式）',
  name VARCHAR(255) NOT NULL COMMENT '产品名称',
  description TEXT COMMENT '产品描述',
  price DECIMAL(10,2) NOT NULL COMMENT '当前价格',
  originalPrice DECIMAL(10,2) COMMENT '原价',
  category VARCHAR(100) COMMENT '分类',
  tags JSON COMMENT '标签数组',
  features JSON COMMENT '功能特性数组',
  image TEXT COMMENT '产品图片',
  rating DECIMAL(3,2) DEFAULT 0.00 COMMENT '评分',
  in_stock BOOLEAN DEFAULT TRUE COMMENT '是否有库存',
  ACL TEXT COMMENT '访问控制列表',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_category (category),
  INDEX idx_price (price),
  INDEX idx_rating (rating DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='产品表';

-- =====================================================
-- 聊天消息表 (chat_messages)
-- =====================================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id VARCHAR(36) PRIMARY KEY COMMENT '消息ID（UUID格式）',
  user_id VARCHAR(36) COMMENT '用户ID',
  role VARCHAR(20) NOT NULL COMMENT '角色：user/assistant/system',
  content TEXT NOT NULL COMMENT '消息内容',
  thinking_content TEXT COMMENT '思考内容',
  model VARCHAR(100) COMMENT '使用的模型',
  session_id VARCHAR(36) COMMENT '会话ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX idx_user_id (user_id),
  INDEX idx_session_id (session_id),
  INDEX idx_created_at (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='聊天消息表';

-- =====================================================
-- 用户图片表 (user_images)
-- 用于存储用户上传的图片（支持本地数据库存储和GitHub存储）
-- =====================================================
CREATE TABLE IF NOT EXISTS user_images (
  id VARCHAR(16) PRIMARY KEY COMMENT '图片哈希ID（8-16位随机字符串）',
  image_data LONGTEXT COMMENT '图片base64数据（存储在数据库中）',
  storage_type VARCHAR(20) DEFAULT 'database' COMMENT '存储类型：database/github',
  github_url TEXT COMMENT 'GitHub原始链接（备用）',
  proxy_url TEXT NOT NULL COMMENT '代理链接（通过我们的API访问）',
  original_name VARCHAR(255) COMMENT '原始文件名',
  file_size INT COMMENT '文件大小（字节）',
  mime_type VARCHAR(100) COMMENT '文件MIME类型',
  uploader_ip VARCHAR(50) COMMENT '上传者IP',
  views INT DEFAULT 0 COMMENT '访问次数',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX idx_id (id),
  INDEX idx_created_at (created_at DESC),
  INDEX idx_views (views DESC),
  INDEX idx_storage_type (storage_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户图片表';

-- =====================================================
-- 广告投放位置表 (ad_placements)
-- 定义网站各页面的广告位置
-- =====================================================
CREATE TABLE IF NOT EXISTS ad_placements (
  id VARCHAR(50) PRIMARY KEY COMMENT '位置ID，如home_header、blog_sidebar等',
  name VARCHAR(100) NOT NULL COMMENT '位置名称',
  description TEXT COMMENT '位置描述',
  page VARCHAR(100) NOT NULL COMMENT '所属页面',
  position VARCHAR(50) NOT NULL COMMENT '位置类型：header/sidebar/footer/content',
  max_ads INT DEFAULT 1 COMMENT '该位置最多显示广告数',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_page (page),
  INDEX idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='广告投放位置表';

-- =====================================================
-- 广告表 (ads)
-- 存储广告内容
-- =====================================================
CREATE TABLE IF NOT EXISTS ads (
  id VARCHAR(36) PRIMARY KEY COMMENT '广告ID（UUID格式）',
  title VARCHAR(255) NOT NULL COMMENT '广告标题',
  description TEXT COMMENT '广告描述',
  link_url TEXT NOT NULL COMMENT '广告链接',
  image_url TEXT COMMENT '广告图片URL',
  ad_type VARCHAR(50) DEFAULT 'banner' COMMENT '广告类型：banner/text/image/video',
  placement_id VARCHAR(50) COMMENT '投放位置ID',
  priority INT DEFAULT 0 COMMENT '优先级（数字越大越优先）',
  start_time DATETIME COMMENT '开始时间',
  end_time DATETIME COMMENT '结束时间',
  is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
  is_premium BOOLEAN DEFAULT FALSE COMMENT '是否为高级广告',
  views INT DEFAULT 0 COMMENT '展示次数',
  clicks INT DEFAULT 0 COMMENT '点击次数',
  ctr DECIMAL(5,2) DEFAULT 0.00 COMMENT '点击率',
  advertiser_name VARCHAR(255) COMMENT '广告商名称',
  advertiser_email VARCHAR(255) COMMENT '广告商邮箱',
  budget DECIMAL(10,2) COMMENT '广告预算',
  spent DECIMAL(10,2) DEFAULT 0.00 COMMENT '已花费',
  created_by VARCHAR(36) COMMENT '创建者用户ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_placement (placement_id),
  INDEX idx_is_active (is_active),
  INDEX idx_priority (priority DESC),
  INDEX idx_start_end_time (start_time, end_time),
  INDEX idx_created_at (created_at DESC),
  FOREIGN KEY (placement_id) REFERENCES ad_placements(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='广告表';

-- =====================================================
-- 广告点击记录表 (ad_clicks)
-- 记录每次广告点击详情
-- =====================================================
CREATE TABLE IF NOT EXISTS ad_clicks (
  id VARCHAR(36) PRIMARY KEY COMMENT '点击记录ID（UUID格式）',
  ad_id VARCHAR(36) NOT NULL COMMENT '广告ID',
  user_id VARCHAR(36) COMMENT '用户ID（已登录）',
  ip_address VARCHAR(50) COMMENT 'IP地址',
  user_agent TEXT COMMENT '用户代理',
  referrer TEXT COMMENT '来源页面',
  clicked_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '点击时间',
  INDEX idx_ad_id (ad_id),
  INDEX idx_user_id (user_id),
  INDEX idx_clicked_at (clicked_at DESC),
  FOREIGN KEY (ad_id) REFERENCES ads(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='广告点击记录表';

-- =====================================================
-- 广告展示记录表 (ad_impressions)
-- 记录广告展示（可选，用于详细统计）
-- =====================================================
CREATE TABLE IF NOT EXISTS ad_impressions (
  id VARCHAR(36) PRIMARY KEY COMMENT '展示记录ID（UUID格式）',
  ad_id VARCHAR(36) NOT NULL COMMENT '广告ID',
  user_id VARCHAR(36) COMMENT '用户ID（已登录）',
  ip_address VARCHAR(50) COMMENT 'IP地址',
  user_agent TEXT COMMENT '用户代理',
  page_url TEXT COMMENT '页面URL',
  viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '展示时间',
  INDEX idx_ad_id (ad_id),
  INDEX idx_user_id (user_id),
  INDEX idx_viewed_at (viewed_at DESC),
  FOREIGN KEY (ad_id) REFERENCES ads(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='广告展示记录表';

-- =====================================================
-- 初始化广告位置数据
-- =====================================================
INSERT INTO ad_placements (id, name, description, page, position, max_ads) VALUES
  ('home_header', '首页顶部横幅', '首页顶部的横幅广告位置', 'home', 'header', 1),
  ('home_sidebar', '首页侧边栏', '首页侧边栏广告位置', 'home', 'sidebar', 3),
  ('home_footer', '首页底部', '首页底部广告位置', 'home', 'footer', 2),
  ('blog_header', '博客页顶部', '博客页面顶部广告', 'blog', 'header', 1),
  ('blog_sidebar', '博客侧边栏', '博客页面侧边栏广告', 'blog', 'sidebar', 2),
  ('blog_content', '博客内容中', '博客文章内容中的广告', 'blog', 'content', 1),
  ('ai_tools_header', 'AI工具页顶部', 'AI工具页面顶部广告', 'ai-tools', 'header', 1),
  ('ai_tools_sidebar', 'AI工具页侧边栏', 'AI工具页面侧边栏广告', 'ai-tools', 'sidebar', 2),
  ('chat_sidebar', '聊天页侧边栏', '聊天页面侧边栏广告', 'chat', 'sidebar', 2),
  ('api_docs_sidebar', 'API文档页侧边栏', 'API文档页面侧边栏广告', 'api-docs', 'sidebar', 2)
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- =====================================================
-- 验证表创建成功
-- =====================================================
SELECT '数据库初始化完成' as status, NOW() as current_time;

-- 显示所有表
SHOW TABLES;

-- =====================================================
-- 表结构说明
-- =====================================================
-- _user: 用户表，存储用户账户信息（采用bcrypt密码加密）
-- email_verification: 邮箱验证临时表，存储验证码和令牌
-- blog_posts: 博客文章表，存储文章内容
-- blog_tags: 博客标签表，存储所有标签
-- blog_post_tags: 文章-标签关联表，多对多关系
-- apis: API配置表，存储API接口信息
-- api_config: API参数配置表
-- products: 产品表，存储产品信息
-- chat_messages: 聊天消息表，存储聊天记录
-- user_images: 用户图片表，存储GitHub图片URL映射
-- ad_placements: 广告投放位置表，定义各页面广告位置
-- ads: 广告表，存储广告内容和统计数据
-- ad_clicks: 广告点击记录表，详细记录每次点击
-- ad_impressions: 广告展示记录表，详细记录每次展示

-- =====================================================
-- 安全注意事项
-- =====================================================
-- 1. 用户密码使用 bcrypt 算法加密，自动加盐
-- 2. 所有表都使用 utf8mb4 字符集，支持 emoji
-- 3. 创建时间和更新时间自动管理
-- 4. JSON 字段用于存储数组类型数据
-- 5. 已添加必要的索引优化查询性能
-- 6. 外键约束确保数据完整性
-- 7. 登录失败次数记录用于账户锁定
-- 8. 密码修改时间用于安全检查
-- 9. 图片URL通过代理访问，隐藏真实GitHub链接
