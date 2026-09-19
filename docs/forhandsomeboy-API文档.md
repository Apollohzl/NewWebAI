# forhandsomeboy 管理接口 — 技术 API 文档

> 版本：v1.3 ｜ 更新时间：2026-09-19
> 适用站点：`https://hzliflow.ken520.top`
> 数据存储：MySQL（SQLPub）表 `handsomeboy`

本文档面向需要在**其他程序（桌面端 / 脚本 / 第三方服务 / 其他网站）中调用**这套密钥管理与发放接口的开发者。包含全部端点、参数、响应、错误码与可直接复制的调用示例。

> 📄 只想看「创建密匙」和「请求返回内容」两个接口？见精简版 [`docs/密匙创建与内容返回-API文档.md`](./密匙创建与内容返回-API文档.md)。

---

## 目录

1. [概述](#1-概述)
2. [架构与数据流](#2-架构与数据流)
3. [基础信息](#3-基础信息)
4. [数据结构](#4-数据结构)
5. [接口总览](#5-接口总览)
6. [接口详情](#6-接口详情)
7. [完整调用示例](#7-完整调用示例)
8. [跨域（CORS）说明](#8-跨域cors说明)
9. [服务端配置](#9-服务端配置)
10. [安全与注意事项](#10-安全与注意事项)
11. [常见问题排查](#11-常见问题排查)

---

## 1. 概述

这套接口由两部分组成：

| 分组 | 作用 | 鉴权方式 | 典型调用方 |
|---|---|---|---|
| **对外发放** | 校验调用方持有的密钥，通过则返回一组上游 API 密钥 | URL/Body 参数 `p` | 桌面端、VPet 模组、第三方客户端 |
| **管理后台** | 密钥的增删改查（工作台页面 `/forhandsomeboy` 使用） | 请求头 `x-handsomeboy-password` | 管理页面、运维脚本 |

设计要点：

- **单一数据源**：所有密钥只存在于 MySQL 表 `handsomeboy`，`p` 参数每次请求**实时查库**匹配，不做缓存，改状态立即生效。
- **无会话**：管理接口不使用 Cookie / JWT，只用密码头做鉴权，方便脚本调用。
- **幂等与唯一性**：`name`、`key` 均有唯一索引，重复写入会被数据库层拦下并转成 `409`。

---

## 2. 架构与数据流

```mermaid
flowchart LR
    subgraph Client["调用方"]
        A1["桌面端 / VPet 模组"]
        A2["管理页面 /forhandsomeboy"]
        A3["第三方脚本"]
    end

    subgraph Next["Next.js 服务（hzliflow.ken520.top）"]
        E1["POST /api/forhandsomeboy<br/>校验 p"]
        E2["POST /api/forhandsomeboy/auth<br/>校验密码"]
        E3["GET /api/forhandsomeboy/keys<br/>列表+搜索+分页"]
        E4["POST /api/forhandsomeboy/keys<br/>新建"]
        E5["GET/PATCH/DELETE<br/>/api/forhandsomeboy/keys/:id"]
    end

    DB[("MySQL · handsomeboy 表")]

    A1 -->|"p=密钥"| E1
    A3 --> E1
    A2 -->|"x-handsomeboy-password"| E2
    A2 --> E3 & E4 & E5
    A3 --> E3 & E4 & E5

    E1 -->|"SELECT ... WHERE key=? AND state=1"| DB
    E3 & E4 & E5 --> DB
    E1 -->|"200 + 固定密钥 JSON"| A1
```

**密钥发放流程（对外）**

1. 管理页面用随机算法生成 32 位密钥 → 写入 `handsomeboy` 表（`state=1`）。
2. 把该密钥作为 `p` 参数交给调用方（桌面端等）。
3. 调用方请求 `POST /api/forhandsomeboy?p=<密钥>`。
4. 服务端执行 `SELECT key FROM handsomeboy WHERE key = ? AND state = 1`。
5. 命中 → 返回固定密钥 JSON；未命中或已停用 → `401`。

---

## 3. 基础信息

| 项目 | 值 |
|---|---|
| Base URL（生产） | `https://hzliflow.ken520.top` |
| Base URL（本地） | `http://127.0.0.1:3210` |
| 协议 | HTTPS（生产）；请求方法以 `POST` 为主 |
| 请求体格式 | `application/json`（`POST` / `PATCH`） |
| 响应体格式 | `application/json; charset=utf-8` |
| 时间格式 | `yyyy-MM-dd HH:mm:ss`（东八区，字符串） |
| 鉴权头 | `x-handsomeboy-password: <工作台密码>`（仅 `/keys*` 系列需要） |
| 字符编码 | 统一 UTF-8 |

### 通用响应约定

所有接口返回 JSON 对象，**没有统一的 `code` 字段**，通过 HTTP 状态码 + `success` 布尔值 + `message` 判断：

```json
{ "success": true,  "data": "..." }
{ "success": false, "message": "错误描述" }
```

### HTTP 状态码对照

| 状态码 | 含义 | 说明 |
|---|---|---|
| `200` | 成功 | 业务处理完成 |
| `400` | 参数错误 | 缺参数、格式不合法、超长 |
| `401` | 未授权 | 管理接口密码错误 / `p` 不存在或已停用 |
| `404` | 资源不存在 | 指定 `id` 的记录不存在 |
| `405` | 方法不允许 | 例如对 `/api/forhandsomeboy` 使用 `GET` |
| `409` | 冲突 | 备注名或密钥重复 |
| `500` | 服务端错误 | 数据库异常、环境变量未配置 |

---

## 4. 数据结构

### 4.1 数据库表 `handsomeboy`

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | `INT UNSIGNED` | PK, AUTO_INCREMENT | 自增主键 |
| `name` | `VARCHAR(20)` | UNIQUE, NOT NULL | 密匙备注（≤20 字符） |
| `key` | `VARCHAR(64)` | UNIQUE, NOT NULL | 完整密匙（明文） |
| `state` | `TINYINT(1)` | NOT NULL, 默认 `1` | `1`=使用中，`0`=停用 |
| `follow` | `VARCHAR(255)` | NOT NULL, 默认 `'[]'` | 允许的 url 索引列表（JSON 文本，如 `[0,1]`，索引对应 config 数组下标） |
| `create_time` | `DATETIME` | 默认 `CURRENT_TIMESTAMP` | 创建时间 |
| `update_time` | `DATETIME` | 自动更新 | 更新时间 |

建表 / 迁移脚本：`scripts/create-handsomeboy-table.mjs`（幂等，可重复执行）。

### 4.2 密钥对象 `KeyObject`

```json
{
  "id": 3,
  "name": "密匙a82b10aa",
  "key": "a82b10aab173bba42a34d33c02c436bd090a367a7d2e29c4d29f12d26cbb5bf5",
  "state": 1,
  "follow": [0, 1],
  "create_time": "2026-09-12 16:38:00",
  "update_time": "2026-09-12 16:38:00"
}
```

> `state` 是数字（`1`/`0`）。UI 显示为「使用中 / 停用中」仅属表现层。
> `follow` 在数据库中存为 JSON 文本（如 `"[0,1]"`），接口出入参统一用**数组**。

### 4.3 数据库表 `config`（通用配置表）

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `key` | `VARCHAR(191)` | PK, NOT NULL | 配置键 |
| `value` | `LONGTEXT` | NOT NULL | 配置值（不限长度、任意内容） |

当前已写入的配置：

| key | 说明 |
|---|---|
| `forhandsomeboyapireturn` | `POST /api/forhandsomeboy` 成功时返回的内容（JSON 文本） |

### 4.4 发放内容（动态读取）

`POST /api/forhandsomeboy` 成功时返回的内容**不再写死在代码里**，而是每次请求实时读取 `config` 表中 `key = 'forhandsomeboyapireturn'` 的 `value`，解析成 JSON 后原样返回。

存储的值是一个**数组**，每项包含 `url` 与若干 `keyN` 字段：

```json
[
  {
    "url": "https://api.miofog.top/v1",
    "key1": "sk-71473c9cd0ff097adf6ed619c71d6dc13ca28a34750953889972c161af53a159"
  },
  {
    "url": "https://api.ltzy.top/v1",
    "key1": "sk-f9064ac4c0b5bf1e379f84675332e1ce246d57313af4d286",
    "key2": "sk-2c6e24acd789416211e88e90173f84acbccb6e51f3472e0f",
    "key3": "sk-4a1a80be816af884e6dbbe07561619f50b8e841496ca8fa0",
    "key4": "sk-eb315266b3e161392a2411dee0faf9d7d38a8a052d1977ba"
  }
]
```

> 💡 要修改返回内容，**无需改代码、无需重新部署**：在工作台页面 `/forhandsomeboy` 的【返回配置】区域编辑后点保存，或直接调用 `PUT /api/forhandsomeboy/config`。
>
> 🔍 **按密匙过滤**：每个密匙在 `handsomeboy.follow` 里记录自己允许的 url 索引（如 `[0,1]`），发放接口只返回这些索引对应的条目；不同密匙可以拿到不同的子集。

---

## 5. 接口总览

| # | 方法 | 路径 | 说明 | 鉴权 |
|---|---|---|---|---|
| 1 | `POST` | `/api/forhandsomeboy` | 校验 `p`，通过则发放密钥 | 参数 `p` |
| 2 | `POST` | `/api/forhandsomeboy/auth` | 校验管理密码 | Body `password` |
| 3 | `GET` | `/api/forhandsomeboy/keys` | 密钥列表（分页 + 搜索） | 密码头 |
| 4 | `POST` | `/api/forhandsomeboy/keys` | 新建密钥 | 密码头 |
| 5 | `GET` | `/api/forhandsomeboy/keys/:id` | 查询单条详情 | 密码头 |
| 6 | `PATCH` | `/api/forhandsomeboy/keys/:id` | 停用 / 启用 | 密码头 |
| 7 | `DELETE` | `/api/forhandsomeboy/keys/:id` | 删除密钥 | 密码头 |
| 8 | `GET` | `/api/forhandsomeboy/config` | 读取返回配置 | 密码头 |
| 9 | `PUT` | `/api/forhandsomeboy/config` | 更新返回配置 | 密码头 |

---

## 6. 接口详情

### 6.1 校验 `p` 并发放密钥

```
POST /api/forhandsomeboy
```

**参数**（二选一，优先取 query）

| 位置 | 名称 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| Query String | `p` | string | 是 | 待校验的密钥 |
| JSON Body | `p` | string | 是 | 同上（query 无 `p` 时读取） |

**成功响应** `200`

返回 `config` 表中 `forhandsomeboyapireturn` 的 `value` 解析后的 JSON，**并按该密匙的 `follow` 索引过滤**（内容可变，取决于配置）：

```json
[
  { "url": "https://api.ltzy.top/v1", "key1": "sk-f9064ac4...", "key2": "...", "key3": "...", "key4": "..." }
]
```

> 上例是该密匙 `follow = [1]` 时的结果；若 `follow = [0,1]` 则两项都返回；若 `follow = []` 则返回空数组 `[]`。

**错误响应**

| 状态 | 响应体 |
|---|---|
| `400` | `{ "success": false, "message": "missing parameter: p" }` |
| `401` | `{ "success": false, "message": "invalid access code" }` |
| `405` | `{ "success": false, "message": "method not allowed, use POST" }` |
| `500` | `{ "success": false, "message": "database error" }` / `config not found` / `config parse error` |

**说明**

- `p` 必须与表中某行 `key` 完全一致，且该行 `state = 1`。
- **按 `follow` 过滤**：只返回该密匙 `follow` 索引对应的条目（索引 = config 数组下标）。`follow = []` → 返回 `[]`；config 不是数组时不做过滤、原样返回。
- 每次请求都实时查库，**停用后立即失效**；修改 `follow` 或 config 内容也立即生效。
- `p` 区分大小写，建议 URL 编码后传递（密钥字母表为 `A–Z a–z 0–9 - _`，本身 URL 安全）。

---

### 6.2 校验管理密码

```
POST /api/forhandsomeboy/auth
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `password` | string | 是 | 工作台密码 |

```json
{ "password": "你的工作台密码" }
```

**响应**

| 状态 | 响应体 |
|---|---|
| `200` | `{ "success": true }` |
| `400` | `{ "success": false, "message": "请输入密码" }` |
| `401` | `{ "success": false, "message": "密码错误" }` |
| `500` | `{ "success": false, "message": "服务端未配置 handsomeboy_password 环境变量" }` 或 `服务端异常` |

密码由服务端环境变量 `handsomeboy_password` 提供，比较使用定长比较（`timingSafeEqual`）避免时间侧信道。

---

### 6.3 密钥列表（分页 + 搜索）

```
GET /api/forhandsomeboy/keys?page=1&pageSize=20&q=关键词
x-handsomeboy-password: <密码>
```

**Query 参数**

| 名称 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `page` | int | `1` | 页码，从 1 开始 |
| `pageSize` | int | `20` | 每页条数，范围 1–100 |
| `q` | string | 空 | 搜索关键词，同时匹配 `name` 与 `key`（模糊匹配 `%q%`） |

**响应** `200`

```json
{
  "success": true,
  "data": [ { "id": 3, "name": "密匙a82b10aa", "key": "a82b...", "state": 1, "follow": [0, 1], "create_time": "2026-09-12 16:38:00", "update_time": "2026-09-12 16:38:00" } ],
  "total": 2,
  "page": 1,
  "pageSize": 20,
  "totalPages": 1
}
```

**排序规则**

- 无搜索词：`create_time DESC, id DESC`（新的在前）
- 有搜索词：**`name` 命中优先**，其次 `create_time DESC, id DESC`

| 状态 | 说明 |
|---|---|
| `401` | 缺少或错误的密码头 → `{ "success": false, "message": "未授权" }` |
| `500` | `{ "success": false, "message": "查询失败" }` |

---

### 6.4 新建密钥

```
POST /api/forhandsomeboy/keys
x-handsomeboy-password: <密码>
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 约束 |
|---|---|---|---|
| `name` | string | 是 | 去除首尾空格后非空，长度 ≤ 20 |
| `key` | string | 是 | 去除首尾空格后非空，长度 ≤ 64 |
| `follow` | number[] \| string | 否 | 允许的 url 索引列表；传数组或 JSON 数组字符串，缺省为 `[]`。服务端会去重并升序 |

```json
{ "name": "我的新密匙", "key": "ABCDEFGHIJKLMNOPQRSTUVWXYZ012345", "follow": [0, 1] }
```

**响应**

| 状态 | 响应体 |
|---|---|
| `200` | `{ "success": true, "id": 5, "message": "创建成功" }` |
| `400` | `备注名不能为空` / `备注名不能超过 20 个字符` / `密匙不能为空` / `密匙不能超过 64 个字符` / `follow 必须是索引数组或 JSON 数组字符串` |
| `401` | `{ "success": false, "message": "未授权" }` |
| `409` | `备注名已存在` 或 `密匙已存在` |
| `500` | `{ "success": false, "message": "创建失败" }` |

**说明**：新建行的 `state` 固定为 `1`（使用中），`create_time` / `update_time` 由数据库 `NOW()` 写入。

---

### 6.5 查询单条详情

```
GET /api/forhandsomeboy/keys/:id
x-handsomeboy-password: <密码>
```

**响应**

| 状态 | 响应体 |
|---|---|
| `200` | `{ "success": true, "data": { ...KeyObject } }` |
| `400` | `{ "success": false, "message": "无效的 id" }` |
| `401` | `{ "success": false, "message": "未授权" }` |
| `404` | `{ "success": false, "message": "记录不存在" }` |
| `500` | `{ "success": false, "message": "查询失败" }` |

---

### 6.6 停用 / 启用

```
PATCH /api/forhandsomeboy/keys/:id
x-handsomeboy-password: <密码>
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `state` | int \| bool \| string | 是 | `1`/`true` 启用，`0`/`false` 停用 |

```json
{ "state": 0 }
```

**响应**

| 状态 | 响应体 |
|---|---|
| `200` | `{ "success": true, "state": 0, "message": "已停用" }` |
| `400` | `无效的 id` 或 `state 只能是 0 或 1` |
| `401` | `{ "success": false, "message": "未授权" }` |
| `404` | `{ "success": false, "message": "记录不存在" }` |
| `500` | `{ "success": false, "message": "更新失败" }` |

**说明**：会同步刷新 `update_time`。停用后该 `key` 作为 `p` 调用时立刻返回 `401`。

---

### 6.7 删除密钥

```
DELETE /api/forhandsomeboy/keys/:id
x-handsomeboy-password: <密码>
```

**响应**

| 状态 | 响应体 |
|---|---|
| `200` | `{ "success": true, "message": "已删除" }` |
| `400` | `{ "success": false, "message": "无效的 id" }` |
| `401` | `{ "success": false, "message": "未授权" }` |
| `404` | `{ "success": false, "message": "记录不存在" }` |
| `500` | `{ "success": false, "message": "删除失败" }` |

> ⚠️ 物理删除，不可恢复。删除后该密钥立即无法通过 `p` 校验。

---

### 6.8 读取返回配置

```
GET /api/forhandsomeboy/config?key=forhandsomeboyapireturn
x-handsomeboy-password: <密码>
```

**Query 参数**

| 名称 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `key` | string | `forhandsomeboyapireturn` | 要读取的配置键 |

**响应** `200`

```json
{
  "success": true,
  "key": "forhandsomeboyapireturn",
  "raw": "[{...}]",
  "data": [ { "url": "https://api.miofog.top/v1", "key1": "sk-..." } ],
  "parseError": false
}
```

| 字段 | 说明 |
|---|---|
| `raw` | 数据库中的原始字符串 |
| `data` | 解析后的 JSON 对象；解析失败时为 `null` |
| `parseError` | 若为 `true` 说明存储的 `value` 不是合法 JSON |

| 状态 | 响应体 |
|---|---|
| `400` | `{ "success": false, "message": "缺少 key" }` |
| `401` | `{ "success": false, "message": "未授权" }` |
| `404` | `{ "success": false, "message": "配置不存在" }` |
| `500` | `{ "success": false, "message": "读取配置失败" }` |

---

### 6.9 更新返回配置

```
PUT /api/forhandsomeboy/config
x-handsomeboy-password: <密码>
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `key` | string | 否 | 配置键，默认 `forhandsomeboyapireturn` |
| `value` | string \| object | 是 | 新内容。传对象会自动格式化为 JSON 文本；传字符串必须是**合法 JSON** |

```json
{
  "key": "forhandsomeboyapireturn",
  "value": [
    { "url": "https://api.miofog.top/v1", "key1": "sk-71473c9c..." },
    { "url": "https://api.ltzy.top/v1", "key1": "sk-f9064ac4...", "key2": "..." }
  ]
}
```

**响应**

| 状态 | 响应体 |
|---|---|
| `200` | `{ "success": true, "key": "forhandsomeboyapireturn", "message": "保存成功" }` |
| `400` | `请求体不是合法 JSON` / `缺少 value` / `value 不是合法的 JSON` |
| `401` | `{ "success": false, "message": "未授权" }` |
| `500` | `{ "success": false, "message": "保存配置失败" }` |

**说明**

- 采用 UPSERT 语义：键不存在则新建，存在则覆盖。
- **保存后立即生效**——`POST /api/forhandsomeboy` 下一次请求返回的就是新内容。
- 写入前会校验 JSON 合法性，避免写入坏数据导致发放接口 500。

---

## 7. 完整调用示例

### 7.1 cURL

```bash
BASE="https://hzliflow.ken520.top"
PW="你的工作台密码"

# ① 校验 p 并领取密钥
curl -X POST "$BASE/api/forhandsomeboy?p=你的密钥"

# ② 校验管理密码
curl -X POST "$BASE/api/forhandsomeboy/auth" \
  -H 'Content-Type: application/json' \
  -d '{"password":"'"$PW"'"}'

# ③ 列表（第 1 页，每页 20，搜索 "abc"）
curl "$BASE/api/forhandsomeboy/keys?page=1&pageSize=20&q=abc" \
  -H "x-handsomeboy-password: $PW"

# ④ 新建
curl -X POST "$BASE/api/forhandsomeboy/keys" \
  -H "x-handsomeboy-password: $PW" \
  -H 'Content-Type: application/json' \
  -d '{"name":"测试密匙","key":"ABCDEFGHIJKLMNOPQRSTUVWXYZ012345"}'

# ⑤ 查详情
curl "$BASE/api/forhandsomeboy/keys/5" -H "x-handsomeboy-password: $PW"

# ⑥ 停用 / 启用
curl -X PATCH "$BASE/api/forhandsomeboy/keys/5" \
  -H "x-handsomeboy-password: $PW" \
  -H 'Content-Type: application/json' \
  -d '{"state":0}'

# ⑦ 删除
curl -X DELETE "$BASE/api/forhandsomeboy/keys/5" -H "x-handsomeboy-password: $PW"

# ⑧ 读取返回配置
curl "$BASE/api/forhandsomeboy/config?key=forhandsomeboyapireturn" \
  -H "x-handsomeboy-password: $PW"

# ⑨ 更新返回配置（value 传对象会自动格式化）
curl -X PUT "$BASE/api/forhandsomeboy/config" \
  -H "x-handsomeboy-password: $PW" \
  -H 'Content-Type: application/json' \
  -d '{"value":[{"url":"https://api.miofog.top/v1","key1":"sk-xxx"}]}'
```

### 7.2 Python（标准库，零依赖）

```python
import json
import urllib.request
import urllib.parse
import urllib.error

BASE = "https://hzliflow.ken520.top"
PW = "你的工作台密码"


def request(method, path, body=None, headers=None):
    url = f"{BASE}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))


# ① 校验 p
status, data = request("POST", "/api/forhandsomeboy?p=" + urllib.parse.quote("你的密钥", safe=""))
print(status, data)

# ② 列表
auth = {"x-handsomeboy-password": PW}
status, data = request("GET", "/api/forhandsomeboy/keys?page=1&pageSize=20", headers=auth)
print(status, data)

# ③ 新建
status, data = request(
    "POST",
    "/api/forhandsomeboy/keys",
    body={"name": "Python创建", "key": "ABCDEFGHIJKLMNOPQRSTUVWXYZ012345"},
    headers=auth,
)
print(status, data)
```

### 7.3 JavaScript / TypeScript（浏览器 fetch）

```ts
const BASE = 'https://hzliflow.ken520.top';
const PW = '你的工作台密码';
const authHeaders = { 'x-handsomeboy-password': PW, 'Content-Type': 'application/json' };

// ① 校验 p 并领取密钥（浏览器跨域调用需先解决 CORS，见第 8 节）
const r1 = await fetch(`${BASE}/api/forhandsomeboy?p=${encodeURIComponent(key)}`, { method: 'POST' });
const keys = await r1.json();

// ② 列表
const r2 = await fetch(`${BASE}/api/forhandsomeboy/keys?page=1&pageSize=20`, { headers: authHeaders });
const list = await r2.json();

// ③ 停用
await fetch(`${BASE}/api/forhandsomeboy/keys/5`, {
  method: 'PATCH',
  headers: authHeaders,
  body: JSON.stringify({ state: 0 }),
});
```

### 7.4 现成的测试脚本

| 脚本 | 用途 |
|---|---|
| `scripts/test_p_api.py` | 交互式循环输入 `p`，格式化打印响应（验证实时性用） |
| `scripts/test_forhandsomeboy_api.py` | 一次性跑全部用例（含 400/401 边界断言） |

```bash
python scripts/test_p_api.py
python scripts/test_forhandsomeboy_api.py --p <密钥> --password <工作台密码>
```

---

## 8. 跨域（CORS）说明

| 调用方 | 是否需要额外处理 |
|---|---|
| 服务端 / 脚本 / CLI / 桌面应用（Node、Python、Go、C#…） | ❌ 不需要，直接调用 |
| **其他域名的网页（浏览器 fetch / axios）** | ✅ **需要**，否则会被浏览器同源策略拦截 |

原因：Next.js 的 Route Handler 默认不返回 `Access-Control-Allow-Origin` 头。

若确实需要从其他站点调用，有两种做法：

**方案 A：在自己的服务端中转（推荐）** — 前端 → 你的后端 → 本接口。密钥不外泄，也无需改本服务。

**方案 B：为接口加 CORS 头** — 在路由中返回前追加响应头：

```ts
const cors = {
  'Access-Control-Allow-Origin': 'https://你的域名',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-handsomeboy-password',
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}
// 其余响应：NextResponse.json(data, { headers: cors })
```

> ⚠️ 生产环境不要用 `Access-Control-Allow-Origin: *` 搭配管理接口——等于允许任意网站持有密码后操作你的密钥库。建议白名单具体域名，且管理接口优先走方案 A。

---

## 9. 服务端配置

在部署平台（Vercel）的 **Environment Variables** 中配置：

| 变量名 | 必填 | 说明 |
|---|---|---|
| `handsomeboy_password` | ✅ | 工作台访问密码（明文）。兼容大写 `HANDSOMEBOY_PASSWORD` |
| `SQL_HOST` / `SQL_PORT` / `SQL_USER` / `SQL_PASSWORD` / `SQL_DATABASE` | ✅ | MySQL 连接信息（生产复用主站数据库） |

**数据库初始化**

```bash
node scripts/create-handsomeboy-table.mjs
```

脚本会：连接数据库 → 建表（已存在则跳过）→ 幂等写入初始密钥 → 打印表结构与行数。

> 该脚本从 `.env.local` / 进程环境变量读取凭据，**不硬编码密码**。

---

## 10. 安全与注意事项

1. **务必使用 HTTPS**：密码与密钥都以明文传输，HTTP 会泄露。
2. **管理密码不要写进前端代码**：页面把密码存在内存（不支持刷新保持），脚本调用时应从环境变量/配置文件读取。
3. **数据库中的 `key` 是明文**：因为需要与调用方传入的 `p` 做等值比对，无法哈希。因此数据库账号权限应最小化，且不要在日志里打印密钥。
4. **密钥即凭证**：`p` 一旦泄露，任何人都能领取到返回的上游 API 密钥。建议：
   - 每个调用方分配独立密钥（便于单独停用/追踪）；
   - 发现异常立即在后台「停用」；
   - 无需使用时直接删除。
5. **停用优先于删除**：排查期先 `PATCH state=0` 保留现场，确认无误再删除。
6. **`p` 校验无频率限制**：当前端点没有限流，若暴露在高风险环境，建议在网关层加 IP 限流。
7. **`POST /api/forhandsomeboy` 返回内容是固定的**：不含调用方相关数据，也不代表调用方身份；如需审计，请在网关记录 `p` 的指纹（如前 8 位）而非完整值。

---

## 11. 常见问题排查

| 现象 | 可能原因 | 处理 |
|---|---|---|
| `401 invalid access code` | `p` 不在表中，或该行 `state=0` | 到工作台确认密钥存在且状态为「使用中」 |
| `400 missing parameter: p` | 没传 `p`，或 body 不是合法 JSON | 用 query 传参重试 |
| `401 未授权`（管理接口） | 缺 `x-handsomeboy-password` 头或密码错误 | 用 `/auth` 先验证密码 |
| `500 服务端未配置 handsomeboy_password 环境变量` | Vercel 未配置该变量 | 在 Vercel 补上并重新部署 |
| `500 database error` | 数据库不可达 / 表不存在 | 检查 SQL 环境变量，执行建表脚本 |
| `409 备注名已存在` | `name` 唯一索引冲突 | 换一个备注名 |
| `409 密匙已存在` | `key` 唯一索引冲突 | 重新生成密钥 |
| 浏览器报 CORS 错误 | 跨域调用网页 | 见第 8 节 |
| `404` 访问 `/api/forhandsomeboy/keys` | 版本未部署 | 确认代码已推送并完成部署 |
| 修改后状态未生效 | 极少见，可能命中 CDN 缓存的旧响应 | 加 `?t=<时间戳>` 或 `Cache-Control: no-cache` 重试 |

---

## 附：变更记录

| 日期 | 版本 | 说明 |
|---|---|---|
| 2026-09-19 | v1.3 | 发放接口 `POST /api/forhandsomeboy` 增加**按密匙 `follow` 索引过滤**：只返回该密匙允许的 url 条目（`follow=[]` → 返回 `[]`；config 非数组时不过滤） |
| 2026-09-19 | v1.2 | handsomeboy 表新增 `follow` 列（允许的 url 索引列表，JSON 文本）；keys 列表/详情接口返回解析后的 `follow` 数组；新建接口支持 `follow` 入参；工作台创建模态框新增「允许的 URL」多选区（全选/全不选/搜索），查看模态框展示允许的 URL |
| 2026-09-19 | v1.1 | 新增 `GET/PUT /api/forhandsomeboy/config`（读写 `config` 表）；发放接口由「返回硬编码内容」改为**每次实时读取 `config` 表** `forhandsomeboyapireturn` 并返回；工作台页面新增【返回配置】可视化编辑区；新增 `config` 表结构说明 |
| 2026-09-12 | v1.0 | 首版：7 个接口（发放校验、密码校验、列表、新建、详情、状态切换、删除），`p` 改为实时查库 |
