#!/usr/bin/env python3
"""Скриншоты зон: python3 tools/shot.py <префикс>  -> tools/out/<префикс>-{phone,desk}-{unload,line,out}.png"""
import pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out = root/"tools"/"out"; out.mkdir(exist_ok=True)
pre = sys.argv[1] if len(sys.argv) > 1 else "s"
fonts = root/"tools"/"fonts.css"
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vp, mob in [("phone", {"width": 390, "height": 780}, True), ("desk", {"width": 1280, "height": 800}, False)]:
        pg = b.new_page(viewport=vp, device_scale_factor=2 if mob else 1, has_touch=mob, is_mobile=mob)
        pg.on("pageerror", lambda e: print("ERR", e))
        pg.goto((root/"index.html").as_uri())
        if fonts.exists(): pg.add_style_tag(content=fonts.read_text())
        pg.wait_for_timeout(1200)
        for z in ["unload", "line", "out"]:
            pg.evaluate(f"setZone('{z}')"); pg.wait_for_timeout(500)
            pg.screenshot(path=str(out/f"{pre}-{name}-{z}.png"))
    b.close()
