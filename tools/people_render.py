"""Образец человечков 1.63 (по фото со склада): python3 tools/people_render.py → tools/out/people_sample.png
Только образец, в игру не встроено."""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import people_art as A

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "out"; OUT.mkdir(parents=True, exist_ok=True)
FONT = "/usr/share/fonts/truetype/google-fonts/ofl/opensans/OpenSans[wdth,wght].ttf"
def hx(s): s = s.lstrip("#"); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
def sh(c, k): return tuple(max(0, min(255, round(v * k))) for v in c)

BASE = dict(ink="#141218", hair="#4a3224", skin="#d9a27c", shirt="#2b2d34", sleeve="#c42f2a", logo="#e9e8e2",
            pants="#262c3d", shoe="#1c1b20")
ORANGE = "#f07a1f"

def palette(L):
    p = {".": None, "K": hx(L["ink"]), "e": hx("#1a1416"), "m": sh(hx(L["skin"]), 0.62), "w": hx(L["logo"]),
         "L": hx("#d8293a"), "W": hx(L.get("shirtv", "#eef0ee")), "T": hx(L["tie"] if isinstance(L.get("tie"), str) else "#c62535"),
         "Y": hx("#b9bcb8"),                                         # серая светоотражающая полоса
         "E": hx(L.get("muff", "#2a2a30")), "F": sh(hx(L.get("muff", "#2a2a30")), 1.6),
         "G": hx("#c9cbc4"), "J": hx("#9a9d96"),                    # перчатки
         "Q": hx("#7fb3e0")}                                        # экран телефона
    for (lo, mid, hi), key in ((("g", "h", "H"), "hair"), (("z", "s", "S"), "skin"), (("x", "c", "C"), "shirt"),
                               (("q", "r", "R"), "sleeve"), (("o", "p", "P"), "pants")):
        c = hx(L[key]); p[lo] = sh(c, 0.72); p[mid] = c; p[hi] = sh(c, 1.45 if key == "hair" else 1.22)
    if L.get("beanie"):
        c = hx(L["beanie"]); p.update({"O": sh(c, 0.75), "n": c, "N": sh(c, 1.35)})
    p["b"] = hx(L["shoe"]); p["B"] = sh(hx(L["shoe"]), 1.8)
    return p

def grid(rows): return [list(r) for r in rows]
def text(g): return ["".join(r) for r in g]
def put(g, x, y, ch):
    if 0 <= y < len(g) and 0 <= x < len(g[y]): g[y][x] = ch

# ---------- голова: причёска, капюшон, шапка, наушники ----------
def head_for(L, back=False):
    g = grid(A.HEAD_BACK if back else A.HEAD)
    style = L.get("style", "")
    if style == "bald":
        for y in range(1, 6):
            for x, ch in enumerate(g[y]):
                if ch in "hHg" and not (y >= 4 and x >= 9): g[y][x] = "S" if ch == "H" else "s"
    if style == "long":
        for y in (7, 8, 9):
            for x in range(8, 12):
                if g[y][x] in "Kzs.": g[y][x] = "g" if x < 11 else "K"
    if style == "buzz":
        g[0] = list("..............."); g[1] = list("....KKKKKK.....")
    if style == "curly":                      # пышные кудри: на ряд выше и шире
        g[0] = list("...KKKKKKK.....")
        g[1] = list("..KhHHHhhhK....")
        g[2] = list(".KhHHhhhhhgK...")
    if L.get("hood"):                         # капюшон на голове — цвета кофты, лицо открыто
        m = {"H": "C", "h": "c", "g": "x"}
        for y in range(len(g)):
            for x, ch in enumerate(g[y]):
                if ch in m: g[y][x] = m[ch]
        if not back: put(g, 2, 4, "C")
        g[8] = list("..KzzssKxxK...." if not back else "..KxxxxxxxK....")
    elif L.get("beanie"):                     # шапка: три верхних ряда, отворот светлее
        m = {"H": "N", "h": "n", "g": "O", "s": "n", "S": "N", "z": "O"}
        for y in range(0, 4):
            for x, ch in enumerate(g[y]):
                if ch in "hHg" or (y < 3 and ch in "sSz"): g[y][x] = m[ch] if y < 3 else "N"
    if L.get("hoodie") and not L.get("hood"):  # капюшон лежит за шеей
        g[9] = list("...KKzsKcxK...." if not back else "...KcxxxcK.....")
    if L.get("muffs") and not back:           # наушники: чашка на ухе и дужка через макушку
        for y in (4, 5, 6):
            for x in (8, 9, 10): put(g, x, y, "E")
        put(g, 9, 4, "F")
        for y in (1, 2, 3): put(g, 9, y, "E")
    if L.get("muffs") and back:
        for y in (4, 5, 6):
            for x in (2, 3): put(g, x, y, "E")
            for x in (10, 11): put(g, x, y, "E")
        for x in range(4, 10): put(g, x, 1, "E")
    return text(g)

# ---------- торс: длинный рукав, куртка DPD, пуховик, жилет, перчатки ----------
def body_for(L, kind):
    g = grid({"side": A.BODY, "back": A.BODY_BACK, "sit": A.BODY_SIT}[kind])
    top = L.get("top", "tee")
    arm_rows = range(6, 8) if kind == "sit" else range(6, 10)
    hand_rows = (8, 9) if kind == "sit" else (10, 11)
    if top in ("hoodie", "puffer", "jacket"):       # длинный рукав: предплечья цвета рукава
        letter = {"s": "r", "S": "R", "z": "q"} if top != "jacket" else {"s": "c", "S": "C", "z": "x"}
        for y in arm_rows:
            for x, ch in enumerate(g[y]):
                if (x < 4 or x > 10) and ch in letter: g[y][x] = letter[ch]
    if top in ("hoodie", "puffer"):                 # кофта без логотипа, рукава того же цвета (sleeve=shirt в образе)
        for y in range(len(g)):
            for x, ch in enumerate(g[y]):
                if ch in "wL": g[y][x] = "c"
    if top == "hoodie" and kind != "back":          # карман-кенгуру
        for x in range(5, 10): put(g, x, 9, "x")
    if top == "puffer":                             # стёжка на рукавах
        for y in range(1, 10, 2):
            for x, ch in enumerate(g[y]):
                if (x < 4 or x > 10) and ch in "rR": g[y][x] = "q"
    if top == "jacket":                             # куртка: красный верх (кокетка), чёрный низ, простой белый знак
        for y in range(0, 5):
            for x, ch in enumerate(g[y]):
                if ch in "Ccx": g[y][x] = {"C": "R", "c": "r", "x": "q"}[ch]
                if ch == "L": g[y][x] = "r"
        for y in range(5, 12):
            for x, ch in enumerate(g[y]):
                if ch in "wL": g[y][x] = "c"
    if L.get("vest"):                               # жилет: плечи и весь торс оранжевые, рукава кофты видны ниже плеча, две серые полосы
        mask = {0: range(4, 8), 1: range(2, 11), 2: range(2, 11), 3: range(2, 11)}
        m = {"C": "V", "R": "V", "c": "v", "r": "v", "w": "v", "L": "v", "x": "u", "q": "u"}
        for y in range(min(12, len(g))):
            for x in mask.get(y, range(4, 10)):
                if g[y][x] in m: g[y][x] = m[g[y][x]]
        for y in ((7, 10) if kind != "sit" else (7,)):
            for x in range(4, 10):
                if g[y][x] in "Vvu": g[y][x] = "Y"
    if L.get("gloves"):
        for y in hand_rows:
            for x, ch in enumerate(g[y]):
                if (x < 4 or x > 10) and ch in "sSz": g[y][x] = "J" if ch == "z" else "G"
    if L.get("phone") and kind == "side":
        put(g, 1, 9, "K"); put(g, 0, 9, "K"); put(g, 0, 10, "Q"); put(g, 0, 11, "K")
    return text(g)

def suit(body, tie=True):
    out = []
    for y, r in enumerate(body):
        r = list(r.replace("R", "C").replace("r", "c").replace("q", "x").replace("w", "c").replace("L", "c"))
        if 6 <= y <= 9:
            for x in (1, 2, 12):
                if x < len(r) and r[x] in "sSz": r[x] = "x" if r[x] == "z" else "c"
        if y in (1, 2, 3):
            for x in range(6, 9): r[x] = "W"
            if tie: r[7] = "T"
        if y == 4: r[7] = "T" if tie else "W"
        out.append("".join(r))
    return out

def legs_for(L, legs):
    rows = {"stand": A.LEGS_STAND, "a": A.LEGS_A, "b": A.LEGS_B, "cart": A.LEGS_CART}[legs]
    if L.get("stripe"): rows = [r.replace("P", "Y") for r in rows]   # спортивные штаны с белой полосой
    return rows

def widen(rows, col): return [r[:col] + r[col] + r[col:] for r in rows]

def rows_for(L, legs="stand", view="side"):
    head = head_for(L, back=(view == "back"))
    body = body_for(L, view)
    if L.get("suit"): body = suit(body, L.get("tie", True) is not False)
    if view == "sit": return head + body
    if legs == "cart":
        pad = " " * 0
        rows = ["......" + r for r in head + body[:13]] + legs_for(L, "cart")
        return rows
    rows = head + body + legs_for(L, legs)
    if L.get("wide"): rows = widen(rows, 7)
    if L.get("tall"):
        a = len(head) + 9; b = len(head) + len(body) + 5
        rows = rows[:a] + [rows[a]] + rows[a:b] + [rows[b]] * 2 + rows[b:]
    return rows

def paint(rows, L, im=None, off=(0, 0)):
    w = max(len(r) for r in rows)
    pal = palette(L)
    vc = hx(L.get("vest") or ORANGE); pal.update({"V": sh(vc, 1.12), "v": vc, "u": sh(vc, 0.8)})
    if im is None: im = Image.new("RGBA", (w, len(rows)), (0, 0, 0, 0))
    px = im.load()
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            c = pal.get(ch)
            if c: px[x + off[0], y + off[1]] = c + (255,)
    return im

def figure(L, legs="stand", view="side"):
    rows = rows_for(L, legs, view)
    if legs == "cart": return cart_scene(L, rows)
    im = paint(rows, L)
    if L.get("flip"): im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im

def cart_scene(L, rows):
    """Синяя тележка-платформа: ручка сзади, настил на уровне сиденья, колёса. Человек сидит, телефон в руках."""
    H = len(rows) + 2; W = 27
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    ink, blue, blue2, deck = hx("#141218"), hx("#2f5bc0"), hx("#22428c"), hx("#3a3c44")
    top = len(rows) - 9                      # строка настила (под бёдрами)
    d.rectangle([22, 15, 24, top], fill=ink); d.line([(23, 16), (23, top - 1)], fill=blue)          # ручка
    d.rectangle([17, 14, 24, 16], fill=ink); d.line([(18, 15), (23, 15)], fill=blue)
    d.rectangle([5, top, 25, top + 3], fill=ink)
    d.line([(6, top + 1), (24, top + 1)], fill=deck); d.line([(6, top + 2), (24, top + 2)], fill=blue)
    for wx in (8, 21):                       # колёсики
        d.rectangle([wx, top + 4, wx + 1, H - 4], fill=hx("#8d9095"))
        d.rectangle([wx - 1, H - 4, wx + 2, H - 1], fill=ink); d.rectangle([wx, H - 3, wx + 1, H - 2], fill=hx("#3b3b40"))
    rows = [list(r) for r in rows]
    hy = len(A.HEAD)                         # телефон в руках у колен
    for (x, y, ch) in ((6, hy + 9, "K"), (6, hy + 10, "Q"), (6, hy + 11, "K"), (5, hy + 10, "K")): rows[y][x] = ch
    paint(["".join(r) for r in rows], L, im, (0, 0))
    return im

def look(**kw): d = dict(BASE); d.update(kw); return d
def worker(**kw):          # сортировщик: своя кофта, оранжевый жилет, спортивные штаны, кроссовки
    d = dict(top="hoodie", vest=ORANGE, shirt="#9ea2a4", sleeve="#9ea2a4", pants="#17181c", shoe="#17181c", stripe=True)
    d.update(kw); return look(**d)

CAST = [
    ("сортировщик", worker(hair="#c9a36a", skin="#efc8aa", style="buzz", muffs=True), {}),
    ("шаг 1", worker(shirt="#3b3d42", sleeve="#3b3d42", hair="#a8532c", skin="#f2d3bd", style="curly"), {"legs": "a"}),
    ("шаг 2", worker(shirt="#3b3d42", sleeve="#3b3d42", hair="#a8532c", skin="#f2d3bd", style="curly"), {"legs": "b"}),
    ("спиной", worker(shirt="#3b3d42", sleeve="#3b3d42", hair="#a8532c", style="curly"), {"view": "back"}),
    ("капюшон", worker(shirt="#2a2b2f", sleeve="#2a2b2f", hood=True, pants="#4a6283", stripe=False, gloves=True, skin="#c98f6a"), {}),
    ("шапка", worker(top="puffer", shirt="#1d1e22", sleeve="#1d1e22", beanie="#1d1e22", gloves=True, skin="#b77d58"), {}),
    ("пуховик", worker(top="puffer", shirt="#1d1e22", sleeve="#1d1e22", hair="#e3cf8e", skin="#f3d6c2", pants="#2c2d31", stripe=False, flip=True), {}),
    ("наушники", worker(shirt="#3b3d42", sleeve="#3b3d42", hair="#16171a", muffs=True, muff="#e8e8e4", skin="#d9a27c"), {}),
    ("ты", worker(vest="#e9c548", shirt="#56606a", sleeve="#56606a", hair="#3a2a20"), {}),
    ("DPD", look(top="jacket", shirt="#1b1b1f", sleeve="#c8302b", pants="#1b1b1f", beanie="#1b1b1f", skin="#e0b090"), {}),
    ("DPD сзади", look(top="jacket", shirt="#1b1b1f", sleeve="#c8302b", pants="#1b1b1f", hood=True), {"view": "back"}),
    ("Norbid", look(hair="#7d5f3e", skin="#f2d3bb", shirt="#434c55", sleeve="#434c55", pants="#2c3237", suit=True, tie=False), {}),
    ("Kacper", look(hair="#ad883f", skin="#ecc3a2", shirt="#30507a", sleeve="#30507a", pants="#233149", suit=True, tie="#e0832a", tall=True), {}),
    ("Marcin", look(hair="#5b4b40", skin="#d9a47e", shirt="#614a39", sleeve="#614a39", pants="#382c23", suit=True, tie="#8f2430", style="bald", wide=True), {}),
    ("на кухне", worker(hair="#d9b66a", skin="#f1d2b8", shirt="#7b2f3a", sleeve="#7b2f3a", vest=None), {"view": "sit"}),
    ("перерыв", worker(shirt="#3b3d42", sleeve="#3b3d42", hair="#a8532c", skin="#f2d3bd", style="curly", muffs=True, muff="#e8e8e4", vest=None), {"legs": "cart"}),
]

def sheet():
    font = ImageFont.truetype(FONT, 14)
    S = 4; H = 52 * S; pad = 8
    figs = [(n, figure(L, **o), o) for n, L, o in CAST]
    cols = [max(f.width * S + 14, 84) for _, f, _ in figs]
    per = 8
    lines = [figs[:per], figs[per:]]; cl = [cols[:per], cols[per:]]
    W = max(sum(c) for c in cl) + 2 * pad
    im = Image.new("RGBA", (W, 2 * (H + 34) + pad), hx("#9c9797") + (255,)); d = ImageDraw.Draw(im)
    for li, (line, cw) in enumerate(zip(lines, cl)):
        x0 = pad; base = pad + li * (H + 34) + H
        for (name, f, o), w in zip(line, cw):
            big = f.resize((f.width * S, f.height * S), Image.NEAREST)
            x = x0 + (w - big.width) // 2
            if o.get("view") == "sit":
                y = base - 34 * S
                im.alpha_composite(big, (x, y))
                ty = y + 20 * S
                d.rectangle([x - 8, ty, x + big.width + 8, ty + 18], fill=hx("#d6b98a"), outline=hx("#141218"), width=3)
                d.rectangle([x + big.width - 4, ty + 18, x + big.width + 2, base], fill=hx("#8b8f96"), outline=hx("#141218"), width=2)
            else:
                im.alpha_composite(big, (x, base - big.height))
            d.text((x0 + w // 2, base + 16), name, fill=hx("#141218"), font=font, anchor="mm")
            x0 += w
    return im

def ingame():
    """Те же люди в настоящем размере на телефоне (сцена 390 точек, экран ×2), кусок зала у SCAN: сейчас / заново."""
    font = ImageFont.truetype(FONT, 20)
    bg = Image.open(ROOT / "sprites" / "line-bg.webp").convert("RGBA")
    crop = (150, 250, 560, 520)
    spots = [(235, 470, "p2", 0), (305, 452, "p2", 7), (375, 470, "p5", 4), (445, 452, "p3", 3), (510, 470, "p2", 5)]
    k = 390 / 1086 * 2
    base = bg.crop(crop); base = base.resize((round(base.width * k), round(base.height * k)), Image.LANCZOS)
    old, new = base.copy(), base.copy()
    for n, (bx, by, pose, ci) in enumerate(spots):
        spr = Image.open(ROOT / "sprites" / f"{pose}.png").convert("RGBA").crop((0, 0, 64, 140))
        w = 0.0589 * 1086 * k
        o = spr.resize((round(w), round(w * 140 / 64)), Image.LANCZOS)
        old.alpha_composite(o, (round((bx - crop[0]) * k - o.width / 2), round((by - crop[1]) * k - o.height)))
        name, L, opt = CAST[ci]
        L = dict(L, flip=(n % 2 == 1))
        f = figure(L, **opt)
        px = max(1, round(129 * w / 64 / 46))
        nf = f.resize((f.width * px, f.height * px), Image.NEAREST)
        new.alpha_composite(nf, (round((bx - crop[0]) * k - nf.width / 2), round((by - crop[1]) * k - nf.height)))
    W = old.width * 2 + 30; H = old.height + 44
    im = Image.new("RGBA", (W, H), (30, 30, 34, 255)); d = ImageDraw.Draw(im)
    d.text((10, 6), "Телефон · сейчас", fill=(230, 230, 230), font=font)
    d.text((old.width + 20, 6), "заново", fill=(240, 200, 80), font=font)
    im.alpha_composite(old, (10, 36)); im.alpha_composite(new, (old.width + 20, 36))
    return im

if __name__ == "__main__":
    a, b = sheet(), ingame()
    W = max(a.width, b.width)
    out = Image.new("RGBA", (W, a.height + b.height), (30, 30, 34, 255))
    out.alpha_composite(a, ((W - a.width) // 2, 0)); out.alpha_composite(b, ((W - b.width) // 2, a.height))
    out.convert("RGB").save(OUT / "people_sample.png"); print(OUT / "people_sample.png", out.size)
