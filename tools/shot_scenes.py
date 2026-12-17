#!/usr/bin/env python3
"""Скриншоты экранов, которые не видны на обычной сцене: планёрка, выбор участка, роли, бой с начальником, кухня, бюро, после смены.
python3 tools/shot_scenes.py <префикс> [имя ...]  -> tools/out/<префикс>-<phone|desk>-<имя>.png"""
import pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out = root/"tools"/"out"; out.mkdir(exist_ok=True)
pre = sys.argv[1] if len(sys.argv) > 1 else "sc"
only = sys.argv[2:]
fonts = root/"tools"/"fonts.css"
OPEN = "state.tut = 9; state.tutNew = 0;"      # открыть все роли
SCENES = {
  "briefing": (OPEN + "startBriefing()", 2600),
  "rolepick": (OPEN + "showRolePick('shift')", 900),
  "sorter":   (OPEN + "setRole('sort')", 1500),
  "unloader": (OPEN + "setRole('unload')", 1500),
  "boss":     (OPEN + "boss.cooldownUntil = 0; startBoss()", 5200),
  "kitchen":  (OPEN + "startBreak()", 3800),
  "office":   (OPEN + "openOffice()", 1500),
  "truck":    (OPEN + "setRole('truck')", 2500),
  "outro":    ("runOutro(() => {})", 4500),
}
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vp, mob in [("phone", {"width": 390, "height": 780}, True), ("desk", {"width": 1280, "height": 800}, False)]:
        for sc, (js, wait) in SCENES.items():
            if only and sc not in only: continue
            pg = b.new_page(viewport=vp, device_scale_factor=2 if mob else 1, has_touch=mob, is_mobile=mob)
            pg.on("pageerror", lambda e, sc=sc: print("ERR", sc, e))
            pg.goto((root/"index.html").as_uri())
            if fonts.exists(): pg.add_style_tag(content=fonts.read_text())
            pg.wait_for_timeout(900)
            try: pg.evaluate("() => { " + js + " }")
            except Exception as e: print("не запустилось", sc, str(e)[:120])
            pg.wait_for_timeout(wait)
            pg.screenshot(path=str(out/f"{pre}-{name}-{sc}.png")); pg.close()
    b.close()
