#!/usr/bin/env python3
"""Быстрая проверка: страница открывается без ошибок JS, окна закрываются, зоны переключаются.
Скриншоты кладёт в tools/out/.  Запуск:  python3 tools/smoke.py   (нужен playwright + chromium)
Для проверки шрифтов без интернета можно положить @font-face в tools/fonts.css."""
import pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out = root/"tools"/"out"; out.mkdir(exist_ok=True)
fonts = (root/"tools"/"fonts.css")
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 780}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg.on("pageerror", lambda e: errors.append(str(e)))
    # файл из game/ не загрузился (опечатка в index.html, забыли залить) — тоже ошибка
    pg.on("requestfailed", lambda r: "/game/" in r.url and errors.append("не загрузился " + r.url))
    pg.goto((root/"index.html").as_uri())
    if fonts.exists(): pg.add_style_tag(content=fonts.read_text())
    pg.wait_for_timeout(1200)
    assert pg.evaluate("typeof BUILD") == "string", "game/ не запустилась (нет BUILD)"
    assert pg.evaluate("window.DPDTitle && !!WK"), "нет титульного экрана"   # 2.8
    pg.screenshot(path=str(out/"title.png")); pg.evaluate("titleGo()")
    # 2.7: новый игрок сразу попадает на живой склад; проверяем это и уходим в офис
    pg.wait_for_timeout(1500)
    if pg.evaluate("!introActive"):
        assert pg.evaluate("!!WK"), "живой склад не открылся сам"
        pg.screenshot(path=str(out/"walk.png")); pg.evaluate("tourEnd(); wkStop()"); pg.wait_for_timeout(600)
        assert pg.evaluate("RM.on"), "офис не открылся"   # 2.9
        pg.screenshot(path=str(out/"office.png")); pg.evaluate("RM.line = true; roomSync()"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out/"floor.png"))
    for tab in ["upg", "boss", "goals", "log", "floor"]:
        pg.click(f'[data-tab-btn="{tab}"]'); pg.wait_for_timeout(250)
        pg.screenshot(path=str(out/f"tab_{tab}.png"))
    pg.click("#settingsBtn"); pg.wait_for_timeout(300)
    assert pg.evaluate("document.getElementById('modal').open"), "окно настроек не открылось"
    pg.click(".modal-x"); pg.wait_for_timeout(200)
    assert not pg.evaluate("document.getElementById('modal').open"), "окно не закрылось крестиком"
    for sel, zone in [('#zoneTabs [data-zone="unload"]', "unload"), ('#zoneTabs [data-zone="line"]', "line"), ('#zoneTabs [data-zone="out"]', "out")]:
        pg.click(sel); pg.wait_for_timeout(300)
        assert pg.evaluate("document.getElementById('scene').dataset.zone") == zone, f"зона не {zone}"
    b.close()
print("ОШИБКИ JS:", errors if errors else "нет")
print("скриншоты:", out)
sys.exit(1 if errors else 0)
