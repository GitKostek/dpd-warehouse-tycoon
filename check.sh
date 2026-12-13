#!/bin/sh
# Синтаксис всех скриптов + карта размеров. Запуск из корня проекта:  sh tools/check.sh
set -e
for f in game.js i18n.js mobile.js intro.js; do [ -f "$f" ] && node --check "$f" && echo "ok  $f"; done
python3 tools/bump_version.py
wc -c index.html styles.css pixel.css mobile.css game.js i18n.js mobile.js 2>/dev/null
