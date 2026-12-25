/* DPD Warehouse Tycoon — game/02-scene.js (2/10): сцена: коробки, паллета, клетки, бригада, коллеги, машины, срочная посылка.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ======================================================================
 * Scene helpers & effects
 * ==================================================================== */
const scene = $("scene");
const actor = $("bossActor");
const sceneRect = () => scene.getBoundingClientRect();
function scenePoint(el, fy = 0.5) {
  const s = sceneRect(), r = el.getBoundingClientRect();
  return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height * fy };
}
function sceneFx(cls, text, x, y, ttl = 1800) {
  const el = document.createElement("span");
  el.className = cls;
  if (text) el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $("sceneFx").appendChild(el);
  setTimeout(() => el.remove(), ttl);
  return el;
}
const sceneNum = (text, x, y, kind = "") => sceneFx(`fx-num ${kind}`, text, x + rand(-10, 10), y, 1000);
function highlight(el, label) {
  const s = sceneRect();
  if (el && !el.hidden) {
    const r = el.getBoundingClientRect();
    if (r.width) {
      const ring = sceneFx("fx-ring", "", r.left - s.left - 6, r.top - s.top - 6, 1000);
      ring.style.width = `${r.width + 12}px`;
      ring.style.height = `${r.height + 12}px`;
      if (label) sceneFx("fx-label", label, clamp(r.left - s.left + r.width / 2, 70, s.width - 70), Math.max(26, r.top - s.top - 24), 1900);
      return;
    }
  }
  if (label) sceneFx("fx-label", label, s.width * 0.2, s.height * 0.42, 1900);
}

/* ---- Boxes & pallet ---- */
/* ---- 1.75: посылки — одна система. Мост: верхняя лента от приёмника в стене через пост сканирования (там у посылки
   появляется адрес: клетка 0–2 или «P» — паллета линии: крупные, тяжёлые, проблемные, прочие регионы) и тоннель SORT;
   спираль вниз; нижнее кольцо: дальняя ветка (у сортировщиков) → левый поворот → ближняя ветка (на ней отвод на паллету)
   → правый поворот → снова дальняя. Не сняли — едет на следующий круг; пропустили дважды (или кольцо забито) — падает
   на пол за лентой, его поднимут; пол полон — уезжает на паллету. Координаты — пиксели рисунка 1086×684 (make_line.py). ---- */
const PL = { W: 1086, H: 684, UP_Y: 142, UP_X0: 6, UP_X1: 840, SCAN_X: 285, SP_X: 900, SP_R: 32, SP_TOP: 152, SP_BOT: 446, SP_TURNS: 3,
  FAR_Y: 446, NEAR_Y: 566, L: 110, R: 860, RAD: 60, DIV_X: 800, GAP: 30, FLOOR_Y: 432, FLOOR_MAX: 8, list: [], raf: 0, last: 0, k: 1, kT: 0 };
PL.MID = (PL.FAR_Y + PL.NEAR_Y) / 2; PL.RUN = PL.R - PL.L; PL.ARC = Math.PI * PL.RAD; PL.LEN = 2 * PL.RUN + 2 * PL.ARC;
PL.DIV_S = PL.RUN + PL.ARC + (PL.DIV_X - PL.L);
PL.SPL = 30 + Math.hypot(2 * Math.PI * PL.SP_R * PL.SP_TURNS, PL.SP_BOT - PL.SP_TOP);
const PC_SIZE = { standard: [24, 22], heavy: [30, 22], fragile: [20, 22], express: [26, 18], lost: [22, 20] };
const PL_CAGE_X = [200, 470, 740];                         // центры клеток (и окон сортировщиков) на дальней ветке
const boxSpeed = () => 0.11 * (1 + Math.min(lvlOf("belt"), 20) * 0.03);
const plV = () => (autoPaused() ? 0 : 95 * boxSpeed() / 0.11);   // пикс. рисунка в секунду
function plLoopPos(s) {
  s = ((s % PL.LEN) + PL.LEN) % PL.LEN;
  if (s < PL.RUN) return [PL.R - s, PL.FAR_Y];
  s -= PL.RUN;
  if (s < PL.ARC) { const a = -Math.PI / 2 - Math.PI * s / PL.ARC; return [PL.L + PL.RAD * Math.cos(a), PL.MID + PL.RAD * Math.sin(a)]; }
  s -= PL.ARC;
  if (s < PL.RUN) return [PL.L + s, PL.NEAR_Y];
  s -= PL.RUN;
  const a = Math.PI / 2 - Math.PI * s / PL.ARC; return [PL.R + PL.RAD * Math.cos(a), PL.MID + PL.RAD * Math.sin(a)];
}
function plSpiralPos(s) {        // первые 30 пикс. — переход с ленты моста на жёлоб, дальше винт (видна передняя половина витка)
  if (s < 30) { const t = s / 30; return [PL.UP_X1 + (PL.SP_X - PL.SP_R - PL.UP_X1) * t, PL.UP_Y + (PL.SP_TOP - PL.UP_Y) * t, true]; }
  const u = (s - 30) / (PL.SPL - 30), th = 2 * Math.PI * PL.SP_TURNS * u;
  return [PL.SP_X + PL.SP_R * Math.sin(th - Math.PI / 2), PL.SP_TOP + (PL.SP_BOT - PL.SP_TOP) * u, (u * PL.SP_TURNS) % 1 < 0.5];
}
const PL_DIV = [[PL.DIV_X, PL.NEAR_Y + 2], [860, 592], [916, 620], [944, 630]];
function plDivPos(s) {
  for (let i = 1; i < PL_DIV.length; i++) {
    const [x0, y0] = PL_DIV[i - 1], [x1, y1] = PL_DIV[i], n = Math.hypot(x1 - x0, y1 - y0);
    if (s <= n) return [x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n];
    s -= n;
  }
  return null;                                              // доехала до паллеты
}
function plDest(p) {                                       // адрес по скану
  const big = p.type === "heavy" || p.type === "lost" || p.el.classList.contains("huge");
  const own = [0, 1, 2].filter(i => eqHas("cage" + (i + 1))), pal = eqHas("pallet");   // 1.81: только купленные грады и паллета
  p.dest = pal && (big || Math.random() < 0.2 || !own.length) ? "P" : own.length ? pick(own) : 0;
  p.el.style.setProperty("--tag", p.dest === "P" ? "#e8e8e2" : CAGES[p.dest].color);
  p.el.classList.add("tagged");
}
function spawnBox(type, atGate = false) {
  if (reduceMotion || document.hidden || autoPaused()) return;
  if (!eqHas("cage1")) return;                             // 1.81: град ещё нет — посылки кладёшь на пол
  if (!eqHas("belt")) {                                     // лента выключена: несёшь посылку в граду руками
    if (!atGate || !crew.player) return;
    const own = CAGES.filter((c, i) => c.el && eqHas("cage" + (i + 1))), c = pick(own);
    flyParcel(type, handsRect(crew.player), c.el.getBoundingClientRect(), 420, () => putInCage(c, type));
    return;
  }
  if (PL.list.length >= MAX_BOXES) return;                 // система забита — новая посылка ждёт в выгрузке (только картинка)
  const el = document.createElement("i");
  el.className = `pl-p t-${type}`;
  if (type === "standard" && Math.random() < 0.08) el.classList.add("huge");
  const p = { el, type, seg: "up", s: atGate ? PL.SCAN_X : PL.UP_X0, dest: null, misses: 0, claim: null };
  if (atGate) plDest(p);
  $("plParcels").appendChild(el);
  PL.list.push(p);
  boxes.push(p);
  if (!PL.raf) { PL.last = performance.now(); PL.raf = requestAnimationFrame(plLoop); }
}
function plRemove(p) {
  PL.list.splice(PL.list.indexOf(p), 1);
  const i = boxes.indexOf(p); if (i >= 0) boxes.splice(i, 1);
}
// где посылка на экране (пиксели рисунка) — для людей и перелётов
function plXY(p) { return p.seg === "up" ? [p.s, PL.UP_Y] : p.seg === "sp" ? plSpiralPos(p.s) : p.seg === "loop" ? plLoopPos(p.s) : p.seg === "div" ? plDivPos(p.s) : [p.x, PL.FLOOR_Y]; }
function plDraw(p) {
  const pos = plXY(p);
  if (!pos) return;
  const [w, h] = PC_SIZE[p.type] || PC_SIZE.standard, k = PL.k;
  p.x = pos[0];
  p.el.style.translate = `${((pos[0] - w / 2) * k).toFixed(1)}px ${((pos[1] - h) * k).toFixed(1)}px`;
  if (p.seg === "sp") p.el.style.opacity = pos[2] ? "1" : "0";        // за колонной спирали не видно
}
function plLoop(now) {
  const dt = Math.min(0.1, (now - PL.last) / 1000); PL.last = now;
  if (!(PL.kT > now)) { PL.kT = now + 500; PL.k = (scene.clientWidth || PL.W) / PL.W; }
  const v = plV() * dt, gap = PL.GAP;
  const on = seg => PL.list.filter(p => p.seg === seg);
  const loop = on("loop");
  const loopFree = s0 => !loop.some(q => { const d = Math.abs(((q.s - s0) % PL.LEN + PL.LEN * 1.5) % PL.LEN - PL.LEN / 2); return d < gap; });
  // спираль: передняя съезжает на кольцо, только когда там есть место; остальные — с интервалом
  const sp = on("sp").sort((a, b) => b.s - a.s);
  let ahead = null;                                          // интервал держим до посылки впереди на том же участке
  sp.forEach(p => {
    const lim = ahead ? ahead.s - gap : PL.SPL;
    p.s = Math.max(p.s, Math.min(p.s + v * 1.3, lim));      // назад не откатываются
    if (!ahead && p.s >= PL.SPL && loopFree(0)) { p.seg = "loop"; p.s = 0; p.el.style.opacity = "1"; return; }
    ahead = p;
  });
  const spLast = on("sp").reduce((m, p) => Math.min(m, p.s), Infinity);
  // верхняя лента: копится, если спираль занята у входа
  const up = on("up").sort((a, b) => b.s - a.s);
  ahead = null;
  up.forEach(p => {
    const lim = ahead ? ahead.s - gap : (spLast < gap ? PL.UP_X1 - (gap - spLast) : Infinity);
    const s0 = p.s; p.s = Math.max(p.s, Math.min(p.s + v, lim));
    if (!p.dest && s0 < PL.SCAN_X && p.s >= PL.SCAN_X) { plDest(p); flashScanner(); }   // автоматический скан на посту
    if (!ahead && p.s >= PL.UP_X1) { p.seg = "sp"; p.s -= PL.UP_X1; return; }
    ahead = p;
  });
  // кольцо: едут все с одной скоростью; круги, промахи, падения и отвод на паллету
  const crowded = loop.length > 26, floorN = PL.list.filter(p => p.seg === "floor").length;
  loop.forEach(p => {
    const s0 = p.s; p.s += v;
    if (p.claim) return;
    const [x] = plLoopPos(p.s), [x0] = plLoopPos(s0);
    if (typeof p.dest === "number" && s0 < PL.RUN) {
      const cx = PL_CAGE_X[p.dest];
      if (x0 >= cx + 60 && x < cx + 60 && (p.misses >= 2 || (crowded && p.misses >= 1))) {   // на подходе к своему окну
        if (floorN < PL.FLOOR_MAX) return plFall(p);
        p.toPallet = true;
      }
      if (x0 >= cx - 90 && x < cx - 90) p.misses++;                                         // проехала окно — не сняли
    }
    if (s0 < PL.DIV_S && p.s >= PL.DIV_S && (p.dest === "P" || p.toPallet)) { p.seg = "div"; p.s = 0; }
    if (p.s >= PL.LEN) p.s -= PL.LEN;
  });
  on("div").forEach(p => {
    p.s += v * 1.4;
    if (!plDivPos(p.s)) { p.el.remove(); plRemove(p); addPalletBox(p.type); }       // съехала на паллету — стала частью стопки
  });
  PL.list.forEach(p => { if (p.seg !== "floor" && p.seg !== "fall" && p.seg !== "held") plDraw(p); });
  PL.raf = PL.list.length ? requestAnimationFrame(plLoop) : 0;
}
// падение с дальней ветки на пол за лентой (сторона сортировщиков): остаётся лежать, пока не поднимут
function plFall(p) {
  const [x0, y0] = plLoopPos(p.s), x1 = clamp(x0 + rand(-10, 10), 60, 1000);
  p.seg = "fall"; p.x = x1;
  const el = p.el, k = PL.k, [w, h] = PC_SIZE[p.type] || PC_SIZE.standard;
  el.remove(); el.style.translate = ""; el.classList.add("floor");
  el.style.left = `${(x1 / PL.W * 100).toFixed(2)}%`; el.style.bottom = `${((PL.H - PL.FLOOR_Y) / PL.H * 100).toFixed(2)}%`;
  el.style.zIndex = "50";
  $("crew").appendChild(el);
  const done = () => { p.seg = "floor"; el.style.rotate = `${rand(-12, 12).toFixed(0)}deg`; };
  if (reduceMotion) return done();
  el.animate([{ transform: `translate(${((x0 - x1) * k).toFixed(1)}px, ${((y0 - PL.FLOOR_Y) * k).toFixed(1)}px)` },
    { transform: `translate(${((x0 - x1) * k * 0.4).toFixed(1)}px, ${(-10 * k).toFixed(1)}px) rotate(-25deg)`, offset: 0.45 },
    { transform: "none" }], { duration: 420, easing: "ease-in" }).onfinish = done;
  void w; void h;
}
// человек снимает посылку (с кольца или с пола): она перелетает в руки
function plTake(p, toEl) {
  p.seg = "held";
  const from = p.el.getBoundingClientRect(), type = p.type;
  p.el.remove(); plRemove(p);
  flyParcel(type, from, handsRect(toEl), 300);
}
function fitCurve() {}                                      // 1.75: изгиба ленты больше нет
function setBeltPaused(paused) {
  scene.classList.toggle("stopped", paused);
  // 2.2.1: посылки на ленте едут без анимаций браузера (plV сам смотрит autoPaused) — раньше здесь был вызов b.anim, и загрузка сохранения падала на полпути
}
function randomBoxType() {
  const r = Math.random();
  return r < 0.55 ? "standard" : r < 0.7 ? "fragile" : r < 0.85 ? "heavy" : r < 0.95 ? "express" : "lost";
}
function flashScanner() {
  restartClass($("scanBeam"), "flash");
  restartClass($("gate"), "flash");
}

let palletCount = 0, palletShipping = false;
// 1.76: паллета линии рисуется тем же спрайтом, что паллета на вилах (fkCargoURL): 0–9 посылок, точка в точку с местом l1
function palletDraw() { const el = $("pallet"); if (el) el.style.backgroundImage = `url('${fkCargoURL(Math.min(palletCount, FK_FULL), -1)}')`; }   // 1.81: пустая паллета тоже рисуется (в фоне её больше нет)
function addPalletBox(type) {
  if (palletShipping) return;
  const b = document.createElement("i");
  b.className = `pbox-${type}`;
  $("palletStack").appendChild(b);
  ++palletCount; palletDraw(); packerWork();
  if (palletCount < PALLET_SIZE) return;
  palletShipping = true;
  setTimeout(() => {
    if (!fkHandover()) $("pallet").classList.add("shipping");   // 1.73: есть вузек — паллету заберёт он
    setTimeout(() => {
      $("palletStack").innerHTML = "";
      palletCount = 0; palletDraw();
      $("pallet").classList.remove("shipping");
      palletCount = 0;
      palletShipping = false;
      state.palletsShipped++;
      taskEvent("pallet");
      renderSceneInfo();
      checkAchievements();
    }, 700);
  }, 350);
}
function shipPalletNow() {
  if (palletShipping || !palletCount) return;
  palletShipping = true;
  if (!fkHandover(palletCount)) $("pallet").classList.add("shipping");   // 1.73: есть вузек — паллету заберёт он
  setTimeout(() => {
    $("palletStack").innerHTML = "";
    palletCount = 0; palletDraw();
    $("pallet").classList.remove("shipping");
    palletCount = 0;
    palletShipping = false;
  }, 700);
}
function clearPallet() {
  $("palletStack").innerHTML = "";
  $("pallet").classList.remove("shipping");
  palletCount = 0; palletDraw();
  palletShipping = false;
}

/* ---- Roll cages: the crew sorts parcels by destination ---- */
const CAGES = [
  { city: "BIELSKO", color: "#e52b3c", x: 18.42, xm: 18.42 },     // 1.75: клетки у стены под мостом (центры, % ширины)
  { city: "CIESZYN", color: "#4f8fd6", x: 43.28, xm: 43.28 },
  { city: "PSZCZYNA", color: "#3fa36b", x: 68.14, xm: 68.14 }
];
const CAGE_SIZE = 9;
// На телефоне клетки стоят левее, чтобы не закрывать холодильник с энергетиками.
const narrow = window.matchMedia ? matchMedia("(max-width: 600px)") : { matches: false };
const cageX = c => (narrow.matches ? c.xm : c.x);
function initCages() {
  const box = $("cages");
  box.innerHTML = "";
  CAGES.forEach(c => {
    const el = document.createElement("div");
    el.className = "cage";
    el.style.setProperty("--x", `${c.x}%`);
    el.style.setProperty("--xm", `${c.xm}%`);
    el.style.setProperty("--c", c.color);
    el.innerHTML = `<b>${c.city}</b>`;
    box.appendChild(el);
    c.el = el; c.count = 0; c.busy = false;
  });
  initParked();
}
function putInCage(cage, type) {
  state.sorted++;
  taskEvent("sorted");
  if (cage.busy) return;
  const b = document.createElement("i");
  if (type === "heavy" || type === "lost") b.className = type;
  cage.el.appendChild(b);
  dropSound();
  const r = Math.random();
  if (!b.className) b.className = r < 0.22 ? "fp" : r < 0.36 ? "sm" : r < 0.42 ? "bg" : "";   // фолиопаки, маленькие, большие
  cage.count++;
  cageFill(cage);
  if (cage.count < CAGE_SIZE) return;
  rollCage(cage);
}
// 1.51: клетка в зале — картинка с макета; коробки внутри показываем снизу вверх по мере заполнения
function cageFill(cage) { if (cage.el) cage.el.style.setProperty("--fill", clamp(cage.count / CAGE_SIZE, 0, 1).toFixed(3)); }
// Полную (или почти полную) клетку увозят к воротам; через секунду ставят пустую.
function rollCage(cage, viaTruck) {
  if (cage.busy || !cage.count) return;
  cage.busy = true;
  asfx("rattle");
  setTimeout(() => {
    const s = sceneRect(), r = cage.el.getBoundingClientRect();
    sceneFx("fx-label", `→ ${cage.city}`, r.left - s.left + r.width / 2, Math.max(26, r.top - s.top - 30), 1600);
    cage.el.classList.add("rolling");
    setTimeout(() => {
      cage.el.querySelectorAll("i").forEach(i => i.remove());
      if (!viaTruck) addParked(CAGES.indexOf(cage), cage.count);   // клетку откатили в отгрузку
      cage.count = 0;
      cageFill(cage);
      cage.el.classList.remove("rolling");
      restartClass(cage.el, "returning");
      cage.busy = false;
    }, 1500);
  }, 400);
}

/* ---- Crew: player, foreman, hired workers that actually work ---- */
const crew = { player: null, foreman: null, bots: [], extras: [], crowd: [] };
// Внешность нанятых: причёска, цвет волос, наушники (у половины).
// 1.66: на складе все в своих кофтах и оранжевых жилетах (жилет надевает hallMan), красный верх — только у курьеров
const CREW_LOOKS = [
  { hair: "#1d1f22", style: "short", top: "#17191b", lower: "#17191b", pants: "#1e2023", vest: null, beard: true, w: 39, build: "heavy", h: 0.97 },
  { hair: "#8a4a2a", style: "curly", top: "#7a2f38", lower: "#17191b", pants: "#1d1f22", vest: null, w: 37, build: "thin", h: 1.08 },
  { hair: "#e6d5a0", style: "short", top: "#17191b", lower: "#17191b", pants: "#2c2e31", vest: null, w: 36, h: 0.9 },
  { hair: "#2c2f33", style: "buzz", top: "#56606a", lower: "#17191b", pants: "#232528", vest: null, build: "stocky", beard: true, w: 41, h: 1.04 },
  { hair: "#2b211b", style: "buzz", top: "#17191b", lower: "#17191b", pants: "#30343a", vest: null, w: 38, h: 1.1 },
  { hair: "#4a3426", style: "bun", top: "#9ea2a4", lower: "#17191b", pants: "#1f2124", vest: null, w: 35, build: "thin", h: 0.92 }
];
const SKINS = ["#d6a37c", "#c08a64", "#e3b48f", "#a8714e", "#d9a47e", "#e8bd98"];
// Друзья с работы: едут с тобой на автобусе после смены (уже в своей одежде).
const FRIEND_LOOKS = [
  { fr: "yur", hair: "#8a6a48", style: "neck", skin: "#ecc4a4", eye: "#4a3a26", beard: true, top: "#6a6b43", pants: "#3f5680" },                        // Юрчик
  { fr: "bog", hair: "#5a3f2c", style: "mid", skin: "#f0c6aa", eye: "#5a4433", top: "#1f2233", pants: "#2c2f33", coat: "zip" },                       // Богдан
  { fr: "and", hair: "#2a211c", style: "buzz", skin: "#d8a27e", eye: "#2b1c14", beard: true, broad: true, top: "#26262b", pants: "#1d1e22", coat: "zip" },   // Андропов
  { fr: "vol", hair: "#b99a68", style: "buzz", skin: "#edbfa2", eye: "#5a5136", broad: true, phones: "#1d1e22", top: "#a9abae", pants: "#1d1e22" }      // Володя
];
const CASUAL_TOPS = ["#3a3f45", "#7a2f2f", "#2f4a3a", "#43383a", "#1f3a5c", "#5a5148", "#2b2e32"];
// Та же внешность, но без жилетки, перчаток и сканера: смена кончилась.
const casualLook = (look, i) => ({ ...look, vest: null, tool: "", stripe: false, lower: "", glove: look.skin || "#d6a37c",
  top: look.vest ? CASUAL_TOPS[i % CASUAL_TOPS.length] : look.top, coat: look.coat || (i % 3 === 0 ? "puffer" : i % 3 === 1 ? "zip" : "") });
const PLAYER_LOOK = { hair: "#94784f", style: "curly", phones: "#1d1e22", top: "#1d1e24", pants: "#23272c", vest: "#e9c548", tool: "scanner" };
const FOREMAN_LOOK = { hair: "#8d9397", style: "buzz", top: "#21407e", lower: "#15171a", pants: "#1d1f22", vest: null, broad: true, tool: "clipboard" };   // бригадир: куртка как у курьеров, но чёрно-синяя
function makeMember(cls, svg, parent) {
  const m = document.createElement("div");
  m.className = `crew-member ${cls}`;
  m.innerHTML = `<div class="cm-inner">${svg}</div>`;
  m.firstChild.style.animationDelay = `${-rand(0, 2.4).toFixed(2)}s`;
  m.style.setProperty("--ad", `${-rand(0, 3.4).toFixed(2)}s`);   // 1.71: люди дышат не в такт
  (parent || $("crew")).appendChild(m);
  return m;
}
function initCrew() {
  [...crew.bots, ...crew.extras, ...crew.crowd].forEach(b => { b.dead = true; clearTimeout(b.timer); });
  $("crew").innerHTML = "";
  crew.bots = [];
  crew.extras = [];
  crew.crowd = [];
  crew.foreman = null;
  PL.list.forEach(p => { if (p.seg === "floor") $("crew").appendChild(p.el); });   // 1.75: упавшие посылки остаются на полу
  crew.player = makeMember("player face-left", hallMan({ ...PLAYER_LOOK, pose: "p1" }));
  const tag = document.createElement("b");
  tag.className = "you-tag";
  tag.textContent = nm();
  crew.player.appendChild(tag);
  crew.player.dataset.tool = "scanner";
  placePlayer();
  initPackers();
}
// 1.89: двое фасовщиков у паллеты: принимают посылки со спуска и ставят на паллету (только картинка — счётчики не трогают)
const PACKERS = [{ x: 75.5, b: 4.6, look: 3 }, { x: 80.5, b: 9.5, look: 0, back: true }];   // 1.98: второй — напротив первого, за спуском (ноги закрыты спуском, .behind-chute)   // 1.95: у нижнего конца спуска, вдоль ленты — принимают посылки и ставят на паллету
let packerTurn = 0;
function initPackers() {
  $("packers")?.replaceChildren();                    // 1.96: при пересборке бригады (сброс) — без двойников
  crew.packers = PACKERS.map((p, i) => {
    const look = { ...CREW_LOOKS[p.look], vest: "#e9c548", skin: SKINS[(i + 2) % SKINS.length], pose: HM_POSES[i % HM_POSES.length] };
    // 1.96: свой слой над передним планом лент (.pl-conv), иначе спуск рисуется поверх голов
    let box = $("packers");
    if (!box) { box = document.createElement("div"); box.id = "packers"; box.className = "crew packers-layer"; box.setAttribute("aria-hidden", "true"); scene.querySelector(".pl-conv").after(box); }
    // за спуском: в общем слое его голову закрыло бы кольцо — поэтому слой верхний, а ноги «прячет» спуск (обрезка снизу в CSS)
    const el = makeMember("packer" + (p.back ? " face-left behind-chute" : ""), hallMan(look), box);
    el.style.cssText += `;left:${p.x}%;bottom:${p.b}%;width:${look.w + 6}px;margin-left:${-(look.w + 6) / 2}px;z-index:${30 + i}`;
    return el;
  });
}
// 1.99: фасовщик за спуском нарисован поверх лент (иначе голову закрывает кольцо), поэтому серую полосу спуска «вырезаем»
// из него по диагонали: видно и тело над лентой, и стопы под ней. Линия спуска — в долях сцены (верхний край у x 0.781,
// наклон 0.765, толщина 0.0205 высоты), пересчёт при смене размера.
const CHUTE = { x0: 0.781, y0: 0.8432, k: 0.765, t: 0.0205 };
function packerClip() {
  const el = scene.querySelector(".crew-member.behind-chute");
  if (!el) return;
  const sr = scene.getBoundingClientRect(), er = el.getBoundingClientRect();
  if (!sr.width || !er.width) return;
  const key = `${sr.width}|${sr.height}|${er.left - sr.left}|${er.top - sr.top}|${er.width}|${er.height}`;
  if (el.dataset.ck === key) return;
  el.dataset.ck = key;
  const yAt = px => (sr.top + (CHUTE.y0 + CHUTE.k * ((px - sr.left) / sr.width - CHUTE.x0)) * sr.height - er.top) / er.height * 100;
  const L = er.left - er.width * 0.4, R = er.right + er.width * 0.4, t = CHUTE.t * sr.height / er.height * 100;
  const tl = yAt(L), tr = yAt(R), f = n => n.toFixed(2) + "%";
  // контур с «щелью» по левому краю: верх → правый край до ленты → по ленте влево → ниже ленты → вправо → низ
  el.style.clipPath = `polygon(-40% -30%, 140% -30%, 140% ${f(tr)}, -40% ${f(tl)}, -40% ${f(tl + t)}, 140% ${f(tr + t)}, 140% 130%, -40% 130%)`;
}
setInterval(packerClip, 700);
window.addEventListener("resize", () => setTimeout(packerClip, 50));
function packerWork() {
  const list = crew.packers || [];
  if (!list.length || reduceMotion) return;
  const el = list[packerTurn++ % list.length];
  if (el.isConnected) { restartClass(el, "bend"); setTimeout(() => el.classList.remove("bend"), 520); }
}
function syncCrew(fromDoor) {
  const want = Math.min(D.workers, MAX_BOTS);
  while (crew.bots.length < want) addBot(fromDoor);
  while (crew.bots.length > want) { const b = crew.bots.pop(); b.dead = true; clearTimeout(b.timer); b.el.remove(); }
  const hasForeman = lvlOf("brigadier") > 0;
  if (hasForeman && !crew.foreman) crew.foreman = makeMember("foreman", hallMan({ ...FOREMAN_LOOK, pose: "p5" }));
  if (!hasForeman && crew.foreman) { crew.foreman.remove(); crew.foreman = null; }
  syncExtras();
}

// 1.69: где можно остановиться — между SCAN и SORT и правее SORT (в % ширины сцены), и не в соседе.
function hallX(me) {
  const others = [...crew.bots, ...crew.extras].filter(o => o !== me && o.x !== undefined);
  let best = 45, bestGap = -1;
  for (let i = 0; i < 12; i++) {
    const x = rand(8, 77);                                   // 1.75: весь пол сортировщиков
    const gap = Math.min(99, ...others.map(o => Math.abs(o.x - x)));
    if (gap > bestGap) { best = x; bestGap = gap; }
    if (gap >= 7) break;
  }
  return best;
}

/* ---- Colleagues from other brigades: the hall is never empty, even before you hire anyone ---- */
const EXTRA_COUNT = 3;
const CROWD_TARGET = 11;         // столько людей слушает планёрку
const X_HAIR = [["#1d1f22", "short"], ["#3a2a20", "buzz"], ["#6b4a2a", "curly"], ["#c9b27a", "short"], ["#2b211b", "bun"], ["#1d1f22", "beanie"], ["#4a3426", "long"], ["#2c2f33", "hood"], ["#8a8f91", "short"]];
const X_TOPS = ["#17191b", "#3b3d42", "#7a2f38", "#56606a", "#9ea2a4", "#2b2e32", "#2f4a3a"];   // 1.66: свои кофты под оранжевым жилетом
const X_PANTS = ["#1e2023", "#2c2e31", "#30343a", "#243042"];
const X_VESTS = [null, null, null, null, "#f26a1f"];   // жёлтая жилетка с красными наушниками — только у тебя
const BUILDS = ["thin", "", "", "stocky", "heavy"];
function randomLook() {
  const [hair, style] = pick(X_HAIR);
  return { hair, style, top: pick(X_TOPS), pants: pick(X_PANTS), vest: pick(X_VESTS), stripe: Math.random() < 0.35, build: pick(BUILDS), h: +rand(0.9, 1.1).toFixed(2),
    phones: Math.random() < 0.15 ? pick(["#1d1f22", "#e8eaea", "#3f6fc4"]) : undefined, beard: style !== "bun" && style !== "long" && Math.random() < 0.3, skin: pick(SKINS), w: Math.round(rand(35, 40)) };
}
function makeColleague(cls, x, d, parent) {
  const look = randomLook();
  const el = makeMember(`bot extra ${cls}`, hallMan(look), parent);
  el.style.width = `${look.w}px`;
  el.style.marginLeft = `${-look.w / 2}px`;
  const m = { el, x, dead: false, timer: 0, look, extra: true };
  el.style.left = `${x}%`;
  setDepth(m, d);
  return m;
}
// Ходят по своим делам между лентой и клетками, иногда что-то поднимают.
function extraThink(e) {
  if (e.dead) return;
  const again = () => extraThink(e);
  if (document.hidden || boss.active || briefing || brk || outro) return botWait(e, 900, again);
  // 1.74: коллеги из других бригад — контроль качества: встают у ленты и сканируют проезжающие посылки (коробки не берут —
  // это не меняет счётчики игры), иногда проверяют, как заполнены клетки.
  if (Math.random() < 0.72) {                                     // 1.75: между местами сортировщиков у дальней ветки
    return botGo(e, pick([8.7, 30.85, 55.71]) + rand(-1, 1), () => qaWatch(e, performance.now() + rand(5000, 9000), again), 0.03);
  }
  const c = pick(CAGES);
  botGo(e, nogoFix(cageX(c) + rand(-3, 3), cageX(c)), () => botWait(e, rand(2000, 3500), again), rand(0.7, 0.95));
}
function qaWatch(e, until, then) {
  if (e.dead) return;
  if (performance.now() > until || boss.active || briefing || brk || outro) return then();
  const x = livePos(e).x * PL.W / 100, near = PL.list.find(p => p.seg === "loop" && p.s < PL.RUN && !p.qa && Math.abs(p.x - x) < 14);
  if (near) {
    near.qa = 1;
    restartClass(e.el, "scan");                                     // рука со сканером к посылке
    return botWait(e, 420, () => { e.el.classList.remove("scan"); qaWatch(e, until, then); });
  }
  botWait(e, 120, () => qaWatch(e, until, then));
}
function syncExtras() {
  while (crew.extras.length < EXTRA_COUNT) {
    const e = makeColleague("", hallX(), rand(0.1, 0.9));
    crew.extras.push(e);
    if (!reduceMotion) e.timer = setTimeout(() => extraThink(e), rand(200, 2000));
  }
}
// Остановить человека на складе (наехали или посигналили), потом он продолжит своё.
function hallPause(m, ms, dodge) {
  if (!m || m.dead || !m.el.isConnected) return;
  clearTimeout(m.timer);
  const sr = scene.getBoundingClientRect(), r = m.el.getBoundingClientRect();
  const [front, back] = depthRange();
  let x = ((r.left + r.width / 2) - sr.left) / sr.width * 100;
  let d = clamp(((sr.bottom - r.bottom) / sr.height * 100 - front) / (back - front), 0, D_FAR);
  if (!r.width) { const lp = livePos(m); x = lp.x; d = lp.d; }
  stopMove(m);
  m.el.style.transition = "none";
  m.el.style.left = `${x.toFixed(2)}%`;
  m.x = x;
  setDepth(m, d);
  m.el.classList.remove("walking");
  const resume = () => (m.resume ? m.resume() : m.extra ? extraThink(m) : botThink(m));
  if (dodge) botGo(m, clamp(x + dodge, 4, 92), () => botWait(m, ms, resume), d);
  else botWait(m, ms, resume);
}
function hallSay(el, text) {
  if (!el || !el.isConnected) return;
  el.querySelectorAll(".chat").forEach(c => c.remove());
  const c = document.createElement("span");
  c.className = "chat";
  c.textContent = text;
  el.appendChild(c);
  setTimeout(() => c.remove(), 1600);
}
function addBot(fromDoor) {
  const i = crew.bots.length;
  const look = CREW_LOOKS[i % CREW_LOOKS.length];
  const el = makeMember("bot" + (fromDoor ? " enter" : ""), hallMan({ ...look, skin: SKINS[i % SKINS.length], pose: HM_POSES[i % HM_POSES.length] }));
  el.style.width = `${look.w}px`;
  el.style.marginLeft = `${-look.w / 2}px`;
  const bot = { el, x: fromDoor ? -6 : hallX(), dead: false, timer: 0, repairing: false, look: { ...look, skin: SKINS[i % SKINS.length] }, home: i % CAGES.length, slot: Math.floor(i / CAGES.length) % 2 };   // 1.74: своя клетка — по двое на клетку
  el.style.left = `${bot.x}%`;
  setDepth(bot, rand(0.2, 0.8));
  crew.bots.push(bot);
  if (reduceMotion) { el.style.left = `${24 + i * 9}%`; return bot; }
  bot.timer = setTimeout(() => botThink(bot), fromDoor ? 60 : rand(100, 1500));
  return bot;
}
const walkSpeed = () => 46 * (1 + Math.min(lvlOf("energy"), 10) * 0.07);   // px/сек — энергетик ускоряет бригаду
// Глубина: 0 — у самой ленты (ближе к нам, крупнее), 1 — у клеток и ворот (дальше, мельче).
const depthRange = () => [32.5, 50];   // 1.75: пол сортировщиков между дальней веткой кольца (спереди) и клетками (сзади);   // 1.50: где стоят люди на макете   // 1.48: люди ходят по полу между лентой и клетками, как на макете   // 1.43: большой пол — люди стоят между лентой и клетками
// 1.52: ширина сцены в CSS-переменной --sw — куски макета в зонах (лента, ножки, палеты) масштабируются от неё
if (window.ResizeObserver) new ResizeObserver(() => scene.style.setProperty("--sw", `${scene.clientWidth}px`)).observe(scene);
scene.style.setProperty("--sw", `${scene.clientWidth}px`);
const depthScale = d => 1 - d * 0.06;
// 1.70: SCAN и SORT — не проходные. Люди на линии не стоят и не ходят «сквозь» них (зоны в % ширины сцены, с запасом на ширину человека),
// а обходят сзади по дальнему ряду D_FAR: ноги выше крыши SORT. Ряд идёт чуть дальше обычного диапазона depthRange().
const NOGO = [[79.3, 86.6]];   // 1.75: спираль с моста
const D_FAR = 1.12;
function nogoFix(x, pref = x) {
  for (const [a, b] of NOGO) if (x > a && x < b) return Math.abs(pref - a) < Math.abs(pref - b) ? a : b;
  return x;
}
function walkPlan(fx, fd, tx, td) {
  const lo = Math.min(fx, tx), hi = Math.max(fx, tx), dir = tx >= fx ? 1 : -1;
  const hit = NOGO.filter(([a, b]) => lo < b && hi > a);
  if (!hit.length) return [[tx, td]];
  const first = dir > 0 ? hit[0] : hit[hit.length - 1], last = dir > 0 ? hit[hit.length - 1] : hit[0];
  const entry = dir > 0 ? first[0] : first[1], exit = dir > 0 ? last[1] : last[0];
  const pts = [];
  if (dir > 0 ? fx < entry : fx > entry) pts.push([entry, D_FAR]);
  pts.push([exit, D_FAR], [tx, td]);
  return pts;
}
// Точка, где человек остановится: не вплотную к другому (по x и по ряду). Иначе сдвигаем на свободный ряд или в сторону.
function spotFix(bot, tx, td) {
  const rest = o => o.mv ? { x: o.mv.x1, d: o.mv.d1 } : { x: o.x === undefined ? 50 : o.x, d: o.d === undefined ? 0.5 : o.d };
  const others = [...crew.bots, ...crew.extras].filter(o => o !== bot && !o.dead && o.el.isConnected).map(rest).concat([crew.player, crew.foreman].filter(Boolean).map(stillPos));
  const bad = (x, d) => others.some(o => Math.abs(o.x - x) < 6.5 && Math.abs(o.d - d) < 0.4);
  if (!bad(tx, td)) return [tx, td];
  const opts = td < 0.6 ? [[tx, td + 0.45], [tx, td - 0.45], [tx - 7, td], [tx + 7, td]] : [[tx - 7, td], [tx + 7, td], [tx, td - 0.45]];
  for (const [x, d] of opts) if (d >= 0 && d <= 1 && x > 2 && x < 98 && nogoFix(x) === x && !bad(x, d)) return [x, d];
  return [tx, td];
}
function stillPos(el) {
  const sr = scene.getBoundingClientRect(), r = el.getBoundingClientRect(), [front, back] = depthRange();
  return { x: ((r.left + r.width / 2) - sr.left) / sr.width * 100, d: clamp(((sr.bottom - r.bottom) / sr.height * 100 - front) / (back - front), 0, D_FAR) };
}
// Где будет каждый через s секунд; true — если по пути мы подойдём к кому-то ближе 6,5 % по x и 0,4 по глубине.
function walkBlocked(bot, from, pts) {
  const w = scene.clientWidth || 390, h = scene.clientHeight || 245, [front, back] = depthRange(), sp = walkSpeed();
  const segs = []; let px = from.x, pd = from.d, t = 0;
  for (const [x, d] of pts) {
    const dur = Math.max(0.15, Math.hypot(Math.abs(x - px) / 100 * w, Math.abs(d - pd) * (back - front) / 100 * h * 1.6) / sp);
    segs.push({ t0: t, t1: t + dur, x0: px, d0: pd, x1: x, d1: d }); t += dur; px = x; pd = d;
  }
  const others = [...crew.bots, ...crew.extras].filter(o => o !== bot && !o.dead && o.el.isConnected);
  const fixed = [crew.player, crew.foreman].filter(Boolean).map(stillPos);
  const now = performance.now();
  for (let s = 0; s <= t; s += 0.15) {
    const g = segs.find(q => s <= q.t1) || segs[segs.length - 1];
    const u = g.t1 > g.t0 ? clamp((s - g.t0) / (g.t1 - g.t0), 0, 1) : 1;
    const mx = g.x0 + (g.x1 - g.x0) * u, md = g.d0 + (g.d1 - g.d0) * u;
    for (const o of others) {
      let ox = o.x === undefined ? 50 : o.x, od = o.d === undefined ? 0.5 : o.d;
      const m = o.mv;
      if (m) { const k = m.dur > 0 ? clamp((now + s * 1000 - m.t0) / m.dur, 0, 1) : 1; ox = m.x0 + (m.x1 - m.x0) * k; od = m.d0 + (m.d1 - m.d0) * k; }
      if (Math.abs(ox - mx) < 6.5 && Math.abs(od - md) < 0.4) return true;
    }
    for (const f of fixed) if (Math.abs(f.x - mx) < 6.5 && Math.abs(f.d - md) < 0.4) return true;
  }
  return false;
}   // 1.50: люди с макета уже нужного размера; дальние чуть меньше
function setDepth(m, d) {
  m.d = clamp(d, 0, D_FAR);
  const [front, back] = depthRange();
  m.el.style.bottom = `${front + (back - front) * m.d}%`;
  m.el.style.scale = depthScale(m.d).toFixed(3);
  m.el.style.zIndex = String(60 - Math.round(m.d * 40));
}
// 1.31: человек сразу ставится в точку назначения, а путь туда проигрывается сдвигом (translate + scale).
// Сдвиг считает видеокарта — браузеру не надо пересчитывать страницу каждый кадр (на телефонах это главное).
const MOVE_FLIP = !!(window.CSS && CSS.supports && CSS.supports("translate", "1px 1px") && Element.prototype.animate);
function stopMove(m) {
  if (m && m.anim) { try { m.anim.cancel(); } catch (e) { /* ignore */ } m.anim = null; }
  if (m) m.mv = null;
}
function botGo(bot, x, then, d, tries = 0) {
  if (bot.dead) return;
  const cr = bot.el.parentNode;
  if (!cr || cr.id !== "crew" || briefing || reduceMotion) return botGoRaw(bot, x, then, d);   // только люди на линии; планёрка — по своему кругу
  const from = livePos(bot);
  const td = d === undefined ? (bot.d === undefined ? 0.5 : bot.d) : clamp(d, 0, D_FAR);
  let tx = x < 0 || x > 100 ? x : nogoFix(x), td2 = td;
  if (tx >= 0 && tx <= 100) [tx, td2] = spotFix(bot, tx, td);
  let pts = walkPlan(from.x, from.d, tx, td2);
  if (walkBlocked(bot, from, pts)) {
    // по пути кто-то стоит или идёт навстречу: переходим на свободный ряд глубины, у цели возвращаемся на свой
    const dir = tx >= from.x ? 1 : -1;
    const alt = pts.length === 1 && Math.abs(tx - from.x) > 8 ? [0, 0.4, 0.8].map(L => [[from.x + dir * 5, L], [tx - dir * 5, L], [tx, td2]]).find(q => !walkBlocked(bot, from, q)) : null;
    if (alt) pts = alt;
    else if (tries < 14) { bot.timer = setTimeout(() => botGo(bot, x, then, d, tries + 1), 350); return; }   // иначе чуть подождать
  }
  const leg = i => botGoRaw(bot, pts[i][0], i < pts.length - 1 ? () => leg(i + 1) : then, pts[i][1]);
  leg(0);
}
function botGoRaw(bot, x, then, d) {
  if (bot.dead) return;
  const cr = bot.el.parentNode || $("crew");
  const w = cr.clientWidth || scene.clientWidth || 600, h = cr.clientHeight || scene.clientHeight || 320;
  const [front, back] = depthRange();
  // откуда и куда идёт — схема вузека считает место по времени, даже когда зона не на экране
  const from = livePos(bot);
  const nd = d === undefined ? (bot.d === undefined ? 0.5 : bot.d) : clamp(d, 0, D_FAR);
  const dy = Math.abs(nd - from.d) * (back - front) / 100 * h;
  const dur = Math.max(0.15, Math.hypot(Math.abs(x - from.x) / 100 * w, dy * 1.6) / walkSpeed());
  if (Math.abs(x - from.x) > 0.3 && bot.el.classList.contains("face-left") !== x < from.x) {
    bot.el.classList.toggle("face-left", x < from.x);
    if (!reduceMotion) restartClass(bot.el, "turn");             // 1.71: разворот, а не мгновенное зеркало
  }
  // 1.71: идёт вглубь — спиной, к нам — лицом, вбок — профилем; у клетки и холодильника остаётся стоять спиной
  const dxp = Math.abs(x - from.x) / 100 * w;
  bot.el.dataset.v = dy > dxp * 1.3 ? (nd > from.d ? "b" : "f") : "s";
  if (Math.abs(nd - from.d) > 0.05) bot.el.classList.toggle("away", nd > from.d && nd > 0.6);
  bot.el.classList.add("walking");
  if (MOVE_FLIP) {
    if (bot.anim) { try { bot.anim.cancel(); } catch (e) { /* ignore */ } bot.anim = null; }
    bot.el.style.transition = "none";
    const ox = (from.x - x) / 100 * w, oy = -(from.d - nd) * (back - front) / 100 * h;
    const s0 = depthScale(from.d), s1 = depthScale(nd);
    bot.el.style.left = `${x}%`;
    setDepth(bot, nd);
    if (Math.abs(ox) > 0.5 || Math.abs(oy) > 0.5 || Math.abs(s0 - s1) > 0.001) {
      bot.anim = bot.el.animate([{ translate: `${ox.toFixed(1)}px ${oy.toFixed(1)}px`, scale: s0.toFixed(3) }, { translate: "0px 0px", scale: s1.toFixed(3) }],
        { duration: dur * 1000, easing: "linear" });
    }
  } else {
    bot.el.style.transition = `left ${dur.toFixed(2)}s linear, bottom ${dur.toFixed(2)}s linear, scale ${dur.toFixed(2)}s linear`;
    bot.el.style.left = `${x}%`;
    setDepth(bot, nd);
  }
  bot.mv = { x0: from.x, d0: from.d, x1: x, d1: nd, t0: performance.now(), dur: dur * 1000 };
  bot.x = x;
  bot.timer = setTimeout(() => { if (bot.dead) return; bot.el.classList.remove("walking"); then(); }, dur * 1000);
}
function fridgeX() {
  const cr = $("crew").getBoundingClientRect(), r = (document.querySelector("#scene .pxh-energy") || $("fridge")).getBoundingClientRect();
  return cr.width && r.width ? clamp((r.left + r.width / 2 - cr.left) / cr.width * 100, 4, 96) : 74;
}
function livePos(bot) {
  const m = bot.mv;
  if (!m) return { x: bot.x === undefined ? 50 : bot.x, d: bot.d === undefined ? 0.5 : bot.d };
  const k = m.dur > 0 ? clamp((performance.now() - m.t0) / m.dur, 0, 1) : 1;
  return { x: m.x0 + (m.x1 - m.x0) * k, d: m.d0 + (m.d1 - m.d0) * k };
}
function botWait(bot, ms, then) { bot.timer = setTimeout(() => { if (!bot.dead) then(); }, ms); }
function botBend(bot, then) {
  restartClass(bot.el, "bend");
  botWait(bot, 450, () => { bot.el.classList.remove("bend"); then(); });
}
function botThink(bot) {
  PL.list.forEach(p => { if (p.claim === bot) p.claim = null; });   // прервали посреди дела — посылки свободны
  if (bot.dead) return;
  const el = bot.el;
  const think = () => botThink(bot);
  if (document.hidden) return botWait(bot, 1000, think);
  if (autoPaused()) {                       // авария: бегут чинить ленту
    if (bot.repairing) return botWait(bot, 800, think);
    el.classList.remove("carrying", "drinking");
    return botGo(bot, rand(38.5, 54.5), () => { bot.repairing = true; el.classList.add("repair"); botWait(bot, 800, think); }, rand(0, 0.15));
  }
  if (bot.repairing) { bot.repairing = false; el.classList.remove("repair"); }
  if (boss.active || briefing) return botWait(bot, 600, think);   // проверка или планёрка: все стоят
  if (brk || outro) return botWait(bot, 800, think);                       // перерыв: все на кухне
  if (el.classList.contains("carrying")) {
    const cage = bot.dest || CAGES[0];
    return botGo(bot, nogoFix(cageX(cage) + rand(-2.5, 2.5), cageX(cage)), () => botBend(bot, () => {
      el.classList.remove("carrying");
      putInCage(cage, bot.cargo);
      bot.dest = null;
      botWait(bot, rand(500, 1100), think);                     // сверяет наклейку и город на клетке
    }), rand(0.72, 0.97));
  }
  if (lvlOf("energy") > 0 && Math.random() < 0.1) {
    return botGo(bot, fridgeX() + rand(-1.2, 1.2), () => {
      el.classList.add("drinking");
      botWait(bot, 1500, () => { el.classList.remove("drinking"); think(); });
    }, 0.97);
  }
  // 1.75: у каждого своя клетка и своё место у дальней ветки кольца (bot.home, bot.slot). Ждёт там посылки своей клетки
  // (цвет наклейки), встречает, снимает с ленты и несёт в клетку; свободен — поднимает упавшие с пола (в их клетки).
  sortWatch(bot, think);
}
const stationX = bot => (PL_CAGE_X[bot.home || 0] + (bot.slot ? 34 : -34)) / PL.W * 100;
function sortWatch(bot, then) {
  if (bot.dead) return;
  const el = bot.el;
  if (autoPaused() || boss.active || briefing || brk || outro || document.hidden) { el.classList.remove("at-belt"); return botWait(bot, 400, then); }
  const sx = stationX(bot), home = bot.home || 0, bx = livePos(bot).x * PL.W / 100;
  const mine = PL.list.filter(p => p.seg === "loop" && !p.claim && p.dest === home && p.s < PL.RUN && p.x <= bx + 130 && p.x >= bx - 8).sort((a, b) => a.x - b.x)[0];
  if (mine) { mine.claim = bot; return sortCatch(bot, mine, then, performance.now()); }
  const fl = PL.list.filter(p => p.seg === "floor" && !p.claim).sort((a, b) => Math.abs(a.x - bx) - Math.abs(b.x - bx))[0];
  if (fl) {
    fl.claim = bot; el.classList.remove("at-belt");
    const fx = fl.x / PL.W * 100;
    return botGo(bot, nogoFix(fx + (fx < sx ? 1.3 : -1.3)), () => sortPickFloor(bot, fl, then), 0.25);
  }
  if (Math.abs(livePos(bot).x - sx) > 0.6 || bot.d > 0.08) { el.classList.remove("at-belt"); return botGo(bot, sx, () => sortWatch(bot, then), 0.02); }
  el.classList.add("at-belt");                                     // стоит у ленты лицом к ней
  botWait(bot, 150, () => sortWatch(bot, then));
}
function sortGrab(bot, p, then) {
  const el = bot.el;
  restartClass(el, "bend");
  setTimeout(() => { if (p.seg === "loop" || p.seg === "floor") plTake(p, el); }, 110);
  botWait(bot, 450, () => {
    el.classList.remove("bend", "at-belt");
    bot.cargo = p.type; bot.dest = CAGES[p.dest];
    el.style.setProperty("--tag", bot.dest.color);
    el.classList.add("carrying");
    botWait(bot, 100, then);
  });
}
function sortCatch(bot, p, then, t0) {
  if (bot.dead) return;
  const bx = livePos(bot).x * PL.W / 100, sx = stationX(bot) * PL.W / 100;
  if (p.seg !== "loop" || p.s >= PL.RUN || p.x < bx - 16 || performance.now() - t0 > 6000) { p.claim = null; return botWait(bot, 60, () => sortWatch(bot, then)); }   // уехала — на следующем круге
  if (Math.abs(p.x - bx) <= 9) return sortGrab(bot, p, then);
  const tx = clamp(p.x - plV() * 0.7, sx - 45, sx + 45);          // шаг навстречу: туда, где посылка будет через миг
  if (Math.abs(tx - bx) > 8 && !bot.mv) return botGoRaw(bot, tx / PL.W * 100, () => sortCatch(bot, p, then, t0), 0.02);
  bot.el.classList.add("at-belt");
  botWait(bot, 40, () => sortCatch(bot, p, then, t0));
}
function sortPickFloor(bot, p, then) {
  if (bot.dead) return;
  if (p.seg !== "floor") { p.claim = null; return botWait(bot, 100, then); }
  sortGrab(bot, p, then);
}
// 1.73: коробка видимо переходит из одного места в другое (с ленты в руки, с паллеты в руки, из рук на паллету)
function flyParcel(type, from, to, ms, done, z = "line") {   // z — зона, где это происходит: в других зонах полёт не виден
  const sr = scene.getBoundingClientRect();
  if (!sr.width || !from || !from.width || !to || !to.width || reduceMotion) { if (done) done(); return; }
  const el = document.createElement("i");
  el.className = `fly-parcel t-${type || "standard"}`; el.dataset.z = z;
  Object.assign(el.style, { left: `${from.left - sr.left}px`, top: `${from.top - sr.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  scene.appendChild(el);
  const a = el.animate([{ transform: "none" }, { transform: `translate(${(to.left - from.left).toFixed(1)}px, ${(to.top - from.top).toFixed(1)}px) scale(${(to.width / from.width).toFixed(3)})` }],
    { duration: ms, easing: "ease-in-out", fill: "forwards" });
  a.onfinish = () => { el.remove(); if (done) done(); };
}
// где коробка в руках (кадр «несёт»): перед грудью
function handsRect(el) {
  const h = el.querySelector(".hm"), r = (h || el).getBoundingClientRect(), w = r.width * 0.42;
  return { left: r.left + (r.width - w) / 2, top: r.top + r.height * 0.3, width: w, height: w * 0.9 };
}
function crewMembers() { return [crew.player, crew.foreman, ...crew.bots.map(b => b.el), ...crew.extras.map(e => e.el)].filter(Boolean); }
function crewCheer() {
  const list = crewMembers();
  list.forEach(el => restartClass(el, "cheer"));
  setTimeout(() => list.forEach(el => el.classList.remove("cheer")), 1400);
}
function playerSwing() {
  if (!crew.player) return;
  restartClass(crew.player, "scan");
  clearTimeout(playerSwing.t);
  playerSwing.t = setTimeout(() => crew.player && crew.player.classList.remove("scan"), 170);
}

/* ---- Machines that appear with upgrades ---- */
function syncForklifts() {
  const lvl = lvlOf("forklift");
  const want = lvl >= 8 ? 2 : lvl >= 1 ? 1 : 0;
  const box = $("forklifts");
  const list = () => box.querySelectorAll(".forklift:not(.mine)");
  while (list().length < want) {
    const f = document.createElement("div");
    const n = list().length;
    f.className = "forklift" + (n ? " second" : "");
    f.innerHTML = `<div class="fk-inner">${forkliftSVG(false, JACK_LOOKS[n % JACK_LOOKS.length])}</div>`;   // 1.55: у каждого свой человек
    box.insertBefore(f, $("myTruck"));
    fkStart(f, n);                                   // 1.72: едет сам (разгон, задний ход, разворот), кадры — fkShow
  }
  while (list().length > want) { const l = list(); l[l.length - 1].remove(); }
}
// 1.81: оборудование линии видно, только когда куплено
function eqScene() {
  EQUIP.forEach(e => scene.classList.toggle("eq-" + e.id, eqHas(e.id)));   // CSS прячет то, чего ещё нет
  scene.classList.toggle("belt-off", !eqHas("belt"));
  if (eqHas("pallet") && !$("pallet").style.backgroundImage) palletDraw();
  if (!$("beltOffSign")) scene.insertAdjacentHTML("beforeend", `<b class="belt-off-sign" id="beltOffSign" aria-hidden="true"></b>`);
  const sign = $("beltOffSign"), txt = !eqHas("cage1") ? t("eq_sign_cage") : t("eq_sign_belt");
  if (sign.textContent !== txt) sign.textContent = txt;
}
function syncScene(fromDoor = false) {
  eqScene();
  const gate = $("gate");
  gate.classList.toggle("t1", lvlOf("scanner") >= 1);
  gate.classList.toggle("t2", lvlOf("scanner") >= 5);
  gate.classList.toggle("ring", lvlOf("ring") >= 1);
  const bl = lvlOf("belt");
  scene.style.setProperty("--belt-dur", `${(1.3 / (1 + bl * 0.25)).toFixed(2)}s`);
  $("belt").classList.toggle("pro", bl >= 5);
  $("belt").classList.toggle("max", bl >= 15);
  const en = lvlOf("energy");
  $("fridge").hidden = en < 1;
  const cans = Math.min(en * 2, 12), fc = $("fridgeCans");
  if (fc.children.length !== cans) fc.innerHTML = "<i></i>".repeat(cans);
  const so = lvlOf("sorter");
  $("sorter").hidden = so < 1;
  const lights = Math.min(so, 6), sl = $("sorterLights");
  if (sl.children.length !== lights) sl.innerHTML = "<i></i>".repeat(lights);
  const robot = $("robot");
  robot.hidden = lvlOf("robot") < 1;
  if (!robot.hidden && !robot.firstElementChild) robot.innerHTML = robotSVG();
  syncForklifts();
  syncCrew(fromDoor);
  renderSceneInfo();
}
function renderSceneInfo() {
  $("sceneCode").textContent = t("scene_code", { n: fmt(state.palletsShipped) });
  $("safeShifts").textContent = state.safeShifts;
}
function announceUpgrade(id, lvl) {
  const u = UPGRADES[upgradeIndex(id)];
  const label = lvl > 1 ? t("upg_lvl_label", { name: u.name, lvl }) : `+ ${u.name}`;
  const target = {
    scanner: $("gate"), ring: $("gate"), belt: $("belt"), energy: $("fridge"), sorter: $("sorter"),
    forklift: $("forklifts").querySelector(".forklift:not(.mine):last-of-type"), brigadier: crew.foreman, robot: $("robot")
  }[id];
  if (id === "worker") {
    const s = sceneRect();
    sceneFx("fx-label", lvlOf("worker") > MAX_BOTS ? t("worker_more", { n: fmt(D.workers) }) : t("new_worker"), s.width * 0.18, s.height * 0.38, 1900);
    return;
  }
  // Погрузчик въезжает с опозданием на кадр — подождём, чтобы рамка попала по нему.
  requestAnimationFrame(() => highlight(target, label));
}

/* ---- Rush parcel ---- */
function scheduleRush(now) { rush.nextAt = now + rand(40000, 85000); }
function showRush(now) {
  const btn = $("rushParcel");
  btn.style.left = `${rand(14, 72)}%`;
  btn.style.top = `${rand(14, 30)}%`;
  btn.hidden = false;
  rush.visible = true;
  rush.endsAt = now + RUSH_LIFETIME;
  sfx("rush");
}
function hideRush(now) {
  $("rushParcel").hidden = true;
  rush.visible = false;
  scheduleRush(now);
}
function catchRush() {
  if (!rush.visible) return;
  const reward = Math.max(25, Math.round((D.auto * eventMult() * 25 + D.clickPower * 30) * PAY));
  earn(reward);
  addXP(15);
  state.rushCaught++;
  taskEvent("rush");
  floatText(`+${money(reward)}`, $("rushParcel"), true);
  log(t("log_rush", { m: money(reward) }), "DONE");
  sfx("rush");
  hideRush(performance.now());
  checkAchievements();
  requestRender();
}
