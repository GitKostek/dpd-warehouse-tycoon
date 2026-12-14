#!/usr/bin/env python3
"""Меняет версию сразу везде: index.html (?v=), game/01-core.js (BUILD), version.json.
Использование:  python3 tools/bump_version.py 1.39.0
Без аргумента — показывает текущую версию."""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
idx, game, ver = root/"index.html", root/"game"/"01-core.js", root/"version.json"
cur = re.search(r'const BUILD = "([\d.]+)"', game.read_text(encoding="utf-8")).group(1)
if len(sys.argv) < 2:
    print("текущая версия:", cur); sys.exit(0)
new = sys.argv[1]
idx.write_text(idx.read_text(encoding="utf-8").replace(cur, new), encoding="utf-8")
g = game.read_text(encoding="utf-8").replace(f'const BUILD = "{cur}"', f'const BUILD = "{new}"', 1)
game.write_text(g, encoding="utf-8")
ver.write_text('{ "build": "%s" }\n' % new, encoding="utf-8")
print(f"{cur} -> {new}")
