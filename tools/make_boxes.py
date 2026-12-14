#!/usr/bin/env python3
"""1.71: посылки на ленте в пиксельной сетке 3×3 (как фон из make_line.py).
python3 tools/make_boxes.py -> sprites/box.png, box-heavy.png, box-fragile.png, box-express.png, box-lost.png
Рисуется в клетках, потом увеличивается в 3 раза без сглаживания. Пропорции = aspect-ratio в pixel.css."""
import pathlib
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / "sprites"
K = (19, 18, 24)  # обводка, как у людей и фона


def sh(c, k):
    return tuple(max(0, min(255, round(v * k))) for v in c)


def box(w, h, card, top=3, side=2):
    """Коробка: передняя грань, крышка сверху (свет), правый бок (тень), обводка. Возвращает картинку и рамку передней грани."""
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    p = im.load()
    fx0, fy0, fx1, fy1 = 1, top + 1, w - side - 2, h - 2          # передняя грань
    for y in range(h):
        for x in range(w):
            if y >= fy0 and x <= fx1 and fx0 <= x and y <= fy1:
                c = card
                if x == fx0: c = sh(card, 1.12)
                if y == fy1: c = sh(card, 0.8)
            elif y < fy0 and y >= 1 and x >= fx0 + (fy0 - y) - 1 and x <= fx1 + (fy0 - y):
                c = sh(card, 1.2) if y > 1 else sh(card, 1.3)                       # крышка
            elif x > fx1 and x <= w - 2 and y >= fy0 - (x - fx1) and y <= fy1 - (x - fx1) + 1:
                c = sh(card, 0.72)                                                  # бок
            else:
                continue
            p[x, y] = c + (255,)
    # обводка снаружи
    m = [[p[x, y][3] > 0 for x in range(w)] for y in range(h)]
    for y in range(h):
        for x in range(w):
            if m[y][x] and any(not (0 <= x + dx < w and 0 <= y + dy < h) or not m[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                p[x, y] = K + (255,)
    # рёбра между гранями
    for y in range(fy0, fy1 + 1): p[fx1 + 1, y] = sh(card, 0.55) + (255,)
    for x in range(fx0, fx1 + 1): p[x, fy0 - 1] = sh(card, 1.02) + (255,)
    return im, (fx0, fy0, fx1, fy1)


def rect(im, x0, y0, x1, y1, c):
    p = im.load()
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if p[x, y][3]: p[x, y] = c + (255,)


def label(im, x0, y0, w, h, bars=True):
    rect(im, x0, y0, x0 + w - 1, y0 + h - 1, (234, 232, 224))
    rect(im, x0, y0 + h - 1, x0 + w - 1, y0 + h - 1, (190, 188, 180))
    if bars:
        p = im.load()
        for i, x in enumerate(range(x0 + 1, x0 + w - 1)):
            if i % 3 != 2: p[x, y0 + 1] = (40, 40, 44, 255)
        rect(im, x0 + 1, y0 + 3, x0 + w - 3, y0 + 3, (120, 122, 126))


def tape(im, fr, col):
    fx0, fy0, fx1, fy1 = fr
    cx = (fx0 + fx1) // 2
    p = im.load()
    for y in range(1, fy0):
        for x in range(cx - 1 + (fy0 - y), cx + 1 + (fy0 - y)):
            if p[x, y][3] and p[x, y][:3] != K: p[x, y] = col + (255,)
    rect(im, cx - 1, fy0, cx, fy0 + 2, sh(col, 0.92))


def save(im, name):
    im.resize((im.width * 3, im.height * 3), Image.NEAREST).save(OUT / name)
    print(name, im.width * 3, im.height * 3)


CARD = (176, 128, 84)
# обычная: скотч, наклейка со штрихкодом, красный значок-куб
im, fr = box(21, 19, CARD); tape(im, fr, (214, 186, 140))
label(im, fr[0] + 2, fr[1] + 4, 8, 5)
rect(im, fr[2] - 5, fr[1] + 4, fr[2] - 2, fr[1] + 7, (204, 32, 44)); rect(im, fr[2] - 4, fr[1] + 4, fr[2] - 2, fr[1] + 4, (232, 70, 78))
save(im, "box.png")
# тяжёлая: тёмный картон, две чёрные ленты-стяжки, жёлтая наклейка «кг»
im, fr = box(26, 20, (142, 96, 56)); fx0, fy0, fx1, fy1 = fr
for x in (fx0 + 4, fx1 - 4):
    rect(im, x, fy0, x, fy1, (52, 52, 58))
    p = im.load()
    for y in range(1, fy0): p[x + (fy0 - y), y] = (52, 52, 58, 255)
rect(im, fx0 + 9, fy0 + 3, fx1 - 9, fy0 + 8, (238, 196, 46)); rect(im, fx0 + 9, fy0 + 8, fx1 - 9, fy0 + 8, (196, 150, 30))
p = im.load()
for x, y in ((fx0 + 10, fy0 + 5), (fx0 + 10, fy0 + 6), (fx0 + 11, fy0 + 5), (fx0 + 12, fy0 + 4), (fx0 + 12, fy0 + 6)): p[x, y] = (40, 34, 20, 255)
save(im, "box-heavy.png")
# хрупкая: светлый картон, красно-белая лента поперёк, значок-бокал
im, fr = box(17, 18, (190, 146, 100)); fx0, fy0, fx1, fy1 = fr
for x in range(fx0, fx1 + 1):
    rect(im, x, fy0 + 3, x, fy0 + 4, (214, 40, 52) if (x // 2) % 2 else (240, 238, 232))
rect(im, fx0 + 3, fy0 + 7, fx1 - 3, fy1 - 1, (240, 238, 232))
cx = (fx0 + fx1) // 2
for x, y in ((cx - 1, fy0 + 8), (cx, fy0 + 8), (cx + 1, fy0 + 8), (cx - 1, fy0 + 9), (cx + 1, fy0 + 9), (cx, fy0 + 9), (cx, fy0 + 10), (cx - 1, fy0 + 11), (cx, fy0 + 11), (cx + 1, fy0 + 11)):
    p = im.load(); p[x, y] = (214, 40, 52, 255)
save(im, "box-fragile.png")
# экспресс: жёлто-чёрная полоса, красная наклейка
im, fr = box(22, 16, CARD); fx0, fy0, fx1, fy1 = fr
for x in range(fx0, fx1 + 1):
    for y in range(fy0 + 4, fy0 + 7):
        rect(im, x, y, x, y, (238, 196, 46) if ((x + y) // 2) % 2 else (30, 30, 34))
label(im, fx0 + 2, fy0 + 1, 6, 3, bars=False)
rect(im, fx0 + 3, fy0 + 2, fx0 + 6, fy0 + 2, (204, 32, 44))
save(im, "box-express.png")
# потерянная: серая, мятая, порванный скотч, «?»
im, fr = box(20, 18, (134, 139, 128)); fx0, fy0, fx1, fy1 = fr
p = im.load()
for x, y in ((fx1, fy0), (fx1 - 1, fy0), (fx1, fy0 + 1)): p[x, y] = (96, 100, 92, 255)   # вмятина
for x, y in ((fx0 + 3, fy0 + 9), (fx0 + 4, fy0 + 10), (fx0 + 5, fy0 + 9)): p[x, y] = (100, 104, 96, 255)
rect(im, fx0 + 1, fy0 + 1, fx0 + 5, fy0 + 1, (200, 196, 170)); p[fx0 + 6, fy0 + 2] = (200, 196, 170, 255)
label(im, fx0 + 5, fy0 + 3, 7, 7, bars=False)
for x, y in ((7, 1), (8, 1), (9, 2), (8, 3), (8, 4), (8, 6)): p[fx0 + x - 2 + 1, fy0 + 3 + y] = (58, 61, 56, 255)
save(im, "box-lost.png")

# ---------- 1.75: посылки линии в сетке 2×2 (≈ 40 см при человеке 47 точек) -> sprites/pc*.png ----------
def save2(im, name):
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(OUT / name)
    print(name, im.width * 2, im.height * 2)
im, fr = box(12, 11, CARD, top=2, side=1); tape(im, fr, (214, 186, 140))
rect(im, fr[0] + 1, fr[1] + 3, fr[0] + 4, fr[1] + 5, (234, 232, 224)); rect(im, fr[2] - 2, fr[1] + 3, fr[2] - 1, fr[1] + 4, (204, 32, 44))
save2(im, "pc.png")
im, fr = box(15, 11, (142, 96, 56), top=2, side=1); fx0, fy0, fx1, fy1 = fr
for x in (fx0 + 2, fx1 - 2): rect(im, x, fy0, x, fy1, (52, 52, 58))
rect(im, fx0 + 5, fy0 + 2, fx1 - 5, fy0 + 4, (238, 196, 46))
save2(im, "pc-heavy.png")
im, fr = box(10, 11, (190, 146, 100), top=2, side=1); fx0, fy0, fx1, fy1 = fr
for x in range(fx0, fx1 + 1): rect(im, x, fy0 + 2, x, fy0 + 2, (214, 40, 52) if x % 2 else (240, 238, 232))
rect(im, fx0 + 2, fy0 + 4, fx1 - 2, fy1 - 1, (240, 238, 232)); rect(im, (fx0 + fx1) // 2, fy0 + 5, (fx0 + fx1) // 2, fy1 - 2, (214, 40, 52))
save2(im, "pc-fragile.png")
im, fr = box(13, 9, CARD, top=2, side=1); fx0, fy0, fx1, fy1 = fr
for x in range(fx0, fx1 + 1): rect(im, x, fy0 + 2, x, fy0 + 3, (238, 196, 46) if (x // 2) % 2 else (30, 30, 34))
save2(im, "pc-express.png")
im, fr = box(11, 10, (134, 139, 128), top=2, side=1); fx0, fy0, fx1, fy1 = fr
rect(im, fx0 + 3, fy0 + 1, fx1 - 3, fy1 - 1, (234, 232, 224))
for x, y in ((0, 0), (1, 0), (2, 1), (1, 2), (1, 4)): im.load()[fx0 + 3 + x, fy0 + 1 + y] = (58, 61, 56, 255)
save2(im, "pc-lost.png")
