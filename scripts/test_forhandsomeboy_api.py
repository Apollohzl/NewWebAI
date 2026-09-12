#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
forhandsomeboy POST 接口快速测试脚本（零依赖，仅用标准库）

用法示例：
  # 测试线上（p 走 query string）
  python scripts/test_forhandsomeboy_api.py --p a82b10aab173bba42a34d33c02c436bd090a367a7d2e29c4d29f12d26cbb5bf5

  # 测试本地开发服务器
  python scripts/test_forhandsomeboy_api.py --url http://127.0.0.1:3210 --p 你的key

  # 只测单个用例 / 额外测试工作台鉴权接口
  python scripts/test_forhandsomeboy_api.py --p 你的key --only ok
  python scripts/test_forhandsomeboy_api.py --p 你的key --password 工作台密码
"""

import argparse
import json
import sys
import urllib.error
import urllib.request

DEFAULT_URL = "https://hzliflow.ken520.top"
DEFAULT_P = "a82b10aab173bba42a34d33c02c436bd090a367a7d2e29c4d29f12d26cbb5bf5"


def build_opener(no_proxy: bool):
    """构造 opener；--no-proxy 时忽略系统代理环境变量"""
    if no_proxy:
        return urllib.request.build_opener(urllib.request.ProxyHandler({}))
    return urllib.request.build_opener()


def post(opener, url, headers=None, body=None, timeout=20):
    """发 POST，返回 (status, text)。HTTP 错误也当结果返回，不抛异常。"""
    data = json.dumps(body).encode("utf-8") if body is not None else b""
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with opener.open(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:  # 连接失败等
        return 0, f"<请求失败: {e}>"


def show(title, status, text, expect):
    ok = "✅" if status == expect else "❌"
    print(f"\n{ok} {title}")
    print(f"   HTTP {status}（期望 {expect}）")
    body = text
    try:
        body = json.dumps(json.loads(text), ensure_ascii=False, indent=2)
    except Exception:
        pass
    print("   " + body.replace("\n", "\n   "))
    return status == expect


def main():
    ap = argparse.ArgumentParser(description="测试 /api/forhandsomeboy POST 接口")
    ap.add_argument("--url", default=DEFAULT_URL, help=f"站点根地址，默认 {DEFAULT_URL}")
    ap.add_argument("--p", default=DEFAULT_P, help="p 参数值（数据库中的 key）")
    ap.add_argument("--password", default="", help="工作台密码（可选，用于额外测试 auth/keys 接口）")
    ap.add_argument("--no-proxy", action="store_true", help="忽略系统代理环境变量")
    ap.add_argument(
        "--only",
        choices=["ok", "body", "missing", "wrong", "workbench"],
        help="只跑指定用例",
    )
    args = ap.parse_args()

    base = args.url.rstrip("/")
    opener = build_opener(args.no_proxy)
    print(f"目标站点：{base}")
    print(f"p 参数　：{args.p[:10]}…（共 {len(args.p)} 字符）")

    cases = []
    # 1. 正确 p（query string）
    cases.append((
        "ok",
        "正确 p（query string）→ 应返回密钥 JSON",
        f"{base}/api/forhandsomeboy?p={urllib.parse.quote(args.p, safe='')}",
        None,
        200,
    ))
    # 2. 正确 p（JSON body）
    cases.append((
        "body",
        "正确 p（JSON body）→ 应返回密钥 JSON",
        f"{base}/api/forhandsomeboy",
        {"p": args.p},
        200,
    ))
    # 3. 缺少 p
    cases.append(("missing", "缺少 p → 应 400", f"{base}/api/forhandsomeboy", {}, 400))
    # 4. 错误 p
    cases.append((
        "wrong",
        "错误 p → 应 401",
        f"{base}/api/forhandsomeboy?p=definitely-not-a-valid-key",
        None,
        401,
    ))
    # 5. 工作台鉴权（需要 --password）
    if args.password:
        cases.append((
            "workbench",
            "工作台密码校验 → 应 200",
            f"{base}/api/forhandsomeboy/auth",
            {"password": args.password},
            200,
        ))

    passed = failed = 0
    for key, title, url, body, expect in cases:
        if args.only and args.only != key:
            continue
        status, text = post(opener, url, body=body)
        if show(title, status, text, expect):
            passed += 1
        else:
            failed += 1

    print(f"\n===== 结果：通过 {passed}，失败 {failed} =====")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    import urllib.parse  # noqa: E402  (供 quote 使用)

    main()
