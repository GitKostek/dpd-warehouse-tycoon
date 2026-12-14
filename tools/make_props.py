"""Поддоны (1.70): python3 tools/make_props.py  -> sprites/pallet-a.png, pallet-b.png, pallet-black.png
Тот же стиль, что у tools/make_line.py: сетка 2x2 px (1.76; евро-поддон 1200 мм = 32 точки), контур INK, светлая верхняя и тёмная нижняя грань."""
import pathlib
from PIL import Image, ImageDraw
SP = pathlib.Path(__file__).resolve().parent.parent / "sprites"
S = 2   # 1.76: сетка 2×2, как у линии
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
    """1.76: евро-поддон сбоку: 1200 мм = 32 точки (x0..x0+31), высота 144 мм ≈ 5 строк; нижняя строка = ybot"""
    top = ybot - 4
    box(d, x0, top, x1, top + 1, WOOD); d.line([(x0 + 1, top), (x1 - 1, top)], fill=WOODL)   # настил
    for bx in (x0, (x0 + x1) // 2 - 1, x1 - 2):                      # три бруска (между ними — карманы для вил)
        d.rectangle([bx, top + 2, bx + 2, ybot - 1], fill=WOODD, outline=INK)
    d.rectangle([x0, ybot, x1, ybot], fill=WOOD)                     # нижняя доска
def save(im, name): im.resize((im.width * S, im.height * S), Image.NEAREST).save(SP / name)

def pallet_a():      # высокий габарит на евро-поддоне: 34x39 (три яруса посылок по 40 см)
    im = new(34, 39); d = ImageDraw.Draw(im)
    wood_pallet(d, 1, 32, 38)
    parcel(d, 1, 23, 32, 33)          # нижний — одна большая коробка
    parcel(d, 3, 12, 30, 22)
    parcel(d, 6, 2, 27, 11)
    save(im, "pallet-a.png")
def pallet_b():      # широкий: два яруса, 34x28
    im = new(34, 28); d = ImageDraw.Draw(im)
    wood_pallet(d, 1, 32, 27)
    parcel(d, 1, 12, 16, 22); parcel(d, 17, 12, 32, 22)
    parcel(d, 6, 2, 27, 11)
    save(im, "pallet-b.png")
def pallet_black():  # пустой чёрный пластиковый поддон 1200 мм: 34x7
    im = new(34, 7); d = ImageDraw.Draw(im)
    box(d, 0, 0, 33, 2, PB, PBL)
    for x in range(4, 31, 6): d.point((x, 1), fill=INK)
    for bx in (0, 15, 30): d.rectangle([bx, 3, bx + 3, 5], fill=PBD, outline=INK)
    d.rectangle([0, 5, 33, 6], fill=PB, outline=INK)
    save(im, "pallet-black.png")
pallet_a(); pallet_b(); pallet_black(); print("ok")
