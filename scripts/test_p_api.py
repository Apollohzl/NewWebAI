#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
交互式测试 /api/forhandsomeboy 的 POST 接口（零依赖，仅标准库）

运行：python scripts/test_p_api.py
终端会一直询问 p 参数，回车（空输入）或 Ctrl+C 退出。
"""

import json
import urllib.error
import urllib.parse
import urllib.request

API_URL = "https://hzliflow.ken520.top/api/forhandsomeboy"


def call(p: str, timeout: int = 20):
    """POST 请求，返回 (状态码, 文本)。HTTP 错误也返回，不抛异常。"""
    url = f"{API_URL}?p={urllib.parse.quote(p, safe='')}"
    req = urllib.request.Request(url, data=b"", method="POST")
    req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except Exception as e:
        return 0, f"请求失败: {e}"


def pretty(text: str) -> str:
    """能解析成 JSON 就格式化，否则原样返回。"""
    try:
        return json.dumps(json.loads(text), ensure_ascii=False, indent=2)
    except Exception:
        return text


def main():
    print(f"目标接口：{API_URL}")
    print("输入 p 参数后回车发送；直接回车（空输入）或 Ctrl+C 退出。\n")

    while True:
        try:
            p = input("p = ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\n已退出。")
            break

        if not p:
            print("已退出。")
            break

        status, text = call(p)
        print(f"\n--- HTTP {status} ---")
        print(pretty(text))
        print()


if __name__ == "__main__":
    main()
