"""1.67: ровные текстуры стены и пола вместо «нейросетевых» (зеркальные разводы и кривые дуги).
python3 tools/make_tex.py → sprites/wall.webp (98×268) и sprites/floor.webp (380×164) — тот же размер и те же цвета,
что были, поэтому выгрузка, отгрузка, кухня и бюро не сдвигаются. Обе бесшовные при повторе."""
import pathlib, random
import numpy as np
from PIL import Image

SP = pathlib.Path(__file__).resolve().parent.parent / "sprites"
R = random.Random(1671)

# ---------- стена: балка под потолком, светлый верх, бетонные блоки, красная полоса, тёмный цоколь ----------
W, H = 98, 268
w = np.zeros((H, W, 3), float)
bands = [(0, 3, (27, 26, 31)), (3, 12, (96, 93, 100)), (12, 15, (80, 76, 83)), (15, 32, (101, 98, 104)), (32, 38, (50, 50, 57)),
         (38, 60, (92, 91, 97)), (60, 62, (112, 109, 113)), (62, 86, (142, 137, 137)), (86, 226, (157, 151, 151)),
         (226, 238, (121, 60, 67)), (238, 265, (74, 77, 84)), (265, 268, (27, 26, 31))]
for y0, y1, c in bands: w[y0:y1] = c
w[15] = (118, 115, 121); w[48:52] = (106, 104, 109); w[82] = (128, 123, 123); w[85] = (126, 121, 121)   # светлая кромка, полосы
w[226] = (27, 26, 31); w[227] = (150, 80, 86); w[236] = (96, 50, 56); w[237] = (27, 26, 31)              # красная полоса с обводкой
w[238] = (88, 86, 92); w[260:263] = (68, 71, 79)
for i, y in enumerate(range(86, 226, 18)):                    # кладка: ряды по 18 точек, швы со сдвигом через ряд
    if y > 86: w[y] = (137, 132, 132); w[min(225, y + 1)] = (164, 158, 158)
    off = 0 if i % 2 == 0 else W // 4
    for x in range(off, W + off, W // 2):
        w[y + 1:min(226, y + 18), x % W] = (140, 135, 135)
for _ in range(160):                                           # редкие точки бетона
    x, y = R.randrange(W), R.randrange(88, 224)
    w[y, x] *= R.choice((0.95, 1.03))
Image.fromarray(np.clip(w, 0, 255).astype(np.uint8)).save(SP / "wall.webp", lossless=True)

# ---------- пол: плиты 190×82 с прямыми швами, лёгкий тон каждой плиты, редкие точки ----------
W, H = 380, 164
base = np.array([152, 147, 147], float)
f = np.zeros((H, W, 3), float)
for row in range(2):
    off = 0 if row == 0 else 95
    for col in range(-1, 3):
        k = 1 + R.choice((-1, 0, 1)) * 0.007
        for x in range(col * 190 + off, col * 190 + off + 190):
            f[row * 82:(row + 1) * 82, x % W] = base * k
    f[row * 82] = base * 0.9; f[row * 82 + 1] = base * 1.03         # горизонтальный шов
    for x in (off, off + 190):
        f[row * 82:(row + 1) * 82, x % W] = base * 0.9                 # вертикальные швы
for _ in range(380):
    x, y = R.randrange(W), R.randrange(H)
    f[y, x] *= R.choice((0.93, 0.95, 1.04))
Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)).save(SP / "floor.webp", lossless=True)
print("ok")
