#!/usr/bin/env python3
"""Печатает карту game.js: номера строк разделов. Запускать вместо чтения всех 7000 строк."""
import re, pathlib
src = (pathlib.Path(__file__).resolve().parent.parent/"game.js").read_text(encoding="utf-8").split("\n")
for i, l in enumerate(src, 1):
    s = l.strip()
    if re.match(r"/\* ={5,}", s) and i < len(src):
        title = src[i].strip().lstrip("* ").strip()
        print(f"{i:5}  ## {title[:100]}")
    elif re.match(r"/\* ---- ", s):
        print(f"{i:5}     {s[5:105]}")
