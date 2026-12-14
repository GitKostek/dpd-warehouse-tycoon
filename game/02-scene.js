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
const boxSpeed = () => 0.11 * (1 + Math.min(lvlOf("belt"), 20) * 0.03);
function spawnBox(type, atGate = false) {
  if (reduceMotion || document.hidden || autoPaused()) return;
  const lane = $("boxLane");
  const w = lane.clientWidth;
  if (!w) return;
  if (boxes.length >= MAX_BOXES) { const old = boxes.shift(); old.anim.cancel(); old.el.remove(); }
  const el = document.createElement("i");
  el.className = `box box-${type}`;
  // Пачки разные: фолиопаки, маленькие кубики, огромные коробки, мягкие пакеты.
  if (type === "standard") {
    const r = Math.random();
    if (r < 0.26) { el.classList.add("fp"); const v = pick(["", "", "k", "w"]); if (v) el.classList.add(v); }
    else if (r < 0.42) el.classList.add("sm");
    else if (r < 0.5) el.classList.add("huge");
    else if (r < 0.6) el.classList.add("foil");
    else if (r < 0.63) el.classList.add("pink");
  } else if (type === "heavy" && Math.random() < 0.35) el.classList.add("huge");
  lane.appendChild(el);
  const bw = el.offsetWidth || 34;
  const endX = w - bw - 2;
  let startX = -bw - 4;
  if (atGate) {   // коробка, которую ты отсканировал, появляется прямо под лучом
    const lr = lane.getBoundingClientRect(), gr = $("gate").getBoundingClientRect();
    startX = clamp(gr.left + gr.width / 2 - lr.left - bw / 2, 0, endX);
  }
  const path = atGate ? null : curvePath(lane, bw, endX);
  const frames = atGate
    ? [{ transform: `translateX(${startX}px) translateY(-8px) scale(.85)`, opacity: 0.4 }, { transform: `translateX(${startX + 6}px) translateY(0) scale(1)`, opacity: 1, offset: 0.06 }, { transform: `translateX(${endX}px)`, opacity: 1 }]
    : path.frames;
  const anim = el.animate(frames, { duration: Math.max(300, (atGate ? endX - startX : path.len) / boxSpeed()), easing: "linear", fill: "forwards" });
  const rec = { el, anim };
  boxes.push(rec);
  anim.onfinish = () => {
    el.remove();
    const i = boxes.indexOf(rec);
    if (i >= 0) boxes.splice(i, 1);
    addPalletBox(type);
  };
}
// Путь коробки: из проёма в стене вниз по изгибу ленты и дальше прямо через скан (точки — в единицах рисунка изгиба).
// 1.50: путь посылки по спуску слева — в пикселях макета (сцена 1086×684): центр, низ коробки, масштаб, видимость
const INCLINE = [[113, 352, 0.7, 0], [112, 368, 0.72, 1], [107, 410, 0.78, 1], [101, 450, 0.85, 1], [101, 486, 0.92, 1], [118, 505, 0.96, 1], [160, 499, 1, 1]];
function curvePath(lane, bw, endX) {
  const lr = lane.getBoundingClientRect(), sr = scene.getBoundingClientRect();
  const start = -bw - 4;
  if (!sr.width) return { frames: [{ transform: `translateX(${start}px)` }, { transform: `translateX(${endX}px)` }], len: endX - start };
  const ux = sr.width / 1086, uy = sr.height / 684;
  const pts = INCLINE.map(([sx, sy, sc, op]) => ({ x: sr.left + sx * ux - lr.left - bw / 2, y: sr.top + sy * uy - lr.bottom, sc, op }));
  pts.push({ x: 2, y: 0, sc: 1, op: 1 }, { x: endX, y: 0, sc: 1, op: 1 });
  let len = 0;
  const at = [0];
  for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, (pts[i].y - pts[i - 1].y) * 1.4); at.push(len); }
  return { len, frames: pts.map((p, i) => ({ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${p.sc})`, opacity: p.op, offset: at[i] / len })) };
}
// Изгиб ленты тянется от стены до самой ленты — высоту подгоняем под размер сцены.
function fitCurve() {
  const cv = document.querySelector(".belt-curve"), wall = document.querySelector(".scene-wall"), belt = $("belt");
  if (!cv || !wall || !belt) return;
  const wr = wall.getBoundingClientRect(), br = belt.getBoundingClientRect(), cr = cv.parentNode.getBoundingClientRect();
  if (!wr.height || !br.height) return;
  const h = Math.max(30, (br.bottom - wr.bottom) * 92 / 90);
  cv.style.height = `${h.toFixed(1)}px`;
  cv.style.bottom = `${(cr.bottom - br.bottom - h * 2 / 92).toFixed(1)}px`;
}
function setBeltPaused(paused) {
  scene.classList.toggle("stopped", paused);
  boxes.forEach(b => paused ? b.anim.pause() : b.anim.play());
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
function addPalletBox(type) {
  if (palletShipping) return;
  const b = document.createElement("i");
  b.className = `pbox-${type}`;
  $("palletStack").appendChild(b);
  if (++palletCount < PALLET_SIZE) return;
  palletShipping = true;
  setTimeout(() => {
    if (!fkHandover()) $("pallet").classList.add("shipping");   // 1.73: есть вузек — паллету заберёт он
    setTimeout(() => {
      $("palletStack").innerHTML = "";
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
  if (!fkHandover()) $("pallet").classList.add("shipping");   // 1.73: есть вузек — паллету заберёт он
  setTimeout(() => {
    $("palletStack").innerHTML = "";
    $("pallet").classList.remove("shipping");
    palletCount = 0;
    palletShipping = false;
  }, 700);
}
function clearPallet() {
  $("palletStack").innerHTML = "";
  $("pallet").classList.remove("shipping");
  palletCount = 0;
  palletShipping = false;
}

/* ---- Roll cages: the crew sorts parcels by destination ---- */
const CAGES = [
  { city: "KRAKÓW", color: "#e52b3c", x: 34.5, xm: 34.5 },
  { city: "KATOWICE", color: "#4f8fd6", x: 53, xm: 53 },
  { city: "WROCŁAW", color: "#3fa36b", x: 74.8, xm: 74.8 }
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
  { hair: "#e6c56e", style: "short", skin: "#f1d2b8", eye: "#4f7fb8", top: "#2b3a55", pants: "#2e3a4f", coat: "puffer" },                     // блондин
  { hair: "#16171a", style: "neck", skin: "#ecc9a6", eye: "#3b2416", top: "#1d1f22", pants: "#4a5a78", coat: "zip" },                        // волосы по шею
  { hair: "#b4492a", style: "short", skin: "#f3d6c2", eye: "#3c8c4e", freckles: true, top: "#5b6b3a", pants: "#2c3036", coat: "zip" },      // рыжий, зелёные глаза
  { hair: "#1b1a1c", style: "mid", skin: "#e2b894", eye: "#6a4426", nose: "big", top: "#6b7075", pants: "#1f2226" }                          // большой нос, карие глаза
];
const CASUAL_TOPS = ["#3a3f45", "#7a2f2f", "#2f4a3a", "#43383a", "#1f3a5c", "#5a5148", "#2b2e32"];
// Та же внешность, но без жилетки, перчаток и сканера: смена кончилась.
const casualLook = (look, i) => ({ ...look, vest: null, tool: "", stripe: false, lower: "", glove: look.skin || "#d6a37c",
  top: look.vest ? CASUAL_TOPS[i % CASUAL_TOPS.length] : look.top, coat: look.coat || (i % 3 === 0 ? "puffer" : i % 3 === 1 ? "zip" : "") });
const PLAYER_LOOK = { hair: "#3a2a20", style: "short", phones: "#e52b3c", top: "#2e3440", pants: "#23272c", vest: "#e9c548", tool: "scanner" };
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
  initChutes();                                           // 1.74: лотки SORT для посылок в клетки
  crew.player = makeMember("player face-left", hallMan({ ...PLAYER_LOOK, pose: "p1" }));
  const tag = document.createElement("b");
  tag.className = "you-tag";
  tag.textContent = nm();
  crew.player.appendChild(tag);
  crew.player.dataset.tool = "scanner";
  placePlayer();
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
    const x = Math.random() < 0.75 ? rand(41, 54.5) : rand(80.5, 88);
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
  if (Math.random() < 0.72) {
    const [a, b] = Math.random() < 0.7 ? REACH[0] : REACH[1];
    return botGo(e, rand(a, b), () => qaWatch(e, performance.now() + rand(5000, 9000), again), rand(0, 0.1));
  }
  const c = pick(CAGES);
  botGo(e, nogoFix(cageX(c) + rand(-3, 3), cageX(c)), () => botWait(e, rand(2000, 3500), again), rand(0.7, 0.95));
}
function qaWatch(e, until, then) {
  if (e.dead) return;
  if (performance.now() > until || boss.active || briefing || brk || outro) return then();
  const x = livePos(e).x, near = boxes.find(r => !r.qa && Math.abs(boxX(r) - x) < 1.6);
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
  const bot = { el, x: fromDoor ? -6 : hallX(), dead: false, timer: 0, repairing: false, look: { ...look, skin: SKINS[i % SKINS.length] }, home: i % CAGES.length };   // 1.74: своя клетка — по двое на клетку
  el.style.left = `${bot.x}%`;
  setDepth(bot, rand(0.2, 0.8));
  crew.bots.push(bot);
  if (reduceMotion) { el.style.left = `${24 + i * 9}%`; return bot; }
  bot.timer = setTimeout(() => botThink(bot), fromDoor ? 60 : rand(100, 1500));
  return bot;
}
const walkSpeed = () => 46 * (1 + Math.min(lvlOf("energy"), 10) * 0.07);   // px/сек — энергетик ускоряет бригаду
// Глубина: 0 — у самой ленты (ближе к нам, крупнее), 1 — у клеток и ворот (дальше, мельче).
const depthRange = () => [39, 54];   // 1.50: где стоят люди на макете   // 1.48: люди ходят по полу между лентой и клетками, как на макете   // 1.43: большой пол — люди стоят между лентой и клетками
// 1.52: ширина сцены в CSS-переменной --sw — куски макета в зонах (лента, ножки, палеты) масштабируются от неё
if (window.ResizeObserver) new ResizeObserver(() => scene.style.setProperty("--sw", `${scene.clientWidth}px`)).observe(scene);
scene.style.setProperty("--sw", `${scene.clientWidth}px`);
const depthScale = d => 1 - d * 0.06;
// 1.70: SCAN и SORT — не проходные. Люди на линии не стоят и не ходят «сквозь» них (зоны в % ширины сцены, с запасом на ширину человека),
// а обходят сзади по дальнему ряду D_FAR: ноги выше крыши SORT. Ряд идёт чуть дальше обычного диапазона depthRange().
const NOGO = [[13.2, 37.9], [55.4, 79.6]];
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
  if (bot.dead) return chuteLeave(bot);
  chuteLeave(bot);                                       // новый выбор дела: из очереди у лотка выходим (если прервали)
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
  // 1.74: у каждого своя клетка (bot.home). Посылки для клеток выдаёт SORT на лоток сбоку от себя (CHUTES); с ленты человек
  // снимает коробку, только когда лента забита и коробка проходит рядом с его клеткой — остальное едет на паллету, как задумано.
  const home = CAGES[bot.home || 0], hx = cageX(home);
  if (boxes.length >= 6) {
    const tgt = beltTarget(bot);
    if (tgt && Math.abs(tgt.x - hx) <= 9) {
      tgt.rec.claim = bot;
      return botGo(bot, tgt.x, () => beltCatch(bot, tgt.rec, think, performance.now()), rand(0, 0.12));
    }
  }
  const ch = CHUTES.filter(c => c.cages.includes(CAGES.indexOf(home))).sort((a, b) => a.q.length - b.q.length || Math.abs(a.x - hx) - Math.abs(b.x - hx))[0] || CHUTES[0];
  if (ch.q.length < 4 && !ch.q.includes(bot)) { ch.q.push(bot); return chuteGo(bot, ch, think); }
  botGo(bot, nogoFix(hx + rand(-3, 3), hx), () => botWait(bot, rand(600, 1200), think), rand(0.35, 0.6));   // у лотка очередь — ждёт у своей клетки
}
// Лотки SORT: x — где лежит посылка, from — откуда она выезжает (из-под SORT), stand — где стоит первый в очереди, dir — куда
// от лотка растёт очередь; cages — для каких клеток. Очередь: первый берёт, остальные стоят за ним на шаг (3.6 %).
const CHUTES = [{ x: 57.4, from: 61.5, stand: 54.6, dir: -1, cages: [0, 1], q: [] }, { x: 77.6, from: 73.5, stand: 80.4, dir: 1, cages: [2], q: [] }];   // каждая клетка берёт с ближнего лотка — без хождения вокруг SORT
function initChutes() {
  CHUTES.forEach(c => {
    c.q = []; if (c.parcel) c.parcel.remove(); c.parcel = null; c.ready = false;
    c.el = document.createElement("i"); c.el.className = "sort-chute"; c.el.style.left = `${c.x}%`;
    $("crew").appendChild(c.el);
  });
}
// SORT выталкивает посылку на лоток: она выезжает из-под машины (SORT нарисован поверх людей)
function chutePush(c) {
  if (c.parcel) return;
  const el = document.createElement("i"), type = randomBoxType();
  el.className = `sort-parcel t-${type}`; el.dataset.type = type;
  el.style.left = `${c.x}%`;
  $("crew").appendChild(el);
  c.parcel = el; c.ready = reduceMotion;
  if (reduceMotion) return;
  el.animate([{ translate: `${((c.from - c.x) / 100 * scene.clientWidth).toFixed(1)}px 0` }, { translate: "0 0" }], { duration: 380, easing: "ease-out" }).onfinish = () => { c.ready = true; };
}
function chuteLeave(bot) { CHUTES.forEach(c => { const i = c.q.indexOf(bot); if (i >= 0) c.q.splice(i, 1); }); }
function chuteGo(bot, c, then) {
  if (bot.dead) return chuteLeave(bot);
  const k = c.q.indexOf(bot);
  if (k < 0) return botWait(bot, 100, then);
  const spot = c.stand + c.dir * 3.6 * k, dx = Math.abs(livePos(bot).x - spot);
  if (dx > 6) return botGo(bot, spot, () => chuteGo(bot, c, then), 0.04 + k * 0.02);                 // издалека — в обход SORT
  if (dx > 0.8) return botGoRaw(bot, spot, () => chuteGo(bot, c, then), 0.04 + k * 0.02);           // шаг вперёд в очереди
  if (k > 0 || !c.ready) { chutePush(c); return botWait(bot, 160, () => chuteGo(bot, c, then)); }
  // первый в очереди: наклоняется, посылка с лотка летит в руки, SORT сразу выдаёт следующую
  const el = bot.el, p = c.parcel, type = p.dataset.type;
  c.parcel = null; c.ready = false;
  restartClass(el, "bend");
  setTimeout(() => { const from = p.getBoundingClientRect(); p.remove(); flyParcel(type, from, handsRect(el), 300); setTimeout(() => chutePush(c), 250); }, 110);
  botWait(bot, 450, () => {
    el.classList.remove("bend");
    c.q.splice(c.q.indexOf(bot), 1);
    bot.cargo = type; bot.dest = CAGES[bot.home || 0];
    el.style.setProperty("--tag", bot.dest.color);
    el.classList.add("carrying");
    botWait(bot, 120, then);
  });
}
const REACH = [[42, 52], [84, 88]];                   // где коробка на ленте видна и человек до неё достаёт: между SCAN и SORT и правее SORT (не под ними), % ширины сцены
function boxX(rec) { const sr = scene.getBoundingClientRect(), r = rec.el.getBoundingClientRect(); return (r.left + r.width / 2 - sr.left) / sr.width * 100; }
function beltTarget(bot) {
  const sr = scene.getBoundingClientRect();
  if (!sr.width || autoPaused()) return null;
  const vb = boxSpeed() * 1000 / sr.width * 100, vw = walkSpeed() / sr.width * 100, from = livePos(bot).x;
  let best = null;
  boxes.forEach(rec => {
    if (rec.claim) return;
    const bx = boxX(rec);
    REACH.forEach(([a, b]) => { for (let p = a; p <= b; p += 1) {
      if (p < bx + 1) continue;
      const tb = (p - bx) / vb, tw = Math.abs(p - from) / vw + 0.6;
      if (tw <= tb && (!best || tb < best.t)) best = { rec, x: p, t: tb };
    } });
  });
  return best;
}
function beltCatch(bot, rec, then, t0) {
  if (bot.dead) return;
  const on = boxes.includes(rec), d = on ? boxX(rec) - livePos(bot).x : 99;
  if (!on || d > 3.5 || performance.now() - t0 > 6000) { rec.claim = null; return botWait(bot, 150, then); }   // коробку забрали, проехала или лента стоит
  if (d < -2.2) return botWait(bot, 60, () => beltCatch(bot, rec, then, t0));                                // ещё едет — ждём
  boxes.splice(boxes.indexOf(rec), 1);
  const type = (rec.el.className.match(/box-(\w+)/) || [])[1] || "standard", el = bot.el;
  restartClass(el, "bend");
  setTimeout(() => { const from = rec.el.getBoundingClientRect(); rec.anim.cancel(); rec.el.remove(); flyParcel(type, from, handsRect(el), 300); }, 110);
  botWait(bot, 450, () => {
    el.classList.remove("bend");
    bot.cargo = type;
    bot.dest = CAGES[bot.home || 0];
    el.style.setProperty("--tag", bot.dest.color);
    el.classList.add("carrying");
    botWait(bot, 120, then);
  });
}
// 1.73: коробка видимо переходит из одного места в другое (с ленты в руки, с паллеты в руки, из рук на паллету)
function flyParcel(type, from, to, ms, done) {
  const sr = scene.getBoundingClientRect();
  if (!sr.width || !from || !from.width || !to || !to.width || reduceMotion) { if (done) done(); return; }
  const el = document.createElement("i");
  el.className = `fly-parcel t-${type || "standard"}`;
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
function syncScene(fromDoor = false) {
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
