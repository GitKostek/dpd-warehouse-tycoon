#!/usr/bin/env python3
"""Проверяет, что index.html подключает все файлы game/*.js, каждый один раз и по номеру (01 → 10)."""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
tags = re.findall(r'<script src="game/([^"?]+)', (root/"index.html").read_text(encoding="utf-8"))
files = sorted(p.name for p in (root/"game").glob("*.js"))
if tags != files:
    print("ПОРЯДОК game/ В index.html НЕ СОВПАДАЕТ:\n  в index.html:", tags, "\n  в папке game/:", files); sys.exit(1)
print(f"ok  index.html подключает game/ по порядку ({len(files)} файлов)")
