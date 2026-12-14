"""Фон линии без «нейросетевых» дефектов: python3 tools/fix_line.py
Собирает sprites/line-bg.webp и sprites/sort.png каждый раз заново из нетронутого макета (tools/src/line-mockup.webp,
tools/src/sort-mockup.png), поэтому запускать можно сколько угодно раз.
Предметы макета (клетки, автомат, поддоны, спуск, SCAN, SORT, знак) остаются как есть. Чинится:
 1.65  стена: вверху слева был вклеен светлый прямоугольник (до x 460, y 118) — закрыт куском той же стены правее
       (лампы и колонна встают точно на свои места);
 1.67  пол: вместо разводов и кривых швов — ровные плиты тех же цветов с прямыми швами; жёлтая разметка прямая;
 1.64  лента от спуска до конца — прямая (раньше перед SORT «проваливалась»), ножки через равный шаг, упор в конце;
       из картинки SORT убрана вклеенная коробка."""
import pathlib, random
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SP, SRC = ROOT / "sprites", ROOT / "tools" / "src"
bg = np.asarray(Image.open(SRC / "line-mockup.webp").convert("RGB")).astype(np.int16)
tile = np.asarray(Image.open(SP / "belt.png").convert("RGB")).astype(np.int16)
H, W = bg.shape[:2]
out = bg.copy()

# ---------- 1) стена: заплатка вверху слева ----------
out[0:118, 0:460] = bg[0:118, 460:920]
out[104:118, 0:460] = out[86:100, 0:460]          # нижний край куска — без верха соседней клетки
k = bg[120:132, 230:275].reshape(-1, 3).mean(0) / out[104:116, 230:275].reshape(-1, 3).mean(0)
out[0:118, 0:460] = np.clip(out[0:118, 0:460] * k, 0, 255)    # тон куска — как у стены под ним
out[0:118, 278:298] = np.tile(bg[150:160, 278:298], (12, 1, 1))[:118]   # красная труба — до потолка

# ---------- 2) пол ----------
FLOOR_Y = 292                                      # ниже — пол (над ним цоколь стены)
BASE = np.array([151, 147, 146])
KEEP = [(0, 0, 200, 600),        # спуск, приёмник и косая разметка слева
        (186, 280, 366, 480),    # стойки SCAN
        (645, 300, 822, 505),    # SORT
        (985, 160, 1086, 350),   # автомат ENERGY
        (962, 392, 1086, 652)]   # поддоны
rnd = random.Random(167)
fl = np.empty((H, W, 3), np.int16)
fl[:] = BASE
SLAB_H, SLAB_W = 62, 124
for y in range(FLOOR_Y, H):                         # плиты: лёгкий тон каждой плиты, прямые швы
    row = (y - FLOOR_Y) // SLAB_H
    off = 0 if row % 2 == 0 else SLAB_W // 2
    for x0 in range(-SLAB_W, W, SLAB_W):
        k = 1 + ((hash((row, (x0 + off) // SLAB_W)) % 5) - 2) * 0.006
        a, b = max(0, x0 + off), min(W, x0 + off + SLAB_W)
        if a < b: fl[y, a:b] = np.clip(BASE * k, 0, 255)
for y in range(FLOOR_Y + SLAB_H, H, SLAB_H):        # горизонтальные швы: тёмная строка и светлая под ней
    fl[y] = np.clip(fl[y] * 0.9, 0, 255); fl[min(H - 1, y + 1)] = np.clip(fl[min(H - 1, y + 1)] * 1.03, 0, 255)
for row, y0 in enumerate(range(FLOOR_Y, H, SLAB_H)):  # вертикальные швы со сдвигом через ряд
    off = 0 if row % 2 == 0 else SLAB_W // 2
    for x in range(off, W, SLAB_W):
        fl[y0:y0 + SLAB_H, x] = np.clip(fl[y0:y0 + SLAB_H, x] * 0.9, 0, 255)
for _ in range(4200):                                # редкие точки бетона
    x, y = rnd.randrange(W), rnd.randrange(FLOOR_Y, H)
    fl[y, x] = np.clip(fl[y, x] * rnd.choice((0.93, 0.95, 1.04)), 0, 255)

r, g, b = bg[..., 0], bg[..., 1], bg[..., 2]
mx, mn = bg.max(-1), bg.min(-1)
lum = (r * 3 + g * 6 + b) // 10
floorish = (mx - mn < 24) & (lum > 118) & (lum < 180)
yellowish = (r - b > 40) & (r > 110) & (g > 85)
mask = np.zeros((H, W), bool)
mask[FLOOR_Y:] = (floorish | yellowish)[FLOOR_Y:]
for x0, y0, x1, y1 in KEEP: mask[y0:y1, x0:x1] = False
out[mask] = fl[mask]

# жёлтая разметка — прямая, ровной толщины; только там, где пол (предметы остаются сверху)
YEL, YEL2 = np.array([227, 181, 30]), np.array([184, 143, 18])
def line(y0, y1, x0, x1, dash=0):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if dash and (x - x0) % (dash * 3 // 2) >= dash: continue
            if mask[y, x]: out[y, x] = YEL2 if y == y1 else YEL
line(300, 303, 191, 974, dash=16)          # пунктир у стены
line(330, 335, 160, W - 1)                 # край прохода
line(647, 657, 0, W - 1)                   # передняя линия

# ---------- 3) лента: прямая, из её же куска (belt.png — точный кусок макета: x 382, y 452) ----------
TX, TY, TW, TH = 382, 452, 90, 57
X0, X1 = TX - 2 * TW, 916
RAIL_Y, UNDER_Y, SHADOW_Y, SHADOW_END = 440, TY + TH, 519, 550
rail = bg[RAIL_Y:TY, TX:TX + TW].copy()
under = bg[UNDER_Y:SHADOW_Y, TX:TX + TW].copy()
shade = bg[SHADOW_Y:SHADOW_END, 400:470].reshape(SHADOW_END - SHADOW_Y, -1, 3).mean(1) / bg[600:640, 300:900].reshape(-1, 3).mean(0)
leg = bg[503:560, 340:366].copy()
leg_mask = ((leg[..., 0] - leg[..., 1]) > 45) | (leg.max(-1) < 70)
leg_mask[:SHADOW_Y - 503] = False
out[SHADOW_Y:562, 196:946] = fl[SHADOW_Y:562, 196:946]                 # чистый пол под лентой
out[RAIL_Y:SHADOW_Y, X1 - 2:946] = fl[RAIL_Y:SHADOW_Y, X1 - 2:946]
out[SHADOW_Y:SHADOW_END, X0:X1] = np.clip(out[SHADOW_Y:SHADOW_END, X0:X1] * shade[:, None, :], 0, 255)
for x in range(X0, X1, TW):
    w = min(TW, X1 - x)
    out[RAIL_Y:TY, x:x + w] = rail[:, :w]
    out[TY:TY + TH, x:x + w] = tile[:, :w]
    out[UNDER_Y:SHADOW_Y, x:x + w] = under[:, :w]
for lx in (209, 345, 481, 617, 753, 889):
    reg = out[503:560, lx - 5:lx + 21]
    reg[leg_mask] = leg[leg_mask]
INK, RED, REDL, REDD = (27, 26, 31), (200, 48, 43), (224, 74, 60), (142, 31, 29)
ex = X1 - 12
out[RAIL_Y - 4:SHADOW_Y, ex:X1] = INK
out[RAIL_Y - 2:SHADOW_Y - 2, ex + 2:X1 - 2] = RED
out[RAIL_Y - 2:SHADOW_Y - 2, ex + 2:ex + 4] = REDL
out[RAIL_Y - 2:SHADOW_Y - 2, X1 - 5:X1 - 2] = REDD
Image.fromarray(out.astype(np.uint8)).save(SP / "line-bg.webp", quality=92, method=6)

# ---------- 4) SORT без вклеенной коробки ----------
s = np.asarray(Image.open(SRC / "sort-mockup.png").convert("RGBA")).copy()
s[136:169, 50:110] = s[104:137, 50:110]      # коробку закрывает шторка туннеля
s[169:, :, 3] = 0                            # ниже кромки туннеля и по бокам видна лента из фона
s[128:, :8, 3] = 0
s[128:, 151:, 3] = 0
Image.fromarray(s).save(SP / "sort.png")
print("ok")
