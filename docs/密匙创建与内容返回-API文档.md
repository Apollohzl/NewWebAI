# 创建密匙 · 返回内容 — API 文档

> 版本：v1.0 ｜ 更新时间：2026-09-19
> 站点：`https://hzliflow.ken520.top`
> 本文只覆盖**两个核心接口**：① 创建密匙　② 请求返回内容。
> 其余管理接口（列表/详情/停用/删除/配置读写）见 `docs/forhandsomeboy-API文档.md`。

---

## 目录

1. [两个接口的关系](#1-两个接口的关系)
2. [基础信息与鉴权](#2-基础信息与鉴权)
3. [数据模型](#3-数据模型)
4. [接口一：创建密匙](#4-接口一创建密匙)
5. [接口二：请求返回内容](#5-接口二请求返回内容)
6. [端到端示例](#6-端到端示例)
7. [常见问题](#7-常见问题)

---

## 1. 两个接口的关系

```mermaid
flowchart LR
    A["管理端<br/>创建密匙"] -->|"POST /api/forhandsomeboy/keys<br/>name + key + follow"| DB[("MySQL<br/>handsomeboy 表")]
    CFG[("MySQL<br/>config 表<br/>forhandsomeboyapireturn")] -->|"url 列表（数组）"| B

    B["客户端<br/>请求返回内容"] -->|"POST /api/forhandsomeboy?p=密匙"| DB
    DB -->|"校验 key + state=1<br/>取出 follow"| B
    B -->|"按 follow 索引过滤"| CFG
    B -->|"返回过滤后的 JSON"| C["客户端拿到<br/>可用的上游密钥"]
```

一句话：**创建密匙时用 `follow` 指定这个密匙能拿哪些 url；请求时服务端按 `follow` 实时过滤后返回。**

---

## 2. 基础信息与鉴权

| 项目 | 值 |
|---|---|
| Base URL | `https://hzliflow.ken520.top` |
| 请求方法 | 均为 `POST` |
| Content-Type | `application/json` |
| 时间格式 | `yyyy-MM-dd HH:mm:ss`（东八区） |

| 接口 | 鉴权方式 |
|---|---|
| 创建密匙 | 请求头 `x-handsomeboy-password: <工作台密码>` |
| 请求返回内容 | URL/Body 参数 `p = <密匙>`（**不需要密码头**） |

---

## 3. 数据模型

### 3.1 `handsomeboy` 表（密匙）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | INT UNSIGNED | 主键 |
| `name` | VARCHAR(20) | 备注（唯一，≤20 字符） |
| `key` | VARCHAR(64) | 密匙（唯一），即客户端使用的 `p` |
| `state` | TINYINT(1) | `1`=使用中，`0`=停用 |
| **`follow`** | VARCHAR(255) | **允许的 url 索引列表（JSON 文本，如 `[0,1]`）** |
| `create_time` / `update_time` | DATETIME | 时间戳 |

### 3.2 `config` 表（返回内容）

| 字段 | 说明 |
|---|---|
| `key` | 固定为 `forhandsomeboyapireturn` |
| `value` | JSON 数组文本，每项含 `url` 与若干 `keyN` |

```json
[
  { "url": "https://api.miofog.top/v1", "key1": "sk-71473c9c...53a159" },
  { "url": "https://api.ltzy.top/v1",  "key1": "sk-f9064ac4...", "key2": "...", "key3": "...", "key4": "..." }
]
```

> **索引规则**：数组下标从 `0` 开始。上例中 `0 → api.miofog.top`，`1 → api.ltzy.top`。
> `follow` 存的就是这些下标。

---

## 4. 接口一：创建密匙

```
POST /api/forhandsomeboy/keys
x-handsomeboy-password: <工作台密码>
Content-Type: application/json
```

### 请求参数

| 字段 | 类型 | 必填 | 约束 |
|---|---|---|---|
| `name` | string | 是 | trim 后非空，长度 ≤ 20；**不可与已有备注重名** |
| `key` | string | 是 | trim 后非空，长度 ≤ 64；**不可与已有密匙重复** |
| `follow` | number[] \| string | 否 | 允许的 url 索引列表；数组或 JSON 数组字符串；缺省 `[]`。服务端会**去重 + 升序** |

### 请求示例

```json
{
  "name": "我的新密匙",
  "key": "ABCDEFGHIJKLMNOPQRSTUVWXYZ012345",
  "follow": [0, 1]
}
```

### 响应

| 状态 | 响应体 | 说明 |
|---|---|---|
| `200` | `{ "success": true, "id": 5, "message": "创建成功" }` | 成功，`id` 为新记录主键 |
| `400` | `{ "success": false, "message": "备注名不能为空" }` | 参数缺失/超长 |
| `400` | `{ "success": false, "message": "follow 必须是索引数组或 JSON 数组字符串" }` | `follow` 非法 |
| `401` | `{ "success": false, "message": "未授权" }` | 密码头缺失或错误 |
| `409` | `{ "success": false, "message": "备注名已存在" }` | 备注重名 |
| `409` | `{ "success": false, "message": "密匙已存在" }` | 密匙重复 |
| `500` | `{ "success": false, "message": "创建失败" }` | 数据库异常 |

### 密匙生成建议

管理页面用的是 **32 位随机**（字母表 `A–Z a–z 0–9 - _`，URL 安全，64 整除 256 无取模偏差）：

```python
import secrets, string
ALPHABET = string.ascii_letters + string.digits + '-_'
key = ''.join(secrets.choice(ALPHABET) for _ in range(32))
```

---

## 5. 接口二：请求返回内容

```
POST /api/forhandsomeboy?p=<密匙>
```

### 请求参数

| 位置 | 名称 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| Query String | `p` | string | 是 | 已创建的密匙（优先取此处） |
| JSON Body | `p` | string | 是 | query 无 `p` 时读取此处 |

### 服务端逻辑（三步，全部实时查库、无缓存）

```
1. SELECT `key`, `follow` FROM handsomeboy WHERE `key` = ? AND state = 1
   └─ 未命中 → 401 invalid access code；命中 → 取出 follow

2. SELECT `value` FROM config WHERE `key` = 'forhandsomeboyapireturn'
   └─ 缺失 → 500 config not found；非法 JSON → 500 config parse error

3. 返回 value.filter((item, i) => follow.includes(i))
```

### 过滤规则

| 密匙的 `follow` | 返回内容 |
|---|---|
| `[0,1]` | 数组里全部条目 |
| `[1]` | 只返回下标 1 的条目 |
| `[0]` | 只返回下标 0 的条目 |
| `[]` | 空数组 `[]`（**该密匙拿不到任何内容**） |
| config 的值不是数组时 | 不过滤，原样返回（向后兼容） |

### 成功响应 `200`（**实测结果**，`follow = [1]`）

```json
[
  {
    "url": "https://api.ltzy.top/v1",
    "key1": "sk-f9064ac4c0b5bf1e379f84675332e1ce246d57313af4d286",
    "key2": "sk-2c6e24acd789416211e88e90173f84acbccb6e51f3472e0f",
    "key3": "sk-4a1a80be816af884e6dbbe07561619f50b8e841496ca8fa0",
    "key4": "sk-eb315266b3e161392a2411dee0faf9d7d38a8a052d1977ba"
  }
]
```

### 错误响应

| 状态 | 响应体 | 触发条件 |
|---|---|---|
| `400` | `{ "success": false, "message": "missing parameter: p" }` | 未传 `p` |
| `401` | `{ "success": false, "message": "invalid access code" }` | 密匙不存在 / 已停用 |
| `405` | `{ "success": false, "message": "method not allowed, use POST" }` | 用了 GET 等 |
| `500` | `{ "success": false, "message": "config not found" }` | config 里没有该键 |
| `500` | `{ "success": false, "message": "config parse error" }` | config 值不是合法 JSON |
| `500` | `{ "success": false, "message": "database error" }` | 数据库不可用 |

> ⚠️ 注意：成功时直接返回**数组**；失败时返回的是**对象**。客户端可据此判断（`Array.isArray(body)`）。

---

## 6. 端到端示例

### 6.1 完整流程（curl）

```bash
BASE="https://hzliflow.ken520.top"
PW="你的工作台密码"

# ① 看看目前有哪些 url、索引是多少（可选）
curl "$BASE/api/forhandsomeboy/config?key=forhandsomeboyapireturn" \
  -H "x-handsomeboy-password: $PW"

# ② 创建密匙：只允许下标 1（api.ltzy.top）
curl -X POST "$BASE/api/forhandsomeboy/keys" \
  -H "x-handsomeboy-password: $PW" \
  -H 'Content-Type: application/json' \
  -d '{"name":"只给ltzy","key":"MySecretKey0000000000000000000001","follow":[1]}'
# → { "success": true, "id": 3, "message": "创建成功" }

# ③ 用该密匙请求返回内容
curl -X POST "$BASE/api/forhandsomeboy?p=MySecretKey0000000000000000000001"
# → 只返回 api.ltzy.top 那一条
```

### 6.2 创建密匙（Python）

```python
import json, urllib.request, urllib.error

BASE = "https://hzliflow.ken520.top"
PW   = "你的工作台密码"

def post(path, body=None, headers=None):
    req = urllib.request.Request(
        BASE + path, method="POST",
        data=json.dumps(body).encode() if body is not None else b""
    )
    req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())

# 创建密匙（允许 url 索引 0 和 1）
status, data = post("/api/forhandsomeboy/keys",
                    {"name": "py创建", "key": "PyKey00000000000000000000000000001", "follow": [0, 1]},
                    {"x-handsomeboy-password": PW})
print(status, data)

# 请求返回内容
status, data = post("/api/forhandsomeboy?p=PyKey00000000000000000000000000001")
print(status, data)
```

### 6.3 请求返回内容（JavaScript / TypeScript）

```ts
const BASE = 'https://hzliflow.ken520.top';

const res = await fetch(`${BASE}/api/forhandsomeboy?p=${encodeURIComponent(key)}`, {
  method: 'POST',
});
const body = await res.json();

if (Array.isArray(body)) {
  // ✅ 成功：已按该密匙的 follow 过滤
  for (const item of body) {
    console.log(item.url, item.key1);
  }
} else {
  // ❌ 失败：{ success: false, message }
  console.error(res.status, body.message);
}
```

### 6.4 创建密匙（PowerShell）

```powershell
$BASE = "https://hzliflow.ken520.top"
$H = @{ "x-handsomeboy-password" = "你的工作台密码" }

Invoke-RestMethod "$BASE/api/forhandsomeboy/keys" -Method Post -Headers $H `
  -ContentType "application/json" `
  -Body '{"name":"ps创建","key":"PsKey00000000000000000000000000001","follow":[0,1]}'
```

---

## 7. 常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| `401 invalid access code` | 密匙不存在，或 `state=0`（已停用） | 工作台确认密匙存在且「使用中」 |
| 返回 `[]` | 该密匙 `follow = []`，或 `follow` 索引超出 config 数组范围 | 工作台查看该密匙的「允许的 URL」 |
| 返回内容比预期多 | `follow` 里包含了下标之外的索引 | 编辑 config 会改变索引含义，注意同步 |
| `409 备注名已存在` | `name` 唯一索引冲突 | 换一个备注名 |
| `409 密匙已存在` | `key` 唯一索引冲突 | 重新生成密匙 |
| `401 未授权`（创建时） | 缺 `x-handsomeboy-password` 头或密码错误 | 先用 `/api/forhandsomeboy/auth` 校验密码 |
| 改了 config 但返回没变 | 极少数情况是浏览器/CDN 缓存 | 加时间戳参数重试（服务端本身无缓存） |
| 浏览器直接 fetch 报 CORS 错 | 跨域调用 | 走自己的服务端中转，或给接口加白名单 CORS 头 |

### 相关接口速查

| 用途 | 接口 |
|---|---|
| 校验管理密码 | `POST /api/forhandsomeboy/auth` |
| 密匙列表（分页+搜索） | `GET /api/forhandsomeboy/keys` |
| 密匙详情 | `GET /api/forhandsomeboy/keys/:id` |
| 停用 / 启用 | `PATCH /api/forhandsomeboy/keys/:id` |
| 删除密匙 | `DELETE /api/forhandsomeboy/keys/:id` |
| 读取返回配置 | `GET /api/forhandsomeboy/config` |
| 更新返回配置 | `PUT /api/forhandsomeboy/config` |

---

## 附：变更记录

| 日期 | 版本 | 说明 |
|---|---|---|
| 2026-09-19 | v1.0 | 首版：聚焦「创建密匙（含 follow）」与「请求返回内容（按 follow 过滤）」两个接口，含实测响应、端到端示例、错误码 |
