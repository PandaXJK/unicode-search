# -*- coding: utf-8 -*-
"""从 Unicode Unihan 数据生成偏旁索引 data/radicals.json。

    python build_radicals.py

优先读取 data/Unihan.zip；没有就现场下载。只收录 CJK 基本区、扩展 A、兼容区，
保证结果以常用汉字为主。
"""

import json
import os
import sys
import tempfile
import urllib.request
import zipfile

UNICODE_VERSION = "15.0.0"
URL = "https://www.unicode.org/Public/%s/ucd/Unihan.zip" % UNICODE_VERSION

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_PATH = os.path.join(BASE_DIR, "data", "radicals.json")

CJK_RANGES = ((0x3400, 0x4DBF), (0x4E00, 0x9FFF), (0xF900, 0xFAFF))


def in_cjk(cp):
    return any(start <= cp <= end for start, end in CJK_RANGES)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    local_zip = os.path.join(BASE_DIR, "data", "Unihan.zip")
    cleanup = False

    if os.path.isfile(local_zip):
        zip_path = local_zip
    else:
        print("正在下载 %s ..." % URL, flush=True)
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".zip")
        tmp.close()
        urllib.request.urlretrieve(URL, tmp.name)
        zip_path = tmp.name
        cleanup = True

    try:
        with zipfile.ZipFile(zip_path) as zf:
            raw = zf.read("Unihan_RadicalStrokeCounts.txt").decode("utf-8")
            like = zf.read("Unihan_DictionaryLikeData.txt").decode("utf-8")
    finally:
        if cleanup:
            os.remove(zip_path)

    groups = {}
    for line in raw.splitlines():
        if not line or line.startswith("#"):
            continue
        parts = line.split("\t")
        if len(parts) != 3 or parts[1] != "kRSKangXi":
            continue
        try:
            cp = int(parts[0][2:], 16)
        except ValueError:
            continue
        if not in_cjk(cp):
            continue
        for entry in parts[2].split():
            try:
                num_s, extra_s = entry.split(".")
                num, extra = int(num_s), int(extra_s)
            except ValueError:
                continue
            if not 1 <= num <= 214:
                continue
            groups.setdefault(str(num), {})[cp] = extra

    payload_groups = {}
    for num, mapping in groups.items():
        items = sorted(([cp, extra] for cp, extra in mapping.items()), key=lambda it: (it[1], it[0]))
        payload_groups[num] = items

    # 常用度等级（1 最常用，5 最生僻），用于让常用字排在字表前面
    frequency = {}
    for line in like.splitlines():
        parts = line.split("\t")
        if len(parts) == 3 and parts[1] == "kFrequency":
            try:
                frequency[str(int(parts[0][2:], 16))] = int(parts[2])
            except ValueError:
                continue

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    payload = {
        "unicode": UNICODE_VERSION,
        "source": URL,
        "ranges": "CJK 基本区 4E00-9FFF、扩展 A 3400-4DBF、兼容区 F900-FAFF",
        "groups": payload_groups,
        "frequency": frequency,
    }
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    total = sum(len(v) for v in payload_groups.values())
    size_kb = os.path.getsize(OUT_PATH) / 1024
    print("完成：%d 个部首分组，共 %d 条记录，%.0f KB"
          % (len(payload_groups), total, size_kb), flush=True)
    print("  常用度数据：%d 个字符" % len(frequency), flush=True)
    for num in ("85", "9", "64", "61", "140", "75"):
        print("  部首 %s：%d 字" % (num, len(payload_groups.get(num, []))), flush=True)


if __name__ == "__main__":
    main()
