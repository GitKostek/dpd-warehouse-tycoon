#!/usr/bin/env python3
"""Запуск из корня проекта:  python3 tools/make_docks.py
Рисует ворота и прицепы для выгрузки и отгрузки в стиле макета (1.56): тёмная обводка, ступенчатые тени,
лёгкая фактура, цвета — с макета (стены, арки SCAN, табличек клеток). Коробки в прицепе — sprites/box.png с макета.
Плотность та же, что у макета: 1 пиксель картинки = 1 пиксель фона линии (1086 по ширине сцены).
Получается:
  sprites/dock-frame.png    140×184  рама ворот: балка, стойки, резиновые уплотнители, тёмный проём, порог с жёлтой кромкой
  sprites/dock-door.png     116×172  секционные ворота (в CSS прижаты к низу: при подъёме видна нижняя кромка)
  sprites/dock-win.png       88×12   два окошка на воротах
  sprites/trailer.png       112×164  прицеп выгрузки: задняя рама, внутри стена коробок до потолка
  sprites/trailer-empty.png 112×164  тот же прицеп пустой
  sprites/van.png           104×140  бус курьера: открытые задние двери, внутри полка и пара коробок
  sprites/plant.png          48×80   цветок в горшке для бюро (1.58)
  sprites/asphalt.png        64×64   асфальт для «После смены» (1.61): тёмная крошка, повторяется без шва
"""
import random, pathlib
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
SP = root / "sprites"
INK = (19, 18, 24)            # обводка, как на макете
rnd = random.Random(156)

def hx(s): s = s.lstrip("#"); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
def shade(c, k): return tuple(max(0, min(255, round(v * k))) for v in c)
def noisy(c, a=3): return tuple(max(0, min(255, v + rnd.randint(-a, a))) for v in c) + (255,)

class Pic:
    def __init__(s, w, h): s.im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); s.px = s.im.load(); s.w, s.h = w, h
    def rect(s, x, y, w, h, c, a=3):
        c = hx(c) if isinstance(c, str) else c
        for yy in range(max(0, y), min(s.h, y + h)):
            for xx in range(max(0, x), min(s.w, x + w)): s.px[xx, yy] = noisy(c, a)
    def box(s, x, y, w, h, fill, hi=None, lo=None, ink=True, t=1):
        """заливка + свет сверху-слева, тень снизу-справа, обводка"""
        s.rect(x, y, w, h, fill)
        if hi: s.rect(x + t, y + t, w - 2 * t, 1, hi); s.rect(x + t, y + t, 1, h - 2 * t, hi)
        if lo: s.rect(x + t, y + h - t - 1, w - 2 * t, 1, lo); s.rect(x + w - t - 1, y + t, 1, h - 2 * t, lo)
        if ink: s.outline(x, y, w, h, t)
    def outline(s, x, y, w, h, t=1):
        s.rect(x, y, w, t, INK, 1); s.rect(x, y + h - t, w, t, INK, 1); s.rect(x, y, t, h, INK, 1); s.rect(x + w - t, y, t, h, INK, 1)
    def paste(s, im, x, y): s.im.alpha_composite(im, (x, y))
    def save(s, name): s.im.save(SP / name); print(name, s.im.size)

# ---------- рама ворот ----------
STEEL, STEEL_HI, STEEL_LO = "#5b6068", "#7d828b", "#3a3d45"
f = Pic(140, 184)
f.rect(0, 0, 140, 184, "#15161b", 2)                                   # проём
for y in range(14, 30): f.rect(10, y, 120, 1, shade(hx("#15161b"), 0.75 + (y - 14) / 64), 1)   # тень под балкой
f.box(0, 0, 140, 14, STEEL, STEEL_HI, STEEL_LO, t=2)                   # балка
f.rect(4, 6, 132, 2, "#2b2d34", 1)
f.box(0, 12, 11, 172, STEEL, STEEL_HI, STEEL_LO, t=2)                  # стойки
f.box(129, 12, 11, 172, STEEL, STEEL_HI, STEEL_LO, t=2)
f.box(11, 14, 4, 166, "#26262e", "#34343e", None, ink=False)           # резиновые уплотнители
f.box(125, 14, 4, 166, "#26262e", None, "#1b1b22", ink=False)
f.box(0, 176, 140, 8, "#4d5158", "#6d7178", "#35383f", t=1)            # порог
for x in range(3, 137, 6): f.rect(x, 179, 2, 1, "#6d7178", 1)           # рифление
f.rect(1, 176, 138, 2, "#e8ad1b", 2)                                    # жёлтая кромка, как на макете
f.save("dock-frame.png")

# ---------- секционные ворота ----------
DOOR, DOOR_HI, DOOR_LO, SEAM = "#d2d5d0", "#e9ebe7", "#b3b7b2", "#5d6064"
d = Pic(116, 172)
P = 23
for top in range(-(172 % P), 172, P):                                   # панели снизу вверх ровные (ворота прижаты к низу)
    d.rect(0, top, 116, P, DOOR, 3)
    d.rect(0, top, 116, 1, SEAM, 1); d.rect(0, top + 1, 116, 1, DOOR_HI, 2)
    d.rect(0, top + P - 3, 116, 2, DOOR_LO, 2)
    d.rect(0, top + 9, 116, 1, "#c4c7c2", 2); d.rect(0, top + 15, 116, 1, "#c4c7c2", 2)   # рёбра панели
d.rect(0, 0, 2, 172, "#a9ada8", 2); d.rect(114, 0, 2, 172, "#9a9e99", 2)
d.rect(0, 0, 1, 172, INK, 1); d.rect(115, 0, 1, 172, INK, 1)
d.rect(0, 166, 116, 6, "#1d1c24", 1); d.rect(0, 166, 116, 1, INK, 1)       # резиновая кромка
d.rect(8, 162, 10, 3, "#8e928d", 1); d.rect(98, 162, 10, 3, "#8e928d", 1)  # ручки
d.save("dock-door.png")

w = Pic(88, 12)
for x0 in (0, 52):
    w.box(x0, 0, 36, 12, "#2e3438", "#4b565c", None, t=2)
    w.rect(x0 + 4, 3, 6, 1, "#6b7a82", 1)
w.save("dock-win.png")

# ---------- прицеп выгрузки ----------
BOX = Image.open(SP / "box.png").convert("RGBA")
def trailer(full):
    t = Pic(112, 164)
    t.rect(0, 0, 112, 164, "#1b1c22", 2)                                 # кузов изнутри
    for x in range(10, 102, 7): t.rect(x, 8, 1, 146, "#24252c", 1)      # гофра стен
    for y in range(8, 40): t.rect(8, y, 96, 1, shade(hx("#1b1c22"), 0.7 + (y - 8) / 110), 1)
    if full:
        bw, bh = 26, 24
        sm = BOX.resize((bw, bh), Image.NEAREST)
        row, y = 0, 154 - bh
        while y > 6:
            x = 8 - (row % 2) * 9
            while x < 104:
                if rnd.random() < 0.12:                                   # пачка в белой плёнке
                    pk = Pic(bw, bh); pk.box(0, 3, bw, bh - 3, "#dcdcd6", "#eeeeea", "#b8b8b2"); pk.rect(4, 8, 10, 6, "#f5f5f2", 1); pk.outline(4, 8, 10, 6)
                    t.paste(pk.im, x, y)
                else:
                    t.paste(sm, x, y)
                x += bw - 1
            y -= bh - 2; row += 1
        t.rect(0, 0, 112, 7, "#1b1c22", 2)
    t.box(0, 0, 112, 8, "#c9ccc6", "#e3e5e0", "#9ea29d", t=1)              # задняя рама: верх
    t.box(0, 0, 8, 164, "#c9ccc6", "#e3e5e0", "#9ea29d", t=1)              # стойки рамы
    t.box(104, 0, 8, 164, "#c9ccc6", "#e3e5e0", "#9ea29d", t=1)
    for y in (30, 80, 130): t.rect(2, y, 4, 3, "#7d828b", 1); t.rect(106, y, 4, 3, "#7d828b", 1)   # петли
    t.box(0, 154, 112, 10, "#4d5158", "#6d7178", "#35383f", t=1)            # пол кузова
    t.rect(2, 156, 8, 3, "#c42f2a", 1); t.rect(102, 156, 8, 3, "#c42f2a", 1)  # отражатели
    return t
trailer(True).save("trailer.png")
trailer(False).save("trailer-empty.png")

# ---------- бус курьера ----------
v = Pic(104, 140)
v.rect(0, 0, 104, 140, "#202128", 2)
for y in range(10, 36): v.rect(10, y, 84, 1, shade(hx("#202128"), 0.72 + (y - 10) / 95), 1)
v.box(14, 62, 76, 5, "#5b6068", "#7d828b", "#3a3d45")                      # полка
v.paste(BOX.resize((24, 22), Image.NEAREST), 18, 41)
v.paste(BOX.resize((20, 18), Image.NEAREST), 60, 45)
v.paste(BOX.resize((28, 26), Image.NEAREST), 52, 98)
v.box(0, 0, 104, 10, "#e7e8e3", "#f6f6f2", "#bfc1bb", t=1)                 # крыша/рама дверей (белый бус)
v.box(0, 0, 10, 140, "#e7e8e3", "#f6f6f2", "#bfc1bb", t=1)
v.box(94, 0, 10, 140, "#e7e8e3", "#f6f6f2", "#bfc1bb", t=1)
v.rect(2, 96, 6, 10, "#c42f2a", 1); v.rect(96, 96, 6, 10, "#c42f2a", 1)     # фонари
v.rect(3, 97, 4, 2, "#e0533d", 1); v.rect(97, 97, 4, 2, "#e0533d", 1)
v.box(0, 124, 104, 16, "#2b2d34", "#3c3f47", None, t=1)                     # бампер
v.box(10, 118, 84, 7, "#5b6068", "#7d828b", "#3a3d45")                      # порожек
v.save("van.png")

# ---------- цветок в бюро (1.58) ----------
pl = Pic(48, 80)
LEAF, LEAF_HI, LEAF_LO = "#3e7a50", "#5a9a62", "#2a5638"
leaves = [(24, 10, 9), (24, 26, 8), (14, 22, 8), (34, 22, 8), (20, 34, 9), (30, 36, 8), (10, 40, 6), (38, 40, 6)]
for cx, cy, r in leaves:                                     # листья — пиксельные круги со светом сверху и обводкой
    for y in range(cy - r - 1, cy + r + 2):
        for x in range(cx - r - 1, cx + r + 2):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if d2 <= (r + 1) ** 2 and pl.px[x, y][3] == 0: pl.px[x, y] = INK + (255,)
for cx, cy, r in leaves:
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if d2 <= r * r:
                c = LEAF_HI if y < cy - r / 3 and x < cx + r / 3 else LEAF_LO if y > cy + r / 2 else LEAF
                pl.px[x, y] = noisy(hx(c), 3)
pl.rect(23, 44, 2, 12, "#2a5638", 1)                             # стебель
pl.box(10, 52, 28, 6, "#b9774a", "#d08f5e", "#8a5432")           # край горшка
pl.box(12, 57, 24, 22, "#a8733f", "#c4935c", "#7d5530")          # горшок
pl.rect(13, 58, 22, 2, "#6b4a2b", 1)                             # тень под краем
pl.save("plant.png")

# ---------- асфальт для «После смены» (1.61) ----------
a = Pic(64, 64)
for y in range(64):
    for x in range(64):
        v = rnd.random()
        c = "#2f3336" if v < 0.62 else "#363b3e" if v < 0.86 else "#272a2d" if v < 0.97 else "#4a4f52"
        a.px[x, y] = noisy(hx(c), 2)
for _ in range(18):                                          # камешки
    x, y = rnd.randrange(64), rnd.randrange(64)
    a.px[x, y] = noisy(hx("#5b6064"), 4); a.px[(x + 1) % 64, y] = noisy(hx("#3e4346"), 2)
a.save("asphalt.png")
