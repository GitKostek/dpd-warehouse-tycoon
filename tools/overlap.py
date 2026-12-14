#!/usr/bin/env python3
"""Замер: как часто идущие люди на линии пересекаются друг с другом, с вузеками и с SCAN/SORT.
python3 tools/overlap.py [секунд]  (телефон 390x780; прокручивает игру 40 с, опрашивает позиции каждые 100 мс)"""
import pathlib, sys, json
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
secs = int(sys.argv[1]) if len(sys.argv) > 1 else 40
DEBUG = len(sys.argv) > 2
JS = """() => {
  const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const feet = e => { const r = e.getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: r.bottom, w: r.width }; };
  const people = [...document.querySelectorAll('#crew .bot, #crew .member, #crew [class*=\"hall\"]')].filter(e => e.offsetParent);
  const walkers = people.filter(e => e.classList.contains('walking'));
  const forks = [...document.querySelectorAll('.forklift')].filter(e => e.offsetParent).map(R);
  const mach = ['.scanner-gate', '.pxh-sort'].map(s => document.querySelector(s)).filter(Boolean).map(R);
  return { people: people.map(e => ({ n: e.className.replace(/\\s+/g,'.').slice(0,40), w: e.classList.contains('walking'), r: R(e), f: feet(e) })), forks, mach };
}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 780}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg.goto((root/"index.html").as_uri()); pg.wait_for_timeout(800)
    pg.evaluate("setZone('line')")
    import os
    if os.environ.get("FORK"):   # FORK=2 — купить вузеки, чтобы проверить людей рядом с ними
        pg.evaluate("n => { state.upgrades[upgradeIndex('forklift')] = n; syncForklifts(); }", int(os.environ["FORK"]))
    pers = fork = mach = samples = 0
    for _ in range(secs * 10):
        pg.wait_for_timeout(100)
        d = pg.evaluate(JS); samples += 1
        P = d["people"]
        def ov(a, b, m=0): return a[0] < b[2] - m and b[0] < a[2] - m and a[1] < b[3] - m and b[1] < a[3] - m
        # человек–человек: перекрытие по ногам (низ 30% прямоугольника) и по ширине
        hit = False
        for i in range(len(P)):
            for j in range(i + 1, len(P)):
                if not (P[i]["w"] or P[j]["w"]): continue
                a, c = P[i]["r"], P[j]["r"]
                legs_a = [a[0] + 4, a[3] - (a[3]-a[1])*.35, a[2] - 4, a[3]]; legs_c = [c[0] + 4, c[3] - (c[3]-c[1])*.35, c[2] - 4, c[3]]
                if ov(legs_a, legs_c):
                    hit = True
                    if DEBUG: print(f"  t={_/10:.1f}s {P[i]['n']}({'W' if P[i]['w'] else 's'}) x{P[i]['f']['x']:.0f}  ~  {P[j]['n']}({'W' if P[j]['w'] else 's'}) x{P[j]['f']['x']:.0f}")
        pers += hit
        fk = any(ov(p_["r"], f, 6) for p_ in P if p_["w"] for f in d["forks"]); fork += fk
        mc = any(ov(p_["r"], m, 6) for p_ in P if p_["w"] for m in d["mach"]); mach += mc
    print(f"кадров {samples}: человек–человек {pers}, человек–вузек {fork}, человек–SCAN/SORT {mach}")
    b.close()
