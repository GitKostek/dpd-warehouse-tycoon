"""Поддоны (1.70): python3 tools/make_props.py  -> sprites/pallet-a.png, pallet-b.png, pallet-black.png
Тот же стиль, что у tools/make_line.py: сетка 3x3 px, контур INK, светлая верхняя и тёмная нижняя грань."""
import pathlib
from PIL import Image, ImageDraw
SP = pathlib.Path(__file__).resolve().parent.parent / "sprites"
S = 3
INK, WHITE, RED = "#17161b", "#eceee9", "#c8302b"
BOX, BOXL, BOXD = "#b98a55", "#d3a872", "#8a6038"
WOOD, WOODL, WOODD = "#a9763f", "#c99a5c", "#6e4a26"
PB, PBL, PBD = "#2e3037", "#4a4d56", "#1b1c21"

def new(w, h): return Image.new("RGBA", (w, h), (0, 0, 0, 0))
def box(d, x0, y0, x1, y1, fill, hi=None, lo=None):
    d.rectangle([x0, y0, x1, y1], fill=fill, outline=INK)
    if hi: d.line([(x0 + 1, y0 + 1), (x1 - 1, y0 + 1)], fill=hi)
    if lo: d.line([(x0 + 1, y1 - 1), (x1 - 1, y1 - 1)], fill=lo)
def parcel(d, x0, y0, x1, y1):
    box(d, x0, y0, x1, y1, BOX, BOXL, BOXD)
    cx = (x0 + x1) // 2
    d.line([(cx, y0 + 1), (cx, y0 + 3)], fill=WHITE)                 # клейкая лента сверху
    if x1 - x0 >= 9 and y1 - y0 >= 7:                                # красный значок dpd и полоска текста
        d.rectangle([x0 + 2, y0 + 4, x0 + 4, y0 + 6], fill=RED)
        d.line([(x0 + 6, y0 + 5), (min(x0 + 10, x1 - 2), y0 + 5)], fill=INK)
        d.line([(x0 + 6, y0 + 6), (min(x0 + 9, x1 - 2), y0 + 6)], fill=BOXD)
def wood_pallet(d, x0, x1, ybot):
    """деревянный поддон высотой 7 строк, нижняя строка = ybot"""
    top = ybot - 6
    box(d, x0, top, x1, top + 2, WOOD, WOODL, WOODD)                 # верхний настил
    w = x1 - x0
    for bx in (x0, x0 + w // 2 - 1, x1 - 3):                         # три бруска
        d.rectangle([bx, top + 3, bx + 3, ybot - 2], fill=WOODD, outline=INK)
        d.line([(bx + 1, top + 3), (bx + 1, ybot - 2)], fill=WOOD)
    for a, b in ((x0, x0 + w // 2 - 2), (x0 + w // 2 + 2, x1)):      # нижние доски
        d.rectangle([a, ybot - 1, b, ybot], fill=WOOD, outline=INK)
    d.rectangle([x0 + w // 2 - 2, ybot - 1, x0 + w // 2 + 2, ybot], fill=WOOD, outline=INK)
def save(im, name): im.resize((im.width * S, im.height * S), Image.NEAREST).save(SP / name)

def pallet_a():      # высокая башня: 27x42
    im = new(27, 42); d = ImageDraw.Draw(im)
    wood_pallet(d, 1, 25, 41)
    parcel(d, 1, 23, 25, 34)         # нижний ряд
    parcel(d, 2, 12, 24, 22)         # средний, чуть уже
    parcel(d, 4, 2, 22, 11)          # верхний
    save(im, "pallet-a.png")
def pallet_b():      # широкий поддон в два яруса: 36x34
    im = new(36, 34); d = ImageDraw.Draw(im)
    wood_pallet(d, 1, 34, 33)
    parcel(d, 1, 15, 17, 26); parcel(d, 18, 15, 34, 26)
    parcel(d, 6, 4, 29, 14)
    save(im, "pallet-b.png")
def pallet_black():  # пустой чёрный пластиковый поддон: 34x12
    im = new(34, 12); d = ImageDraw.Draw(im)
    box(d, 0, 0, 33, 4, PB, PBL, PBD)                                # настил
    for x in range(4, 31, 6): d.rectangle([x, 2, x + 2, 3], fill=INK)  # прорези
    for bx in (0, 15, 30):                                           # ножки
        d.rectangle([bx, 5, bx + 3, 10], fill=PBD, outline=INK); d.line([(bx + 1, 5), (bx + 1, 10)], fill=PB)
    d.rectangle([0, 9, 33, 11], fill=PB, outline=INK)                # нижний обвод
    d.line([(1, 10), (32, 10)], fill=PBL)
    for x in (4, 11, 18, 25): d.rectangle([x, 10, x + 3, 11], fill=PBD)   # проёмы в нижнем обводе
    save(im, "pallet-black.png")
pallet_a(); pallet_b(); pallet_black(); print("ok")
