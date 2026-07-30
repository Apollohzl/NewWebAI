# NewWebAI 桌面端 BYOP 集成方案与调用文档

> 本文档供"另一个 AI / 开发者"照此实现桌面端应用的 Pollinations BYOP（Bring Your Own Pollen）授权与 AI 调用功能。
> 所有端点、参数、请求格式均来自线上网站 `hzliflow.ken520.top` 已验证的实现，可直接照搬。

---

## 1. 目标与背景

桌面端应用要让用户**用自己的 Pollinations 余额**调用 AI（对话 / 绘画 / 视频 / 音频）。

约束：
- **必须复用网站的回调地址** `https://hzliflow.ken520.top/vpet`（该地址已在 Pollinations App Key 上登记，不能再加别的）。
- 桌面端没有 URL 端点，无法直接接收 OAuth 回跳。
- 用户数据存在桌面端本地（OS 安全存储），不依赖网站数据库。

解决方案：**授权码 + PKCE 流程**，网站回调页作为"桥"，把 Pollinations 返回的**一次性授权码**通过**自定义 URI Scheme 深链**转发回桌面端；桌面端用本地持有的 PKCE 验证码去 Pollinations 换取长效 `sk_` 令牌。

> 为什么不用更简单的 Fragment Flow？Fragment Flow 会把长效 `sk_` 直接放进深链 URL，任何注册了同协议的程序都能截获。授权码 + PKCE 只让**一次性、10 分钟过期、单次使用**的 code 经过深链，长效密钥由桌面端单独换取并加密存储，安全性最高。PKCE 保证即使 code 被截获，没有验证码也无法换令牌。

---

## 2. 整体架构

```
┌─────────────┐  1.打开浏览器授权URL(PKCE)   ┌────────────────────┐
│             │ ───────────────────────────► │ enter.pollinations │
│  桌面端应用  │                              │   .ai/authorize    │
│             │  2.用户GitHub登录+授权         │                    │
│  (持有       │ ◄──── 3.回跳 ─────────────── │                    │
│   code_      │      https://hzliflow.       │                    │
│   verifier)  │      ken520.top/vpet         └────────────────────┘
│             │              │
│             │  4.网站回调页检测到 ?code=
│             │     转发深链 newwebai://auth?code=...&state=...
│             │ ◄────────────┘
│             │  5.桌面端收到code,校验state
│             │  6.用code+verifier换sk_令牌
│             │     POST enter.pollinations.ai/api/oauth/token
│             │  7.加密存储sk_,调AI API
└─────────────┘
```

**三段式角色：**
| 角色 | 职责 |
|---|---|
| 桌面端应用 | 生成 PKCE、打开浏览器、接收深链、换令牌、存储、调 AI |
| 网站回调页 `https://hzliflow.ken520.top/vpet` | 检测 `?code=`，转发深链到 `newwebai://auth`（**已实现，无需你改**） |
| Pollinations | `/authorize` 授权、`/api/oauth/token` 换令牌、`gen.pollinations.ai` 调 AI |

---

## 3. 前置准备

### 3.1 App Key（已就绪）
```
client_id (publishable App Key) = pk_DLTGCv4DSAzFHLZ7
```
- 这是公开密钥，可硬编码进桌面端，安全。
- 已在 Pollinations 登记的 Redirect URI：`https://hzliflow.ken520.top/vpet`（线上）+ `http://localhost:3210/vpet`（本地开发）。
- **桌面端发起授权时 redirect_uri 必须填 `https://hzliflow.ken520.top/vpet`**（生产）。

### 3.2 网站回调桥接（已实现）
网站 `/vpet` 页已加入桌面端桥接逻辑：
- 当 URL 带 `?code=...&state=...`（授权码流回跳）→ 自动跳转深链 `newwebai://auth?code=...&state=...`，并显示"正在返回桌面应用"过渡屏。
- 当 URL 带 `#api_key=...`（网站自身 Fragment Flow）→ 走网站本地存储逻辑。
- 两种流互不干扰，靠回跳内容（查询串 vs 碎片）自动区分。

### 3.3 桌面端自定义 URI Scheme（必须实现）
桌面端必须注册协议 `newwebai://`，使 OS 能把 `newwebai://auth?code=...` 唤起本应用。各平台注册方式见第 10 节。

> 协议名固定为 `newwebai`（与网站桥接代码一致）。如需改名，需同时改网站 `src/lib/vpet/byop.ts` 的 `DESKTOP_REDIRECT_SCHEME` 并重新部署。

---

## 4. 授权流程详解（Auth Code + PKCE）

### Step 1 — 生成 PKCE 与 state（桌面端本地）

```
code_verifier  = 随机字符串，43~128 位，字符集 [A-Z a-z 0-9 - . _ ~]
code_challenge = base64url( SHA256(code_verifier) )   // 去掉末尾 = 填充
state          = 随机字符串（16 字节十六进制），防 CSRF
```

- `code_verifier` 与 `state` **必须存内存**（用于换码与校验），不能丢。
- `code_challenge` 发给授权端点，`code_verifier` 留着换令牌。

### Step 2 — 构造授权 URL 并打开系统浏览器

授权端点：`https://enter.pollinations.ai/authorize`

完整 URL：
```
https://enter.pollinations.ai/authorize
  ?response_type=code
  &client_id=pk_DLTGCv4DSAzFHLZ7
  &redirect_uri=https://hzliflow.ken520.top/vpet
  &scope=usage
  &state=<state>
  &code_challenge=<code_challenge>
  &code_challenge_method=S256
  &budget=10        # 可选，Pollen 花费上限，默认5
  &expiry=7         # 可选，令牌有效天数，默认7
  &models=flux,openai  # 可选，限制可调用模型
```

| 参数 | 必填 | 说明 |
|---|---|---|
| `response_type` | 是 | 固定 `code` |
| `client_id` | 是 | `pk_DLTGCv4DSAzFHLZ7` |
| `redirect_uri` | 是 | `https://hzliflow.ken520.top/vpet`（生产），必须与 App Key 登记的**完全一致** |
| `scope` | 是 | `usage`（查余额+调用）。可选 `profile`/`keys`，空格分隔。**生成调用不需要 scope**，花费受 budget/expiry 限制 |
| `state` | 强烈建议 | CSRF 随机值，原样回传 |
| `code_challenge` | 是 | PKCE challenge |
| `code_challenge_method` | 是 | 固定 `S256` |
| `budget` | 否 | Pollen 上限，默认 5 |
| `expiry` | 否 | 令牌天数，默认 7 |
| `models` | 否 | 限制模型，逗号分隔 |

**用系统默认浏览器打开此 URL**（不要用内嵌 WebView，Pollinations 可能拒绝）。各语言：
- Electron: `shell.openExternal(url)`
- Node.js: `open` / `child_process.exec('start "" "'+url+'"')` (Win) / `open` (mac) / `xdg-open` (Linux)
- Python: `webbrowser.open(url)`

### Step 3 — 用户在浏览器授权
用户跳到 Pollinations → GitHub 登录 → 看到应用名 "NewWebAI" 与请求权限 → 确认授权。

### Step 4 — 网站回调桥接（自动，无需你做）
Pollinations 把用户重定向到：
```
https://hzliflow.ken520.top/vpet?code=<一次性授权码>&state=<你的state>
```
网站 `/vpet` 页 JS 检测到 `?code=`，立刻跳转深链：
```
newwebai://auth?code=<授权码>&state=<state>
```
并显示"正在返回桌面应用…"过渡屏。

> 授权码：**一次性、10 分钟过期**。换完即作废。

### Step 5 — 桌面端接收深链
OS 唤起桌面应用，传入 `newwebai://auth?code=...&state=...`。桌面端：
1. 解析出 `code` 和 `state`。
2. **校验 state**：与 Step 1 生成的 state 比对，不一致则丢弃（防 CSRF）。
3. 用 `code` + 本地存的 `code_verifier` 换令牌。

若用户拒绝授权，深链为 `newwebai://auth?error=access_denied&state=...`，桌面端据此提示。

### Step 6 — 交换令牌（桌面端直接调 Pollinations）

令牌端点：`POST https://enter.pollinations.ai/api/oauth/token`

请求（`application/x-www-form-urlencoded`）：
```
grant_type=authorization_code
code=<授权码>
client_id=pk_DLTGCv4DSAzFHLZ7
redirect_uri=https://hzliflow.ken520.top/vpet
code_verifier=<Step1生成的code_verifier>
```

> **不需要 client_secret**。Pollinations token 端点是公共客户端（`token_endpoint_auth_method=none`），PKCE 即为客户端证明。

成功响应（HTTP 200）：
```json
{
  "access_token": "sk_xxxxxxxxxxxxxxxx",
  "token_type": "bearer",
  "expires_in": 604800,
  "scope": "usage"
}
```

- `access_token` 即用户的 `sk_` 限权密钥，用于调 AI API。
- `expires_in` 秒（默认 604800 = 7 天）。
- `scope` 是用户**实际授予**的范围，可能比请求的窄，以响应为准。
- **没有 refresh_token**，过期后重跑整个流程。
- 错误响应为 RFC 6749 标准对象：`invalid_grant`（code 过期/已用/verifier 不匹配）、`invalid_request`、`unsupported_grant_type`。

### Step 7 — 安全存储
- 把 `access_token` 与到期时间（`now + expires_in`）存入 **OS 安全存储**：
  - Windows: Credential Manager / DPAPI
  - macOS: Keychain
  - Linux: libsecret / Secret Service
  - Electron: `safeStorage`（基于 DPAPI/Keychain）
- **不要**明文存配置文件。

---

## 5. 关键端点速查表

| 用途 | 方法 | URL | 认证 |
|---|---|---|---|
| 授权 | 浏览器跳转 | `https://enter.pollinations.ai/authorize` | — |
| 换令牌 | POST | `https://enter.pollinations.ai/api/oauth/token` | PKCE |
| 对话（流式） | POST | `https://gen.pollinations.ai/v1/chat/completions` | `Authorization: Bearer sk_` |
| 绘画 | GET | `https://gen.pollinations.ai/image/<prompt>?...` | `?key=sk_` 或 Bearer |
| 视频 | GET | `https://gen.pollinations.ai/video/<prompt>?...` | `?key=sk_` + Bearer |
| 音频(TTS/音乐) | GET | `https://gen.pollinations.ai/audio/<prompt>?...` | `?key=sk_` |
| 余额 | GET | `https://gen.pollinations.ai/account/balance` | `Authorization: Bearer sk_` |
| 文本模型 | GET | `https://gen.pollinations.ai/text/models` | Bearer |
| 图像模型 | GET | `https://gen.pollinations.ai/image/models?key=sk_` | `?key=` |
| 音频模型 | GET | `https://gen.pollinations.ai/audio/models` | Bearer |

---

## 6. AI API 调用（用换到的 sk_ 令牌）

> 所有请求的 `sk_` 来自 Step 6，费用从**用户自己的 Pollen 余额**扣除。生成调用**不需要 scope**，花费受用户授权时的 budget/expiry 限制。

### 6.1 对话（流式 SSE）— `POST /v1/chat/completions`

请求头：
```
Authorization: Bearer <sk_>
Content-Type: application/json
```
请求体：
```json
{
  "model": "openai",
  "messages": [
    { "role": "system", "content": "你是一个助手" },
    { "role": "user", "content": "你好" }
  ],
  "temperature": 0.7,
  "max_tokens": 2000,
  "stream": true
}
```
- `stream: true` → 响应 `Content-Type: text/event-stream`，逐行 `data: {...}\n\n`，结尾 `data: [DONE]`。
- `stream: false` → 普通 JSON，取 `choices[0].message.content`。
- 常用模型：`openai`、`openai-fast`、`openai-large`、`mistral`、`deepseek`、`qwen-coder` 等（从 `/text/models` 拉取最新）。

**SSE 解析**：每行以 `data: ` 开头，去掉前缀后是 JSON（含 `choices[0].delta.content`），累加即得完整回复。

### 6.2 绘画 — `GET /image/{prompt}`

URL：
```
https://gen.pollinations.ai/image/<URL编码后的英文提示词>
  ?key=<sk_>
  &model=flux
  &width=1024
  &height=1024
  &seed=12345
  &enhance=false
  &negative_prompt=<URL编码>
  &safe=false
  &quality=medium
  &transparent=false
  &nologo=true
```

| 参数 | 默认 | 说明 |
|---|---|---|
| `model` | flux | 图像模型，从 `/image/models` 拉取 |
| `width`/`height` | 1024/1024 | 像素 |
| `seed` | 随机 | 固定可复现；不传则随机 |
| `enhance` | false | 是否用 LLM 增强提示词 |
| `negative_prompt` | — | 反向词 |
| `safe` | false | 安全过滤 |
| `quality` | medium | low/medium/high |
| `transparent` | false | 透明背景 |
| `nologo` | true | 去水印 |

响应：**直接返回图片二进制**（`Content-Type: image/png` 等）。桌面端把响应当二进制流保存/显示即可。

> 中文提示词建议先翻译成英文再请求（Pollinations 对英文提示词效果更好）。网站后端用免费的 uapis.cn 翻译；桌面端可自带翻译或要求用户输入英文。

### 6.3 视频 — `GET /video/{prompt}`

请求头：`Authorization: Bearer <sk_>`（同时 `?key=<sk_>` 也带上）

URL：
```
https://gen.pollinations.ai/video/<URL编码后的英文提示词>
  ?key=<sk_>
  &model=veo
  &width=1280
  &height=720
  &duration=5
  &seed=12345
  &audio=true
  &image=<URL编码的参考图URL或base64>
```

响应可能是：
- JSON `{ "b64_json": "..." }` → 解码 base64 得 mp4
- 或直接视频二进制（`Content-Type: video/mp4`）

可用视频模型（静态列表，Pollinations 暂无 `/video/models`）：
```
veo, veo-fast, veo-3, seedance, kling, minimax-hailuo,wan, ltxv, hugingface
```
（具体可用性以实际请求为准）

### 6.4 音频（TTS 语音 / 音乐）— `GET /audio/{prompt}`

URL：
```
https://gen.pollinations.ai/audio/<URL编码后的文本>
  ?key=<sk_>
  &model=elevenlabs
  &voice=alloy
  &speed=1.0
  &response_format=mp3
  &temperature=0.8
  &seed=12345
```

**TTS 模型**（`voice`/`speed`/`response_format` 生效）：`elevenlabs`、`qwen-tts`、`qwen-tts-instruct`
**音乐模型**（`duration`/`style` 生效，`model` 选音乐模型）：`elevenmusic`、`acestep`

| 参数 | 适用 | 说明 |
|---|---|---|
| `model` | 全部 | 见上 |
| `voice` | TTS | 音色，如 `alloy`/`nova`/`shimmer` |
| `speed` | TTS | 语速 |
| `response_format` | TTS | `mp3`/`wav` 等 |
| `duration` | 音乐 | 秒数 |
| `style` | 音乐 | 风格描述 |

响应：**直接返回音频二进制**（`Content-Type: audio/mpeg` 等）。

### 6.5 余额 — `GET /account/balance`

请求头：`Authorization: Bearer <sk_>`
响应：
```json
{ "balance": 42.5 }
```
用于授权后展示余额、调用前判断是否够用。

### 6.6 模型列表

```
GET https://gen.pollinations.ai/text/models      # Bearer
GET https://gen.pollinations.ai/image/models?key=<sk_>
GET https://gen.pollinations.ai/audio/models     # Bearer
```
各返回数组（`[{name, ...}, ...]`）。建议启动时拉取填充下拉框。

---

## 7. 令牌生命周期

- **有效期**：默认 7 天（`expires_in` 字段，秒）。
- **无 refresh_token**：过期后必须重跑第 4 节整个授权流程。
- **用户可随时撤销**：用户在 `enter.pollinations.ai` dashboard 可编辑/撤销密钥，**立即生效**。
- **过期/撤销的表现**：调 API 返回 `401`。桌面端捕获 401 → 清除本地令牌 → 提示用户重新授权。

建议：
- 启动时检查令牌是否将过期（提前 1 天），主动提示重新授权。
- 每次调用前可先查余额，余额不足提示充值。

---

## 8. 错误处理

| 场景 | 表现 | 处理 |
|---|---|---|
| 用户拒绝授权 | 深链 `?error=access_denied` | 提示"授权已取消" |
| code 过期/重放 | 换令牌返回 `invalid_grant` | 重新发起授权 |
| PKCE verifier 不匹配 | `invalid_grant` | 检查 verifier 生成/存储 |
| 令牌失效 | API 返回 401 | 清令牌，提示重新授权 |
| 余额不足 | API 返回 402/403 | 提示余额不足 |
| budget 超限 | API 返回 429/403 | 提示用户去 dashboard 调整 budget |
| 网络错误 | fetch 失败 | 重试 + 友好提示 |

换令牌失败时**不要**清掉 code_verifier 立即重试（code 已作废），必须重新生成 PKCE 走完整流程。

---

## 9. 安全注意事项

1. **`code_verifier` 与 `state` 存内存**，不要落盘、不要进日志。
2. **`sk_` 加密存储**（OS 安全存储），绝不明文。
3. **`pk_` 可公开**，可硬编码；`sk_` 不可公开。
4. **用系统浏览器**授权，不用内嵌 WebView（Pollinations 可能拒绝且不安全）。
5. **深链只传 code**（一次性、短时效），不传 `sk_`。
6. **校验 state** 防 CSRF，不匹配一律丢弃。
7. **redirect_uri 不可让用户自定义**，硬编码 `https://hzliflow.ken520.top/vpet`。
8. 调用失败时**不要**把完整 `sk_` 写进错误日志。

---

## 10. 各平台自定义 URI Scheme 注册

### Windows（注册表）
```
HKEY_CURRENT_USER\Software\Classes\newwebai
  (默认值) = "URL:NewWebAI"
  "URL Protocol" = ""
  \shell\open\command
    (默认值) = "\"C:\\path\\to\\app.exe\" \"%1\""
```
- `%1` 即完整深链 `newwebai://auth?code=...&state=...`，程序解析命令行参数取之。
- 安装器/程序启动时写入此注册表项。

### macOS（Info.plist）
```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLName</key>
    <string>com.newwebai.desktop</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>newwebai</string>
    </array>
  </dict>
</array>
```
- 系统通过 Apple Events 把深链传给应用，应用在 URL handler 回调里接收。

### Linux（.desktop 文件）
```
[Desktop Entry]
Type=Application
Name=NewWebAI
Exec=/path/to/app %u
Terminal=false
MimeType=x-scheme-handler/newwebai;
```
- 注册：`xdg-mime default newwebai.desktop x-scheme-handler/newwebai`
- `%u` 即深链参数。

### Electron
- `app.setAsDefaultProtocolClient('newwebai')`
- `app.on('open-url', (e, url) => { /* url = newwebai://auth?code=... */ })`（macOS）
- Windows/Linux：`process.argv` 里找 `newwebai://` 开头的参数；或监听第二实例 `app.on('second-instance', (e, argv) => { ... })`。

### Python (pyinstaller 打包)
- Windows: 用注册表写入（见上）。
- macOS: pyinstaller `--osx-bundle-identifier` + Info.plist 手动加 scheme。
- Linux: .desktop 文件。
- 接收：`sys.argv` 里找 `newwebai://`。

---

## 11. 代码骨架

### 11.1 伪代码总览
```
# 授权
verifier, challenge, state = generatePKCE()
记住 verifier, state
openBrowser(buildAuthorizeUrl(challenge, state))
# ... 用户授权, 网站桥接 ...
# 收到深链 newwebai://auth?code=X&state=Y
if state != 记住的state: 报错丢弃
token = exchangeCode(X, verifier)   # → sk_
secureStore(token, expires)

# 调 AI
sk = secureLoad()
reply = chat(sk, messages, stream=true)
img  = imageGen(sk, prompt, ...)
```

### 11.2 完整 JavaScript / Node 示例

```js
const crypto = require('crypto');

const CLIENT_ID = 'pk_DLTGCv4DSAzFHLZ7';
const REDIRECT_URI = 'https://hzliflow.ken520.top/vpet';
const AUTHORIZE_URL = 'https://enter.pollinations.ai/authorize';
const TOKEN_URL = 'https://enter.pollinations.ai/api/oauth/token';
const API_BASE = 'https://gen.pollinations.ai';

// ---------- PKCE ----------
function base64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function generatePkce() {
  const verifier = base64url(crypto.randomBytes(32));           // 43~128 字符
  const challenge = base64url(crypto.createHash('sha256').update(verifier).digest());
  const state = crypto.randomBytes(16).toString('hex');
  return { verifier, challenge, state };
}

// ---------- 构造授权 URL ----------
function buildAuthorizeUrl({ challenge, state, budget = 10, expiry = 7, models }) {
  const p = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: 'usage',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    budget: String(budget),
    expiry: String(expiry),
  });
  if (models) p.set('models', models);
  return `${AUTHORIZE_URL}?${p.toString()}`;
}

// ---------- 发起授权 ----------
function startAuth() {
  const pkce = generatePkce();
  // ⚠️ 把 pkce.verifier 和 pkce.state 存内存（模块变量/状态机），换码时要取回
  pendingAuth = pkce;
  const url = buildAuthorizeUrl(pkce);
  openSystemBrowser(url);   // Electron: shell.openExternal(url)
}

// ---------- 接收深链 ----------
// url 形如 newwebai://auth?code=...&state=...
function handleDeepLink(url) {
  const u = new URL(url);
  const code = u.searchParams.get('code');
  const state = u.searchParams.get('state');
  const err = u.searchParams.get('error');

  if (err) { showError('授权失败：' + err); return; }
  if (!pendingAuth || state !== pendingAuth.state) { showError('state 校验失败'); return; }

  exchangeToken(code, pendingAuth.verifier).then(({ access_token, expires_in }) => {
    secureStore(access_token, Date.now() + expires_in * 1000);
    pendingAuth = null;
    showHub();   // 进入功能界面
  }).catch(e => showError('换令牌失败：' + e.message));
}

// ---------- 换令牌 ----------
async function exchangeToken(code, verifier) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
  });
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();   // { access_token, token_type, expires_in, scope }
}

// ---------- 调 AI（对话，流式） ----------
async function chat(sk, messages, { model = 'openai', temperature = 0.7, max_tokens = 2000 } = {}) {
  const res = await fetch(`${API_BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${sk}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature, max_tokens, stream: true }),
  });
  // 解析 SSE
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    for (const line of decoder.decode(value, { stream: true }).split('\n')) {
      if (line.startsWith('data: ') && line !== 'data: [DONE]') {
        const json = JSON.parse(line.slice(6));
        full += json.choices?.[0]?.delta?.content || '';
        onToken(json.choices?.[0]?.delta?.content || '');   // 流式回调
      }
    }
  }
  return full;
}

// ---------- 绘画 ----------
async function imageGen(sk, prompt, opts = {}) {
  const {
    model = 'flux', width = 1024, height = 1024, seed, enhance = false,
    negative_prompt = 'worst quality, blurry', safe = false, quality = 'medium',
    transparent = false, nologo = true,
  } = opts;
  const p = new URLSearchParams({ key: sk, model, width, height, enhance, negative_prompt, safe, quality, transparent, nologo });
  if (seed != null) p.set('seed', seed);
  const url = `${API_BASE}/image/${encodeURIComponent(prompt)}?${p}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.blob();   // 图片二进制
}

// ---------- 余额 ----------
async function getBalance(sk) {
  const res = await fetch(`${API_BASE}/account/balance`, {
    headers: { Authorization: `Bearer ${sk}` },
  });
  const data = await res.json();
  return data.balance;
}
```

### 11.3 安全存储（Electron 示例）
```js
const { safeStorage } = require('electron');
function secureStore(token, expiresAt) {
  const enc = safeStorage.encryptString(JSON.stringify({ token, expiresAt }));
  fs.writeFileSync('token.enc', enc);
}
function secureLoad() {
  if (!fs.existsSync('token.enc')) return null;
  const dec = safeStorage.decryptString(fs.readFileSync('token.enc'));
  return JSON.parse(dec);   // { token, expiresAt }
}
```

---

## 12. 网站侧改动说明（已完成，供你了解）

已在 `hzliflow.ken520.top` 上实现，**桌面端无需关心，照用即可**：

1. `src/lib/vpet/byop.ts`：新增 `DESKTOP_REDIRECT_SCHEME = 'newwebai'` 与 `buildDesktopDeepLink({code, state, error})`，构造 `newwebai://auth?...`。
2. `src/app/vpet/page.tsx`：useEffect 最前面加桌面端 code 流检测——URL 带 `?code=` 或 `?error=` 时，构造深链并 `window.location.href` 跳转，同时渲染"正在返回桌面应用"过渡屏（含手动返回链接）。
3. 网站 Fragment Flow（`#api_key=`）逻辑不变，二者靠回跳内容自动分流，互不干扰。

---

## 13. 端到端测试清单

- [ ] 桌面端注册 `newwebai://` 协议，命令行 `start newwebai://auth?code=test&state=t` 能唤起应用并解析参数
- [ ] 点授权 → 系统浏览器打开 `enter.pollinations.ai/authorize`（非内嵌 webview）
- [ ] 授权后浏览器显示"正在返回桌面应用…"，地址栏变为 `hzliflow.ken520.top/vpet?code=...`
- [ ] 桌面端自动被唤起，state 校验通过，换令牌成功拿到 `sk_`
- [ ] 余额查询返回数字
- [ ] 对话流式输出正常
- [ ] 绘画返回图片
- [ ] 视频/音频生成正常
- [ ] 拒绝授权时桌面端提示"已取消"
- [ ] state 不匹配时丢弃并报错
- [ ] 令牌过期/401 时清令牌并提示重新授权
- [ ] `sk_` 加密存储，重启应用后仍可用

---

## 14. 附录：备选方案（不推荐，仅供参考）

### A. Fragment Flow + 深链（更简单但更不安全）
桌面端用 Fragment Flow（不加 `response_type`），授权后网站拿到 `#api_key=sk_...`，转发深链 `newwebai://auth#api_key=sk_...`。桌面端直接得到 `sk_`，无需换令牌。
- 优点：无 PKCE、无 token 交换，代码少。
- 缺点：长效 `sk_` 经过深链 URL，可被同机其他注册了 `newwebai://` 的程序截获。**不建议**。

### B. Loopback 回调（需改 App Key）
桌面端起本地 HTTP 服务 `http://localhost:PORT/callback`，把它登记为 App Key 的 Redirect URI，Pollinations 直接回跳本地，桌面端接收 `sk_`。
- 优点：不依赖网站。
- 缺点：**需在 App Key 上新增 Redirect URI**（你要求只用网站回调，故不采用）。
- Pollinations 支持 loopback：`http://localhost` 可匹配任意端口。

---

## 15. 一句话总结

> 桌面端生成 PKCE → 系统浏览器打开 Pollinations 授权（redirect_uri=网站/vpet）→ 用户授权 → 网站回调页自动把一次性 code 通过 `newwebai://auth?code=` 深链转回桌面端 → 桌面端用 code+verifier 换 `sk_` → 加密存储 → 用 `sk_` 调 `gen.pollinations.ai` 各 AI 接口，费用从用户自己余额扣。

**关键常量：**
```
client_id        = pk_DLTGCv4DSAzFHLZ7
redirect_uri     = https://hzliflow.ken520.top/vpet
authorize_url    = https://enter.pollinations.ai/authorize
token_url        = https://enter.pollinations.ai/api/oauth/token
api_base         = https://gen.pollinations.ai
desktop_scheme   = newwebai
```
