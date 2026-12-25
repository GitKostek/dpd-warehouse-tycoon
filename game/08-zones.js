/* DPD Warehouse Tycoon — game/08-zones.js (8/10): три зоны склада: выгрузка → линия → отгрузка.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ======================================================================
 * 1.23: три зоны склада — Выгрузка → Линия → Отгрузка
 * Линия — это прежний зал. Выгрузка и отгрузка нарисованы поверх него, а зал под ними продолжает жить.
 * ==================================================================== */
const ZONES = ["unload", "line", "out"];
const ROLE_ZONE = { scan: "line", sort: "line", unload: "unload", truck: "line" };
const ZONE_OFF = { unload: 0, line: 100, out: 200 };            // где зона начинается на схеме вузека
const zoneOfX = x => (x < 100 ? "unload" : x < 200 ? "line" : "out");
let zone = "line", zoneManualAt = -1e9;
function myZone() {
  if (state.role === "truck" && roleGame && roleGame.g) return zoneOfX(roleGame.g.x);
  return ROLE_ZONE[state.role] || "line";
}
function setZone(z, manual) {
  if (!ZONES.includes(z) || !zoneOpen(z)) z = "line";
  if (briefing && z !== "line") return;
  if (manual) zoneManualAt = performance.now();
  const was = zone;
  zone = z;
  $("zoneUnload").hidden = z !== "unload";
  $("zoneOut").hidden = z !== "out";
  scene.dataset.zone = z;
  // заголовок панели — по зоне, которая на экране
  const tk = { unload: ["ze_unload", "zt_unload"], line: ["main_zone", "sort_line"], out: ["ze_out", "zt_out"] }[z];
  [["zoneEyebrow", tk[0]], ["zoneTitle", tk[1]]].forEach(([id, key]) => { const el = $(id); if (el && el.dataset.i18n !== key) { el.dataset.i18n = key; el.textContent = t(key); } });
  zoneTabs();
  zoneBadges();
  if (was !== z && z === "unload") resyncWalkers(ul.crew);
  if (was !== z && z === "out") resyncWalkers([...outCrew, ...docks.map(d => d.busy).filter(Boolean)]);
  if (was !== z && z === "unload") for (let k = 0; k < 3; k++) setTimeout(() => inclineBox(k % 2 ? "i56" : "i57"), k * 500);
}
// Зона была скрыта, а люди в ней «шли» — продолжаем их шаг с того места, где они сейчас по времени,
// иначе они стоят на месте и перебирают ногами.
function resyncWalkers(list) {
  if (MOVE_FLIP) return;            // сдвиг идёт по часам страницы и в скрытой зоне — ничего догонять не надо
  const now = performance.now(), [front, back] = depthRange();
  list.forEach(m => {
    const v = m && m.mv;
    if (!v || m.dead || !m.el.isConnected) return;
    const left = v.t0 + v.dur - now;
    if (left < 60) return;
    const lp = livePos(m), el = m.el;
    el.style.transition = "none";
    el.style.left = `${lp.x}%`;
    el.style.bottom = `${front + (back - front) * lp.d}%`;
    el.style.scale = (1 - lp.d * 0.17).toFixed(3);
    void el.offsetWidth;
    const sec = (left / 1000).toFixed(2);
    el.style.transition = `left ${sec}s linear, bottom ${sec}s linear, scale ${sec}s linear`;
    el.style.left = `${v.x1}%`;
    el.style.bottom = `${front + (back - front) * v.d1}%`;
    el.style.scale = (1 - v.d1 * 0.17).toFixed(3);
  });
}
function zoneTabs() {
  const mine = myZone();
  document.querySelectorAll("#zoneTabs [data-zone]").forEach(b => {
    b.setAttribute("aria-selected", String(b.dataset.zone === zone));
    b.classList.toggle("mine", b.dataset.zone === mine);
  });
}
function zoneBadges() {
  const el = document.querySelector('#zoneTabs [data-zone="out"] .zt-badge');
  if (!el) return;
  const n = PARKED.reduce((a, P) => a + P.count, 0);
  el.hidden = !n || zone === "out";
  el.textContent = n > 99 ? "99+" : String(n);
}

/* ---- Отгрузка: полные клетки ждут курьеров у ворот 24–26 ---- */
const PARKED_X = [48, 66, 84];
const PARKED_SHOW = 12;                  // столько посылок видно в клетке, остальное цифрой
let PARKED = [];
const sizeClass = () => { const r = Math.random(); return r < 0.22 ? "fp" : r < 0.36 ? "sm" : r < 0.42 ? "bg" : ""; };
function initParked() {
  const box = $("pcages");
  if (!box) return;
  box.innerHTML = "";
  PARKED = CAGES.map((c, i) => {
    const el = document.createElement("div");
    el.className = "cage";
    el.style.setProperty("--x", `${PARKED_X[i]}%`);
    el.style.setProperty("--xm", `${PARKED_X[i]}%`);
    el.style.setProperty("--c", c.color);
    el.innerHTML = `<b>${c.city}</b><em></em>`;
    box.appendChild(el);
    return { city: c.city, color: c.color, x: PARKED_X[i], xm: PARKED_X[i], el, count: 0, busy: false, line: c };
  });
  docks.forEach((d, i) => { d.cage = PARKED[i]; });
  zoneBadges();
}
function drawParked(P) {
  const items = [...P.el.querySelectorAll("i")];
  const want = Math.min(P.count, PARKED_SHOW);
  P.el.style.setProperty("--fill", (want / PARKED_SHOW).toFixed(3));   // 1.51: клетка-картинка, коробки снизу вверх
  for (let k = items.length; k < want; k++) {
    const b = document.createElement("i");
    b.className = sizeClass();
    P.el.insertBefore(b, P.el.querySelector("em"));
  }
  for (let k = items.length - 1; k >= want; k--) items[k].remove();
  P.el.querySelector("em").textContent = P.count > PARKED_SHOW ? String(P.count) : "";
}
function addParked(i, n) {
  const P = PARKED[i];
  if (!P || !n) return;
  P.count += n;
  drawParked(P);
  zoneBadges();
}
// Грузчики на отгрузке: ходят между клетками и бусами у ворот 22–23.
const outCrew = [];
function initOutCrew() {
  fkInitCargo();
  outCrew.forEach(m => { m.dead = true; clearTimeout(m.timer); m.el.remove(); });
  outCrew.length = 0;
  [[16, 0.6], [34, 0.3]].forEach(([x, d]) => {
    const m = makeColleague("", x, d, $("crewOut"));
    m.resume = () => loaderThink(m);
    outCrew.push(m);
    if (!reduceMotion) m.timer = setTimeout(() => loaderThink(m), rand(300, 2000));
  });
}
function loaderThink(m) {
  if (m.dead) return;
  const again = () => loaderThink(m);
  if (document.hidden || boss.active || briefing || brk || outro) return botWait(m, 1200, again);
  // 1.73: грузчик берёт коробку с настоящей паллеты на полу (её привозит вузек), несёт в бус у ворот 22/23
  const sl = fkSlotFor("out", 40, false);
  if (!sl) return botWait(m, rand(1200, 2200), again);                 // разбирать нечего — ждёт вузек
  sl.worker = m;
  const dock = pick([12, 30]);
  botGo(m, sl.cx + rand(-1.5, 1.5), () => {
    if (sl.res || !(sl.n > 0)) { sl.worker = null; return botWait(m, 400, again); }
    setTimeout(() => {
      if (m.dead || !(sl.n > 0)) { sl.worker = null; return; }
      const from = fkBoxRect(sl, sl.n - 1);
      fkCargoSet(sl, sl.n - 1); sl.worker = null;
      flyParcel("standard", from, handsRect(m.el), 300, null, zone);
    }, 110);
    botBend(m, () => {
      m.el.classList.add("carrying");
      botGo(m, dock + rand(-2, 2), () => botBend(m, () => { m.el.classList.remove("carrying"); botWait(m, rand(800, 2400), again); }), 1);
    });
  }, 0);
}
// Ворота 22 и 23: бусы подъезжают и уезжают сами по себе; вузек привозит туда палеты и габариты.
const sideDocks = { next: 0 };
function sideDockTick(now) {
  if (now < sideDocks.next) return;
  sideDocks.next = now + rand(14000, 26000);
  [...document.querySelectorAll("#zoneOut .dock:not([data-courier])")].forEach(el => {
    if (Math.random() < 0.5) return;
    const open = !el.classList.contains("open");
    if (open) el.querySelector(".plate").textContent = plate();
    el.classList.toggle("open", open);
    el.querySelector(".dock-light").classList.toggle("on", open);
    if (zone === "out") asfx(open ? "shutterUp" : "shutterDown");
  });
}
function openOutDock(n) {
  const el = [...document.querySelectorAll("#zoneOut .dock")].find(d => d.querySelector("span").textContent === String(n));
  if (!el || el.dataset.courier !== undefined && docks.some(d => d.el === el && d.busy)) return;
  if (el.classList.contains("open")) return;
  el.classList.add("open");
  if (zone === "out") asfx("shutterUp");
  setTimeout(() => { el.classList.remove("open"); if (zone === "out") asfx("shutterDown"); }, 1800);
}

/* ---- Выгрузка: прицепы 55–58, наклонные ленты, сборная лента уходит на линию ---- */
const ul = { crew: [], me: null, boxes: 0, next: 0 };
const tdocks = () => [...document.querySelectorAll("#zoneUnload .tdock")];
function initUnload() {
  fkInitCargo();
  ul.crew.forEach(m => { m.dead = true; clearTimeout(m.timer); m.el.remove(); });
  ul.crew = [];
  tdocks().forEach(el => { el.classList.add("open"); el.querySelector(".dock-light").classList.add("on"); });
  // у 55 носят из прицепа на палету, у 56 ставят коробки на наклонную ленту, у 58 — прямо на сборную ленту (стоят за ней)
  [[14, 19.5], [36, null], [80, "belt"]].forEach(([dx, px]) => {
    const m = makeColleague("", px === null ? 28.5 : dx, 1, $("crewUnload"))   /* 1.69: рядом со спуском, а не на нём */;
    m.dock = dx; m.pal = px;
    m.resume = () => unloaderThink(m);
    ul.crew.push(m);
    if (!reduceMotion) m.timer = setTimeout(() => unloaderThink(m), rand(200, 1800));
  });
  unloadPlayer();
}
function unloaderThink(m) {
  if (m.dead) return;
  const again = () => unloaderThink(m);
  if (document.hidden || boss.active || briefing || brk || outro) return botWait(m, 1200, again);
  if (m.pal === null) return botWait(m, rand(1500, 2600), () => { restartClass(m.el, "bend"); inclineBox("i56"); botWait(m, 500, again); });
  if (m.pal === "belt") {
    return botGo(m, m.dock + rand(-1.5, 1.5), () => botBend(m, () => {
      m.el.classList.add("carrying");
      botGo(m, m.dock - rand(3, 6), () => botBend(m, () => { m.el.classList.remove("carrying"); feedBox(m.el); botWait(m, rand(500, 1200), again); }), 0.92);
    }), 1);
  }
  // 1.73: у 55 носят из прицепа на настоящую паллету на полу — она наполняется по коробке, полную забирает вузек
  if (!fkSlotFor("unload", m.dock, true)) return botWait(m, rand(1200, 2000), again);   // все паллеты полные или их везут
  botGo(m, m.dock + rand(-2, 2), () => botBend(m, () => {
    m.el.classList.add("carrying");
    const sl = fkSlotFor("unload", m.dock, true);
    const back = () => botGo(m, m.dock, () => botBend(m, () => { m.el.classList.remove("carrying"); botWait(m, 600, again); }), 1);   // некуда — несёт обратно
    if (!sl) return back();
    sl.worker = m;
    botGo(m, sl.cx + rand(-1, 1), () => {
      if (sl.res || sl.n === null || sl.n >= FK_FULL) { sl.worker = null; return back(); }
      setTimeout(() => {
        if (m.dead) { sl.worker = null; return; }
        const from = handsRect(m.el), to = fkBoxRect(sl, sl.n);
        m.el.classList.remove("carrying");
        flyParcel("standard", from, to, 260, () => { if (sl.n !== null && sl.n < FK_FULL) fkCargoSet(sl, sl.n + 1); sl.worker = null; }, zone);
      }, 120);
      botBend(m, () => botWait(m, rand(300, 900), again));
    }, rand(0, 0.08));
  }), 1);
}
// Ты на выгрузке — стоишь в воротах 57.
function unloadPlayer() {
  const want = state.role === "unload";
  if (want && !ul.me) {
    const el = makeMember("zv-me face-left", hallMan({ ...PLAYER_LOOK, pose: "p1" }), $("crewUnload"));
    const tag = document.createElement("b");
    tag.className = "you-tag";
    el.appendChild(tag);
    ul.me = { el, x: 65, dead: false, timer: 0 };
    el.style.left = "65%";
    setDepth(ul.me, 1);
  } else if (!want && ul.me) { ul.me.el.remove(); ul.me = null; }
  if (ul.me) ul.me.el.querySelector(".you-tag").textContent = nm();
  const d57 = $("dock57");
  if (d57) d57.classList.toggle("mine", want);
}
// Коробка съезжает по наклонной ленте из прицепа и уезжает по сборной ленте на линию.
function inclineBox(which, type) {
  if (reduceMotion || document.hidden || zone !== "unload" || ul.boxes > 12) return;
  const inc = document.querySelector(`#zoneUnload .zv-incline.${which}`), lane = $("feedLane");
  if (!inc || !lane) return;
  const ir = inc.getBoundingClientRect(), lr = lane.getBoundingClientRect();
  if (!ir.width || !lr.width) return;
  ul.boxes++;
  const el = document.createElement("i");
  el.className = `box box-${type || pick(["standard", "standard", "standard", "fragile", "heavy", "express"])} ${sizeClass()}`.trim();
  lane.appendChild(el);
  const bw = el.offsetWidth || 30;
  const x0 = ir.left + ir.width / 2 - lr.left - bw / 2;
  const y0 = ir.top - lr.bottom + 4;
  const endX = lr.width + 12;
  const t1 = 750, t2 = Math.max(400, (endX - x0) / 0.085);
  const a = el.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(.55)`, opacity: 0 },
    { transform: `translate(${x0}px, ${y0 + 4}px) scale(.6)`, opacity: 1, offset: 0.03 },
    { transform: `translate(${x0}px, 0px) scale(.85)`, offset: t1 / (t1 + t2) },
    { transform: `translate(${endX}px, 0px) scale(.85)` }], { duration: t1 + t2, easing: "linear", fill: "forwards" });
  a.onfinish = () => { el.remove(); ul.boxes--; };
}
// Коробка, которую поставили на сборную ленту руками (за лентой стоит грузчик): падает на ролики и едет на линию.
function feedBox(who) {
  if (reduceMotion || document.hidden || zone !== "unload" || ul.boxes > 12) return;
  const lane = $("feedLane");
  if (!lane || !who) return;
  const wr = who.getBoundingClientRect(), lr = lane.getBoundingClientRect();
  if (!wr.width || !lr.width) return;
  ul.boxes++;
  const el = document.createElement("i");
  el.className = `box box-${pick(["standard", "standard", "standard", "fragile", "heavy", "express"])} ${sizeClass()}`.trim();
  lane.appendChild(el);
  const bw = el.offsetWidth || 30;
  const x0 = clamp(wr.left + wr.width / 2 - lr.left - bw / 2, 0, lr.width - bw);
  const endX = lr.width + 12, t2 = Math.max(400, (endX - x0) / 0.085);
  const a = el.animate([
    { transform: `translate(${x0}px, -16px) scale(.8)`, opacity: 0 },
    { transform: `translate(${x0}px, -10px) scale(.84)`, opacity: 1, offset: 0.04 },
    { transform: `translate(${x0 + 4}px, 0px) scale(.85)`, offset: 280 / (280 + t2) },
    { transform: `translate(${endX}px, 0px) scale(.85)` }], { duration: 280 + t2, easing: "linear", fill: "forwards" });
  a.onfinish = () => { el.remove(); ul.boxes--; };
}
// Прицепы у 55, 56 и 58 иногда уезжают пустыми и встают новые.
function unloadTick(now) {
  if (now < ul.next) return;
  ul.next = now + rand(16000, 30000);
  const el = pick(tdocks().filter(d => d.id !== "dock57"));
  if (!el) return;
  el.classList.remove("open");
  el.querySelector(".dock-light").classList.remove("on");
  if (zone === "unload") asfx("shutterDown");
  setTimeout(() => {
    el.querySelector(".plate").textContent = plate();
    el.classList.add("open");
    el.querySelector(".dock-light").classList.add("on");
    if (zone === "unload") asfx("shutterUp");
  }, reduceMotion ? 50 : 4500);
}
// Палеты на полу выгрузки: 0 и 2 — обычные (вузек везёт к ленте), 1 — габарит (прямо в бус).
const zonePal = [true, true, true];
function zonePallet(i, on) {
  zonePal[i] = on;
  const el = document.querySelector(`#bigPallets .p${i + 1}`);
  if (el) el.classList.toggle("gone", !on);
}
// Твой прицеп в воротах 57 уезжает, когда он пуст, и встаёт следующий.
function dock57(state57) {
  const el = $("dock57");
  if (!el) return;
  if (state57 === "leave") { el.classList.remove("open"); el.querySelector(".dock-light").classList.remove("on"); if (zone === "unload") asfx("shutterDown"); }
  else { el.querySelector(".plate").textContent = plate(); el.classList.add("open"); el.querySelector(".dock-light").classList.add("on"); if (zone === "unload") asfx("shutterUp"); }
}
function zoneTick(now) {
  sideDockTick(now);
  unloadTick(now);
  if (zone === "unload" && Math.random() < 0.08) inclineBox(Math.random() < 0.6 ? "i56" : "i57");
}
