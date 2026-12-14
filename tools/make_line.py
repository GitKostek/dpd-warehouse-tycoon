"""Сцена линии (1.75: двухуровневая, сетка 2×2 — см. блок 1.75 внизу; до 1.75 — 3×3): python3 tools/make_line.py
Пол и стена — бесшовные wall.webp / floor.webp (те же, что в зонах). Всё остальное рисуется здесь,
на сетке 3x3 пикселя (холст 362x228 -> 1086x684), без вырезок из макета.
Пишет: line-bg.webp, scan.png, sort.png, input.png, cage1-3(e).png, belt.png, incline.png, leg.png.
Заменяет tools/fix_line.py (его больше не запускать — вернёт старые картинки)."""
import math, pathlib
from PIL import Image, ImageDraw

SP = pathlib.Path(__file__).resolve().parent.parent / "sprites"
S, W, H = 3, 362, 228
INK, DARK, STEEL, LIGHT, WHITE = "#17161b", "#34353c", "#6d7279", "#b9bec3", "#eceee9"
RED, REDL, REDD, YEL, YELD, GREEN = "#c8302b", "#e5564a", "#861c1d", "#f2bd1d", "#b88f12", "#4fd36a"
BOX, BOXL, BOXD = "#b98a55", "#d3a872", "#8a6038"

# ---------- мелкий пиксельный шрифт ----------
FONT = {"A": "01110 10001 10001 11111 10001 10001 10001", "C": "01111 10000 10000 10000 10000 10000 01111",
        "E": "11111 10000 10000 11110 10000 10000 11111", "G": "01111 10000 10000 10111 10001 10001 01111",
        "I": "1 1 1 1 1 1 1", "K": "10001 10010 10100 11000 10100 10010 10001",
        "Ł": "10000 10000 10100 11000 10000 10000 11111", "N": "10001 11001 11001 10101 10011 10011 10001",
        "O": "01110 10001 10001 10001 10001 10001 01110", "R": "11110 10001 10001 11110 10100 10010 10001",
        "S": "01111 10000 10000 01110 00001 00001 11110", "T": "11111 00100 00100 00100 00100 00100 00100",
        "W": "10001 10001 10001 10101 10101 10101 01010", "Y": "10001 10001 01010 00100 00100 00100 00100"}
FONT["Ó"] = FONT["O"]
# узкий шрифт (4 px) для табличек клеток: KATOWICE не упирается в края (1.70)
FONT4 = {"A": "0110 1001 1001 1111 1001 1001 1001", "C": "0111 1000 1000 1000 1000 1000 0111",
         "E": "1111 1000 1000 1110 1000 1000 1111", "G": "0111 1000 1000 1011 1001 1001 0111",
         "I": "1 1 1 1 1 1 1", "K": "1001 1010 1100 1100 1010 1001 1001",
         "Ł": "1000 1000 1100 1000 1000 1000 1111", "N": "1001 1101 1101 1011 1011 1001 1001",
         "O": "0110 1001 1001 1001 1001 1001 0110", "R": "1110 1001 1001 1110 1010 1001 1001",
         "S": "0111 1000 1000 0110 0001 0001 1110", "T": "1111 0110 0110 0110 0110 0110 0110",
         "W": "10001 10001 10001 10101 10101 11011 10001", "Y": "1001 1001 0110 0110 0110 0110 0110"}
FONT4["Ó"] = FONT4["O"]
def text(d, cx, y, s, fill, k=1, font=None):
    glyphs = [(font or FONT)[c].split() for c in s]
    x = cx - (sum(len(g[0]) + 1 for g in glyphs) - 1) * k // 2
    for c, g in zip(s, glyphs):
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == "1": d.rectangle([x + i * k, y + j * k, x + i * k + k - 1, y + j * k + k - 1], fill=fill)
        if c == "Ó": d.point([(x + 3, y - 2), (x + 2, y - 1)], fill=fill)
        x += (len(g[0]) + 1) * k

def layer():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def big(im): return im.resize((im.width * S, im.height * S), Image.NEAREST)
def box(d, x0, y0, x1, y1, fill, hi=None, lo=None, edge=INK):
    d.rectangle([x0, y0, x1, y1], fill=fill, outline=edge)
    if hi: d.line([(x0 + 1, y0 + 1), (x1 - 1, y0 + 1)], fill=hi)
    if lo: d.line([(x0 + 1, y1 - 1), (x1 - 1, y1 - 1)], fill=lo)
def parcel(d, x0, y0, x1, y1):
    box(d, x0, y0, x1, y1, BOX, BOXL, BOXD)
    d.line([((x0 + x1) // 2, y0 + 1), ((x0 + x1) // 2, y0 + 2)], fill=WHITE)
    if x1 - x0 > 6: d.rectangle([x0 + 2, y1 - 3, x0 + 3, y1 - 2], fill=RED)

# ---------- клетка 46x61 (1.74: роллконтейнер) ----------
# Вид чуть сбоку и сверху: передняя рама с сеткой, правая боковина в перспективе (задние стойки на 5 px правее и на 4 выше),
# трубчатые стойки со светом и тенью, полка-перемычка посередине, стальное дно, четыре колеса на вилках, табличка города
# на хомутах. Коробки (full) — только в строках 32–51: их открывает --fill, поэтому пустая и полная клетки совпадают точка в точку.
MESH, MESHD, DECK = "#a12723", "#7a1c1a", "#3f4148"
def tube(d, x0, y0, x1, y1):   # вертикальная труба 3 px: свет / цвет / тень, обводка
    d.rectangle([x0 - 1, y0 - 1, x1 + 1, y1 + 1], fill=INK)
    d.rectangle([x0, y0, x1, y1], fill=RED); d.line([(x0, y0), (x0, y1)], fill=REDL); d.line([(x1, y0), (x1, y1)], fill=REDD)
def rail(d, x0, x1, y):        # горизонтальная труба 2 px
    d.rectangle([x0, y - 1, x1, y + 2], fill=INK); d.line([(x0, y), (x1, y)], fill=REDL); d.line([(x0, y + 1), (x1, y + 1)], fill=RED)
def castor(d, cx, y, dim=1.0):  # колесо на поворотной вилке: пластина, вилка, шина, ступица
    st, hub = (STEEL, LIGHT) if dim == 1.0 else ("#4a4c52", "#7d8187")
    d.rectangle([cx - 2, y, cx + 2, y + 1], fill=st, outline=INK)
    d.rectangle([cx - 1, y + 2, cx + 1, y + 3], fill=st, outline=INK)
    d.rectangle([cx - 2, y + 3, cx + 2, y + 7], fill="#2b2c31", outline=INK)
    d.point([(cx - 2, y + 3), (cx + 2, y + 3), (cx - 2, y + 7), (cx + 2, y + 7)], fill=(0, 0, 0, 0))
    d.point([(cx, y + 5)], fill=hub)
def cage(city, full):
    im = Image.new("RGBA", (46, 61), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    FX0, FX1, TOP, BOT, DX, DY = 2, 35, 8, 51, 5, -4          # передняя рама и сдвиг задней
    # задние колёса и дно — дальше всего
    castor(d, FX0 + DX + 3, BOT + DY + 2, 0.8); castor(d, FX1 + DX - 1, BOT + DY + 2, 0.8)
    d.polygon([(FX0, BOT), (FX1, BOT), (FX1 + DX, BOT + DY), (FX0 + DX, BOT + DY)], fill=DECK, outline=INK)
    # задние стойки и верхняя задняя рама (видны сквозь сетку)
    tube(d, FX1 + DX - 1, TOP + DY, FX1 + DX + 1, BOT + DY)
    d.line([(FX0 + DX, TOP + DY), (FX1 + DX, TOP + DY)], fill=MESHD)
    if full:
        for r in [(5, 43, 15, 51), (16, 45, 26, 51), (27, 42, 33, 51), (8, 34, 19, 42), (22, 37, 32, 41)]:
            parcel(d, *r)
    # сетка — тонкая проволока: отдельным полупрозрачным слоем, коробки и стена за ней видны
    mesh = Image.new("RGBA", im.size, (0, 0, 0, 0)); md = ImageDraw.Draw(mesh)
    M, MD = (161, 39, 35, 190), (122, 28, 26, 200)
    for i in range(1, DX):                                            # правая боковина в перспективе
        x = FX1 + 1 + i; y0 = TOP - round(i * -DY / DX); y1 = BOT - round(i * -DY / DX)
        md.line([(x, y0), (x, y1)], fill=MD if i % 2 else M)
    for y in range(TOP + 4, BOT, 4): md.line([(FX1 + 2, y), (FX1 + DX - 1, y + DY + 1)], fill=M)
    for x in range(FX0 + 5, FX1 - 1, 5): md.line([(x, TOP + 2), (x, BOT - 1)], fill=M)        # передняя: ячейка 5×5
    for y in range(TOP + 5, BOT - 1, 5): md.line([(FX0 + 2, y), (FX1 - 2, y)], fill=M)
    im.alpha_composite(mesh); d = ImageDraw.Draw(im)
    d.line([(FX1 + 1, TOP), (FX1 + DX, TOP + DY)], fill=REDL)       # верх боковины
    rail(d, FX0, FX1, 30)                                             # полка-перемычка
    # передние стойки, верх и низ рамы
    tube(d, FX0 - 1, TOP, FX0 + 1, BOT + 1); tube(d, FX1 - 1, TOP, FX1 + 1, BOT + 1)
    rail(d, FX0, FX1, TOP - 1)
    d.line([(FX1 + 1, TOP - 1), (FX1 + DX, TOP + DY - 1)], fill=RED); d.line([(FX1 + 1, TOP), (FX1 + DX, TOP + DY)], fill=INK)
    # дно спереди: красная кромка и стальной лист
    d.rectangle([FX0 - 2, BOT, FX1 + 2, BOT + 3], fill=RED, outline=INK); d.line([(FX0 - 1, BOT + 1), (FX1 + 1, BOT + 1)], fill=REDL)
    d.polygon([(FX1 + 2, BOT), (FX1 + DX + 2, BOT + DY), (FX1 + DX + 2, BOT + DY + 3), (FX1 + 2, BOT + 3)], fill=REDD, outline=INK)
    castor(d, FX0 + 2, BOT + 4); castor(d, FX1 - 2, BOT + 4)
    # табличка города на двух хомутах
    box(d, 1, 0, 44, 11, WHITE, "#ffffff", LIGHT)
    for x in (6, 39): d.rectangle([x, 11, x + 1, 13], fill=STEEL, outline=INK)
    text(d, 23, 3, city, INK, font=FONT4)
    return im

# ---------- кусок ленты 30x19: 6 роликов по 5 px ----------
def belt_tile():
    im = Image.new("RGBA", (30, 19), INK); d = ImageDraw.Draw(im)
    for x in range(0, 30, 5):
        d.rectangle([x, 4, x + 3, 13], fill=LIGHT); d.line([(x, 4), (x, 13)], fill=WHITE)
        d.line([(x + 3, 4), (x + 3, 13)], fill=STEEL); d.line([(x, 13), (x + 3, 13)], fill=STEEL)
        d.line([(x + 4, 4), (x + 4, 13)], fill=DARK)
    d.line([(0, 1), (29, 1)], fill=REDL); d.line([(0, 2), (29, 2)], fill=REDD)
    d.rectangle([0, 15, 29, 17], fill=RED); d.line([(0, 15), (29, 15)], fill=REDL); d.line([(0, 17), (29, 17)], fill=REDD)
    return im

def leg():
    im = Image.new("RGBA", (6, 16), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    box(d, 1, 0, 4, 13, RED); d.line([(2, 1), (2, 12)], fill=REDL); box(d, 0, 13, 5, 15, DARK, STEEL)
    return im

# ---------- фон ----------
def background():
    wall, floor = Image.open(SP / "wall.webp").convert("RGBA"), Image.open(SP / "floor.webp").convert("RGBA")
    bg = Image.new("RGBA", (W * S, H * S), INK)
    for x in range(0, W * S, wall.width):
        bg.paste(wall.crop((0, 0, wall.width, 24)), (x, 0)); bg.paste(wall, (x, 24))
    for x in range(0, W * S, floor.width):
        for y in range(292, H * S, floor.height): bg.paste(floor, (x, y))
    o, d = layer()
    d.rectangle([0, 0, W, 2], fill=INK)
    d.rectangle([0, 80, W, 85], fill=REDD); d.line([(0, 80), (W, 80)], fill=RED)
    d.rectangle([0, 92, W, 97], fill=DARK); d.line([(0, 97), (W, 97)], fill=INK)
    for x in (68, 226, 306):                                   # колонны
        box(d, x, 0, x + 6, 97, STEEL); d.line([(x + 1, 0), (x + 1, 96)], fill=LIGHT)
        for y in (8, 44, 80): box(d, x - 1, y, x + 7, y + 3, DARK, STEEL)
    for x in (90, 323):                                        # красные трубы
        box(d, x, 0, x + 4, 97, RED); d.line([(x + 1, 0), (x + 1, 96)], fill=REDL)
        for y in (26, 66): box(d, x - 1, y, x + 5, y + 3, REDD, RED)
    for x in (30, 130, 200, 280):                              # лампы
        d.rectangle([x, 3, x + 1, 8], fill=INK); box(d, x - 7, 9, x + 8, 14, DARK, STEEL)
        d.rectangle([x - 5, 14, x + 6, 16], fill="#ffe9a0")
    # вывеска
    box(d, 10, 44, 62, 72, WHITE, "#ffffff", LIGHT)
    d.polygon([(15, 54), (22, 50), (29, 54), (29, 63), (22, 67), (15, 63)], fill=RED, outline=REDD)
    d.line([(15, 54), (22, 58), (29, 54)], fill=WHITE); d.line([(22, 58), (22, 66)], fill=WHITE)
    for i, gx in enumerate((33, 42, 51)):                      # d p d
        if i == 1: box_ = [(gx, 55, gx + 1, 67), (gx + 2, 55, gx + 6, 56), (gx + 5, 57, gx + 6, 61), (gx + 2, 61, gx + 6, 62)]
        else: box_ = [(gx + 5, 49, gx + 6, 62), (gx, 55, gx + 4, 56), (gx, 57, gx + 1, 61), (gx, 61, gx + 4, 62)]
        for r in box_: d.rectangle(r, fill=INK)
    # разметка
    for x in range(64, 325, 9): d.rectangle([x, 100, x + 5, 101], fill=YEL)
    for y in (111, 216):
        d.rectangle([0 if y > 200 else 54, y, W, y + 2], fill=YEL); d.line([(0 if y > 200 else 54, y + 2), (W, y + 2)], fill=YELD)
    # автомат ENERGY
    d.ellipse([320, 108, 361, 114], fill="#00000040")
    box(d, 322, 56, 360, 111, RED, REDL, REDD); text(d, 341, 59, "ENERGY", WHITE)
    box(d, 333, 68, 356, 102, INK)
    for j, y in enumerate((71, 79, 87, 95)):
        for i, x in enumerate((336, 343, 350)):
            d.rectangle([x, y, x + 2, y + 4], fill=("#d8577f", "#4f8fd6", "#f2bd1d", "#3fa36b")[(i + j) % 4])
            d.point((x + 1, y - 1), fill=WHITE)
    box(d, 336, 105, 353, 108, DARK)
    # тени
    d.rectangle([52, 183, 308, 188], fill="#00000030")
    # спуск: путь низа посылки = INCLINE из game/02-scene.js
    pts = [(38, 111), (38, 123), (36, 137), (34, 150), (34, 160), (39, 167), (50, 168), (60, 164)]
    for width, col in ((24, INK), (22, RED), (16, INK), (14, STEEL)):
        d.line(pts, fill=col, width=width, joint="curve")
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):               # ролики поперёк пути
        n = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / n, (y1 - y0) / n
        for k in range(1, int(n), 4):
            cx, cy = x0 + ux * k, y0 + uy * k
            d.line([(cx - uy * 6, cy + ux * 6), (cx + uy * 6, cy - ux * 6)], fill=LIGHT, width=2)
    box(d, 27, 92, 49, 111, DARK, STEEL)                       # люк в стене
    d.rectangle([30, 95, 46, 110], fill=INK)
    for x in range(31, 46, 4): d.rectangle([x, 95, x + 2, 107], fill=DARK)
    bg.alpha_composite(big(o))
    # клетки (пустые) — на тех же местах, что в CSS
    for x, city in zip((102, 169, 248), ("KRAKÓW", "KATOWICE", "WROCŁAW")):
        sh, sd = layer(); sd.ellipse([x, 96, x + 45, 102], fill="#00000045"); bg.alpha_composite(big(sh))
        bg.alpha_composite(big(cage(city, False)), (x * S, 117))
    # лента
    tile = big(belt_tile())
    for x in range(201, 912, tile.width): bg.alpha_composite(tile.crop((0, 0, min(tile.width, 912 - x), tile.height)), (x, 453))
    bg.alpha_composite(tile.crop((0, 0, 201 - 162, tile.height)), (162, 453))
    o, d = layer()
    d.rectangle([54, 170, 303, 173], fill=DARK); d.line([(54, 174), (303, 174)], fill=INK)
    box(d, 303, 149, 307, 173, RED, REDL, REDD)
    bg.alpha_composite(big(o))
    for x in (66, 112, 158, 204, 250, 296): bg.alpha_composite(big(leg()), (x * S, 170 * S))
    # поддоны
    for name, pos in (("pallet-a.png", (978, 372)), ("pallet-b.png", (966, 526))):
        p = Image.open(SP / name).convert("RGBA")
        sh, sd = layer(); sd.ellipse([pos[0] // 3 - 2, (pos[1] + p.height) // 3 - 4, (pos[0] + p.width) // 3 + 2, (pos[1] + p.height) // 3 + 2], fill="#00000045")
        bg.alpha_composite(big(sh)); bg.alpha_composite(p, pos)
    bg.convert("RGB").save(SP / "line-bg.webp", lossless=True)

# ---------- накладки: рисуются на том же холсте и вырезаются по прямоугольнику из CSS ----------
def scan():   # стойки стоят ЗА лентой (до y 151), посылки едут перед ними и под табло
    o, d = layer()
    for x in (65, 114):
        box(d, x, 106, x + 6, 150, YEL)
        for y in range(108, 150, 8):
            for k in range(4): d.line([(x + 1, y + k + 2), (x + 5, y + k - 2)], fill=INK)
        box(d, x, 106, x + 6, 150, None); box(d, x - 1, 148, x + 7, 150, DARK)
    box(d, 66, 108, 119, 129, DARK, STEEL, INK)
    box(d, 76, 117, 106, 127, "#14392f")                       # экран (.gate-screen)
    box(d, 74, 99, 111, 109, YEL, "#ffdc66", YELD); text(d, 93, 101, "SCAN", INK)
    d.rectangle([89, 129, 95, 130], fill=RED)                  # излучатель
    big(o).crop((192, 297, 192 + 171, 297 + 174)).save(SP / "scan.png")

def sorter():  # закрытый туннель поверх ленты: посылки уходят в шторку и выходят с другой стороны
    o, d = layer()
    box(d, 221, 105, 268, 167, RED, REDL, REDD)
    box(d, 225, 109, 264, 126, REDD, None, None)
    text(d, 245, 114, "SORT", WHITE)
    for x, c in zip((236, 243, 250), (GREEN, YEL, GREEN)): box(d, x, 129, x + 3, 132, c)
    box(d, 228, 137, 261, 160, DARK, STEEL)
    for y in (142, 147, 152): d.line([(231, y), (258, y)], fill=INK)
    for x0 in (217, 265):                                      # шторки на входе и выходе
        box(d, x0, 128, x0 + 7, 166, DARK)
        for x in range(x0 + 2, x0 + 7, 2): d.line([(x, 131), (x, 164)], fill=INK)
    box(d, 219, 166, 270, 167, INK)
    for x in (223, 261): box(d, x, 167, x + 4, 167, DARK)
    big(o).crop((651, 312, 651 + 165, 312 + 192)).save(SP / "sort.png")

def feeder():  # приёмник внизу спуска: из него посылка выезжает на ленту
    o, d = layer()
    box(d, 39, 136, 63, 166, RED, REDL, REDD); box(d, 38, 135, 64, 139, REDD, RED)
    d.polygon([(45, 148), (51, 145), (57, 148), (57, 155), (51, 158), (45, 155)], fill=WHITE, outline=REDD)
    d.line([(45, 148), (51, 151), (57, 148)], fill=RED); d.line([(51, 151), (51, 158)], fill=RED)
    box(d, 63, 150, 64, 166, DARK)
    big(o).crop((114, 405, 114 + 81, 405 + 96)).save(SP / "input.png")

# ====================== 1.75: линия — двухуровневая система на сетке 2×2 px ======================
# Холст 543×342 точки -> 1086×684. Мост с верхней лентой и постом сканирования, SORT, спираль вниз, нижняя кольцевая лента,
# клетки у стены под мостом, отвод крупных посылок на паллету линии. Пути посылок в game/02-scene.js (PL_*) — в тех же пикселях.
S2, W2, H2 = 2, 543, 342
def layer2(): im = Image.new("RGBA", (W2, H2), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def big2(im): return im.resize((im.width * S2, im.height * S2), Image.NEAREST)
LOOP_L, LOOP_R, FAR_Y, NEAR_Y, RAD = 55, 430, 223, 283, 30   # кольцо: низ посылки на дальней/ближней ветке, центры поворотов
def loop_path(dy=0, n=40):
    pts = [(x, FAR_Y + dy) for x in range(LOOP_R, LOOP_L - 1, -5)]
    for i in range(1, n): a = -math.pi / 2 - math.pi * i / n; pts.append((LOOP_L + RAD * math.cos(a), (FAR_Y + NEAR_Y) / 2 + RAD * math.sin(a) + dy))   # левый поворот: сверху вниз
    pts += [(x, NEAR_Y + dy) for x in range(LOOP_L, LOOP_R + 1, 5)]
    for i in range(1, n): a = math.pi / 2 - math.pi * i / n; pts.append((LOOP_R + RAD * math.cos(a), (FAR_Y + NEAR_Y) / 2 + RAD * math.sin(a) + dy))      # правый: снизу вверх
    return pts
def line2_bg():
    wall, floor = Image.open(SP / "wall.webp").convert("RGBA"), Image.open(SP / "floor.webp").convert("RGBA")
    bg = Image.new("RGBA", (W2 * S2, H2 * S2), INK)
    for x in range(0, W2 * S2, wall.width):
        bg.paste(wall.crop((0, 0, wall.width, 24)), (x, 0)); bg.paste(wall, (x, 24))
    for x in range(0, W2 * S2, floor.width):
        for y in range(292, H2 * S2, floor.height): bg.paste(floor, (x, y))
    o, d = layer2()
    d.rectangle([0, 0, W2, 2], fill=INK)
    for x in (110, 250, 390):                                  # лампы
        d.rectangle([x, 3, x + 1, 7], fill=INK); box(d, x - 9, 8, x + 10, 12, DARK, STEEL); d.rectangle([x - 7, 12, x + 8, 14], fill="#ffe9a0")
    box(d, 20, 18, 74, 44, WHITE, "#ffffff", LIGHT)            # вывеска dpd
    d.polygon([(25, 26), (31, 23), (37, 26), (37, 35), (31, 38), (25, 35)], fill=RED, outline=REDD)
    d.line([(25, 26), (31, 29), (37, 26)], fill=WHITE); d.line([(31, 29), (31, 37)], fill=WHITE)
    for i, gx in enumerate((42, 51, 60)):
        r_ = [(gx, 28, gx + 1, 40), (gx + 2, 28, gx + 6, 29), (gx + 5, 30, gx + 6, 34), (gx + 2, 34, gx + 6, 35)] if i == 1 else \
             [(gx + 5, 22, gx + 6, 35), (gx, 28, gx + 4, 29), (gx, 30, gx + 1, 34), (gx, 34, gx + 4, 35)]
        for r in r_: d.rectangle(r, fill=INK)
    # приёмник в стене слева: отсюда посылки из выгрузки въезжают на верхнюю ленту
    box(d, 0, 56, 20, 82, DARK, STEEL); d.rectangle([0, 59, 17, 80], fill=INK)
    for x in range(1, 17, 3): d.rectangle([x, 59, x + 1, 77], fill="#2a2b31")
    # мост: колонны с раскосами, настил, перила за постом
    for x in (30, 165, 300, 435):
        box(d, x - 2, 100, x + 2, 152, STEEL); d.line([(x - 1, 100), (x - 1, 151)], fill=LIGHT)
        box(d, x - 4, 151, x + 4, 153, DARK)
    for x0, x1 in ((30, 165), (165, 300), (300, 435)):
        d.line([(x0 + 2, 104), (x1 - 2, 136)], fill=DARK); d.line([(x0 + 2, 136), (x1 - 2, 104)], fill=DARK)
    d.polygon([(0, 86), (452, 86), (452, 98), (0, 98)], fill="#5d6168", outline=INK)        # настил
    for x in range(4, 450, 6): d.line([(x, 87), (x, 97)], fill="#53575e")
    box(d, 0, 98, 452, 103, RED, REDL, REDD)                    # балка моста
    for x in range(10, 452, 36): box(d, x, 58, x + 1, 86, STEEL)                          # перила за спиной
    for y in (62, 72): d.line([(0, y), (452, y)], fill=YEL); d.line([(0, y + 1), (452, y + 1)], fill=YELD)
    box(d, 452, 70, 457, 103, STEEL)
    # пустые клетки у стены
    for x, city in zip((77, 212, 347), ("KRAKÓW", "KATOWICE", "WROCŁAW")):
        d.ellipse([x - 1, 163, x + 47, 169], fill="#00000040")
        o.alpha_composite(cage(city, False), (x, 106))
    # автомат ENERGY
    d.ellipse([486, 162, 541, 170], fill="#00000040")
    box(d, 488, 88, 538, 166, RED, REDL, REDD); text(d, 513, 92, "ENERGY", WHITE)
    box(d, 494, 102, 532, 152, INK)
    for j, y in enumerate(range(105, 148, 10)):
        for i, x in enumerate(range(497, 530, 7)):
            d.rectangle([x, y, x + 3, y + 6], fill=("#d8577f", "#4f8fd6", "#f2bd1d", "#3fa36b")[(i + j) % 4]); d.point((x + 1, y - 1), fill=WHITE)
    box(d, 498, 156, 528, 161, DARK)
    # разметка: проход у кольца и проезд вузеков
    for x in range(0, W2, 12): d.rectangle([x, 172, x + 7, 173], fill=YEL)
    for y in (305, 336): d.rectangle([0, y, W2, y + 1], fill=YEL); d.line([(0, y + 1), (W2, y + 1)], fill=YELD)
    # паллета линии (евро, 1.2 м = 32 точки) — на неё съезжают крупные посылки
    d.ellipse([462, 322, 500, 327], fill="#00000040")
    box(d, 465, 318, 497, 320, "#b37c48", "#cf9a62", "#8a5c34")
    for x in (465, 480, 494): box(d, x, 320, x + 3, 325, "#9c6a3c")
    box(d, 465, 324, 497, 325, "#8a5c34")
    bg.alpha_composite(big2(o))
    bg.convert("RGB").save(SP / "line-bg.webp", lossless=True)
def line2_conv():   # передний план: ленты, ножки, спираль, отвод — люди за лентами закрыты ими
    o, d = layer2()
    # верхняя лента на мосту
    for x in range(12, 420, 40): box(d, x, 80, x + 2, 97, DARK)
    box(d, 0, 74, 420, 80, RED, REDL, REDD)
    d.rectangle([0, 71, 420, 73], fill=STEEL)
    for x in range(1, 420, 3): d.line([(x, 71), (x, 72)], fill=LIGHT)
    d.line([(0, 70), (420, 70)], fill=INK)
    # спираль вниз: колонна и винтовой жёлоб (передняя половина витков светлее)
    box(d, 446, 66, 454, 230, STEEL); d.line([(447, 66), (447, 229)], fill=LIGHT)
    turns, top, bot = 3, 76, 223
    pts = [(450 + 16 * math.sin(t / 60 * 2 * math.pi * turns - math.pi / 2), top + (bot - top) * t / 60) for t in range(61)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        front = (y0 - top) / (bot - top) * turns % 1 < 0.5
        d.line([(x0, y0), (x1, y1)], fill=INK, width=7); d.line([(x0, y0), (x1, y1)], fill=RED if front else REDD, width=5)
        d.line([(x0, y0 - 2), (x1, y1 - 2)], fill=STEEL if front else DARK, width=2)
    d.line([(420, 72), (434, 76)], fill=INK, width=5); d.line([(420, 72), (434, 76)], fill=STEEL, width=3)
    # кольцо: ножки, боковина, лента с роликами
    for x in range(LOOP_L, LOOP_R + 1, 30):
        box(d, x, FAR_Y + 4, x + 2, FAR_Y + 16, DARK); box(d, x, NEAR_Y + 4, x + 2, NEAR_Y + 16, DARK)
        box(d, x - 2, NEAR_Y + 16, x + 4, NEAR_Y + 17, INK)
    side, top_ = loop_path(4), loop_path(-3)
    d.line(side + side[:1], fill=INK, width=8, joint="curve"); d.line(side + side[:1], fill=REDD, width=6, joint="curve")
    d.line(loop_path(2) + loop_path(2)[:1], fill=RED, width=3, joint="curve")
    d.line(top_ + top_[:1], fill=INK, width=9, joint="curve"); d.line(top_ + top_[:1], fill=STEEL, width=7, joint="curve")
    for (x0, y0), (x1, y1) in zip(top_, top_[1:]):              # ролики поперёк хода
        n = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0) / n, (y1 - y0) / n
        for k in range(0, int(n), 3):
            cx, cy = x0 + ux * k, y0 + uy * k
            d.line([(cx - uy * 3, cy + ux * 3), (cx + uy * 3, cy - ux * 3)], fill=LIGHT)
    # отвод с ближней ветки на паллету: роликовый жёлоб
    ch = [(400, NEAR_Y + 1), (430, 296), (458, 310), (472, 315)]
    d.line(ch, fill=INK, width=8, joint="curve"); d.line(ch, fill=STEEL, width=6, joint="curve")
    for (x0, y0), (x1, y1) in zip(ch, ch[1:]):
        n = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / n, (y1 - y0) / n
        for k in range(0, int(n), 3): d.point((x0 + ux * k, y0 + uy * k), fill=LIGHT)
    box(d, 396, NEAR_Y - 6, 404, NEAR_Y - 2, YEL, None, YELD)   # толкатель отвода
    big2(o).save(SP / "conv.png")
def line2_scan():   # арка сканирования над верхней лентой: стойки, табло SCAN, монитор
    im = Image.new("RGBA", (36, 48), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for x in (3, 30): box(d, x, 10, x + 3, 46, DARK, STEEL)
    box(d, 1, 8, 34, 12, DARK, STEEL)
    box(d, 5, 0, 30, 8, YEL, "#ffe066", YELD); text(d, 18, 1, "SCAN", INK, font=FONT4)
    box(d, 22, 16, 33, 24, INK); d.rectangle([23, 17, 32, 23], fill="#121417")   # монитор (текст рисует игра)
    d.line([(6, 24), (29, 24)], fill="#ff3b4d")                                   # луч
    big2(im).save(SP / "scan.png")
def line2_sort():   # тоннель SORT над верхней лентой
    im = Image.new("RGBA", (50, 30), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    box(d, 0, 0, 49, 22, RED, REDL, REDD); box(d, 4, 3, 45, 11, "#7d1418"); text(d, 25, 4, "SORT", WHITE, font=FONT4)
    for i, c in enumerate((GREEN, YEL, GREEN)): box(d, 17 + i * 6, 14, 20 + i * 6, 17, c)
    d.rectangle([3, 22, 46, 29], fill=INK)
    for x in range(4, 46, 3): d.rectangle([x, 22, x + 1, 27], fill="#2a2b31")   # шторка
    big2(im).save(SP / "sort.png")

line2_bg(); line2_conv(); line2_scan(); line2_sort()
for i, city in enumerate(("KRAKÓW", "KATOWICE", "WROCŁAW"), 1):
    big2(cage(city, True)).save(SP / f"cage{i}.png"); big2(cage(city, False)).save(SP / f"cage{i}e.png")
t = big2(belt_tile()); t.save(SP / "belt.png"); t.transpose(Image.ROTATE_270).save(SP / "incline.png")   # 1.76: ленты зон тоже 2×2
big2(leg()).crop((0, 0, 12, 31)).save(SP / "leg.png")
print("ok")
