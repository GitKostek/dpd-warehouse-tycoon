"use strict";
/* 2.1: «Разборка в бюро» — настоящий файтинг на весь экран для всех троих начальников.
   Бойцы — скелет: поза задаётся углами суставов, между позами кости едут плавно, каждый кадр рисуется точками заново.
   Раунд: запись с камеры → ответ → бой до конца терпения или нервов. До двух побед. В конце — «Подпиши отчёт!».
   Вход: ftStart(info) из startBoss(); выход: winBoss(mult) / failBoss(). Пока идёт бой, boss.intro = true (часы старого боя стоят). */

/* ====================== бойцы: внешность ====================== */
const FT_SKULL = ["....hhhhhhh.....", "..hhHHHHhhhh....", ".hhHHhhhhhhhh...", ".hhhhhhhhhhhhh..", "ghhhhhhhhhhhhh..", "ghhhhhhSShSShS..", "gghhhhSSSSSSSS..", "gghhsSSSSSSSSSs.",
  "gghzzSSSSSSSSSs.", ".gszzSSSSSSSSSs.", ".gzszsSSSSSSSSss", "..zzssSSSSSSSss.", "..zzsssSSSSSss..", "...zzsssssssss..", "...zzzssssssss..", "....zzzzsssss...", ".....zzzzzzz...."];
const ftHead = o => { const g = FT_SKULL.slice(); Object.entries(o).forEach(([y, r]) => { g[y] = r; }); return g; };
const FT_LOOK = {
  player: { hair: "#94784f", skin: "#e6b796", eye: "#5f7d92", shirt: "#1d1e24", sleeve: "#1d1e24", pants: "#2b3142", boot: "#5a4433", vest: "#f47b20", phones: "neck", legRefl: true, wide: 1, tall: 0, head: FT_SKULL },
  norbid: { hair: "#6a4a2e", skin: "#f0cdb2", eye: "#2f68b8", shirt: "#414d55", sleeve: "#414d55", pants: "#2d343a", boot: "#1b1b20", suit: true, lanyard: "#d0273a", stubble: true, wide: 1, tall: 1, item: "clip",
    head: ftHead({ 4: "ghhhhhhhhhhhhhh.", 5: "ghhhhhhhHhhHhhh.", 6: "ghhhhhhShhSShhS.", 7: "gghhhhSSShSSShS.", 8: "gghhhSSSSSSSSSs.", 9: "gghhzSSSSSSSSSs.", 10: ".ghzzsSSSSSSSSss", 11: ".ghzssSSSSSSSss." }) },
  kacper: { hair: "#4a3426", skin: "#ecc3a2", eye: "#2e6aaa", shirt: "#59616b", sleeve: "#59616b", pants: "#272c33", boot: "#2a2a30", vest: "#f47b20", braces: true, wide: 0.88, tall: 4, item: "tab",
    head: ftHead({ 0: "..h..hh..h.h....", 1: ".hhhhHhhhhhhh...", 2: "hhHHhhhHhhhhhh..", 3: ".hhhhhhhhhhhhhh.", 5: "ghhhhShhSShShh..", 6: "gghhhSSSSSSSSS.." }) },
  marcin: { hair: "#3e2c22", skin: "#d9a47e", eye: "#1d1a18", shirt: "#363b45", sleeve: "#363b45", pants: "#272b33", boot: "#1b1b20", collar: "#d0273a", belt: true, mustache: true, wide: 1.2, tall: -1, item: "mug",
    head: ftHead({ 0: "....sSSSSSs.....", 1: "..sSSSSSSSSs....", 2: ".sSSSSSSSSSSs...", 3: ".sSSSSSSSSSSSs..", 4: "zsSSSSSSSSSSSs..", 5: "gsSSSSSSSSSSSS..", 6: "gggsSSSSSSSSSS..", 7: "ggghsSSSSSSSSSs." }) }
};
// 2.3: причёски и головные уборы для людей живого склада и для должностей игрока
const FT_CAP = { 0: "....kkkkkk......", 1: "..kkKKKKkkkk....", 2: ".kkKKkkkkkkkk...", 3: ".kkkkkkkkkkkkk..", 4: "kkkkkkkkkkkkkk.." };
const FT_STYLE = {
  santa: { 0: "ww..kkkkkk......", 1: "wwkkKKKKkkkk....", 2: ".kkKKkkkkkkkk...", 3: ".kkkkkkkkkkkkk..", 4: "wwwwwwwwwwwwwww.", 5: "wwwwwwwwwwwwwww." },
  short: {}, helmet: { ...FT_CAP, 5: "qqqqqqqqqqqqqqq." }, beanie: { ...FT_CAP, 5: "qqqqqqqqqqqqqq.." }, cap: { ...FT_CAP, 5: "qqqqqqqqqqqqqqqq" },
  bald: { 0: "....sSSSSSs.....", 1: "..sSSSSSSSSs....", 2: ".sSSSSSSSSSSs...", 3: ".sSSSSSSSSSSSs..", 4: "zsSSSSSSSSSSSs..", 5: "gsSSSSSSSSSSSS..", 6: "gggsSSSSSSSSSS.." },
  buzz: { 0: "................", 1: "...ggggggggg....", 2: "..gggggggggggg..", 3: ".gggggggggggggg.", 4: "gggggggggggggS..", 5: "gggggSSSSSSSSS..", 6: "gggsSSSSSSSSSS.." },
  bun: { 2: "hhhHhhhhhhhhh...", 3: "hhhhhhhhhhhhhh..", 4: "hhhhhhhhhhhhhh.." },
  mid: { 7: "gghhhSSSSSSSSSs.", 8: "gghhzSSSSSSSSSs.", 9: "gghhzSSSSSSSSSs.", 10: "ghhhsSSSSSSSSss.", 11: "ghhhsSSSSSSSss..", 12: "ghhhsssSSSSss..." },
  curly: { 0: "...hHh.hHh.h....", 1: "..hHhhhHhhhHh...", 2: ".hhhghhhghhHhh..", 3: "hHhhhHHhhhghhh..", 4: "ghhghhhhgHHhhhh.", 5: "gghhghHhghSghS..", 6: "gghhhSSSSSSSSS.." }
};
const ftPal = (look, c) => { const k = look.cap ? ftHx(look.cap) : c.hair; return { h: c.hair, H: ftK(c.hair, 1.4), g: ftK(c.hair, 0.72), s: c.skin, S: ftK(c.skin, 1.09), z: ftK(c.skin, 0.8), k, K: ftK(k, 1.22), q: ftK(k, 0.68), w: [240, 241, 237], y: c.streak || c.hair, Y: c.streak || c.hair }; };
const ftHx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const ftK = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
const FT_INK = [17, 16, 24];

/* ====================== позы ======================
   углы в градусах от «вниз», плюс — вперёд. fa/fe — ближняя рука (плечо/локоть), ba/be — дальняя,
   fl/fk — ближняя нога (бедро/колено), bl/bk — дальняя, ln — наклон корпуса, hd — голова, rot — завал всего тела назад */
const FT_BASE = { ln: 6, hd: 0, fa: 38, fe: 78, ba: 58, be: 62, fl: -20, fk: 16, bl: 26, bk: 26, rot: 0, dy: 0 };
const ftP = o => ({ ...FT_BASE, ...o });
const FT_POSE = {
  idle: ftP({}), idle2: ftP({ ln: 8, fk: 21, bk: 31, fa: 34, fe: 84, ba: 54 }),
  jabW: ftP({ ln: -4, fa: -18, fe: 104, ba: 62 }), jab: ftP({ ln: 17, fa: 88, fe: 4, ba: 30, be: 96, fl: -32, fk: 6, bl: 34, bk: 34 }),
  jab2W: ftP({ ln: 4, ba: 10, be: 110 }), jab2: ftP({ ln: 20, ba: 92, be: 2, fa: 20, fe: 100, fl: -34, fk: 6, bl: 36, bk: 34 }),
  upW: ftP({ ln: 16, fa: -34, fe: 60, fk: 40, bk: 50, fl: -8, bl: 38 }), up: ftP({ ln: -6, fa: 146, fe: 14, ba: 20, be: 80, fl: -14, fk: 4, bl: 16, bk: 8 }),
  heavyW: ftP({ ln: -14, fa: 176, fe: 18, ba: 168, be: 22, fl: -26, fk: 14, bl: 16, bk: 22 }), heavy: ftP({ ln: 34, fa: 74, fe: 6, ba: 82, be: 4, fl: -36, fk: 8, bl: 44, bk: 46 }),
  block: ftP({ ln: -5, fa: 58, fe: 92, ba: 74, be: 78, fl: -24, fk: 22, bl: 22, bk: 30, hd: 6 }),
  hurt: ftP({ ln: -24, hd: -14, fa: -6, fe: 40, ba: 44, be: 20, fl: -8, fk: 20, bl: 30, bk: 12 }),
  stun: ftP({ ln: 14, hd: 12, fa: 4, fe: 10, ba: 10, be: 12, fl: -12, fk: 22, bl: 16, bk: 26 }), stun2: ftP({ ln: -6, hd: -8, fa: -2, fe: 14, ba: 16, be: 8, fl: -12, fk: 14, bl: 16, bk: 18 }),
  jump: ftP({ ln: 12, fa: 74, fe: 60, ba: 94, be: 40, fl: 30, fk: 88, bl: 60, bk: 96 }), jumpHit: ftP({ ln: 24, fa: 62, fe: 4, ba: 20, be: 80, fl: -30, fk: 60, bl: 66, bk: 70 }),
  fall: ftP({ ln: -14, rot: 58, fa: 60, fe: 30, ba: 96, be: 20, fl: 24, fk: 30, bl: 50, bk: 40 }), down: ftP({ ln: 0, rot: 88, fa: 14, fe: 10, ba: 150, be: 14, fl: 8, fk: 20, bl: 30, bk: 62, hd: 0 }),
  win: ftP({ ln: -4, fa: 164, fe: 14, ba: 156, be: 22, fl: -12, fk: 2, bl: 12, bk: 4 }), win2: ftP({ ln: 2, fa: 150, fe: 34, ba: 142, be: 42, fl: -14, fk: 14, bl: 14, bk: 18 }),
  throwW: ftP({ ln: -16, fa: -120, fe: 40, ba: 72, be: 30 }), throw: ftP({ ln: 26, fa: 70, fe: 8, ba: 10, be: 60, fl: -36, fk: 10, bl: 38, bk: 36 }),
  stop: ftP({ ln: -4, fa: 96, fe: 2, ba: -14, be: 70, fl: -14, fk: 4, bl: 18, bk: 8 }),
  phone: ftP({ ln: 0, hd: 6, fa: 34, fe: 134, ba: 22, be: 84, fl: -8, fk: 2, bl: 8, bk: 4 }), phone2: ftP({ ln: -4, hd: -4, fa: 34, fe: 134, ba: 60, be: 50, fl: -8, fk: 2, bl: 10, bk: 6 }),
  drink: ftP({ ln: -8, hd: -8, fa: 58, fe: 98, ba: 6, be: 12, fl: -8, fk: 2, bl: 8, bk: 2 }),
  dash: ftP({ ln: 40, fa: 50, fe: 60, ba: 74, be: 30, fl: -46, fk: 20, bl: 56, bk: 60 }),
  stampW: ftP({ ln: 6, fa: 172, fe: 10, ba: 168, be: 12, fl: 20, fk: 80, bl: 50, bk: 90 }), stamp: ftP({ ln: 38, fa: 34, fe: 4, ba: 44, be: 4, fl: 20, fk: 70, bl: 64, bk: 96 }),
  roar: ftP({ ln: -12, hd: -8, fa: -40, fe: 60, ba: 100, be: 50, fl: -26, fk: 10, bl: 26, bk: 20 })
};
const FT_KEYS = Object.keys(FT_BASE);

/* ====================== рисование бойца точками ====================== */
const FT_W = 136, FT_H = 128, FT_FLOOR = 120, FT_CX = 66;
function ftRaster(img, look, P, face, item, flash) {
  const D = img.data, W = FT_W, H = FT_H, R = Math.PI / 180; D.fill(0);
  const w = look.wide, c = look.c || (look.c = Object.fromEntries(["hair", "skin", "eye", "shirt", "sleeve", "pants", "boot", "vest", "glove", "lanyard", "collar", "hood", "scarf", "zip", "streak", "pin", "band", "seam", "print", "cans", "sole"].map(k => [k, look[k] ? ftHx(look[k]) : null])));
  const TH = 19 + look.tall / 2, SH = 18 + look.tall / 2, TL = 26 + look.tall / 3;
  const ln = P.ln * R, up = [Math.sin(ln), -Math.cos(ln)], at = (p, a, l) => [p[0] + Math.sin(a * R) * l, p[1] + Math.cos(a * R) * l], on = (k, dx = 0) => [up[0] * TL * k + dx, up[1] * TL * k];
  const leg = (dx, a, k) => { const h = [dx, 0], kn = at(h, a, TH), an = at(kn, a - k, SH), tilt = Math.max(-30, Math.min(60, (k - a) * 0.6 - 8)); return { h, kn, an, toe: at(an, 90 - Math.max(0, tilt) * 0.5, 6.5) }; };
  const nl = leg(-2, P.fl, P.fk), fl = leg(2, P.bl, P.bk);
  const arm = (s, a, e) => { const el = at(s, a, 13), hn = at(el, a + e, 12.5), t = at(hn, a + e, 2); return { s, el, hn, t, a: a + e }; };
  const na = arm(on(0.77, -1.6 * w), P.fa, P.fe), fa = arm(on(0.79, 2.6), P.ba, P.be);
  const chest = on(0.76), neck = on(1.0, 0.6), hc = on(1.0, 1.4); hc[1] -= 10; hc[0] += Math.sin((P.ln * 0.5 + P.hd) * R) * 6;
  let pts = [nl.h, nl.kn, nl.an, nl.toe, fl.h, fl.kn, fl.an, fl.toe, na.s, na.el, na.hn, na.t, fa.s, fa.el, fa.hn, fa.t, chest, neck, hc];
  const O = [0, 0], b0 = on(0.26, 2.6), b1 = on(0.55, 1.4); pts.push(O); if (look.belly) pts.push(b0, b1);
  if (P.rot) { const cr = Math.cos(-P.rot * R), sr = Math.sin(-P.rot * R); pts.forEach(p => { const x = p[0], y = p[1]; p[0] = x * cr - y * sr; p[1] = x * sr + y * cr; }); }
  let low = -1e9;
  // ботинок: пятка под щиколоткой, подошва ниже штанины
  const shoe = l => { const dx = l.an[0] - l.kn[0], dy = l.an[1] - l.kn[1], n = Math.hypot(dx, dy) || 1, ux = dx / n * 3.1, uy = dy / n * 3.1, fx = l.toe[0] - l.an[0], fy = l.toe[1] - l.an[1], m = Math.hypot(fx, fy) || 1; return [[l.an[0] + ux - fx / m * 1.2, l.an[1] + uy - fy / m * 1.2], [l.an[0] + ux + fx / m * 5.4, l.an[1] + uy + fy / m * 5.4]]; };
  if (P.rot > 30) [O, chest, hc, nl.an, fl.an].forEach(p => { low = Math.max(low, p[1] + (p === hc ? 7 : p === O || p === chest ? 6 : 3.2)); });
  else [nl, fl].forEach(l => { const [h, e] = shoe(l); low = Math.max(low, h[1] + 3.1, e[1] + 2.7); });
  pts = [...new Set(pts)]; pts.forEach(p => { p[0] += FT_CX; p[1] += FT_FLOOR - low - P.dy; });
  const px = (x, y, col) => { const i = (y * W + x) * 4; if (flash) { D[i] = D[i + 1] = D[i + 2] = 255; } else { D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; } D[i + 3] = 255; };
  // часть тела: набор «капсул» с общей обводкой; col(t, s, k) — цвет по длине и поперёк
  const part = (segs, col, soft) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    segs.forEach(([a, b, r0, r1]) => { const r = Math.max(r0, r1) + 1.5; x0 = Math.min(x0, a[0] - r, b[0] - r); y0 = Math.min(y0, a[1] - r, b[1] - r); x1 = Math.max(x1, a[0] + r, b[0] + r); y1 = Math.max(y1, a[1] + r, b[1] + r); });
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W - 1, Math.ceil(x1)); y1 = Math.min(H - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let best = 9, bi = 0, bt = 0, bs = 0, nx = 0, ny = 0;
      for (let i = 0; i < segs.length; i++) {
        const [a, b, r0, r1] = segs[i], dx = b[0] - a[0], dy = b[1] - a[1], qx = x + 0.5 - a[0], qy = y + 0.5 - a[1], ll = dx * dx + dy * dy || 1e-6;
        const t = Math.max(0, Math.min(1, (qx * dx + qy * dy) / ll)), ex = qx - dx * t, ey = qy - dy * t, r = r0 + (r1 - r0) * t, d = Math.hypot(ex, ey) - r;
        if (d < best) { best = d; bi = i; bt = t; bs = (qx * dy - qy * dx) / Math.sqrt(ll) / r; nx = ex / r; ny = ey / r; }
      }
      if (best <= 0) { let q = col(bt, bs, bi); if (!q.flat) { const l = -(nx * 0.55 + ny * 0.7); q = l > 0.5 ? ftK(q, 1.24) : l < -0.42 ? ftK(q, 0.72) : q; } px(x, y, q); }
      else if (best <= 1.05 && !soft) px(x, y, FT_INK);
    }
  };
  const flat = q => { const z = q.slice(); z.flat = 1; return z; };
  // прямоугольный предмет в руке, повёрнутый
  const rect = (cx, cy, rw, rh, ang, col) => {
    const cs = Math.cos(ang * R), sn = Math.sin(ang * R), m = Math.hypot(rw, rh) / 2 + 2;
    for (let y = Math.max(0, Math.floor(cy - m)); y <= Math.min(H - 1, cy + m); y++) for (let x = Math.max(0, Math.floor(cx - m)); x <= Math.min(W - 1, cx + m); x++) {
      const u = (x + 0.5 - cx) * cs + (y + 0.5 - cy) * sn, v = -(x + 0.5 - cx) * sn + (y + 0.5 - cy) * cs, au = Math.abs(u) - rw / 2, av = Math.abs(v) - rh / 2;
      if (au <= 0 && av <= 0) px(x, y, col(u / rw + 0.5, v / rh + 0.5)); else if (au <= 1 && av <= 1) px(x, y, FT_INK);
    }
  };
  const drawLeg = (l, k) => {
    const pc = ftK(c.pants, k), bc = ftK(c.boot, k), sole = flat(ftK(c.sole || c.boot, c.sole ? k : k * 1.7)), rf = flat([206 * k, 210 * k, 204 * k]);
    const [he, te] = shoe(l), vx = l.an[0] - l.kn[0], vy = l.an[1] - l.kn[1], vn = Math.hypot(vx, vy) || 1, ce = [l.an[0] - vx / vn * 1.2, l.an[1] - vy / vn * 1.2]; part([[l.an, he, 2.5, 2.7], [he, te, 2.8, 2.3]], (t, s, i) => (i === 1 && s < -0.42 ? sole : bc));
    part([[l.h, l.kn, 5.5 * w, 4.3], [l.kn, ce, look.flare ? 5.4 : 4.2, look.flare ? 5.8 : 3.4]], (t, s, i) => (look.shorts && (i === 1 || t > 0.86) ? ftK(c.skin, k) : c.seam && Math.abs(s + 0.05) < 0.14 ? flat(ftK(c.seam, k)) : c.pin && Math.abs(Math.abs(s) - 0.42) < 0.13 ? flat(ftK(c.pin, k)) : i === 1 && t > 0.44 && t < 0.62 && look.legRefl ? rf : i === 0 && t > 0.5 && t < 0.8 && s > 0.1 && !look.suit ? ftK(pc, 0.86) : pc));
  };
  const drawArm = (a, k, near) => {
    if (look.bare) { const sc = ftK(c.sleeve, k), sk = ftK(c.skin, k); part([[a.hn, a.t, 3.2, 2.9]], () => (c.glove ? ftK(c.glove, k) : sk)); part([[a.s, a.el, 4.3 * w, 3.4], [a.el, a.hn, 3.1, 2.5]], (t, s, i) => (i === 0 && t < 0.78 ? sc : sk)); return; }
    const sc = ftK(c.sleeve, k), hc2 = ftK(c.glove || c.skin, k), cuff = flat(ftK(look.suit ? [238, 240, 236] : c.sleeve, look.suit ? k : k * 0.7));
    part([[a.hn, a.t, 3, 2.7]], (t) => (look.ring && t > 0.2 ? flat([247, 192, 29]) : hc2));
    const ar = look.arm || 1; part([[a.s, a.el, 4.3 * w * ar, 3.5 * ar], [a.el, a.hn, 3.4 * ar, 2.8 * ar]], (t, s, i) => (i === 1 && t > 0.86 ? cuff : sc));
    void near;
  };
  const drawItem = (a, it) => {
    if (!it) return;
    const [x, y] = a.t, g = a.a;
    if (it === "folder") rect(x + Math.sin(g * R) * 5, y + Math.cos(g * R) * 5, 9, 13, -g, (u, v) => (u > 0.86 ? [240, 240, 236] : v > 0.24 && v < 0.5 && u > 0.2 && u < 0.7 ? [246, 246, 242] : u < 0.12 ? [150, 12, 34] : [217, 18, 47]));
    if (it === "clip") rect(x + 2, y - 1, 9, 13, 14, (u, v) => (v < 0.16 && u > 0.3 && u < 0.7 ? [180, 186, 190] : u > 0.14 && u < 0.86 && v > 0.14 && v < 0.88 ? (Math.floor(v * 13) % 3 === 0 ? [150, 156, 160] : [244, 245, 241]) : [140, 98, 56]));
    if (it === "tab") rect(x + 2, y - 1, 10, 13, 10, (u, v) => (u > 0.12 && u < 0.88 && v > 0.1 && v < 0.88 ? (v < 0.3 ? [217, 18, 47] : Math.floor(v * 13) % 3 === 1 ? [120, 190, 240] : [224, 238, 248]) : [38, 42, 50]));
    if (it === "mug") { rect(x + 2.5, y - 2, 8, 8, 0, (u, v) => (v < 0.16 ? [92, 58, 34] : v > 0.42 && v < 0.72 ? [217, 18, 47] : [240, 241, 237])); rect(x + 8, y - 2, 2, 4, 0, () => [240, 241, 237]); }
    if (it === "phone") rect(x + 1, y - 4, 4, 10, 8, (u, v) => (u > 0.2 && u < 0.8 && v > 0.12 && v < 0.8 ? [120, 200, 250] : [30, 32, 38]));
    if (it === "parcel" || it === "shield") rect(x + (it === "shield" ? 5 : 2), y - (it === "shield" ? 2 : 4), 21, 18, it === "shield" ? 0 : -g + 90, (u, v) => (u > 0.44 && u < 0.56 ? [232, 206, 160] : v < 0.12 ? [222, 176, 120] : u > 0.62 && u < 0.92 && v > 0.42 && v < 0.78 ? (Math.floor(u * 42) % 2 ? [40, 40, 44] : [244, 245, 241]) : v > 0.88 || u > 0.94 ? [148, 101, 56] : [192, 138, 80]));
    if (it === "sign") { for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const m = Math.max(Math.abs(i), Math.abs(j), (Math.abs(i) + Math.abs(j)) * 0.72), X = Math.round(x + 7 + i), Y = Math.round(y - 4 + j); if (m <= 10 && X >= 0 && Y >= 0 && X < W && Y < H) px(X, Y, m > 9 ? FT_INK : m > 7.8 ? [246, 246, 242] : Math.abs(j) <= 1.5 && Math.abs(i) < 6 ? [246, 246, 242] : [217, 18, 47]); } }
    if (it === "stamp") { rect(x + 2, y + 2, 7, 12, 0, () => [140, 98, 56]); rect(x + 2, y + 11, 24, 7, 0, (u, v) => (v > 0.6 ? [217, 18, 47] : [70, 74, 84])); }
  };
  const twoH = item === "parcel" || item === "stamp";
  drawArm(fa, 0.8); if (!twoH && item && item.far) drawItem(fa, item.far);
  drawLeg(fl, 0.8); drawLeg(nl, 1);
  // корпус
  const refl = flat([214, 217, 212]), vest = c.vest, vd = vest && flat(ftK(vest, 0.76)), white = flat([240, 242, 238]);
  part([[O, chest, 6 * w * (look.hips || 1), 7.6 * w], [chest, neck, 5.4 * w, 2.6]].concat(look.belly ? [[b0, b1, look.belly, look.belly - 1]] : []), (t, back, bi) => { if (bi === 1) return look.vest && !look.open && back > -0.2 ? vest : look.collar && t > 0.45 ? flat(c.collar) : look.suit && back < 0 ? white : c.shirt; if (bi === 2) return look.pocket && t < 0.55 ? ftK(c.shirt, 0.9) : c.shirt; const s = -back;        // s > 0 — грудь, s < 0 — спина
    if (t < 0.06) return look.belt ? (s > 0.35 && s < 0.8 ? flat([214, 200, 130]) : flat([28, 27, 32])) : c.pants;
    if (vest && look.open && s > 0.42) { if (s < 0.5) return vd; if (look.zip && s < 0.62) return flat(c.zip); if (look.chain && ((t > 0.62 && Math.abs(s - 0.76) < 0.05) || (t > 0.5 && t < 0.63 && Math.abs(s - 0.76) < 0.12))) return flat([196, 204, 196]); if (c.print && t > 0.4 && t < 0.86 && s > 0.56 && s < 0.94 && Math.sin(t * 34) + Math.sin(s * 21 + t * 9) > 0.15) return flat(c.print); if (look.pocket && t > 0.12 && t < 0.4) return ftK(c.shirt, 0.86); return c.shirt; }
    if (vest && c.band) { const q = Math.min(Math.abs(t - 0.3), Math.abs(t - 0.62)); if (q < 0.075) return q < 0.035 ? refl : flat(c.band); if (s > 0.5 && s < 0.6) return vd; if (t > 0.95 && s > 0.1) return c.shirt; return vest; }
    if (!vest && look.zip && Math.abs(s - 0.62) < 0.07) return flat(c.zip);
    if (look.badge) { if (t > 0.45 && Math.abs(s - 0.45 - (t - 0.45) * 0.4) < 0.07) return flat(c.lanyard); if (t > 0.22 && t < 0.45 && s > 0.28 && s < 0.66) return t < 0.29 ? flat([211, 32, 47]) : white; }
    if (vest) { if (Math.abs(t - 0.3) < 0.055 || Math.abs(t - 0.58) < 0.055) return refl; if (s > 0.5 && s < 0.62) return vd; if (t > 0.95 && s > 0.1) return c.shirt; return vest; }
    if (look.suit) { const v = 0.38 + (1 - t) * 0.75; if (t > 0.5 && s > v) return s < v + 0.14 ? flat(c.lanyard) : white; if (t > 0.5 && s > v - 0.2) return flat(ftK(c.shirt, 0.7)); if (t > 0.34 && t < 0.5 && s > 0.46 && s < 0.86) return t > 0.46 ? flat(c.lanyard) : white; }
    if (look.collar && t > 0.9) return flat(c.collar);
    if (s > 0.6 && s < 0.7) return flat(ftK(c.shirt, 0.72));
    return c.shirt;
  });
  const hairQ = (t, q) => (Math.sin(t * 10 + q * 3.2) > 0.5 ? ftK(c.hair, 1.28) : Math.sin(t * 7 - q * 4) < -0.7 ? ftK(c.hair, 0.66) : ftK(c.hair, 0.92));
  if (look.mane === "tail") part([[[hc[0] - 7, hc[1] + 1], [hc[0] - 9.5, hc[1] + 4], 2.2, 2.6], [[hc[0] - 9.5, hc[1] + 4], [neck[0] - 7.5, neck[1] + 8], 2.8, 1.8]], hairQ);   // собраны в хвост
  if (look.mane === "loose") part([[[hc[0] - 3.5, hc[1] - 1], [neck[0] - 4.5, neck[1] + 4], 7.2, 5.2], [[neck[0] - 4.5, neck[1] + 4], [neck[0] - 5.5, neck[1] + 9], 5, 3]], hairQ);      // распущены
  if (c.hood) part([[[neck[0] - 6 * w, neck[1] + 3], [neck[0] + 4.5, neck[1] + 4.5], 3.6, 2.6]], () => c.hood);
  // голова: точечный рисунок 16×17, лицо отдельно по настроению
  part([[[neck[0], neck[1] + 1], [neck[0] + (hc[0] - neck[0]) * 0.5, neck[1] + (hc[1] - neck[1]) * 0.6], 3.3 * Math.min(1.25, w), 3.2]], () => (c.scarf ? c.scarf : ftK(c.skin, 0.8)));
  if (look.phones === "neck") { const pk = c.cans || [34, 34, 40]; part([[[neck[0] - 5, neck[1] + 2], [neck[0] + 3, neck[1] + 3], 1.5, 1.5]], () => pk); part([[[neck[0] + 4, neck[1] + 3], [neck[0] + 4, neck[1] + 4.5], 2.7, 2.5]], (t, s) => (Math.abs(s) < 0.35 ? flat(c.cans ? ftK(c.cans, 0.72) : [78, 80, 90]) : pk)); }
  const ang = P.rot > 30 ? -P.rot * R : (Math.abs(P.ln * 0.5 + P.hd) > 13 ? (P.ln * 0.5 + P.hd) * 0.8 * R : 0), hcs = Math.cos(ang), hsn = Math.sin(ang);
  const pal = ftPal(look, c), F = ftFace(look, c, face), hg = look.head;
  const cell = (u, v) => { if (u < 0 || v < 0 || u > 15 || v > 16) return null; return F[v * 16 + u] || pal[hg[v][u]] || null; };
  const hx0 = hc[0], hy0 = hc[1];
  for (let y = Math.max(0, Math.floor(hy0 - 13)); y < Math.min(H, hy0 + 13); y++) for (let x = Math.max(0, Math.floor(hx0 - 13)); x < Math.min(W, hx0 + 13); x++) {
    const rx = x + 0.5 - Math.round(hx0), ry = y + 0.5 - Math.round(hy0), u = Math.floor(rx * hcs + ry * hsn + 8), v = Math.floor(-rx * hsn + ry * hcs + 8.5), q = cell(u, v);
    if (q) px(x, y, q); else if (cell(u - 1, v) || cell(u + 1, v) || cell(u, v - 1) || cell(u, v + 1)) px(x, y, FT_INK);
  }
  if (twoH) drawItem(na, item); else if (item && item.near) drawItem(na, item.near);
  drawArm(na, 1, true);
  if (look.mane === "loose") part([[[hc[0] - 4.8, hc[1] + 1], [neck[0] - 3.4, neck[1] + 5], 3.4, 2.8], [[neck[0] - 3.4, neck[1] + 5], [neck[0] - 4, neck[1] + 8.5], 2.6, 1.2]], hairQ, true);   // прядь поверх плеча
  return { hand: na.t, head: hc };
}
const FT_FACES = {};
function ftFace(look, c, mood) {
  const k = look.hair + look.skin + mood + (look.id || ""); if (FT_FACES[k]) return FT_FACES[k];
  const F = {}, set = (x, y, q) => { F[y * 16 + x] = q; }, br = look.brow ? ftHx(look.brow) : ftK(c.hair, 0.62), W = [250, 250, 246], dk = ftK(c.skin, 0.5), z = ftK(c.skin, 0.86), red = [122, 26, 34];
  if (look.beard) for (let y = 11; y < 17; y++) for (let x = 4; x < 14; x++) if ("sSz".includes(look.head[y][x]) && (y > 13 || x < 8 || y === 12)) set(x, y, c.skin.map((v, i) => v * (1 - look.beard) + c.hair[i] * look.beard * 1.1));
  if (look.freckles) [[9, 10], [11, 11], [13, 10], [8, 11]].forEach(p => set(...p, [206, 142, 104]));
  if (look.smile) [[8, 11], [9, 11], [13, 11]].forEach(p => set(...p, [240, 164, 140]));
  if (look.pierce) { set(10, 15, [28, 28, 34]); set(13, 15, [28, 28, 34]); }
  if (look.pod) { set(4, 9, [244, 245, 241]); set(5, 9, [244, 245, 241]); set(5, 10, [244, 245, 241]); set(5, 11, [226, 228, 224]); }
  if (look.phones === "head") { const q = [30, 30, 36], q2 = [70, 72, 82]; for (let y = 6; y < 13; y++) for (let x = 2; x < 7; x++) if (!((y === 6 || y === 12) && (x === 2 || x === 6))) set(x, y, x > 3 && x < 6 && y > 7 && y < 11 ? q2 : q); [[4, 5], [4, 4], [4, 3], [5, 2], [5, 1], [6, 0]].forEach(([x, y]) => { set(x, y, q); set(x + 1, y, q); }); }
  if (look.phones === "brow") { const q = [30, 30, 36]; for (let x = 6; x < 15; x++) { set(x, 5, q); } [[8, 5], [11, 5], [13, 5]].forEach(p => set(...p, c.hair)); for (let y = 5; y < 11; y++) for (let x = 2; x < 6; x++) if (!((y === 5 || y === 10) && (x === 2 || x === 5))) set(x, y, x > 2 && x < 5 && y > 6 && y < 9 ? [70, 72, 82] : q); }
  if (look.stubble) for (let y = 12; y < 17; y++) for (let x = 5; x < 14; x++) if ("sSz".includes(look.head[y][x])) set(x, y, c.skin.map((v, i) => v * 0.72 + c.hair[i] * 0.28));
  set(11, 11, z); set(12, 11, z);
  const eye = (x, y = 8) => { set(x, y, W); set(x + 1, y, c.eye); set(x, y + 1, W); set(x + 1, y + 1, c.eye); };
  if (mood === "hurt" || mood === "ko") { [[8, 8], [9, 9], [8, 10], [13, 8], [12, 9], [13, 10]].forEach(p => set(...p, dk)); }
  else if (mood === "sleep") { [8, 9, 12, 13].forEach(x => set(x, 9, dk)); }
  else if (mood === "happy") { [[7, 9], [8, 8], [9, 9], [12, 9], [13, 8]].forEach(p => set(...p, dk)); }
  else if (look.narrow) { [8, 12].forEach(x => { set(x, 8, dk); set(x + 1, 8, dk); set(x, 9, W); set(x + 1, 9, c.eye); }); }
  else { eye(8); eye(12); if (mood === "tired") { set(8, 8, z); set(9, 8, z); set(12, 8, z); set(13, 8, z); } }
  if (mood === "angry") [[7, 6], [8, 6], [9, 7], [12, 7], [13, 6]].forEach(p => set(...p, br)); else if (mood === "hurt") [[7, 7], [8, 6], [9, 6], [12, 6], [13, 7]].forEach(p => set(...p, br)); else if (look.phones === "brow") [[7, 6], [8, 6], [9, 6], [12, 6], [13, 6]].forEach(p => set(...p, br)); else [[7, 6], [8, 6], [9, 6], [12, 6], [13, 6]].forEach(p => set(...p, br));
  if (look.mustache) { for (let x = 8; x < 15; x++) set(x, 12, br); [8, 9, 13, 14].forEach(x => set(x, 13, br)); if (mood === "hurt" || mood === "angry" || mood === "ko") { set(10, 14, red); set(11, 14, red); set(12, 14, red); } else for (let x = 10; x < 13; x++) set(x, 14, dk); }
  else if (mood === "hurt" || mood === "ko") { for (const x of [10, 11, 12]) { set(x, 13, red); set(x, 14, red); } }
  else if (look.braces || mood === "happy" || mood === "angry") { for (let x = 9; x < 14; x++) { set(x, 13, W); if (mood !== "angry") set(x, 14, x > 9 && x < 13 ? W : z); } if (look.braces) { set(10, 13, [70, 130, 220]); set(12, 13, [70, 130, 220]); } }
  else if (look.smile) [[9, 12], [10, 13], [11, 13], [12, 13], [13, 12]].forEach(p => set(...p, dk));
  else for (let x = 10; x < 14; x++) set(x, 13, dk);
  return (FT_FACES[k] = F);
}

/* ====================== приёмы ====================== */
// wind — замах, act — удар, rec — отход; reach — дальность, stun — на сколько сбивает
const FT_MV = {
  jab: { p: ["jabW", "jab"], wind: 0.06, act: 0.09, rec: 0.13, reach: 34, dmg: 4, kb: 26, stun: 0.22, item: "folder" },
  jab2: { p: ["jab2W", "jab2"], wind: 0.06, act: 0.09, rec: 0.13, reach: 35, dmg: 4, kb: 26, stun: 0.24 },
  up: { p: ["upW", "up"], wind: 0.1, act: 0.12, rec: 0.3, reach: 33, dmg: 6, kb: 120, stun: 0.55, lift: 120, item: "folder" },
  heavy: { p: ["heavyW", "heavy"], wind: 0.26, act: 0.12, rec: 0.3, reach: 42, dmg: 10, kb: 130, stun: 0.5, item: "parcel", two: 1, brk: 1 },
  toss: { p: ["heavyW", "throw"], wind: 0.24, act: 0.06, rec: 0.26, shot: "parcel", item: "parcel", two: 1 },
  air: { p: ["jumpHit", "jumpHit"], wind: 0.03, act: 0.3, rec: 0.05, reach: 32, dmg: 8, kb: 80, stun: 0.42, item: "folder", air: 1 },
  super: { p: ["roar", "win"], wind: 0.5, act: 0.1, rec: 0.7, sup: 1 },
  // начальники
  slap: { p: ["jabW", "jab"], wind: 0.36, act: 0.1, rec: 0.3, reach: 37, dmg: 8, kb: 70, stun: 0.3 },
  slap2: { p: ["jab2W", "jab2"], wind: 0.24, act: 0.1, rec: 0.36, reach: 37, dmg: 7, kb: 90, stun: 0.32 },
  smash: { p: ["heavyW", "heavy"], wind: 0.62, act: 0.12, rec: 0.55, reach: 44, dmg: 15, kb: 150, stun: 0.5, warn: 1 },
  papers: { p: ["throwW", "throw"], wind: 0.5, act: 0.08, rec: 0.34, shot: "paper", rep: 3, warn: 1, say: 1 },
  stop: { p: ["throwW", "stop"], wind: 0.45, act: 1.35, rec: 0.45, stopper: 1, warn: 2 },
  dash: { p: ["upW", "dash"], wind: 0.48, act: 0.5, rec: 0.5, reach: 30, dmg: 12, kb: 160, stun: 0.45, dash: 250, warn: 1 },
  roll: { p: ["heavyW", "heavy"], wind: 0.5, act: 0.08, rec: 0.34, shot: "roll", rep: 3, warn: 1, item: "parcel", two: 1 },
  belt: { p: ["roar", "stop"], wind: 0.4, act: 0.2, rec: 0.2, belt: 3.6, warn: 2 },
  mug: { p: ["throwW", "throw"], wind: 0.5, act: 0.08, rec: 0.4, shot: "mug", warn: 1 },
  stamp: { p: ["stampW", "stamp"], wind: 0.3, act: 0.9, rec: 0.7, stamp: 1, dmg: 18, reach: 26, stun: 0.6, kb: 120, item: "stamp", two: 1, warn: 1, unb: 1 },
  phone: { p: ["phone", "phone2"], wind: 0.2, act: 2.3, rec: 0.2, weak: 1 },
  drink: { p: ["phone", "drink"], wind: 0.2, act: 2.6, rec: 0.2, weak: 1, heal: 5 },
  roar: { p: ["upW", "roar"], wind: 0.25, act: 0.7, rec: 0.2, roar: 1 }
};
const FT_AI = {
  norbid: { near: ["slap", "slap", "smash", "stop"], far: ["papers", "stop", "papers"], weak: "phone", item: "clip", spd: 44 },
  kacper: { near: ["slap", "slap", "smash", "roll"], far: ["dash", "roll", "belt", "dash"], weak: "phone", item: "tab", spd: 62 },
  marcin: { near: ["slap", "smash", "smash", "stamp"], far: ["mug", "stamp", "mug"], weak: "drink", item: "mug", spd: 36 }
};
const FT_STAGE = 300;
const FT_BAL = { hp: 190, dmg: 1.5, wait: [0.25, 0.7], back: 0.6, guard: 0.22 };   // баланс: терпение, сила ударов, паузы, как часто отвечает и закрывается
let FT = null;
const ft$ = (k, v) => t("ft_" + k, v);

function ftFighter(id, x, dir, hp) {
  const cv = document.createElement("canvas"); cv.width = FT_W; cv.height = FT_H;
  const g = cv.getContext("2d");
  return { id, look: FT_LOOK[id], x, y: 0, vx: 0, vy: 0, dir, hp, max: hp, st: "idle", t: 0, mv: null, pose: { ...FT_POSE.idle }, cv, g, img: g.createImageData(FT_W, FT_H), mood: "", flash: 0, chain: 0, chainAt: 0, hold: 0, blockAt: -9, pts: {}, step: 0 };
}

/* ====================== арены ====================== */
function ftStage(id) {
  const c = document.createElement("canvas"), H = 330; c.width = FT_STAGE; c.height = H;
  const g = c.getContext("2d"), F = H - 52, r = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); };
  const W = FT_STAGE, wall = id === "norbid" ? ["#4a5068", "#434961", "#3b4056"] : id === "kacper" ? ["#565a72", "#4e526a", "#44485e"] : ["#41465c", "#3a3f54", "#32364a"];
  r(0, 0, W, F, wall[0]);
  for (let y = F - 14, i = 0; y > -14; y -= 14, i++) { r(0, y, W, 1, wall[2]); for (let x = (i % 2) * 15; x < W; x += 30) r(x, y, 1, 14, wall[1]); }
  // пол
  r(0, F, W, H - F, "#6d7083"); r(0, F, W, 2, "#2c2f40"); r(0, F + 2, W, 1, "#8b8fa3");
  for (let x = -40; x < W + 40; x += 34) { g.fillStyle = "#5f6275"; for (let y = 0; y < H - F; y++) g.fillRect(Math.round(x + (x - W / 2) * y * 0.012), F + y, 1, 1); }
  r(0, F + 16, W, 1, "#5f6275"); r(0, F + 36, W, 1, "#5f6275");
  const sign = (x, y, w, s, bg = "#d9122f", fg = "#fff") => { r(x - 1, y - 1, w + 2, 13, "#111018"); r(x, y, w, 11, bg); g.fillStyle = fg; g.font = "700 11px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x + w / 2, y + 6); };
  if (id === "norbid") {                                  // бюро смены: окно в цех, камеры, план
    r(16, F - 132, 104, 74, "#111018"); r(18, F - 130, 100, 70, "#20263a");
    r(18, F - 82, 100, 22, "#5a6078"); r(18, F - 90, 100, 3, "#c42f2a"); r(18, F - 87, 100, 2, "#8d93a6"); for (let x = 22; x < 118; x += 12) r(x, F - 85, 2, 10, "#8e1a1a");
    [30, 62, 92].forEach(x => { r(x, F - 128, 14, 3, "#ffe9b0"); g.globalAlpha = 0.13; g.fillStyle = "#ffe9b0"; g.beginPath(); g.moveTo(x, F - 125); g.lineTo(x + 14, F - 125); g.lineTo(x + 24, F - 60); g.lineTo(x - 10, F - 60); g.fill(); g.globalAlpha = 1; });
    r(67, F - 130, 2, 70, "#111018"); for (let y = F - 130; y < F - 112; y += 4) r(18, y, 100, 2, "#c9cedb");
    sign(140, F - 150, 74, "BIURO ZMIANY", "#1b1e2b", "#f4f5f2");
    r(134, F - 128, 58, 46, "#111018"); r(136, F - 126, 54, 42, "#f4f5f2"); r(136, F - 126, 54, 8, "#d9122f"); [8, 14, 11, 20, 24].forEach((h, i) => r(141 + i * 9, F - 88 - h, 6, h, i === 4 ? "#ff7a1c" : "#4a6fa5"));
    for (let i = 0; i < 4; i++) { const x = 208 + (i % 2) * 38, y = F - 130 + (i >> 1) * 28; r(x, y, 36, 26, "#111018"); r(x + 2, y + 2, 32, 22, "#2c4a42"); r(x + 2, y + 16, 32, 8, "#22392f"); r(x + 5, y + 5, 2, 2, "#ff4b5c"); r(x + 12 + i * 3, y + 10, 4, 9, "#7fb39a"); }
    r(214, F - 46, 72, 46, "#111018"); r(216, F - 44, 68, 44, "#8c6238"); r(216, F - 44, 68, 5, "#b98650"); r(222, F - 32, 26, 14, "#7a532e"); r(222, F - 15, 26, 12, "#7a532e"); r(230, F - 62, 26, 17, "#111018"); r(232, F - 60, 22, 13, "#7fc4ee"); r(240, F - 45, 6, 2, "#111018");
    r(4, F - 34, 14, 34, "#111018"); r(6, F - 14, 10, 14, "#a5522c"); g.fillStyle = "#3f8f54"; [[2, 30, 8], [9, 36, 9], [5, 24, 12]].forEach(([x, y, w]) => g.fillRect(x, F - y, w, 12));
  } else if (id === "kacper") {                           // линия: мост, грады, лента едет (рисуется живьём)
    r(0, F - 150, W, 5, "#c42f2a"); r(0, F - 145, W, 2, "#8e1a1a"); for (let x = 10; x < W; x += 36) { r(x, F - 143, 3, 60, "#2c2f40"); r(x + 1, F - 143, 1, 60, "#6f7488"); }
    [["BIELSKO", 20], ["CIESZYN", 112], ["PSZCZYNA", 206]].forEach(([s, x]) => { r(x, F - 84, 62, 70, "#111018"); r(x + 3, F - 70, 56, 53, "#3a1c22"); for (let i = 0; i < 6; i++) { const bx = x + 5 + (i % 3) * 18, by = F - 34 - (i / 3 | 0) * 17; r(bx, by, 16, 15, "#8b5f34"); r(bx + 1, by + 1, 14, 13, "#b9834c"); r(bx + 7, by + 1, 2, 13, "#e0bd86"); } for (let i = 0; i <= 7; i++) r(x + 2 + i * 8, F - 70, 2, 56, "#d9122f"); [70, 52, 34, 16].forEach(y => r(x + 2, F - y, 58, 2, "#d9122f")); sign(x + 3, F - 83, 56, s, "#f4f5f2", "#15161b"); });
    sign(118, F - 176, 62, "SORT", "#d9122f");
  } else {                                                // ворота: ночь, снег, прицеп
    [[18, 1], [112, 0], [206, 1]].forEach(([x, open], i) => {
      r(x - 4, F - 122, 84, 122, "#111018"); r(x - 2, F - 120, 80, 120, "#8d93a6"); r(x + 4, F - 108, 68, 108, "#111018");
      if (open) { r(x + 6, F - 106, 64, 106, "#141a30"); for (let k = 0; k < 26; k++) r(x + 7 + (k * 37 % 62), F - 104 + (k * 53 % 92), 1 + (k % 3 === 0), 1, "#cfdcff"); r(x + 6, F - 8, 64, 8, "#dbe6ff"); r(x + 16, F - 60, 44, 52, "#111018"); r(x + 18, F - 58, 40, 48, "#d9122f"); r(x + 18, F - 58, 40, 6, "#f4f5f2"); r(x + 22, F - 20, 8, 5, "#ffe9b0"); r(x + 46, F - 20, 8, 5, "#ffe9b0"); }
      else for (let y = F - 106; y < F; y += 9) { r(x + 6, y, 64, 8, "#767c92"); r(x + 6, y, 64, 1, "#a6acbf"); }
      sign(x + 26, F - 138, 24, String(24 + i), "#f4f5f2", "#15161b"); r(x + 60, F - 134, 5, 5, open ? "#4fd36a" : "#ff3b52");
      for (let y = 0; y < 5; y++) { r(x - 3, F - 40 + y * 8, 4, 4, "#f7c01d"); r(x + 75, F - 40 + y * 8, 4, 4, "#f7c01d"); }
    });
  }
  // потолок и лампы
  for (let i = 0; i < 4; i++) { const x = 28 + i * 74; r(x + 8, F - 226, 2, 14, "#23263a"); r(x, F - 212, 20, 6, "#111018"); r(x + 2, F - 208, 16, 3, "#fff1c4"); g.globalAlpha = 0.07; g.fillStyle = "#ffe9b0"; g.beginPath(); g.moveTo(x, F - 206); g.lineTo(x + 20, F - 206); g.lineTo(x + 52, F + 40); g.lineTo(x - 32, F + 40); g.fill(); g.globalAlpha = 1; }
  const sh = g.createLinearGradient(0, 0, 0, F); sh.addColorStop(0, "#0b0d18"); sh.addColorStop(0.55, "#0b0d1800"); g.fillStyle = sh; g.fillRect(0, 0, W, F);
  return { cv: c, F };
}
// бригада болеет сзади: те же люди, что в зале (поза «радость» и «стоит»)
function ftCrowd() {
  const L = [...CREW_LOOKS].sort(() => Math.random() - 0.5).slice(0, 6);
  return L.map((l, i) => { const im = new Image(); im.src = hmURL("p2", { hair: l.hair, skin: l.skin || "#d6a37c", top: l.top || "", style: l.style || "", pants: l.pants || "" }); return { im, x: 14 + i * 50 + Math.random() * 16, ph: Math.random() * 6 }; });
}

/* ====================== вход и выход ====================== */
function ftStart(info, demo) {
  if (!boss.active || FT) return;
  boss.calling = false; boss.intro = true; office.on = true;
  boss.endsAt = Infinity; boss.lastTick = performance.now();
  $("bossBubble").hidden = true;
  careerLook();
  const c = info.cycle, el = document.createElement("div");
  el.className = "ft"; el.dataset.boss = info.id;
  const btn = (k, cls, txt, kb) => `<button type="button" class="ft-b ${cls}" data-k="${k}"><b>${txt}</b>${kb ? `<kbd>${kb}</kbd>` : ""}</button>`;
  const arrow = d => `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  el.innerHTML = `<div class="ft-view" id="ftView"><canvas id="ftCv"></canvas><div class="ft-pops" id="ftPops"></div></div>
    <div class="ft-hud" id="ftHud">
      <div class="ft-side me"><i class="ft-face"><img alt="" src="${ftFaceURL("player")}"></i><div><b>${escapeHtml(nm())}</b><div class="ft-bar"><s id="ftML"></s><i id="ftM"></i></div><div class="ft-row"><span class="ft-pips" id="ftMW"><u></u><u></u></span><em class="ft-sup"><i id="ftS"></i></em></div></div></div>
      <div class="ft-mid"><b id="ftT">60</b></div>
      <div class="ft-side foe"><div><b>${escapeHtml(info.fullName)}</b><div class="ft-bar"><s id="ftBL"></s><i id="ftB"></i></div><div class="ft-row"><em class="ft-ok" title="${escapeHtml(ft$("pleased"))}"><i id="ftO"></i></em><span class="ft-pips" id="ftBW"><u></u><u></u></span></div></div><i class="ft-face">${bossSVG(info.id, true, c)}</i></div>
      <button type="button" class="ft-x" id="ftX" aria-label="${escapeHtml(ft$("pause"))}">II</button>
    </div>
    <div class="ft-say" id="ftSay" hidden></div><div class="ft-hint" id="ftHint" hidden></div><strong class="ft-call" id="ftCall" hidden></strong>
    <div class="ft-pad" id="ftPad">
      <div class="ft-move">${btn("l", "mv", arrow("M8 1v10H7V10H6V9H5V8H4V7H3V5h1V4h1V3h1V2h1V1z"), "A")}${btn("u", "mv jmp", arrow("M1 8h10V7H10V6H9V5H8V4H7V3H5v1H4v1H3v1H2v1H1z"), "W")}${btn("r", "mv", arrow("M4 1v10h1V10h1V9h1V8h1V7h1V5H8V4H7V3H6V2H5V1z"), "D")}</div>
      <div class="ft-act">${btn("b", "blk", ft$("b_block"), "S")}${btn("s", "sup", ft$("b_super"), "I")}${btn("h", "hvy", ft$("b_heavy"), "K")}${btn("j", "jab", ft$("b_jab"), "J")}</div>
    </div><div class="ft-card" id="ftCard" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add("ft-on");
  const st = ftStage(info.id);
  FT = { el, info, c, st, crowd: ftCrowd(), cv: $("ftCv"), g: $("ftCv").getContext("2d"), round: 0, wins: [0, 0], phase: "vs", t: 0, last: performance.now(), raf: 0, slow: 1, stop: 0, shake: 0, cam: 60, keys: new Set(), buf: [], shots: [], parts: [], pud: [], belt: 0, time: 60, meter: 0, ok: 0, rage: false, fury: 0, used: [], hits: 0, hitAt: 0, pause: false, timers: [], hints: {}, demo: !!demo, stats: { perfect: 0, best: 0 }, ai: { wait: 1, n: 0, weakAt: 8 } };
  FT.me = ftFighter("player", 105, 1, 100); FT.bo = ftFighter(info.id, 195, -1, 100);
  ftSize(); window.addEventListener("resize", ftSize);
  window.addEventListener("keydown", ftKey, true); window.addEventListener("keyup", ftKeyUp, true);
  const pad = $("ftPad");
  pad.addEventListener("pointerdown", ftDown); pad.addEventListener("contextmenu", e => e.preventDefault());
  window.addEventListener("pointermove", ftMove); window.addEventListener("pointerup", ftUp); window.addEventListener("pointercancel", ftUp);
  $("ftX").addEventListener("click", ftPause);
  ftBars(true);
  ftVs();
  FT.raf = requestAnimationFrame(ftFrame);
}
function ftFaceURL(id) {
  const k = "ftface|" + id + (id === "player" ? careerLook() : ""); if (HM.url.has(k)) return HM.url.get(k);
  const l = FT_LOOK[id], c = document.createElement("canvas"); c.width = 18; c.height = 18;
  const g = c.getContext("2d"), col = { hair: ftHx(l.hair), skin: ftHx(l.skin), eye: ftHx(l.eye) }, pal = ftPal(l, col), F = ftFace({ ...l }, col, "");
  l.head.forEach((r, y) => [...r].forEach((ch, x) => { const q = F[y * 16 + x] || pal[ch]; if (q) { g.fillStyle = `rgb(${q.map(Math.round)})`; g.fillRect(x + 1, y + 1, 1, 1); } }));
  const u = c.toDataURL(); HM.url.set(k, u); return u;
}
function ftStop() {
  if (!FT) return;
  cancelAnimationFrame(FT.raf); FT.timers.forEach(clearTimeout);
  window.removeEventListener("resize", ftSize); window.removeEventListener("keydown", ftKey, true); window.removeEventListener("keyup", ftKeyUp, true);
  window.removeEventListener("pointermove", ftMove); window.removeEventListener("pointerup", ftUp); window.removeEventListener("pointercancel", ftUp);
  FT.el.remove(); document.body.classList.remove("ft-on"); FT = null;
}
const ftLater = (ms, fn) => { const f = FT; f.timers.push(setTimeout(() => { if (FT === f) fn(); }, ms)); };
function ftSize() {
  if (!FT) return;
  const v = $("ftView"), w = v.clientWidth, h = v.clientHeight, dpr = window.devicePixelRatio || 1;
  let k = w < h * 1.05 ? w / 158 : h / 172;
  k = Math.max(1, Math.round(k * dpr) / dpr);
  FT.k = k; FT.VW = Math.min(FT_STAGE, Math.ceil(w / k)); FT.VH = Math.ceil(h / k);
  if (w / k > FT_STAGE) { FT.k = k = w / FT_STAGE; FT.VW = FT_STAGE; FT.VH = Math.ceil(h / k); }
  FT.cv.width = FT.VW; FT.cv.height = FT.VH; FT.cv.style.width = `${FT.VW * k}px`; FT.cv.style.height = `${FT.VH * k}px`;
  FT.fl = Math.min(FT.VH - 24, Math.round(FT.VH * 0.86));      // линия пола на экране
}

/* ====================== ввод ====================== */
const FT_KEYMAP = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", Space: "u", ArrowDown: "b", KeyS: "b", KeyL: "b", KeyJ: "j", KeyZ: "j", KeyK: "h", KeyX: "h", KeyI: "s", KeyC: "s", Enter: "s" };
function ftPress(k) {
  if (!FT || FT.pause) return;
  if (FT.phase === "vs") { FT.skip = true; return; }
  if (!FT.keys.has(k)) { FT.keys.add(k); if (k === "b") FT.me.blockAt = FT.t; else if ("jhsu".includes(k)) FT.buf.push([k, FT.t]); if (window.DPDVibe && "jhs".includes(k) && FT.phase === "fight") window.DPDVibe.buzz(8); }
}
function ftRelease(k) { if (FT) FT.keys.delete(k); }
function ftKey(e) {
  if (!FT || e.ctrlKey || e.metaKey || e.altKey) return;
  e.stopPropagation();
  if (e.code === "Escape" || e.code === "KeyP") { e.preventDefault(); if (!e.repeat) ftPause(); return; }
  const n = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code.replace("Numpad", "Digit"));
  if (n >= 0 && !$("ftCard").hidden) { e.preventDefault(); $("ftCard").querySelectorAll("button")[n]?.click(); return; }
  if (!$("ftCard").hidden && (e.code === "Enter" || e.code === "Tab" || e.code === "Space")) return;
  const k = FT_KEYMAP[e.code]; if (!k) return;
  e.preventDefault(); if (!e.repeat) ftPress(k);
}
function ftKeyUp(e) { const k = FT_KEYMAP[e.code]; if (k) ftRelease(k); }
const FT_PTR = new Map();
const ftBtnAt = e => { const b = document.elementFromPoint(e.clientX, e.clientY); return b && b.closest ? b.closest(".ft-b") : null; };
function ftHold(id, b) {
  const p = FT_PTR.get(id); if (p === b) return;
  if (p) { p.classList.remove("on"); ftRelease(p.dataset.k); }
  if (b) { FT_PTR.set(id, b); b.classList.add("on"); ftPress(b.dataset.k); } else FT_PTR.set(id, null);
}
function ftDown(e) { e.preventDefault(); const b = e.target.closest(".ft-b"); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); ftHold(e.pointerId, b); }
function ftMove(e) { if (!FT || !FT_PTR.has(e.pointerId)) return; const p = FT_PTR.get(e.pointerId), b = ftBtnAt(e); if (b && (!p || p.classList.contains("mv")) && b.classList.contains("mv")) ftHold(e.pointerId, b); }   // палец можно вести по стрелкам не отрывая
function ftUp(e) { if (FT_PTR.has(e.pointerId)) { ftHold(e.pointerId, null); FT_PTR.delete(e.pointerId); } }
function ftPause() {
  if (!FT || !["fight", "call"].includes(FT.phase)) return;
  if (FT.pause) { FT.pause = false; $("ftCard").hidden = true; return; }
  FT.pause = true; FT.keys.clear();
  ftCard(`<h3>${escapeHtml(ft$("pause"))}</h3><p>${escapeHtml(ft$("how"))}</p>`, [[ft$("cont"), "go", ftPause], [ft$("give"), "", () => { FT.pause = false; $("ftCard").hidden = true; ftEnd(false); }]]);
}
function ftCard(html, btns, cls = "") {
  const c = $("ftCard"); c.className = `ft-card ${cls}`; c.innerHTML = `<div class="ft-paper">${html}<div class="ft-btns"></div></div>`; c.hidden = false;
  btns.forEach(([txt, k, fn, dis]) => { const b = document.createElement("button"); b.type = "button"; b.className = k; b.innerHTML = `<b>${escapeHtml(txt)}</b>`; b.disabled = !!dis; b.addEventListener("click", fn); c.querySelector(".ft-btns").appendChild(b); });
}

/* ====================== ход боя ====================== */
function ftCall(txt, cls = "", ms = 1100) { const c = $("ftCall"); c.textContent = txt; c.className = `ft-call ${cls}`; c.hidden = false; restartClass(c, "pop"); clearTimeout(FT.callT); FT.callT = setTimeout(() => { c.hidden = true; }, ms); FT.timers.push(FT.callT); }
function ftSay(txt, ms = 1700) { const s = $("ftSay"); s.textContent = fillName(txt); s.hidden = false; restartClass(s, "pop"); clearTimeout(FT.sayT); FT.sayT = setTimeout(() => { s.hidden = true; }, ms); FT.timers.push(FT.sayT); }
function ftHint(k) {                                       // подсказка один раз за бой, первые три боя
  if (FT.hints[k] || (state.bossWins || 0) > 3) return;   // в показательном бою подсказки всегда FT.hints[k] = 1;
  const h = $("ftHint"); h.textContent = ft$("h_" + k); h.hidden = false; clearTimeout(FT.hintT); FT.hintT = setTimeout(() => { h.hidden = true; }, 3200); FT.timers.push(FT.hintT);
}
function ftVs() {
  FT.phase = "vs"; FT.vsAt = FT.t; FT.el.classList.add("vs-on");
  FT.el.insertAdjacentHTML("beforeend", `<div class="ft-vs" id="ftVs"><b class="n1">${escapeHtml(nm())}</b><strong>VS</strong><b class="n2">${escapeHtml(FT.info.fullName)}</b><small>${escapeHtml(ft$("vs_" + FT.info.id))}</small></div>`);
  sfx("whoosh"); ftLater(450, () => { sfx("vs"); FT.shake = 5; });
}
function ftRound() {
  FT.round++; FT.phase = "talk"; FT.time = 60; FT.rage = false; FT.fury = 0; FT.shots = []; FT.pud = []; FT.belt = 0; FT.buf = [];
  const mx = Math.round((FT.demo ? 110 : FT_BAL.hp) * (careerOrder() === "calm" ? 0.85 : 1) * (1 + 0.16 * Math.min(5, FT.c)));
  Object.assign(FT.me, ftFighter("player", 105, 1, 100)); Object.assign(FT.bo, ftFighter(FT.info.id, 195, -1, mx));
  FT.ai = { wait: 1, n: 0, weakAt: rand(9, 14) };
  ftBars(true);
  if (FT.demo) { FT.time = 45; ftReady(); ftSay(ft$("demo_say"), 2600); } else ftAccuse();
}
// запись с камеры: сперва настоящие промахи смены, потом случайные; ответ решает, с чего начнётся раунд
function ftAccuse() {
  const slips = (state.slips || []).filter(s => !s.used && !FT.used.includes(s.id) && ACCUSE.some(a => a.id === s.id)), s = slips[slips.length - 1];
  const pool = ACCUSE.filter(a => !a.live && !FT.used.includes(a.id)), a = s ? ACCUSE.find(x => x.id === s.id) : pick(pool.length ? pool : ACCUSE);
  if (s) s.used = true; FT.used.push(a.id);
  let ans = a.ans.map(x => ({ ...x, score: x.s ?? (EXCUSE_SCORE[FT.info.id] || EXCUSE_SCORE.norbid)[x.type] ?? 0 }));
  if (FT.c === 0) { const w = ans.reduce((m, x) => (x.score < m.score ? x : m), ans[0]); ans = ans.filter(x => x !== w); }
  ans.sort(() => Math.random() - 0.5);
  let done = false;
  const ms = 9000 - Math.min(3, FT.c) * 1000;
  const say = x => {
    if (done) return; done = true;
    const key = x ? String(clamp(x.score, -2, 3)) : "to", [, , vd, rx] = VERDICT[key], c = $("ftCard");
    c.querySelectorAll("button").forEach(b => { b.disabled = true; });
    c.querySelector(".ft-paper").insertAdjacentHTML("beforeend", `<em class="ft-stamp ${x && x.score > 0 ? "ok" : "no"}">${escapeHtml(t(vd))}</em>`);
    const v = x ? x.score : -1;
    if (v >= 2) { FT.bo.hp = Math.round(FT.bo.max * 0.84); FT.meter = Math.min(100, FT.meter + 40); FT.ok = Math.min(100, FT.ok + 24); }
    else if (v === 1) { FT.bo.hp = Math.round(FT.bo.max * 0.92); FT.meter = Math.min(100, FT.meter + 20); FT.ok = Math.min(100, FT.ok + 12); }
    else if (v < 0) { FT.fury = v < -1 ? 2 : 1; FT.ok = Math.max(0, FT.ok - 10); if (v < -1) FT.me.hp = 88; }
    sfx(v > 0 ? "win" : v < 0 ? "fail" : "block"); if (window.DPDVibe) window.DPDVibe.buzz(20);
    ftLater(950, () => {
      c.hidden = true; ftBars(); ftSay(pick(t(rx).split("|")), 1900);
      ftHintNow(v >= 1 ? ft$("a_good") : v < 0 ? ft$("a_bad") : ft$("a_mid")); ftReady();
    });
  };
  ftSay(tl(a.q), 60000);
  ftCard(`<header><b>${escapeHtml(a.kind === "cam" ? `CAM 0${a.cam}` : t("ofs_qc"))}${s ? " · " + escapeHtml(t("bf_live")) : ""}</b><span>${escapeHtml(a.kind === "cam" ? (s && s.time) || a.time || camTime() : "")}</span></header>
    <div class="ft-clip k-${a.kind}">${clipSVG(a)}</div><h3>${escapeHtml(tl(a.cap))}</h3><p class="ft-q">${escapeHtml(fillName(tl(a.q)))}</p><i class="ft-tm"><s style="animation-duration:${ms}ms"></s></i>`, ans.map(x => [tl(x.label), "ans", () => say(x)]), "clipcard");
  $("ftSay").hidden = true;
  sfx("alarm"); ftLater(ms, () => say(null));
}
function ftHintNow(txt) { const h = $("ftHint"); h.textContent = txt; h.hidden = false; clearTimeout(FT.hintT); FT.hintT = setTimeout(() => { h.hidden = true; }, 2600); FT.timers.push(FT.hintT); }
function ftReady() {
  FT.phase = "call"; ftCall(t("bf_round", { n: FT.round }), "", 1000); sfx("round");
  ftLater(1100, () => { ftCall(t("bf_fight"), "go", 700); sfx("go"); FT.phase = "fight"; FT.buf = []; ftHint("move"); });
}
const ftUpg = () => clamp(1 + 0.12 * Math.log2(Math.max(1, D.clickPower)), 1, 1.9);
function ftRoundEnd(won, why) {
  if (FT.phase !== "fight") return;
  FT.phase = "ko"; FT.wins[won ? 0 : 1]++; FT.slow = 0.25; FT.keys.clear(); FT.shots = []; FT.belt = 0;
  const L = won ? FT.bo : FT.me, Wn = won ? FT.me : FT.bo, last = FT.demo || FT.wins[0] >= 2 || FT.wins[1] >= 2;
  L.vx = -L.dir * 60; Wn.mv = null; Wn.st = "idle";
  L.st = won && last ? "daze" : "ko"; L.t = 0; L.mv = null; L.mood = "ko";
  sfx("ko"); FT.shake = 7; ftBars(); if (window.DPDVibe) window.DPDVibe.buzz(60);
  ftCall(why === "time" ? ft$("time") : won ? t("bf_roundYou") : t("bf_roundBoss", { b: FT.info.name }), won ? "you" : "lost", 1800);
  ftSay(pick(won ? FT.info.lines.low || FT.info.lines.lose : FT.info.lines.win), 2000);
  ftLater(650, () => { FT.slow = 1; Wn.st = "win"; Wn.t = 0; Wn.mood = "happy"; if (won) sfx("win"); });
  ftLater(2500, () => { if (!last) ftRound(); else if (won && !FT.demo) ftFinisher(); else ftEnd(won); });
}
function ftFinisher() {
  FT.phase = "fin"; const deal = FT.ok >= 50;
  ftCall(t("bf_fin"), "fin", 60000); sfx("round");
  FT.me.st = "idle"; FT.me.mood = ""; $("ftSay").hidden = true;
  const go = () => {
    if (FT.phase !== "fin") return; FT.phase = "finhit"; $("ftCard").hidden = true; $("ftCall").hidden = true; $("ftSay").hidden = true;
    FT.shots.push({ k: "bigstamp", x: FT.bo.x, y: 230, vy: -40, t: 0 }); sfx("whoosh");
    ftLater(1900, () => ftEnd(true, 1));
  };
  ftCard(`<h3>${escapeHtml(ft$("fin_t"))}</h3><p class="ft-q">${escapeHtml(ft$("s_beg"))}</p><p>${escapeHtml(deal ? ft$("fin_ok") : ft$("fin_no", { n: Math.floor(FT.ok) }))}</p>`, [[t("bf_finPush"), "go", go], [t("bf_finDeal"), "", () => { if (FT.phase !== "fin") return; $("ftCard").hidden = true; $("ftCall").hidden = true; state.bossSpares = (state.bossSpares || 0) + 1; FT.bo.st = "win"; FT.bo.mood = "happy"; FT.me.st = "win"; FT.phase = "deal"; ftSay(t("bf_dealSay"), 2000); sfx("win"); ftLater(1700, () => ftEnd(true, 1.25)); }, !deal]], "low");
}
function ftEnd(won, mult = 1) {
  if (FT.phase === "over") return; FT.phase = "over"; $("ftCall").hidden = true; $("ftSay").hidden = true; $("ftHint").hidden = true;
  let shut = false; const f = FT;
  const close = () => { if (shut) return; shut = true; const spare = mult > 1, name = f.info.name; if (f.demo) ftDemoEnd(won); else if (boss.active) { won ? winBoss(mult) : failBoss(); if (spare) toast(t("bf_spareToast", { b: name })); } else ftStop(); };
  ftCard(`<header><b>${escapeHtml(ft$("report"))}</b><span>${escapeHtml(FT.info.fullName)}</span></header><h3>${escapeHtml(FT.demo ? ft$(won ? "demo_won" : "demo_lost") : won ? ft$("won") : t("bf_failed"))}</h3>
    <dl><div><dt>${escapeHtml(ft$("r_rounds"))}</dt><dd>${FT.wins[0]} : ${FT.wins[1]}</dd></div><div><dt>${escapeHtml(ft$("r_combo"))}</dt><dd>${FT.stats.best}</dd></div><div><dt>${escapeHtml(ft$("r_perfect"))}</dt><dd>${FT.stats.perfect}</dd></div>${won ? `<div><dt>${escapeHtml(ft$("r_bonus"))}</dt><dd>+${money(FT.demo ? 40 : Math.round(bossReward() * mult))}</dd></div>` : ""}</dl><em class="ft-stamp ${won ? "ok" : "no"}">${escapeHtml(won ? t("bf_signed") : FT.demo ? ft$("demo_st") : ft$("rejected"))}</em>`, [[ft$("back"), "go", close]], "result");
  sfx(won ? "level" : "fail");
}
function ftBars(now) {
  const f = FT, set = (id, v) => { $(id).style.width = `${clamp(v, 0, 100)}%`; };
  if (now) ["ftML", "ftBL"].forEach(id => { $(id).style.transition = "none"; requestAnimationFrame(() => { const e = $(id); if (e) e.style.transition = ""; }); });
  const m = f.me.hp / f.me.max * 100, b = f.bo.hp / f.bo.max * 100;
  set("ftM", m); set("ftML", m); set("ftB", b); set("ftBL", b); set("ftS", f.meter); set("ftO", f.ok);
  $("ftM").classList.toggle("low", m < 30); $("ftO").parentNode.classList.toggle("full", f.ok >= 50);
  const s = f.el.querySelector(".sup"); s.classList.toggle("full", f.meter >= 100); s.style.setProperty("--m", `${f.meter}%`);
  ["ftMW", "ftBW"].forEach((id, i) => $(id).querySelectorAll("u").forEach((u, k) => u.classList.toggle("on", k < f.wins[i])));
}
function ftPop(txt, x, y, cls = "") {
  const p = $("ftPops"); if (p.childElementCount > 8) p.firstChild.remove();
  const e = document.createElement("b"); e.className = cls; e.textContent = txt; e.style.left = `${clamp((x - FT.camR) * FT.k, 34, FT.VW * FT.k - 34)}px`; e.style.top = `${(FT.fl - y) * FT.k}px`; p.appendChild(e); setTimeout(() => e.remove(), 800);
}
function ftDust(x, y, n, kind, sp = 90) { if (reduceMotion) n = Math.min(n, 3); for (let i = 0; i < n; i++) FT.parts.push({ k: kind, x, y, vx: rand(-sp, sp), vy: rand(10, sp * 1.5), t: 0, life: rand(0.35, 0.8), r: Math.random() * 6 }); if (FT.parts.length > 90) FT.parts.splice(0, FT.parts.length - 90); }

function ftMoveSet(f, name) { const M = FT_MV[name]; f.mv = { ...M, name }; f.st = "atk"; f.t = 0; f.ph = 0; f.hit = false; f.shotN = 0; if (f === FT.bo) { const q = ftHaste(); f.mv.wind *= q; f.mv.rec *= q; } }
const ftHaste = () => Math.max(0.62, 1 - 0.07 * Math.min(4, FT.c) - (FT.rage ? 0.12 : 0) - 0.06 * FT.fury);
// удар дошёл: блок, идеальный блок или урон
function ftHurt(from, to, m) {
  const me = to === FT.me, now = FT.t, dirTo = to.x >= from.x ? 1 : -1;
  if (to.st === "ko" || to.st === "daze" || to.inv > now || FT.phase !== "fight") return false;
  const hy = 52 + to.y, hx = (from.x + to.x) / 2 + dirTo * 8;
  if (to.st === "block" && !m.unb && !m.sup) {
    const perf = me && now - to.blockAt < 0.2;
    to.vx = dirTo * m.kb * 0.5; ftDust(hx, hy, perf ? 12 : 5, perf ? "star" : "chip", 80); sfx("block"); FT.stop = perf ? 0.12 : 0.05;
    if (perf) { FT.stats.perfect++; FT.meter = Math.min(100, FT.meter + 22); FT.ok = Math.min(100, FT.ok + 8); from.st = "stun"; from.t = 0; from.stunT = 1; from.mv = null; from.mood = "hurt"; ftPop(ft$("perfect"), to.x, 96 + to.y, "good"); if (window.DPDVibe) window.DPDVibe.buzz(30); ftHint("punish"); }
    else { ftDmg(to, Math.max(1, m.dmg * (m.brk ? 0.4 : 0.15))); if (me) FT.meter = Math.min(100, FT.meter + 5); ftPop(ft$("blocked"), to.x, 92 + to.y, "dim"); if (!me) { FT.ai.blk = (FT.ai.blk || 0) + 1; } }
    ftBars(); return true;
  }
  let d = m.dmg;
  if (!me) { d *= ftUpg(); if (to.mv && to.mv.weak) d *= 2; if (to.st === "stun") d *= 1.25; if (to.st === "atk" && to.mv && to.ph === 0) d *= 1.2; }
  else d *= (FT.demo ? 0.7 : FT_BAL.dmg) * (1 + 0.14 * Math.min(5, FT.c) + 0.08 * FT.fury);
  const wk = !me && to.mv && to.mv.weak, armor = !me && to.st === "atk" && to.ph === 0 && !to.mv.weak && !m.brk && !m.sup && !m.lift && !m.air;   // замах начальника слабым ударом не сбить: нужен тяжёлый, подброс или точный блок
  ftDmg(to, d);
  to.flash = 0.05; FT.stop = Math.min(0.14, 0.035 + d * 0.006); FT.shake = Math.max(FT.shake, d > 9 ? 5 : 2);
  ftDust(hx, hy, d > 9 ? 12 : 6, "paper", d > 9 ? 130 : 90); FT.parts.push({ k: "hit", x: hx, y: hy, vx: 0, vy: 0, t: 0, life: 0.16, r: d > 9 ? 1 : 0 });
  sfx(d > 9 ? "ko" : "hit"); if (window.DPDVibe && me) window.DPDVibe.buzz(d > 9 ? 45 : 25);
  ftPop(`−${Math.round(d)}`, to.x, 98 + to.y, me ? "bad" : wk ? "good" : "");
  if (!me && FT.t - FT.hitAt < 1.1 && FT.hits >= 5 && to.st !== "atk" && !m.sup && !wk && to.st !== "stun") { FT.hits = 0; ftPop(ft$("enough"), to.x, 114, "bad"); to.mv = null; to.inv = now + 0.5; from.vx = -dirTo * 170; if (from.st === "atk") { from.mv = null; from.st = "hurt"; from.t = 0; from.stunT = 0.22; } ftMoveSet(to, "roar"); to.mv.act = 0.2; to.mv.wind = 0.05; if (to.hp <= 0) ftRoundEnd(true); ftBars(); return true; }
  if (!armor) { to.st = m.lift || (m.kb > 140) ? "fly" : "hurt"; to.t = 0; to.stunT = m.stun; to.mv = null; to.mood = "hurt"; to.vx = dirTo * m.kb; if (to.st === "fly") { to.vy = m.lift || 110; to.y = Math.max(to.y, 1); } }
  if (!me) { FT.hits = now - FT.hitAt < 1.1 ? FT.hits + 1 : 1; FT.hitAt = now; FT.stats.best = Math.max(FT.stats.best, FT.hits); FT.meter = Math.min(100, FT.meter + (m.sup ? 0 : 3 + d * 0.35)); if (FT.hits > 2) ftPop(ft$("combo", { n: FT.hits }), FT.me.x, 112, "good"); if (wk) ftPop(ft$("x2"), to.x, 112, "good"); if (FT.meter >= 100) ftHint("super"); }
  else { FT.meter = Math.min(100, FT.meter + 4); FT.hits = 0; }
  if (to.hp <= 0) ftRoundEnd(!me); else if (!me && !FT.rage && to.hp / to.max < 0.4) FT.wantRage = true;
  ftBars(); return true;
}
function ftDmg(f, d) { f.hp = Math.max(0, f.hp - d); }

/* ---------- управление игроком ---------- */
function ftPlayer(f, dt) {
  const K = FT.keys, b = FT.bo, dist = Math.abs(b.x - f.x), free = f.st === "idle" || f.st === "walk" || f.st === "block";
  while (FT.buf.length && FT.t - FT.buf[0][1] > 0.22) FT.buf.shift();
  const slowK = FT.pud.some(p => Math.abs(p.x - f.x) < 16 && f.y < 2) ? 0.45 : 1;
  if (f.st === "jump") {
    f.vx = ((K.has("r") ? 1 : 0) - (K.has("l") ? 1 : 0)) * 82 || f.vx * 0.98;
    if (FT.buf[0] && "jh".includes(FT.buf[0][0])) { FT.buf.shift(); ftMoveSet(f, "air"); sfx("throw"); }
    return;
  }
  const canChain = f.st === "atk" && f.ph === 2 && !f.mv.air && !f.mv.sup;
  if ((free || canChain) && FT.buf.length) {
    const [k] = FT.buf[0];
    if (k === "u" && free) { FT.buf.shift(); f.st = "jump"; f.t = 0; f.vy = 205; f.y = 1; sfx("whoosh"); return; }
    if (k === "s" && FT.meter >= 100) { FT.buf.shift(); FT.meter = 0; ftMoveSet(f, "super"); FT.stop = 0.25; FT.dark = 0.9; f.inv = FT.t + 1.4; ftCall(ft$("super_n"), "sup", 900); sfx("vs"); ftBars(); return; }
    if (k === "s") { FT.buf.shift(); ftPop(ft$("nometer"), f.x, 100, "dim"); }
    else if (k === "j") { FT.buf.shift(); f.chain = FT.t - f.chainAt < 0.5 ? (f.chain + 1) % 3 : 0; f.chainAt = FT.t; ftMoveSet(f, ["jab", "jab2", "up"][f.chain]); f.vx = f.dir * (dist > 34 ? 60 : 14); sfx("throw"); return; }
    else if (k === "h") { FT.buf.shift(); ftMoveSet(f, dist > 72 ? "toss" : "heavy"); f.vx = f.dir * 30; sfx("throw"); return; }
  }
  if (!free) return;
  if (K.has("b")) { if (f.st !== "block") { f.st = "block"; f.t = 0; } f.vx *= 0.7; return; }
  const d = (K.has("r") ? 1 : 0) - (K.has("l") ? 1 : 0);
  f.vx = d * (d === f.dir ? 78 : 64) * slowK; f.st = d ? "walk" : "idle";
}
/* ---------- начальник ---------- */
function ftBoss(f, dt) {
  const A = FT.ai, C = FT_AI[f.id], p = FT.me, dist = Math.abs(p.x - f.x), free = f.st === "idle" || f.st === "walk" || f.st === "block";
  A.weakAt -= dt;
  if (!free) return;
  if (FT.wantRage) { FT.wantRage = false; FT.rage = true; f.inv = FT.t + 0.9; ftMoveSet(f, "roar"); ftSay(bossLine(FT.info, "rage"), 1700); sfx("alarm"); return; }
  if (f.st === "block") { A.hold -= dt; f.vx *= 0.7; if (A.hold > 0) return; f.st = "idle"; if ((A.blk || 0) >= 2) { A.blk = 0; ftMoveSet(f, "slap2"); return; } }
  // замечает замах и иногда закрывается
  if (p.st === "atk" && p.ph === 0 && dist < 48 && !A.seen) { A.seen = p.mv; if (Math.random() < 0.2 + 0.07 * Math.min(5, FT.c)) { f.st = "block"; f.t = 0; A.hold = 0.45; return; } }
  if (p.st !== "atk") A.seen = null;
  A.wait -= dt * (FT.rage ? 1.35 : 1);
  const want = A.mode === "far" ? 92 : 36, go = dist > want + 6 ? 1 : dist < want - 10 ? -1 : 0;
  f.vx = f.dir * go * C.spd * (go < 0 ? 0.8 : 1) * (FT.rage ? 1.2 : 1); f.st = go ? "walk" : "idle";
  if (A.wait > 0) return;
  A.wait = rand(...FT_BAL.wait) * ftHaste() + (FT.c === 0 ? 0.15 : 0); A.n++;
  if (A.weakAt <= 0 && dist > 44) { A.weakAt = rand(12, 18); ftMoveSet(f, C.weak); ftSay(bossLine(FT.info, "weak"), 2200); sfx("event"); ftHint("weak"); return; }
  if (Math.random() < 0.28) { A.mode = A.mode === "far" ? "" : "far"; return; }
  if (dist < 46) { let m = pick(C.near); if (m === "stop" && A.last === "stop") m = "slap"; ftBossDo(f, m); }
  else if (dist > 70 || A.mode === "far") { let m = pick(C.far); if (m === A.last) m = pick(C.far); ftBossDo(f, m); }
  else A.wait = 0.1, A.mode = "";
}
function ftBossDo(f, m) {
  FT.ai.last = m; ftMoveSet(f, m); const M = f.mv;
  if (M.warn) { f.warn = M.warn; sfx("tick"); const s = { papers: "s_papers", stop: "s_stop", dash: "s_dash", roll: "s_roll", belt: "s_belt", mug: "s_mug", stamp: "s_stamp" }[m]; if (s) ftSay(ft$(s), 1300); ftHint(m === "stop" ? "stop" : m === "roll" ? "roll" : m === "stamp" ? "stamp" : m === "belt" ? "belt" : "warn"); }
  if (m === "stamp") f.tx = FT.me.x;
}
/* ---------- фазы приёма ---------- */
function ftAttack(f, o, dt) {
  const m = f.mv, now = f.t;
  if (f.ph === 0 && now >= m.wind) { f.ph = 1; f.warn = 0; f.inv = m.sup ? f.inv : f.inv; if (m.stamp) { f.vy = 0; } if (m.belt) { FT.belt = m.belt; FT.beltDir = Math.sign(f.x - o.x) || 1; sfx("event"); } if (m.dash) { f.vx = f.dir * m.dash; sfx("whoosh"); } if (m.roar) { FT.shake = 6; if (Math.abs(o.x - f.x) < 70) { o.vx = f.dir * 190; o.st = "hurt"; o.t = 0; o.stunT = 0.3; o.mv = null; } } if (m.sup) FT.shots.push({ k: "pallet", x: clamp(o.x, 20, FT_STAGE - 20), y: 250, vy: -60, t: 0 }); }
  if (f.ph === 0 && !m.air) f.vx *= 0.86;
  if (f.ph === 1) {
    const at = now - m.wind;
    if (m.shot) { const n = m.rep || 1, k = f.shotN; if (k < n && at >= k * 0.24) { f.shotN++; ftShoot(f, m.shot, k); if (f.shotN < n) { f.t = m.wind + k * 0.24; } } if (f.shotN >= n && at > (n - 1) * 0.24 + m.act) { f.ph = 2; f.t2 = 0; } return; }
    if (m.stopper) { f.vx = 0; if (at > 0.4 && at < m.act && !f.hit && (Math.abs(o.vx) > 22 || o.st === "atk" || o.st === "jump") && o.st !== "hurt" && o.st !== "fly") { f.hit = true; o.st === "block" && (o.st = "idle"); ftHurt(f, o, { dmg: 9, kb: 60, stun: 0.5, unb: 1 }); ftPop(ft$("moved"), o.x, 112, "bad"); } }
    if (m.heal && at > 0.3) { f.hp = Math.min(f.max, f.hp + m.heal * dt); FT.healT = (FT.healT || 0) + dt; if (FT.healT > 0.5) { FT.healT = 0; ftPop("+", f.x + rand(-8, 8), 100, "bad"); ftBars(); } }
    if (m.stamp) { // прыжок с печатью: тень показывает место, упал — ударил вокруг
      const T = m.act - 0.14; if (at < T) { const q = at / T; f.x += (f.tx - f.x) * Math.min(1, dt * 5); f.y = Math.sin(Math.min(1, q) * Math.PI * 0.5 + (q > 0.7 ? (q - 0.7) / 0.3 * Math.PI * 0.5 : 0)) * 96; if (q < 0.45) f.tx = o.x; }
      else if (!f.land) { f.land = true; f.y = 0; FT.shake = 8; ftDust(f.x, 4, 14, "dust", 120); sfx("ko"); if (Math.abs(o.x - f.x) < m.reach && o.y < 14) ftHurt(f, o, m); }
      f.vx = 0;
    } else if (m.reach && !f.hit) {
      const dx = (o.x - f.x) * f.dir, rch = m.reach * (f.id === "player" ? 1 : 1.04);
      if (dx > -8 && dx < rch && Math.abs(o.y - f.y) < (m.air ? 60 : 34)) { f.hit = ftHurt(f, o, m); if (f.hit && m.dash) f.vx = 0; if (f !== FT.me && f.st !== "atk") return; }
    }
    if (m.dash) f.vx = f.hit ? 0 : f.dir * m.dash; else if (!m.air) f.vx *= 0.8;
    if (at >= m.act) { f.ph = 2; f.t2 = 0; f.land = false; }
  } else if (f.ph === 2) { f.t2 += dt; f.vx *= 0.8; if (f.t2 >= m.rec) { f.mv = null; f.st = f.y > 0 ? "jump" : "idle"; f.t = 0; } }
}
function ftShoot(f, k, n) {
  const x = f.x + f.dir * 22; sfx("throw");
  if (k === "parcel") FT.shots.push({ k, own: f, x, y: 62, vx: f.dir * 190, vy: 70, g: 330, dmg: 9, kb: 90, stun: 0.4, r: 9, t: 0, brk: 1 });
  if (k === "paper") FT.shots.push({ k, own: f, x, y: n % 2 ? 22 : 58, vx: f.dir * (120 + 14 * Math.min(4, FT.c)), vy: 0, g: 0, dmg: 6, kb: 40, stun: 0.22, r: 6, t: 0 });
  if (k === "roll") FT.shots.push({ k, own: f, x, y: 8, vx: f.dir * (125 + n * 22), vy: 0, g: 0, dmg: 8, kb: 60, stun: 0.3, r: 8, t: 0 });
  if (k === "mug") { const d = Math.abs(FT.me.x - f.x), T = 0.72; FT.shots.push({ k, own: f, x, y: 66, vx: f.dir * Math.max(60, (d - 22) / T), vy: 330 * T / 2 - 66 / T + 10, g: 330, dmg: 9, kb: 50, stun: 0.3, r: 7, t: 0, spill: 1 }); }
}
function ftShots(dt) {
  for (const s of FT.shots) {
    s.t += dt;
    if (s.k === "pallet" || s.k === "bigstamp") {
      s.vy += 620 * dt; s.y -= s.vy * dt;
      if (s.y <= 0 && !s.done) { s.y = 0; s.done = s.t; FT.shake = 11; FT.stop = 0.12; ftDust(s.x, 10, 20, "dust", 150); ftDust(s.x, 30, 14, "paper", 150); sfx("ko");
        if (s.k === "pallet") { if (Math.abs(FT.bo.x - s.x) < 34) { FT.bo.inv = 0; FT.bo.y = 0; ftHurt(FT.me, FT.bo, { dmg: 24, kb: 150, stun: 0.9, lift: 120, sup: 1 }); } }
        else { FT.bo.st = "ko"; FT.bo.t = 0.5; ftCall(t("bf_signed"), "stampd", 1500); if (window.DPDVibe) window.DPDVibe.buzz(80); } }
      if (s.done) { s.y = 0; s.vy = 0; if (s.t - s.done > (s.k === "pallet" ? 0.9 : 9)) { s.dead = true; if (s.k === "pallet") ftDust(s.x, 14, 10, "box", 120); } }
      continue;
    }
    s.x += s.vx * dt; s.vy -= s.g * dt; s.y += s.vy * dt;
    const o = s.own === FT.me ? FT.bo : FT.me, r = s.r + 9, top = 78 + o.y;
    if (Math.abs(s.x - o.x) < r && s.y < top && s.y + s.r > o.y - 2) {
      if (ftHurt({ x: s.x - Math.sign(s.vx) * 10, st: "", mv: null }, o, s)) { s.dead = true; ftDust(s.x, s.y, 6, s.k === "mug" ? "coffee" : s.k === "paper" ? "paper" : "box", 90); }
    }
    if (s.y <= 0 && s.g) { s.dead = true; ftDust(s.x, 4, 8, s.k === "mug" ? "coffee" : "box", 90); if (s.spill) { FT.pud.push({ x: s.x, t: 0 }); sfx("hit"); } }
    if (s.x < -30 || s.x > FT_STAGE + 30) s.dead = true;
  }
  FT.shots = FT.shots.filter(s => !s.dead);
  FT.pud.forEach(p => { p.t += dt; }); FT.pud = FT.pud.filter(p => p.t < 5);
}
function ftBody(f, o, dt) {
  f.t += dt;
  if (f.st === "atk") ftAttack(f, o, dt);
  if (f.st === "hurt" || f.st === "stun") { f.vx *= Math.pow(0.02, dt); if (f.t > f.stunT) { const s = f.st; f.st = "idle"; f.mood = ""; f.t = 0; if (f === FT.bo && s === "hurt" && FT.phase === "fight") { const q = Math.random(), A = FT.ai; if (q < FT_BAL.guard) { f.st = "block"; A.hold = 0.5; } else if (q < FT_BAL.guard + FT_BAL.back + 0.04 * FT.c) ftBossDo(f, "slap2"); } } }
  const airy = f.st === "jump" || f.st === "fly" || (f.st === "atk" && f.mv && f.mv.air) || ((f.st === "ko" || f.st === "hurt") && f.y > 0);
  if (airy) { f.vy -= 620 * dt; f.y += f.vy * dt; if (f.y <= 0) { f.y = 0; f.vy = 0; ftDust(f.x, 2, 4, "dust", 50); if (f.st === "fly") { f.st = "down"; f.t = 0; f.vx *= 0.3; FT.shake = Math.max(FT.shake, 3); sfx("hit"); } else if (f.st === "jump" || f.st === "atk") { f.st = "idle"; f.mv = null; f.t = 0; } } }
  if (f.st === "down") { f.vx *= Math.pow(0.01, dt); f.inv = FT.t + 0.35; if (f.t > 0.55) { f.st = "idle"; f.mood = ""; f.t = 0; if (f === FT.bo && FT.phase === "fight" && Math.random() < 0.85) { f.inv = FT.t + 0.45; ftBossDo(f, Math.abs(o.x - f.x) < 50 ? pick(["slap2", "slap2", ...FT_AI[f.id].near]) : pick(FT_AI[f.id].far)); } } }
  if (f.st === "ko" || f.st === "daze") f.vx *= Math.pow(0.03, dt);
  if (f.st === "win" || f.st === "idle") if (FT.phase !== "fight") f.vx = 0;
  let drag = 0; if (FT.belt > 0 && f === FT.me && f.y <= 0) drag = FT.beltDir * 40;
  f.x += (f.vx + drag) * dt;
  const half = FT.VW / 2 - 24; f.x = clamp(f.x, Math.max(26, FT.cam + FT.VW / 2 - half), Math.min(FT_STAGE - 26, FT.cam + FT.VW / 2 + half));
}
// поза по состоянию
function ftPoseOf(f) {
  const s = f.st, t = f.t, m = f.mv;
  if (s === "walk") { f.step += Math.abs(f.vx) * 0.0011 * 60 * FT.dt; const a = Math.sin(f.step * 2.2) * Math.sign(f.vx * f.dir || 1), b = Math.cos(f.step * 2.2); return [ftP({ ln: 8 + 4 * Math.sign(f.vx * f.dir), fl: 4 + a * 30, fk: 14 + Math.max(0, b) * 34, bl: 4 - a * 30, bk: 14 + Math.max(0, -b) * 34, fa: 38 - a * 12, ba: 58 + a * 10 }), 24]; }
  if (s === "atk") { const w = f.ph === 0; if (m.weak) return [FT_POSE[Math.floor(t * 2.2) % 2 ? m.p[1] : m.p[0]], 9]; return [w ? FT_POSE[m.p[0]] : f.ph === 1 ? FT_POSE[m.p[1]] : t - m.wind - m.act < m.rec * 0.4 ? FT_POSE[m.p[1]] : FT_POSE.idle, w ? (f.id === "player" ? 40 : 14) : f.ph === 1 ? 48 : 13]; }
  if (s === "block") return [FT_POSE.block, 34];
  if (s === "hurt") return [FT_POSE.hurt, 34];
  if (s === "stun" || s === "daze") return [Math.sin(t * 5) > 0 ? FT_POSE.stun : FT_POSE.stun2, 6];
  if (s === "jump") return [FT_POSE.jump, 18];
  if (s === "fly") return [FT_POSE.fall, 14];
  if (s === "down" || s === "ko") return [s === "down" && t > 0.36 ? FT_POSE.block : f.y > 2 ? FT_POSE.fall : FT_POSE.down, 13];
  if (s === "win") return [Math.floor(t * 4) % 2 ? FT_POSE.win : FT_POSE.win2, 12];
  return [Math.sin(FT.t * 4.2 + (f.id === "player" ? 0 : 1.6)) > 0 ? FT_POSE.idle : FT_POSE.idle2, 5];
}
function ftItem(f) {
  const m = f.mv, me = f.id === "player";
  if (f.st === "atk" && m) { if (m.two && f.ph < 2 && !(m.shot && f.ph === 1 && f.shotN >= (m.rep || 1))) return m.item; if (m.stopper) return { near: "sign" }; if (m.name === "phone") return { near: "phone" }; if (m.shot === "mug" && f.ph > 0) return null; }
  if (me) return f.st === "block" ? { near: "shield" } : f.st === "down" || f.st === "ko" ? null : { near: "folder" };
  if (f.st === "fly" || f.st === "down" || f.st === "ko") return null;
  return { near: f.look.item };
}

/* ====================== кадр ====================== */
function ftFrame(now) {
  if (!FT) return;
  FT.raf = requestAnimationFrame(ftFrame);
  let dt = Math.min(0.05, (now - FT.last) / 1000); FT.last = now;
  if (document.hidden || FT.pause) return;
  FT.dt = dt;
  if (FT.phase === "vs") {
    FT.t += dt; FT.me.t += dt; FT.bo.t += dt;
    if ((FT.skip && FT.t - FT.vsAt > 0.5) || FT.t - FT.vsAt > 2.6) { $("ftVs").remove(); FT.el.classList.remove("vs-on"); sfx("whoosh"); ftRound(); if (!FT) return; }
  } else if (FT.stop > 0) { FT.stop -= dt; dt = 0; }
  else {
    dt *= FT.slow; FT.dt = dt; FT.t += dt;
    const a = FT.me, b = FT.bo;
    if (FT.phase === "fight") {
      FT.time -= dt; if (FT.time <= 0) { ftRoundEnd(a.hp / a.max >= b.hp / b.max, "time"); if (!FT) return; }
      if (a.st !== "atk" && a.st !== "jump" && a.st !== "fly") a.dir = b.x >= a.x ? 1 : -1;
      if (b.st !== "atk" && b.st !== "fly") b.dir = a.x >= b.x ? 1 : -1;
      ftPlayer(a, dt); ftBoss(b, dt);
    }
    ftBody(a, b, dt); if (!FT) return; ftBody(b, a, dt); if (!FT) return; ftShots(dt); if (!FT) return;
    if (FT.belt > 0) FT.belt -= dt;
    // не проходят друг сквозь друга
    const gap = 24, d = b.x - a.x; if (Math.abs(d) < gap && a.y < 40 && b.y < 40 && !["ko", "down", "fly"].includes(a.st) && !["ko", "down", "fly"].includes(b.st)) { const p = (gap - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1); a.x = clamp(a.x - p, 14, FT_STAGE - 14); b.x = clamp(b.x + p, 14, FT_STAGE - 14); }
    const T = $("ftT"), tx = String(Math.max(0, Math.ceil(FT.time))); if (T.textContent !== tx) { T.textContent = tx; T.classList.toggle("low", FT.time <= 10); if (FT.time <= 5 && FT.phase === "fight") sfx("tick"); }
  }
  for (const p of FT.parts) { p.t += dt; p.x += p.vx * dt; p.vy -= (p.k === "paper" ? 120 : 340) * dt; p.y = Math.max(1, p.y + p.vy * dt); if (p.k === "paper") p.vx *= 0.97; }
  FT.parts = FT.parts.filter(p => p.t < p.life);
  if (FT.shake > 0) FT.shake = Math.max(0, FT.shake - 22 * (FT.dt || 0.016)); if (FT.dark > 0) FT.dark -= 0.016;
  ftDraw();
}
function ftDraw() {
  const g = FT.g, VW = FT.VW, VH = FT.VH, a = FT.me, b = FT.bo, vs = FT.phase === "vs";
  FT.cam += (clamp((a.x + b.x) / 2 - VW / 2, 0, FT_STAGE - VW) - FT.cam) * 0.12;
  const sh = reduceMotion ? 0 : FT.shake, cx = Math.round(FT.cam + (sh ? rand(-sh, sh) * 0.5 : 0)), fy = FT.fl + (sh ? Math.round(rand(-sh, sh) * 0.4) : 0); FT.camR = cx;
  g.fillStyle = "#0b0d18"; g.fillRect(0, 0, VW, VH);
  g.drawImage(FT.st.cv, -cx, fy - FT.st.F - 14);
  const base = fy - 14, F = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(Math.round(x - cx), Math.round(y), w, h); };
  if (VH > base + 66) F(cx, base + 52, VW, VH, "#5f6275");
  if (FT.info.id === "kacper") { const o = FT.t * 26 % 44; F(cx, base - 22, VW, 14, "#14151f"); F(cx, base - 21, VW, 5, "#8d93a6"); for (let x = -((FT.t * 26) % 6) + cx - 6; x < cx + VW; x += 6) F(x, base - 21, 2, 5, "#5f6478"); F(cx, base - 16, VW, 5, "#c42f2a"); for (let x = Math.floor(cx / 44) * 44 - 44 + o; x < cx + VW; x += 44) { F(x, base - 34, 17, 13, "#14151f"); F(x + 1, base - 33, 15, 12, "#b9834c"); F(x + 7, base - 33, 2, 12, "#e0bd86"); } for (let x = Math.floor(cx / 30) * 30; x < cx + VW; x += 30) F(x, base - 8, 3, 8, "#14151f"); }
  // бригада
  g.globalAlpha = 0.82;
  for (const p of FT.crowd) { if (!p.im.complete) continue; const ex = FT.phase === "ko" || FT.phase === "over" || FT.hits > 3, col = ex && Math.sin(FT.t * 9 + p.ph) > 0 ? 14 : Math.sin(FT.t * 2 + p.ph) > 0 ? 0 : 1; g.drawImage(p.im, col * 22, 0, 22, 47, Math.round(p.x - cx), base - 38 + (ex ? Math.round(Math.abs(Math.sin(FT.t * 9 + p.ph)) * -4) : 0), 22, 47); }
  g.globalAlpha = 1;
  if (FT.belt > 0) { for (let x = Math.floor(cx / 16) * 16 - 16; x < cx + VW + 16; x += 16) { const o = (FT.t * 60 * FT.beltDir % 16 + 16) % 16; F(x + o, fy + 5, 8, 3, "#f7c01d"); F(x + o + FT.beltDir * 3, fy + 8, 8, 3, "#f7c01d"); } F(cx, fy + 3, VW, 1, "#c42f2a"); F(cx, fy + 12, VW, 1, "#c42f2a"); }
  FT.pud.forEach(p => { const w = Math.min(15, 4 + p.t * 60); F(p.x - w, fy + 2, w * 2, 3, "#4a2e1a"); F(p.x - w * 0.7, fy + 1, w * 1.4, 1, "#7a4f2e"); });
  if (FT.dark > 0) { g.fillStyle = `rgba(8,9,20,${Math.min(0.72, FT.dark)})`; g.fillRect(0, 0, VW, VH); }
  const order = a.st === "atk" || a.st === "win" ? [b, a] : [a, b];
  for (const f of order) {
    const w = 15 - Math.min(8, f.y * 0.08); F(f.x - w, fy + 1, w * 2, 3, "#0c0e1a88"); F(f.x - w * 0.7, fy, w * 1.4, 5, "#0c0e1a55");
    if (f.mv && f.mv.stamp && f.ph === 1 && !f.land) { const q = Math.sin(FT.t * 24) > 0; F(f.tx - 17, fy - 1, 34, 6, q ? "#ff3b52" : "#7a0b18"); }
    const [P, sp] = vs ? [FT_POSE[Math.sin(FT.t * 4 + (f === a ? 0 : 1)) > 0 ? "idle" : "idle2"], 6] : ftPoseOf(f), k = 1 - Math.exp(-(FT.dt || 0) * sp);
    for (const q of FT_KEYS) f.pose[q] += (P[q] - f.pose[q]) * k;
    const mood = f.mood || (f === b ? (FT.rage || vs || (f.st === "atk" && f.mv && !f.mv.weak) ? "angry" : "") : f.st === "atk" ? "angry" : f.hp < 30 ? "tired" : "");
    f.flash -= 0.016;
    f.pts = ftRaster(f.img, f.look, f.pose, mood, ftItem(f), f.flash > 0 && !reduceMotion);
    f.g.putImageData(f.img, 0, 0);
    const X = Math.round(f.x - cx), Y = fy + 3 - FT_FLOOR - Math.round(f.y);
    g.save(); g.translate(X, Y); if (f.dir < 0) g.scale(-1, 1);
    if (f.mv && (f.mv.dash || f.mv.sup) && f.ph === 1) { g.globalAlpha = 0.28; g.drawImage(f.cv, -FT_CX - 14, 0); g.globalAlpha = 0.14; g.drawImage(f.cv, -FT_CX - 28, 0); g.globalAlpha = 1; }
    g.drawImage(f.cv, -FT_CX, 0); g.restore();
    if (f === b && FT.rage && !vs) for (let i = 0; i < 3; i++) { const q = (FT.t * 1.6 + i / 3) % 1; F(f.x - 12 + i * 10 + Math.sin(FT.t * 6 + i) * 2, fy - 92 - f.y - q * 14, 2, 3, q > 0.6 ? "#ff7a1c" : "#ff3b52"); }
    if (f.warn && f.ph === 0 && Math.sin(FT.t * 30) > -0.4) { const q = f.warn === 2 ? "#4aa8ff" : "#ff3b52", y0 = fy - 114 - f.y; F(f.x - 4, y0 - 1, 8, 13, "#0f1020"); F(f.x - 4, y0 + 13, 8, 7, "#0f1020"); F(f.x - 2, y0 + 1, 4, 9, q); F(f.x - 2, y0 + 14, 4, 4, q); }
    if ((f.st === "stun" || f.st === "daze")) for (let i = 0; i < 3; i++) { const q = FT.t * 5 + i * 2.1; F(f.x + Math.cos(q) * 13 - 1, fy - 96 + Math.sin(q) * 4, 3, 3, "#ffd23a"); }
    if (f.mv && f.mv.weak && f.ph === 1) { const q = Math.floor(FT.t * 5) % 3; for (let i = 0; i <= q; i++) F(f.x + f.dir * (14 + i * 4), fy - 88 - i * 2, 2, 3 + i * 2, f.mv.heal ? "#5ee07a" : "#7fd0ff"); }
  }
  for (const s of FT.shots) {
    const y = fy - s.y;
    if (s.k === "parcel" || s.k === "roll") { const q = Math.floor(s.t * 14) % 2; F(s.x - 9, y - 15, 18, 16, "#14151f"); F(s.x - 8, y - 14, 16, 14, "#c08a50"); if (q) F(s.x - 1, y - 14, 3, 14, "#e8c890"); else F(s.x - 8, y - 8, 16, 3, "#e8c890"); F(s.x + 2, y - 6, 5, 4, "#f4f5f2"); }
    if (s.k === "paper") { const q = Math.floor(s.t * 12) % 2; F(s.x - 7, y - 9, 14, q ? 10 : 7, "#14151f"); F(s.x - 6, y - 8, 12, q ? 8 : 5, "#f4f5f2"); F(s.x - 4, y - 6, 8, 1, "#9aa0ab"); F(s.x - 4, y - 4, 5, 1, "#d9122f"); }
    if (s.k === "mug") { F(s.x - 5, y - 9, 10, 10, "#14151f"); F(s.x - 4, y - 8, 8, 8, "#f1f1ec"); F(s.x - 4, y - 5, 8, 2, "#d9122f"); F(s.x - 8, y - 11, 3, 2, "#7a4f2e"); }
    if (s.k === "pallet") { const w = 62; for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r === 2 ? 1 : 0); i++) { const bx = s.x - 30 + i * 20 + (r === 2 ? 10 : 0), by = y - 24 - r * 16; F(bx, by, 20, 17, "#14151f"); F(bx + 1, by + 1, 18, 15, (i + r) % 2 ? "#c08a50" : "#ad7842"); F(bx + 9, by + 1, 2, 15, "#e8c890"); } F(s.x - w / 2, y - 8, w, 9, "#14151f"); F(s.x - w / 2 + 1, y - 7, w - 2, 3, "#a5835a"); F(s.x - w / 2 + 1, y - 2, w - 2, 2, "#a5835a"); }
    if (s.k === "bigstamp") { const u = s.done ? Math.min(150, (s.t - s.done) * 260) : 0, Y = y - u; F(s.x - 9, Y - 74, 18, 40, "#14151f"); F(s.x - 7, Y - 72, 14, 38, "#a5713e"); F(s.x - 7, Y - 72, 4, 38, "#c08a50"); F(s.x - 13, Y - 84, 26, 14, "#14151f"); F(s.x - 11, Y - 82, 22, 10, "#b9834c"); F(s.x - 32, Y - 36, 64, 34, "#14151f"); F(s.x - 30, Y - 34, 60, 20, "#565b6e"); F(s.x - 30, Y - 14, 60, 11, "#d9122f"); }
  }
  for (const p of FT.parts) {
    const y = fy - p.y;
    if (p.k === "hit") { const q = p.t / p.life, r = (p.r ? 20 : 13) * (0.5 + q * 0.7); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4 + (p.r ? 0.2 : 0), l = i % 2 ? r * 0.6 : r; for (let k = r * q; k < l; k += 2) F(p.x + Math.cos(w) * k - 1, y + Math.sin(w) * k - 1, 3, 3, k < l * 0.6 ? "#fff" : p.r ? "#ff7a1c" : "#ffd23a"); } continue; }
    const c = { paper: ["#f4f5f2", 4, 3], star: ["#ffd23a", 3, 3], chip: ["#e8c890", 2, 2], dust: ["#a6aabb", 3, 2], coffee: ["#6b4326", 3, 3], box: ["#c08a50", 4, 3] }[p.k]; const q = Math.sin(p.t * 16 + p.r) > 0; F(p.x, y, q ? c[1] : c[2], q ? c[2] : c[1], c[0]);
  }
  if (vs) { const q = clamp((FT.t - FT.vsAt) * 3, 0, 1); g.fillStyle = `rgba(217,18,47,${0.35 * (1 - q)})`; g.fillRect(0, 0, VW, VH); }
}
