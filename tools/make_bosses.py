#!/usr/bin/env python3
"""1.77: портреты начальников 24×24 (пиксель-арт) по описанию внешности -> game/boss-art.js (данные) и tools/out/bosses.png (превью).
python3 tools/make_bosses.py
Основа — сетка символов; настроения (angry / smug / worried / beaten) — наложения: брови, глаза, рот, пот.
Символы: K контур, s/S/z кожа (тон/свет/тень), h/H/g волосы (тон/свет/тень), w белок, i радужка, e тёмное (брови, зрачок),
m рот, t зубы, B брекеты, d борода, v/V жилет (тон/свет), r светоотражающая полоса, c/C одежда под жилетом, n ноздри, q капля пота."""
import json, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
N = 24


def grid():
    return [["."] * N for _ in range(N)]


def face(g, cx, top, hws):
    """овал лица: hws — полуширина по строкам начиная с top; свет слева, тень справа, контур"""
    for i, hw in enumerate(hws):
        y = top + i
        for x in range(N):
            d = x + 0.5 - cx
            if abs(d) <= hw:
                g[y][x] = "S" if d < -hw + 1.2 else "z" if d > hw - 1.4 else "s"
    return top + len(hws) - 1


def outline(g):
    out = [r[:] for r in g]
    for y in range(N):
        for x in range(N):
            if g[y][x] == "." and any(0 <= y + dy < N and 0 <= x + dx < N and g[y + dy][x + dx] not in ".q" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out[y][x] = "K"
    return out


def put(g, cells, ch):
    for x, y in cells:
        if 0 <= x < N and 0 <= y < N: g[y][x] = ch


def body(g, cx, neck_y, kind, w):
    """плечи: vest — оранжевый жилет поверх серой куртки (Kacper), suit — пиджак, белая рубашка, красный шнурок с пропуском
    (Norbid), collar — тёмная куртка с красным воротником и ручкой в кармане (Marcin)"""
    for y in range(neck_y, neck_y + 3): put(g, [(x, y) for x in range(cx - 2, cx + 2)], "z")
    for y in range(neck_y + 2, N):
        for x in range(cx - w, cx + w): g[y][x] = "c"
    if kind == "vest":
        for y in range(neck_y + 2, N):
            put(g, [(x, y) for x in range(cx - w, cx - w + 5)] + [(x, y) for x in range(cx + w - 5, cx + w)], "v")
            put(g, [(cx - w, y)], "V")
        put(g, [(x, N - 2) for x in range(cx - w, cx - w + 5)] + [(x, N - 2) for x in range(cx + w - 5, cx + w)], "r")
        put(g, [(cx - 2, neck_y + 2), (cx + 1, neck_y + 2)], "C")
    if kind == "suit":
        for y in range(neck_y + 2, N):
            vw = (y - neck_y - 1) * 0.75
            for x in range(cx - w, cx + w):
                d = abs(x + 0.5 - cx)
                if d < vw: g[y][x] = "W"
                elif d < vw + 1: g[y][x] = "C"                                     # лацканы
        for y in range(neck_y + 2, N - 1):
            vw = (y - neck_y - 1) * 0.75
            put(g, [(round(cx - vw + 0.3), y), (round(cx + vw - 1.3), y)], "L")     # шнурок
        put(g, [(cx - 1, N - 2), (cx, N - 2), (cx - 1, N - 1), (cx, N - 1)], "W"); put(g, [(cx - 1, N - 2), (cx, N - 2)], "L")   # пропуск
    if kind == "collar":
        put(g, [(x, neck_y + 2) for x in range(cx - 4, cx + 4)] + [(cx - 4, neck_y + 3), (cx + 3, neck_y + 3)], "L")
        put(g, [(cx + 4, N - 3), (cx + 4, N - 2)], "i"); put(g, [(cx + 4, N - 3)], "W")   # ручка в кармане


def kacper():
    g, cx = grid(), 12
    body(g, cx, 19, "vest", 9)
    face(g, cx, 4, [3.5, 4.5, 5, 5, 5, 5, 5, 5, 5, 4.8, 4.6, 4.3, 4, 3.5, 3, 2.2])       # высокое узкое лицо, строки 4–19
    put(g, [(cx - 6, 10), (cx - 6, 11), (cx + 5, 10), (cx + 5, 11)], "z")                     # уши
    # короткие тёмно-русые торчащие волосы (как раньше «ёжик»), неровная чёлка
    for y, (a, b) in zip(range(3, 8), [(-5, 5), (-6, 6), (-6, 6), (-6, 6), (-6, 5)]):
        put(g, [(x, y) for x in range(cx + a, cx + b)], "h")
    for x0, top in [(-6, 1), (-3, 0), (0, 0), (3, 1), (5, 2)]:                                # шипы
        for y in range(top, 3): put(g, [(cx + x0 + (1 if y == top else 0), y), (cx + x0 + 1, y)] if y > top else [(cx + x0 + 1, y)], "h")
    put(g, [(cx - 5, 2), (cx - 2, 1), (cx + 1, 1), (cx + 4, 2)], "H")
    put(g, [(cx - 4, 4), (cx - 1, 3), (cx + 2, 4), (cx - 3, 5)], "H")
    put(g, [(cx + 4, 5), (cx + 5, 6), (cx - 6, 7), (cx + 5, 7)], "g")
    put(g, [(cx - 5, 8), (cx - 2, 8), (cx + 1, 8), (cx + 3, 8), (cx - 2, 9)], "h")             # пряди чёлки
    put(g, [(cx - 4, 8), (cx - 3, 8), (cx, 8), (cx + 2, 8)], "S")
    # глаза голубые, нос
    put(g, [(cx - 4, 11), (cx + 3, 11)], "w"); put(g, [(cx - 3, 11), (cx + 2, 11)], "i")
    put(g, [(cx, 13)], "z"); put(g, [(cx - 1, 14), (cx + 1, 14)], "n")
    return g


def norbid():
    """как Norbid до 1.54: каштановые волосы до ушей, острые пряди чёлки на лоб, голубые глаза, без бороды,
    тёмный пиджак, белая рубашка, красный шнурок к пропуску"""
    g, cx = grid(), 12
    body(g, cx, 19, "suit", 10)
    face(g, cx, 5, [4, 5, 5.5, 5.5, 5.5, 5.5, 5.5, 5.5, 5.3, 5, 4.8, 4.4, 4, 3.4, 2.6])  # вытянутое лицо, строки 5–19
    put(g, [(cx - 7, 11), (cx - 7, 12), (cx + 6, 11), (cx + 6, 12)], "z")                    # уши
    for y, (a, b) in zip(range(2, 9), [(-3, 3), (-5, 5), (-6, 6), (-6, 6), (-7, 7), (-7, 7), (-7, 7)]):
        put(g, [(x, y) for x in range(cx + a, cx + b)], "h")
    put(g, [(cx - 1, 3), (cx - 1, 4)], "g")                                                   # пробор чуть сбоку
    put(g, [(cx - 3, 3), (cx - 4, 4), (cx - 5, 5), (cx + 1, 3), (cx + 2, 4), (cx + 3, 5), (cx - 2, 5), (cx + 4, 6)], "H")
    # острые пряди чёлки, между ними виден лоб
    put(g, [(cx - 4, 8), (cx - 1, 8), (cx + 2, 8)], "S"); put(g, [(cx - 3, 8), (cx + 1, 8)], "s")
    put(g, [(cx - 5, 9), (cx - 2, 9), (cx, 9), (cx + 3, 9)], "h"); put(g, [(cx - 5, 8), (cx - 2, 8), (cx, 8), (cx + 3, 8)], "g")
    for y in range(9, 14): put(g, [(cx - 7, y), (cx - 6, y), (cx + 5, y), (cx + 6, y)], "h")  # пряди по бокам, прикрывают уши сверху
    put(g, [(cx - 7, 13), (cx + 6, 13), (cx + 6, 10), (cx + 6, 11), (cx + 5, 12)], "g")
    put(g, [(cx - 4, 11), (cx + 3, 11)], "w"); put(g, [(cx - 3, 11), (cx + 2, 11)], "i")
    put(g, [(cx, 12), (cx, 13)], "z"); put(g, [(cx - 1, 14), (cx + 1, 14)], "n")             # нос
    # щетина: над губой, вокруг рта, по подбородку и низу скул
    put(g, [(x, 15) for x in range(cx - 3, cx + 3)], "u")
    put(g, [(cx - 4, 15), (cx + 3, 15), (cx - 4, 16), (cx - 3, 16), (cx + 2, 16), (cx + 3, 16)], "u")
    put(g, [(x, 17) for x in range(cx - 4, cx + 4)] + [(x, 18) for x in range(cx - 3, cx + 3)] + [(x, 19) for x in range(cx - 2, cx + 2)], "u")
    put(g, [(cx - 5, 14), (cx + 4, 14), (cx - 5, 15), (cx + 4, 15), (cx - 5, 16), (cx + 4, 16)], "u")
    put(g, [(cx - 3, 18), (cx + 1, 17), (cx - 1, 19), (cx + 2, 18), (cx - 2, 15)], "U")       # зерно щетины
    put(g, [(x, 16) for x in range(cx - 2, cx + 2)], "p")                                     # губы
    return g


def marcin():
    g, cx = grid(), 12
    body(g, cx, 19, "collar", 11)
    face(g, cx, 3, [4, 5, 5.5, 6, 6, 6, 6, 6, 6, 6, 5.8, 5.5, 5.2, 4.8, 4.2, 3.6, 2.8])   # широкое лицо, лысая макушка, строки 3–19
    put(g, [(cx - 3, 4), (cx - 4, 5), (cx - 2, 4), (cx - 4, 6)], "S")                      # блик на лысине
    for y in range(9, 13): put(g, [(cx - 7, y), (cx + 6, y)], "h")                          # волосы только по бокам
    put(g, [(cx - 7, 8), (cx + 6, 8), (cx - 6, 9), (cx + 5, 9)], "g")
    put(g, [(cx - 8, 11), (cx - 8, 12), (cx + 7, 11), (cx + 7, 12)], "z")
    put(g, [(cx - 4, 11), (cx + 3, 11)], "w"); put(g, [(cx - 3, 11), (cx + 2, 11)], "i")
    put(g, [(cx, 13), (cx, 14)], "z"); put(g, [(cx - 1, 15), (cx + 1, 15)], "n")
    put(g, [(x, 16) for x in range(cx - 4, cx + 4)] + [(x, 17) for x in range(cx - 5, cx - 1)] + [(x, 17) for x in range(cx + 1, cx + 5)], "d")   # пышные усы
    return g


def moods(kind):
    cx = 12
    by = 10                                          # брови
    L, R = [(cx - 5, by), (cx - 4, by), (cx - 3, by)], [(cx + 2, by), (cx + 3, by), (cx + 4, by)]
    o = {"angry": [], "smug": [], "worried": [], "beaten": []}
    o["angry"] += [(x, y - (1 if x in (cx - 5, cx + 4) else 0), "e") for x, y in L + R] + [(cx - 3, 11, "i"), (cx + 2, 11, "i")]   # нахмуренные брови, глаза видны
    o["worried"] += [(x, y - (1 if x in (cx - 3, cx + 2) else 0), "e") for x, y in L + R] + [(cx + 6, 7, "q"), (cx + 6, 8, "q")]
    o["smug"] += [(x, y, "e") for x, y in L + R]
    o["beaten"] += [(x, y + 1 if x in (cx - 5, cx + 4) else y, "e") for x, y in L + R] + [(cx - 4, 11, "e"), (cx - 3, 11, "e"), (cx + 2, 11, "e"), (cx + 3, 11, "e")]
    if kind == "kacper":     # приветливая улыбка с синими брекетами; злой — стиснутые зубы
        o["smug"] += [(cx - 3, 15, "m"), (cx + 2, 15, "m")] + [(x, 16, "t") for x in range(cx - 2, cx + 2)] + [(cx - 1, 16, "B"), (cx + 1, 16, "B")] + [(x, 17, "m") for x in range(cx - 2, cx + 2)]
        o["angry"] += [(x, 16, "t") for x in range(cx - 2, cx + 2)] + [(cx - 2, 16, "B"), (cx, 16, "B")] + [(x, 15, "m") for x in range(cx - 2, cx + 2)] + [(x, 17, "m") for x in range(cx - 2, cx + 2)]
        o["worried"] += [(cx - 2, 17, "m"), (cx - 1, 16, "m"), (cx, 16, "m"), (cx + 1, 17, "m")]
        o["beaten"] += [(cx - 1, 16, "m"), (cx, 16, "m"), (cx - 1, 17, "m"), (cx, 17, "m")]
    elif kind == "marcin":   # рот под пышными усами
        o["smug"] += [(cx - 1, 18, "m"), (cx, 18, "m"), (cx + 1, 18, "m")]
        o["angry"] += [(x, 18, "m") for x in range(cx - 2, cx + 2)] + [(cx - 2, 19, "m"), (cx + 1, 19, "m")]
        o["worried"] += [(cx - 1, 18, "m"), (cx, 18, "m")]
        o["beaten"] += [(cx - 1, 18, "m"), (cx, 18, "m"), (cx - 1, 19, "m")]
    else:                    # спокойное серьёзное лицо: рот под усами
        o["smug"] += [(cx - 1, 16, "m"), (cx, 16, "m"), (cx + 1, 16, "m"), (cx + 2, 15, "m")]
        o["angry"] += [(x, 16, "m") for x in range(cx - 2, cx + 2)]
        o["worried"] += [(cx - 1, 16, "m"), (cx, 16, "m")]
        o["beaten"] += [(cx - 1, 16, "m"), (cx, 16, "m"), (cx - 1, 17, "m"), (cx, 17, "m")]
    return o


PAL = {
    "kacper": dict(s="#ecc3a2", h="#4a3426", i="#4f8fd6", c="#4a5058"),
    "norbid": dict(s="#f2d3bb", h="#6a4a2e", i="#4f7fc8", c="#2f3439"),
    "marcin": dict(s="#d9a47e", h="#3e2c22", i="#5e4a36", c="#33373d"),
}
COM = dict(K="#241a16", w="#f4f2ee", e="#2a1d18", m="#5b2a26", t="#fbfaf6", B="#3f7bd8", v="#f07a1f", V="#ff9a44", r="#d9dcd6", q="#8fd0ff", n="#9c6a52",
           W="#eef0ee", L="#c62535", p="#c98a78")


def colors(kind):
    mix = lambda a, b, k: "#" + "".join(f"{round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k):02x}" for i in (1, 3, 5))
    p = dict(COM, **PAL[kind])
    sh = lambda c, k: "#" + "".join(f"{max(0, min(255, round(int(c[i:i + 2], 16) * k))):02x}" for i in (1, 3, 5))
    p.update(S=sh(p["s"], 1.08), z=sh(p["s"], 0.84), H=sh(p["h"], 1.35), g=sh(p["h"], 0.7), d=sh(p["h"], 0.82), C=sh(p["c"], 1.35), P=sh(p["s"], 0.92), D=sh(p["h"], 0.62), u=mix(p["s"], p["h"], 0.3), U=mix(p["s"], p["h"], 0.45))
    return p


def main():
    data, prev = {}, Image.new("RGB", (N * 5 * 2 + 10, N * 2 * 3 + 9), (60, 60, 66))
    for k, (kind, fn) in enumerate([("norbid", norbid), ("kacper", kacper), ("marcin", marcin)]):
        g = outline(fn()); mo = moods(kind); pal = colors(kind)
        data[kind] = {"rows": ["".join(r) for r in g], "moods": {m: ["".join(map(str, c)) if False else [x, y, ch] for x, y, ch in v] for m, v in mo.items()}, "pal": pal}
        for j, m in enumerate(["base", "angry", "smug", "worried", "beaten"]):
            gg = [r[:] for r in g]
            for x, y, ch in mo.get(m, []): gg[y][x] = ch
            for y in range(N):
                for x in range(N):
                    ch = gg[y][x]
                    if ch == ".": continue
                    c = pal[ch]; rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
                    for dy in range(2):
                        for dx in range(2): prev.putpixel((j * (N * 2 + 2) + x * 2 + dx, k * (N * 2 + 3) + y * 2 + dy), rgb)
    (ROOT / "tools/out").mkdir(exist_ok=True)
    prev.resize((prev.width * 3, prev.height * 3), Image.NEAREST).save(ROOT / "tools/out/bosses.png")
    js = "// 1.77: портреты начальников — генерирует tools/make_bosses.py, руками не править\nconst BOSS_ART = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (ROOT / "game/00-boss-art.js").write_text(js)
    print("ok", len(js))


main()
