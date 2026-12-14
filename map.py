#!/usr/bin/env python3
"""Печатает карту файлов game/: разделы с номерами строк. Запускать вместо чтения всех 7000 строк.
python3 tools/map.py            — все файлы
python3 tools/map.py 05         — только файлы, где в имени есть «05»"""
import re, sys, pathlib
game = pathlib.Path(__file__).resolve().parent.parent/"game"
flt = sys.argv[1] if len(sys.argv) > 1 else ""
for f in sorted(game.glob("*.js")):
    if flt not in f.name: continue
    src = f.read_text(encoding="utf-8").split("\n")
    print(f"\n=== game/{f.name}  ({len(src)} строк)")
    for i, l in enumerate(src, 1):
        s = l.strip()
        if re.match(r"/\* ={5,}", s) and i < len(src):
            title = src[i].strip().lstrip("* ").strip()
            print(f"{i:5}  ## {title[:100]}")
        elif re.match(r"/\* ---- ", s):
            print(f"{i:5}     {s[5:105]}")
