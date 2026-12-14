#!/bin/sh
# Синтаксис всех скриптов + порядок game/ в index.html + версия + размеры. Запуск из корня проекта:  sh tools/check.sh
set -e
for f in game/*.js i18n.js mobile.js intro.js; do [ -f "$f" ] && node --check "$f" && echo "ok  $f"; done
# game/*.js делят одну общую область видимости: склеиваем и проверяем вместе (ловит одинаковые const/let в разных файлах)
tmp="${TMPDIR:-/tmp}/dpd-game-all.js"; cat game/*.js > "$tmp" && node --check "$tmp" && echo "ok  game/* вместе"; rm -f "$tmp"
python3 tools/check_order.py
python3 tools/bump_version.py
wc -c index.html styles.css pixel.css mobile.css game/*.js i18n.js mobile.js 2>/dev/null
