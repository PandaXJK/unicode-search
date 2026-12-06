# -*- coding: utf-8 -*-
"""从 hanzi-chaizi 拆字数据生成「字形包含」索引 data/components.json。

    python build_components.py

通过 pip 下载 hanzi-chaizi（遵循本机 pip 镜像），读取其中的拆字表，
再做传递分解：街 -> 行 + 圭，行 -> 彳 + 亍，所以「街」也会归到「彳」下。
"""

import json
import os
import pickle
import shutil
import subprocess
import sys
import tempfile
import zipfile

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_PATH = os.path.join(BASE_DIR, "data", "components.json")
PACKAGE = "hanzi-chaizi"
MAX_DEPTH = 6


def is_hanzi(ch):
    cp = ord(ch)
    return (0x3400 <= cp <= 0x4DBF) or (0x4E00 <= cp <= 0x9FFF) or (0xF900 <= cp <= 0xFAFF)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    workdir = tempfile.mkdtemp(prefix="chaizi_")
    try:
        print("正在通过 pip 下载 %s ..." % PACKAGE, flush=True)
        subprocess.run(
            [sys.executable, "-m", "pip", "download", PACKAGE, "-d", workdir, "--no-deps", "-q"],
            check=True,
        )
        wheels = [os.path.join(workdir, n) for n in os.listdir(workdir) if n.endswith(".whl")]
        if not wheels:
            print("没有下载到 wheel 文件。")
            sys.exit(1)

        with zipfile.ZipFile(wheels[0]) as zf:
            raw = zf.read("hanzi_chaizi/data/data.pkl")
        data = pickle.loads(raw)
    finally:
        shutil.rmtree(workdir, ignore_errors=True)

    direct = {}
    for ch, alternatives in data.items():
        if len(ch) != 1:
            continue
        comps = set()
        for alt in alternatives:
            for c in alt:
                if len(c) == 1 and c != ch and is_hanzi(c):
                    comps.add(c)
        if comps:
            direct[ch] = comps

    memo = {}

    def closure(ch, stack):
        if ch in memo:
            return memo[ch]
        out = set()
        if ch in stack or len(stack) >= MAX_DEPTH:
            return out
        for c in direct.get(ch, ()):
            out.add(c)
            if c not in stack:
                out |= closure(c, stack | {ch})
        memo[ch] = out
        return out

    index = {}
    for ch in direct:
        for comp in closure(ch, frozenset()):
            index.setdefault(comp, set()).add(ch)

    payload_index = {
        comp: sorted(chars)
        for comp, chars in index.items()
        if len(comp) == 1 and is_hanzi(comp) and chars
    }

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    payload = {
        "source": "hanzi-chaizi 拆字数据（已做传递分解）",
        "note": "街 -> 行 + 圭 -> 彳 + 亍",
        "index": payload_index,
    }
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    size_kb = os.path.getsize(OUT_PATH) / 1024
    demo = payload_index.get("彳", [])
    print("完成：%d 个部件，%.0f KB" % (len(payload_index), size_kb), flush=True)
    print("  含「彳」的字：%d 个，示例 %s" % (len(demo), "".join(demo[:20])), flush=True)
    for ch in "街行衡衙衢徐得德微":
        print("  %s 是否包含彳：%s" % (ch, ch in demo), flush=True)


if __name__ == "__main__":
    main()
