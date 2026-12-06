# -*- coding: utf-8 -*-
"""下载 Unicode 官方 emoji-data.txt，生成 data/emoji_ranges.json。

    python build_emoji.py
"""

import json
import os
import sys
import urllib.request

VERSION = "15.0.0"
URL = "https://www.unicode.org/Public/%s/ucd/emoji/emoji-data.txt" % VERSION
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_PATH = os.path.join(BASE_DIR, "data", "emoji_ranges.json")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    print("正在下载 %s ..." % URL, flush=True)
    with urllib.request.urlopen(URL, timeout=60) as resp:
        raw = resp.read().decode("utf-8")

    ranges = []
    for line in raw.splitlines():
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        parts = [p.strip() for p in line.split(";")]
        if len(parts) != 2 or parts[1] != "Emoji":
            continue
        span = parts[0]
        if ".." in span:
            a, b = span.split("..")
        else:
            a = b = span
        ranges.append([int(a, 16), int(b, 16)])

    ranges.sort()
    merged = []
    for a, b in ranges:
        if merged and a <= merged[-1][1] + 1:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump({"version": VERSION, "ranges": merged}, f, ensure_ascii=False, separators=(",", ":"))

    print("完成：%d 个区段 -> %s" % (len(merged), OUT_PATH), flush=True)


if __name__ == "__main__":
    main()
