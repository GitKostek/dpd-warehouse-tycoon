"use strict";
/* 2.3: «Живой склад» — ты сам ходишь по складу. Вид сбоку, люди нарисованы тем же способом, что бойцы (ftRaster).
   Работа: взял посылку с ленты → отсканировал на посту → отнёс в граду своего города → полную граду толкаешь к воротам.
   Начальник ходит по складу и видит перед собой. Заметил телефон, посиделки, бросок или бег с посылкой — замечание,
   запись камеры (slip) и потом разбор перед боем; три замечания — сразу в бюро.
   Смена при этом идёт как обычно: в 04:00 — перерыв, в 08:00 — домой. Вход: wkStart(), выход: wkStop(). WK === null — не гуляем. */
let WK = null, wkResume = "";
const WK_W = 2480, WK_H = 330, WK_CAP = 8;
const WK_AT = { coffee: 70, office: 262, belt: 470, scan: 610, gr: [770, 900, 1030], sit: 1150, dock: [1370, 1490] };
const WK_COL = ["#d9122f", "#2f7fd6", "#2f9a55"];
const WK_PAY = 17;                                          // одна ходка стоит примерно 14 сканов: дорога занимает время
const wkT = (k, v) => t("wk_" + k, v);
const wkCanOpen = () => !WK && !brk && !briefing && !outro && !rolePick && !boss.active && !boss.exiting && !introActive && !modal.open && !window.DPDNewsOpen && !window.DPDTitle;
const wkOwned = () => [eqHas("cage1"), eqHas("cage2"), eqHas("cage3")].map((v, i) => (v ? i : -1)).filter(i => i >= 0);
const wkHands = () => (state.career >= 3 ? 3 : state.career >= 1 ? 2 : 1);
const wkLives = () => (state.career >= 4 ? 5 : 3);

/* ---- люди: спокойные позы; кадры готовятся один раз и лежат в кэше ---- */
const WKP = {
  stand: ftP({ ln: 0, fa: -3, fe: 9, ba: 5, be: 8, fl: -4, fk: 1, bl: 5, bk: 2 }), stand2: ftP({ ln: 1, fa: -1, fe: 11, ba: 4, be: 10, fl: -4, fk: 3, bl: 5, bk: 4 }),
  hold: ftP({ ln: -3, fa: 34, fe: 62, ba: 40, be: 56, fl: -8, fk: 3, bl: 9, bk: 5 }), clip: ftP({ ln: 1, fa: 20, fe: 84, ba: 6, be: 14, fl: -7, fk: 2, bl: 8, bk: 4 }),
  kick: ftP({ ln: -12, fa: -20, fe: 40, ba: 40, be: 50, fl: 78, fk: 8, bl: -4, bk: 10 }),
  clip2: ftP({ ln: 0, fa: 22, fe: 86, ba: 5, be: 12, fl: -7, fk: 4, bl: 8, bk: 7 }),
  phone: ftP({ ln: 8, hd: 14, fa: 24, fe: 92, ba: 8, be: 20, fl: -7, fk: 2, bl: 10, bk: 6 }), sit: ftP({ ln: 6, fa: 30, fe: 50, ba: 34, be: 40, fl: 84, fk: 82, bl: 78, bk: 80 }),
  cross: ftP({ ln: -2, fa: -16, fe: 112, ba: -4, be: 104, fl: -9, fk: 2, bl: 9, bk: 4 }), fists: ftP({ ln: 4, fa: 52, fe: 84, ba: 74, be: 60, fl: -14, fk: 8, bl: 16, bk: 14 }), five: ftP({ ln: 8, fa: 128, fe: 16, ba: 6, be: 20, fl: -12, fk: 4, bl: 14, bk: 8 }), selfie: ftP({ ln: 2, fa: 78, fe: 22, ba: 8, be: 14 }), nap: ftP({ ln: 0, rot: 62, hd: 8, fa: 6, fe: 62, ba: 14, be: 54, fl: 14, fk: 30, bl: 4, bk: 10 }),
  drink: ftP({ ln: -4, hd: -6, fa: 52, fe: 96, ba: 6, be: 12, fl: -7, fk: 2, bl: 8, bk: 2 }), scan: ftP({ ln: 8, fa: 70, fe: 14, ba: 44, be: 50, fl: -12, fk: 4, bl: 14, bk: 10 }),
  point: ftP({ ln: 6, fa: 94, fe: 2, ba: 4, be: 20, fl: -12, fk: 4, bl: 14, bk: 8 }), cheer: FT_POSE.win, toss: FT_POSE.throw, bend: ftP({ ln: 52, fa: 40, fe: 6, ba: 48, be: 4, fl: -6, fk: 40, bl: 30, bk: 56 })
};
for (let i = 0; i < 8; i++) {
  const w = i / 8 * Math.PI * 2, s = Math.sin(w), c = Math.cos(w), leg = (a, k) => ({ fl: 2 + s * a, fk: 6 + Math.max(0, c) * k, bl: 2 - s * a, bk: 6 + Math.max(0, -c) * k });
  WKP["w" + i] = ftP({ ln: 4, fa: 4 - s * 24, fe: 16, ba: 6 + s * 24, be: 16, ...leg(25, 34) });
  WKP["r" + i] = ftP({ ln: 18, fa: 8 - s * 46, fe: 78, ba: 8 + s * 46, be: 78, ...leg(44, 70), dy: Math.abs(c) * 3 });
  WKP["c" + i] = ftP({ ln: -3, fa: 34, fe: 62, ba: 40, be: 56, ...leg(20, 30) });
  WKP["k" + i] = ftP({ ln: 1, fa: 20, fe: 84, ba: 6 + s * 20, be: 14, ...leg(23, 32) });
  WKP["p" + i] = ftP({ ln: 24, fa: 74, fe: 10, ba: 80, be: 6, ...leg(24, 34) });
}
const WK_CACHE = new Map(); let wkImg = null;
function wkFrame(look, pose, mood, item) {
  const k = [look.id || look.hair, pose, mood, item && (item.near || item)].join("|");
  let c = WK_CACHE.get(k); if (c) return c;
  if (WK_CACHE.size > 700) WK_CACHE.clear();
  c = document.createElement("canvas"); c.width = FT_W; c.height = FT_H;
  const g = c.getContext("2d"); wkImg = wkImg || g.createImageData(FT_W, FT_H);
  ftRaster(wkImg, look, WKP[pose] || FT_POSE[pose], mood, item, false); g.putImageData(wkImg, 0, 0); WK_CACHE.set(k, c); return c;
}
/* ---- склад ---- */
function wkStage() {
  const c = document.createElement("canvas"); c.width = WK_W; c.height = WK_H;
  const g = c.getContext("2d"), F = WK_H - 66, r = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); };
  const sign = (x, y, w, s, bg, fg = "#fff") => { r(x - 1, y - 1, w + 2, 15, "#111018"); r(x, y, w, 13, bg); g.fillStyle = fg; g.font = "700 13px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x + w / 2, y + 7); };
  r(0, 0, WK_W, F, "#535870");
  for (let y = F - 14, i = 0; y > -14; y -= 14, i++) { r(0, y, WK_W, 1, "#454a61"); for (let x = (i % 2) * 15; x < WK_W; x += 30) r(x, y, 1, 14, "#4c5169"); }
  r(0, F - 6, WK_W, 6, "#3a3f54");
  r(0, F, WK_W, WK_H - F, "#74778a"); r(0, F, WK_W, 2, "#2c2f40"); r(0, F + 2, WK_W, 1, "#8f93a6");
  for (let x = 0; x < WK_W; x += 40) r(x, F + 3, 1, WK_H, "#676a7d"); r(0, F + 40, WK_W, 1, "#676a7d");
  for (let x = 340; x < WK_W - 10; x += 22) r(x, F + 34, 14, 3, "#d9a915");
  // 2.10: коридор перед складом, как настоящий: светлая стена, автомат с кофе, двери с иллюминаторами
  r(0, F - 172, 334, 172, "#dedbd2"); for (let x = 0; x < 334; x += 60) r(x, F - 172, 30, 166, "#d3cfc5"); r(0, F - 172, 334, 4, "#111018"); r(0, F - 6, 334, 6, "#5d5f68"); r(330, F - 172, 7, 172, "#111018"); r(331, F - 171, 5, 171, "#3b3f4a"); r(0, F, 334, WK_H - F, "#77736d"); r(0, F, 334, 2, "#2c2f40"); for (let x = 0; x < 334; x += 30) r(x, F + 3, 1, WK_H, "#635f5a"); r(0, F + 20, 334, 1, "#635f5a"); r(0, F + 44, 334, 1, "#635f5a");
  r(26, F - 104, 78, 104, "#111018"); r(27, F - 103, 76, 102, "#1b1e28"); r(30, F - 101, 70, 10, "#f2f7fc"); g.fillStyle = "#2b3040"; g.font = "700 11px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KAWA", 65, F - 95.5);
  [30, 66].forEach((x, k) => { r(x, F - 88, 34, 86, "#23262f"); r(x + 4, F - 84, 26, 22, "#e9eef4"); r(x + 4, F - 84, 26, 6, k ? "#e8c21d" : "#d9122f"); r(x + 13, F - 75, 8, 11, "#fff"); r(x + 12, F - 76, 10, 2, "#8a5c36"); r(x + 4, F - 58, 26, 28, "#0d0f17"); for (let i = 0; i < 5; i++) { r(x + 7, F - 55 + i * 3, 5, 1, "#58b4ff"); r(x + 14, F - 55 + i * 3, 3, 1, "#ff6a6a"); } r(x + 12, F - 40, 9, 9, "#fff"); r(x + 4, F - 25, 26, 20, "#cfe3f4"); });
  r(110, F - 30, 16, 30, "#111018"); r(111, F - 28, 14, 27, "#6f7488"); r(109, F - 33, 18, 5, "#111018"); r(110, F - 32, 16, 3, "#8d93a6");
  [[146, "KUCHNIA"], [244, "BIURO"]].forEach(([x, n]) => { r(x - 4, F - 96, 44, 96, "#111018"); r(x - 3, F - 95, 42, 95, "#3b3f4a"); r(x, F - 92, 36, 92, "#d3a667"); r(x, F - 92, 2, 92, "#e6bf86"); r(x + 33, F - 92, 3, 92, "#b98a4e"); for (let i = -9; i <= 9; i++) { const w = Math.floor(Math.sqrt(86 - i * i)); r(x + 18 - w, F - 74 + i, w * 2 + 1, 1, "#111018"); } for (let i = -6; i <= 6; i++) { const w = Math.floor(Math.sqrt(40 - i * i)); r(x + 18 - w, F - 74 + i, w * 2 + 1, 1, n === "BIURO" ? "#ffe9b0" : "#26304a"); } r(x + 10, F - 56, 16, 20, "#111018"); r(x + 11, F - 55, 14, 18, "#f4f5f2"); r(x + 11, F - 55, 14, 6, "#2f4fa8"); r(x + 28, F - 40, 6, 2, "#8d93a6"); sign(x - 8, F - 114, 52, n, "#f4f5f2", "#15161b"); r(x + 44, F - 74, 12, 6, "#111018"); r(x + 45, F - 73, 10, 4, "#d9122f"); });
  // мост и балки над залом
  r(340, F - 172, WK_W, 7, "#111018"); r(340, F - 171, WK_W, 4, "#c42f2a"); r(340, F - 167, WK_W, 2, "#8e1a1a");
  for (let x = 352; x < WK_W; x += 118) { r(x, F - 165, 6, 165, "#111018"); r(x + 1, F - 165, 4, 165, "#6f7488"); r(x + 1, F - 165, 1, 165, "#9aa0b5"); }
  // лента-приёмник (посылки рисуются живьём)
  r(342, F - 40, 196, 40, "#111018"); r(344, F - 28, 192, 6, "#c42f2a"); for (let x = 352; x < 536; x += 30) r(x, F - 22, 4, 22, "#6f7488");
  r(342, F - 96, 26, 58, "#111018"); r(344, F - 94, 24, 54, "#22263a"); for (let i = 0; i < 4; i++) r(346 + i * 6, F - 94, 4, 38, i % 2 ? "#d9a915" : "#1a1c26");
  sign(400, F - 62, 74, "TAŚMA", "#1b1e2b", "#ffd23a");
  // пост сканирования
  r(574, F - 104, 76, 10, "#111018"); r(576, F - 102, 72, 6, "#f7c01d"); r(576, F - 96, 6, 96, "#111018"); r(577, F - 96, 4, 96, "#d9a915"); r(642, F - 96, 6, 96, "#111018"); r(643, F - 96, 4, 96, "#d9a915"); sign(590, F - 120, 44, "SCAN", "#f7c01d", "#15161b"); r(604, F - 96, 16, 5, "#ff3b52");
  // паллета, на которой сидят
  r(1116, F - 8, 66, 8, "#111018"); r(1117, F - 7, 64, 3, "#a5835a"); r(1117, F - 2, 64, 2, "#a5835a"); r(1118, F - 24, 62, 17, "#111018"); [0, 1, 2].forEach(i => { r(1119 + i * 20, F - 23, 19, 15, i % 2 ? "#b9834c" : "#a9743f"); r(1127 + i * 20, F - 23, 2, 15, "#e0bd86"); });
  r(1194, F - 54, 6, 54, "#111018"); r(1188, F - 70, 18, 18, "#111018"); r(1190, F - 68, 14, 14, "#2c4a42"); r(1193, F - 64, 3, 3, "#ff3b52");
  // ворота
  WK_AT.dock.forEach((x, i) => { r(x - 46, F - 128, 92, 128, "#111018"); r(x - 44, F - 126, 88, 126, "#8d93a6"); r(x - 37, F - 114, 74, 114, "#111018"); r(x - 35, F - 112, 70, 112, "#141a30"); for (let k = 0; k < 28; k++) r(x - 34 + (k * 37 % 68), F - 110 + (k * 53 % 98), 1 + (k % 3 === 0), 1, "#cfdcff"); r(x - 26, F - 74, 52, 66, "#111018"); r(x - 24, F - 72, 48, 62, "#5b1420"); r(x - 24, F - 72, 48, 8, "#f4f5f2"); r(x - 35, F - 8, 70, 8, "#dbe6ff"); sign(x - 13, F - 146, 26, String(24 + i), "#f4f5f2", "#15161b"); for (let y = 0; y < 5; y++) { r(x - 45, F - 40 + y * 8, 5, 4, "#f7c01d"); r(x + 40, F - 40 + y * 8, 5, 4, "#f7c01d"); } });
  // лампы
  for (let x = 60; x < WK_W; x += 150) { r(x + 12, F - 236, 2, 20, "#23263a"); r(x, F - 216, 28, 7, "#111018"); r(x + 2, F - 211, 24, 3, "#fff1c4"); g.globalAlpha = 0.09; g.fillStyle = "#ffe9b0"; g.beginPath(); g.moveTo(x, F - 209); g.lineTo(x + 28, F - 209); g.lineTo(x + 66, F + 50); g.lineTo(x - 38, F + 50); g.fill(); g.globalAlpha = 1; }
  const sh = g.createLinearGradient(0, 0, 0, F); sh.addColorStop(0, "#0b0d18"); sh.addColorStop(0.5, "#0b0d1800"); g.fillStyle = sh; g.fillRect(0, 0, WK_W, F);
  wkeStage(g, F, r); wdStage(g, F, r);
  return { cv: c, F };
}

/* ---- вход и выход ---- */
function wkStart(at, attract) {                              // attract — витрина титульного экрана
  if (!attract && !wkCanOpen()) return;
  if (!["line", "unload", "truck"].includes(at)) at = state.role === "unload" || state.role === "truck" ? state.role : "line";
    careerLook(); if (!attract) RM.line = false;
  const el = document.createElement("div"); el.className = attract ? "ft wk attract" : "ft wk";
  const btn = (k, cls, txt, kb) => `<button type="button" class="ft-b ${cls}" data-k="${k}"><b>${txt}</b><kbd>${kb}</kbd></button>`;
  const arrow = d => `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  el.innerHTML = `<div class="ft-view" id="wkView"><canvas id="wkCv"></canvas><div class="ft-pops" id="wkPops"></div></div>
    <div class="wk-hud"><button type="button" class="wk-exit" id="wkX">${escapeHtml(wkT("exit"))}</button><div class="wk-clock"><b id="wkClock"></b><span id="wkMoney"></span><em id="wkRun" hidden></em></div><div class="wk-rem" id="wkRem" title="${escapeHtml(wkT("rem"))}"></div>
      <div class="wk-map" id="wkMap" aria-hidden="true">${["coffee", "belt", "scan"].map(k => `<i class="st ${k}" style="left:${WK_AT[k] / WK_W * 100}%"></i>`).join("")}${WK_AT.gr.map((x, i) => `<i class="st" style="left:${x / WK_W * 100}%;background:${WK_COL[i]}"></i>`).join("")}${WK_AT.dock.map(x => `<i class="st dk" style="left:${x / WK_W * 100}%"></i>`).join("")}<i class="st fk" style="left:${WK_AT.park / WK_W * 100}%"></i><i class="st rk" style="left:${WK_AT.rack[0] / WK_W * 100}%;width:${(WK_AT.rack[2] - WK_AT.rack[0]) / WK_W * 100}%"></i><i class="st tr" style="left:${WK_AT.edge / WK_W * 100}%"></i><u class="nb"></u><u class="me"></u></div></div>
    <div class="wk-goal" id="wkGoal"></div>
    <div class="wk-ev" id="wkEv" hidden></div>
    <div class="ft-hint" id="wkHint" hidden></div>
    <div class="wk-low"><div class="wk-en" title="${escapeHtml(wkT("energy"))}"><i id="wkEn"></i></div><div class="wk-carry" id="wkCarry"></div><button type="button" class="wk-role" id="wkRole" hidden></button></div>
    <div class="ft-pad" id="wkPad"><div class="ft-move">${btn("l", "mv", arrow("M8 1v10H7V10H6V9H5V8H4V7H3V5h1V4h1V3h1V2h1V1z"), "A")}${btn("r", "mv", arrow("M4 1v10h1V10h1V9h1V8h1V7h1V5H8V4H7V3H6V2H5V1z"), "D")}${btn("u", "run", escapeHtml(wkT("run")), "Shift")}</div>
      <div class="ft-act">${btn("p", "phone", escapeHtml(wkT("phone")), "F")}${btn("e", "act", "", "E")}</div></div>`;
  document.body.appendChild(el); document.body.classList.add("ft-on");
  const info = bossAway() ? bossInfo(state.shiftsDone % 2 ? 1 : 3) : bossInfo(), own = wkOwned().length ? wkOwned() : [0];                 // 2.7: на складе BIELSKO стоит всегда
  WK = { attract: !!attract, el, st: wkStage(), cv: $("wkCv"), g: $("wkCv").getContext("2d"), last: performance.now(), t: 0, raf: 0, keys: new Set(), cam: 300, own, info, shake: 0, parts: [], sus: 0, rem: 0, earned: 0, hintAt: 0, says: [], tap: {}, cover: -99, cups: 3,
    me: { look: FT_LOOK.player, x: 400, vx: 0, dir: 1, ph: 0, st: "idle", t: 0, carry: [], en: 100, crack: 0, push: -1 },
    nb: { look: FT_LOOK[info.id], id: info.id, x: 290, dir: 1, ph: 0, st: "walk", t: 0, to: 900, wait: 0, spd: { norbid: 34, kacper: 46, marcin: 26 }[info.id], see: { norbid: 175, kacper: 150, marcin: 215 }[info.id] },
    gr: [0, 1, 2].map(i => ({ i, n: own.includes(i) ? Math.floor(rand(1, 5)) : 0, x: WK_AT.gr[i], on: own.includes(i), away: 0, dx: 0 })), belt: [], beltAt: 0, crew: [] };
  for (let i = 0; i < 3; i++) wkBelt(true);
  [1, 0, 2, 3].map(frSlot).concat(isLite() || frCount() ? [] : [WK_CREW[FR_N + 4]]).forEach((look, i) => WK.crew.push({ look, x: rand(350, 1300), dir: 1, ph: Math.random() * 8, st: "idle", t: 0, wait: rand(0.2, 3), job: "", box: false, dy: 5 + i * 2.5 }));
  WK.crew[0].friend = true; brInit(); frInit();                         // 2.6: первые четверо — твоя бригада
  wkSize(); window.addEventListener("resize", wkSize);
  window.addEventListener("keydown", wkKey, true); window.addEventListener("keyup", wkKeyUp, true); window.addEventListener("blur", wkBlur);
  $("wkPad").addEventListener("pointerdown", wkDown); $("wkPad").addEventListener("contextmenu", e => e.preventDefault());
  window.addEventListener("pointermove", wkMove); window.addEventListener("pointerup", wkUp); window.addEventListener("pointercancel", wkUp);
  $("wkX").addEventListener("click", () => { const buy = $("wkX").classList.contains("has") || (tourOn() && state.tour > 2); if (tourOn() && state.tour > 2) tourEnd(); wkStop(); if (buy) { if (mobileTabs()) setTab("upg"); else document.querySelector('[data-tab-btn="upg"]')?.click(); } });
  $("wkMap").addEventListener("click", e => { if (!WK) return; const b = $("wkMap").getBoundingClientRect(); WK.me.auto = clamp((e.clientX - b.left) / b.width * WK_W, 60, 2020); });
  $("wkRole").addEventListener("click", wkTakeRole);
  wkRem(); wkCarryUi(); if (!attract) sfx("door"); wkHint(wkT(at === "line" ? "h_start" : "h_start_" + at), 4600); wkeInit(); wdInit(at); if (!attract) nightInit(); else { WK.evAt = 1e9; $("wkHint").hidden = true; WK.me.auto = 1850; } wkSize();
  WK.raf = requestAnimationFrame(wkLoop); requestRender();
}
function wkStop() {
  if (!WK) return;
  const e = WK.earned, show = WK.attract; cancelAnimationFrame(WK.raf);
  window.removeEventListener("resize", wkSize); window.removeEventListener("keydown", wkKey, true); window.removeEventListener("keyup", wkKeyUp, true); window.removeEventListener("blur", wkBlur);
  window.removeEventListener("pointermove", wkMove); window.removeEventListener("pointerup", wkUp); window.removeEventListener("pointercancel", wkUp);
  WK.el.remove(); document.body.classList.remove("ft-on"); WK = null; WK_PTR.clear();
  LIVE.lastScan = LIVE.lastScan && performance.now(); roleLast = performance.now();
  if (e > 0) toast(wkT("sum", { m: money(e), n: state.walkBest }));
  if (!show) { if (!brk) { RM.room = "hall"; RM.me.x = 170; roomSpots(); } save(false); } requestRender(); roomSync();
}
function wkSize() {
  if (!WK) return;
  const v = $("wkView"), w = v.clientWidth, h = v.clientHeight, dpr = window.devicePixelRatio || 1;
  let k = Math.max(w < h * 1.05 ? w / 190 : h / 215, h / WK_H); k = Math.max(1, Math.round(k * dpr) / dpr);
  WK.k = k; WK.VW = Math.min(WK_W, Math.ceil(w / k)); WK.VH = Math.ceil(h / k); WK.cv.width = WK.VW; WK.cv.height = WK.VH; WK.cv.style.width = `${WK.VW * k}px`; WK.cv.style.height = `${WK.VH * k}px`;
  WK.fl = Math.round(WK.VH - Math.max(34, h > 420 && w < 801 ? 104 / k : 34)); WK.cam = clamp(WK.me.x - WK.VW / 2, 0, WK_W - WK.VW);
}

/* ---- ввод ---- */
const WK_MAP = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ShiftLeft: "u", ShiftRight: "u", KeyE: "e", Space: "e", Enter: "e", ArrowUp: "e", KeyF: "p", KeyP: "p" };
function wkPress(k) { if (!WK || WK.dlg || WK.keys.has(k)) return; WK.keys.add(k); if (k === "l" || k === "r") WK.me.auto = null; if (k === "e") wkAct(); if (k === "p") { if (WK.me.drive) wdHorn(); else wkPhone(); } if (k === "u" && WK.me.drive) wdForks(); }
function wkKey(e) {
  if (WK && WK.dlg && !modal.open) { frDlgKey(e); return; }
  if (!WK || WK.attract || modal.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Escape") { e.preventDefault(); e.stopPropagation(); wkStop(); return; }
  if (e.code === "KeyR" && !$("wkRole").hidden) { e.preventDefault(); e.stopPropagation(); wkTakeRole(); return; }
  if (e.code === "Tab") return;
  e.stopPropagation();
  const k = WK_MAP[e.code]; if (!k) return; e.preventDefault(); if (!e.repeat) wkPress(k);
}
function wkKeyUp(e) { const k = WK_MAP[e.code]; if (WK && k) WK.keys.delete(k); }
function wkBlur() { if (WK) WK.keys.clear(); }
const WK_PTR = new Map();
function wkHold(id, b) {
  const p = WK_PTR.get(id); if (p === b) return;
  if (p) { p.classList.remove("on"); if (WK) WK.keys.delete(p.dataset.k); }
  WK_PTR.set(id, b || null); if (b) { b.classList.add("on"); wkPress(b.dataset.k); }
}
function wkDown(e) { e.preventDefault(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); wkHold(e.pointerId, e.target.closest(".ft-b")); }
function wkMove(e) { if (!WK || !WK_PTR.has(e.pointerId)) return; const p = WK_PTR.get(e.pointerId), b = ftBtnAt(e); if (b && b.classList.contains("mv") && (!p || p.classList.contains("mv"))) wkHold(e.pointerId, b); }
function wkUp(e) { if (WK_PTR.has(e.pointerId)) { wkHold(e.pointerId, null); WK_PTR.delete(e.pointerId); } }

/* ---- подписи ---- */
function wkHint(txt, ms = 2600) { const h = $("wkHint"); h.textContent = txt; h.hidden = false; clearTimeout(WK.hintT); WK.hintT = setTimeout(() => { h.hidden = true; }, ms); }
function wkPop(txt, x, y, cls = "") { const e = document.createElement("b"); e.className = cls; e.textContent = txt; e.style.left = `${clamp((x - WK.cam) * WK.k, 50, WK.VW * WK.k - 50)}px`; e.style.top = `${(WK.fl - y) * WK.k}px`; $("wkPops").appendChild(e); setTimeout(() => e.remove(), 800); }
function wkSay(who, txt, ms = 2200) { const old = WK.says.find(s => s.who === who); if (old) { old.el.remove(); WK.says.splice(WK.says.indexOf(old), 1); } const el = document.createElement("span"); el.className = who.look && who.look.fr === "vol" ? "wk-say loud" : "wk-say"; el.textContent = fillName(txt); $("wkPops").appendChild(el); WK.says.push({ who, el, end: WK.t + ms / 1000 }); }
function wkRem() { $("wkRem").innerHTML = Array.from({ length: wkLives() }, (_, i) => `<i class="${i < WK.rem ? "on" : ""}"></i>`).join(""); }
function wkCarryUi() {
  const c = WK.me.carry, tk = wdTicket(); if (tk) { $("wkCarry").innerHTML = tk; return; }
  $("wkCarry").innerHTML = c.length ? c.map(p => `<div class="wk-tk t-${p.type}"><b>${p.raw ? escapeHtml(wkT("raw")) : p.scan ? (p.type === "lost" ? p.index : SCAN_CITY[p.city][0]) : escapeHtml(wkT("unscan"))}</b><small>${escapeHtml(wkT("t_" + p.type))}</small>${p.type === "express" ? `<i class="tm"><s></s></i>` : ""}</div>`).join("") : `<div class="wk-tk none">${escapeHtml(wkT("hands", { n: wkHands() }))}</div>`;
}
function wkBelt(full) {
  if (WK.belt.length >= 4 || !WK.own.length) return;
  let x = Math.random() * 100; const type = Object.keys(SCAN_ODDS).find(k => (x -= SCAN_ODDS[k]) < 0) || "standard", city = pick(WK.own);
  WK.belt.push({ type, city, index: cityIndex(city), x: full ? 520 - WK.belt.length * 34 : 356, scan: false, left: 26, run: 0 });
}
function wkDust(x, y, n, k) { for (let i = 0; i < (reduceMotion ? 3 : n); i++) WK.parts.push({ k, x, y, vx: rand(-70, 70), vy: rand(20, 120), t: 0, life: rand(0.3, 0.7) }); }

/* ---- что можно сделать здесь ---- */
function wkOption() {
  const m = WK.me, x = m.x, near = (a, d = 24) => Math.abs(x - a) < d;
  if (m.push >= 0) return near(WK_AT.dock[0], 30) || near(WK_AT.dock[1], 30) ? ["ship"] : ["letgo"];
  if (m.st === "sit") return ["up"];
  const wd = wdOption(); if (wd || m.drive) return wd; if (m.st === "down" || m.x > 1660) return null;
  const ev = wkeOption() || brOption(); if (ev) return ev;
  const top = m.carry[m.carry.length - 1], g = WK.gr.find(q => q.on && !q.away && near(q.x, 34));
  const fr = WK.crew.find(c => c.friend);
  if (m.carry.some(p => !p.scan) && near(WK_AT.scan, 34)) return ["scan"];
  if (g && m.carry.length && m.carry.some(p => p.scan)) { const p = m.carry.find(q => q.scan && q.city === g.i) || m.carry.find(q => q.scan && q.type === "lost"); if (p && g.n < WK_CAP) return ["put", g, p]; }
  if (g && (g.n >= WK_CAP || wkeReady(g)) && !m.carry.length) return ["push", g];
  if (Math.abs(x - 505) < 52 && m.carry.length < wkHands() && WK.belt.some(p => p.x > 430)) return ["take"];
  if (top && top.scan && top.type !== "lost") { const q = WK.gr.find(q => q.on && !q.away && q.i === top.city && q.n < WK_CAP && (q.x - x) * m.dir > 34 && (q.x - x) * m.dir < 130); if (q) return ["throw", q, top]; }
  if (near(WK_AT.coffee, 34) && !m.carry.length) return [WK.cups > 0 ? "coffee" : "nocup"];
  if (near(WK_AT.sit, 34) && !m.carry.length) return ["sit"];
  const fo = frOption(); if (fo) return fo;
  if ((state.career >= 2 || brOn(1)) && !m.carry.length && near(fr.x, 30) && WK.t - WK.cover > 60) return ["cover", fr];
  return null;
}
function wkRoleHere() {
  const x = WK.me.x, near = (a, d) => Math.abs(x - a) < d; if (WK.me.carry.length || WK.me.push >= 0 || WK.me.drive) return "";
  const r = near(WK_AT.scan, 34) ? "scan" : WK_AT.gr.some(a => near(a, 34)) ? "sort" : "";
  return r && roleOpen(r) ? r : "";
}
function wkTakeRole() {
  const r = wkRoleHere(); if (!r) return;
  wkStop(); const changed = r !== state.role; setRole(r); if (changed) { retargetTasks(); toast(t("toast_role", { r: t("role_" + r) })); }
  save(false); requestRender();
}
function wkPhone() {
  const m = WK.me; if (m.carry.length || m.push >= 0) { wkHint(wkT("h_busy")); return; }
  m.st = m.st === "phone" ? "idle" : "phone"; m.t = 0; if (m.st === "phone") sfx("tick");
}
function wkAct() {
  const m = WK.me; if (m.busy > 0 || m.st === "down") return;
  if (m.st === "phone") m.st = "idle";
  const o = wkOption(); if (!o) { if (m.carry.length && m.carry.some(p => !p.scan) && WK.gr.some(g => g.on && Math.abs(g.x - m.x) < 34)) { wkHint(wkT("h_scanfirst")); sfx("block"); } return; }
  const [k, g, p] = o; m.auto = null;
  if (["drive", "nodrive", "off", "forks", "fkup", "fkdown", "fkgr", "fkship", "prop", "grab", "pick2", "lay", "toss"].includes(k)) { wdAct(k, g); return; }
  if (["take", "scan", "put", "throw", "push"].includes(k)) WK.job = "line";
  if (k === "brew" || k === "give" || k === "boost") { brAct(k); return; }
  if (k === "talk") { frTalkOpen(g); return; }
  if (k === "wake" || k === "listen" || k === "five" || k === "join" || k === "prank") { frAct(k); return; }
  if (k === "kick" || k === "pickup") { wkeAct(k); return; }
  if (k === "take") { const b = WK.belt.filter(q => q.x > 430).sort((a, c) => Math.abs(a.x - m.x) - Math.abs(c.x - m.x))[0]; WK.belt.splice(WK.belt.indexOf(b), 1); m.carry.push(b); m.pose = "bend"; m.busy = 0.18; sfx("throw"); wkCarryUi(); }
  if (k === "scan") { m.carry.forEach(q => { q.scan = true; q.raw = false; }); m.pose = "scan"; m.busy = 0.22; m.dir = 1; sfx("scan"); WK.beam = 0.35; wkCarryUi(); }
  if (k === "put" || k === "throw") {
    m.carry.splice(m.carry.indexOf(p), 1);
    if (k === "throw") {
      m.pose = "toss"; m.busy = 0.3; sfx("throw"); WK.fly = { p, g, x: m.x + m.dir * 14, y: 52, x1: g.x, t: 0 }; WK.sin = { id: "throw", t: 0.9 }; wkCarryUi(); return;
    }
    m.pose = "scan"; m.busy = 0.18; m.dir = g.x >= m.x ? 1 : -1; wkPut(p, g);
  }
  if (k === "push") { m.push = g.i; m.dir = 1; sfx("engine"); wkHint(wkT("h_push")); }
  if (k === "letgo") { const q = WK.gr[m.push]; m.push = -1; q.back = true; }
  if (k === "ship") wkShip();
  if (k === "sit") { m.st = "sit"; m.t = 0; m.x = WK_AT.sit; wkHint(wkT("h_sit")); }
  if (k === "up") m.st = "idle";
  if (k === "coffee") { WK.cups--; m.st = "drink"; m.t = 0; sfx("door"); }
  if (k === "nocup") { wkHint(wkT("h_nocup")); sfx("block"); }
  if (k === "cover") { WK.cover = WK.t; g.st = "cover"; g.t = 0; g.say = 0; wkSay(g, frSay(g, "cover") || wkT("s_cover")); wkHint(wkT("h_cover"), 3200); sfx("whistle"); }
}
function wkPut(p, g) {
  const m = WK.me;
  if (p.city !== g.i) { wkPop(t("sc_wrong"), g.x, 96, "bad"); sfx("fail"); state.complaints++; wkRunBreak(); WK.sin = { id: "cage", t: 1.2 }; wkCarryUi(); return; }
  g.n++;
  const late = p.type === "express" && p.left <= 0, reward = SCAN_PAY[p.type] * basePay() * WK_PAY * (late ? 0.4 : 1) * wkMult(), pp = PARCELS.find(q => q.id === p.type);
  wkRunUp(); WK.earned += reward; state.walkParcels++; tourDid("line"); roleCredit(p.type, reward, pp.xp * 4, null, false);
  wkPop(`+${money(reward)}`, g.x, 96, p.type === "standard" ? "" : "good"); wkDust(g.x, 34, 5, "dust"); sfx("buy"); wkCarryUi();
  if (g.n >= WK_CAP) { wkHint(wkT("h_full", { c: SCAN_CITY[g.i][0] }), 3200); sfx("bell"); }
  void m;
}
function wkShip(i = WK.me.push) {
  const m = WK.me, g = WK.gr[i], reward = basePay() * 260 * (g.n / WK_CAP) * wkMult(); m.push = -1; g.n = 0; g.away = 5; g.dx = 0; g.back = false;
  WK.earned += reward; state.walkGradas++; earn(reward); addXP(40); if (!m.drive) { m.st = "cheer"; m.t = 0; }
  wkPop(`+${money(reward)}`, m.x, 104, "good"); sfx("win"); wkDust(m.x + 20, 20, 12, "dust"); checkAchievements(); requestRender(); wkeShip(g);
  { const c = pick(WK.crew.filter(q => q.look.fr && q.st !== "nap")) || WK.crew[0]; wkSay(c, frSay(c, "ship") || pick(wkT("s_ship").split("|"))); };
}

/* ---- начальник видит ---- */
function wkSins(dt) {
  if (state.fin.on) { WK.sus = 0; WK.seen = false; return; }   // последняя ночь: никто не следит
  const m = WK.me, n = WK.nb;
  let sin = m.st === "phone" ? "phone" : m.st === "sit" ? "sit" : (m.run && m.carry.length) ? "run" : "";
  if (WK.sin) { WK.sin.t -= dt; sin = WK.sin.id; if (WK.sin.t <= 0) WK.sin = null; }
  const dx = (m.x - n.x) * n.dir, covered = WK.t - WK.cover < 12 && WK.crew.some(c => c.friend && c.st === "cover" && c.held);
  const seen = !covered && !(n.away > WK.t) && n.st !== "tell" && dx > -14 && dx < n.see;
  WK.seen = seen && !!sin;
  const fast = { throw: 2.4, cage: 2.2, phone: 1.15, sit: 1.25, run: 0.7, bump: 3, crush: 2.2 }[sin] || 0;
  if (WK.seen) WK.sus = Math.min(1, WK.sus + dt * fast * (dx < 70 ? 1.5 : 1) * (careerOrder() === "calm" ? 0.5 : 1)); else WK.sus = Math.max(0, WK.sus - dt * 0.35);
  if (WK.seen && WK.sus > 0.15 && !n.warned) { n.warned = true; sfx("tick"); wkSay(n, wkT("s_hm"), 900); }
  if (WK.sus === 0) n.warned = false;
  if (WK.sus >= 1) wkCaught(sin);
}
function wkCaught(sin) {
  const m = WK.me, n = WK.nb; WK.sus = 0; WK.sin = null; WK.rem++; wkRunBreak(); { const f = Math.min(state.money * 0.03, basePay() * 160); if (f >= 1) { state.money -= f; WK.earned -= f; setTimeout(() => WK && wkPop(`−${money(f)}`, WK.me.x, 84, "bad"), 500); } } n.warned = false; n.st = "tell"; n.t = 0; n.dir = m.x >= n.x ? 1 : -1; if (m.st === "phone" || m.st === "sit") m.st = "idle";
  slip({ run: "throw" }[sin] || sin); WK.shake = 4; sfx("alarm"); if (window.DPDVibe) window.DPDVibe.buzz(50);
  wkSay(n, wkT("c_" + sin), 2600); wkRem(); wkPop(wkT("caught"), m.x, 104, "bad");
  if (WK.rem >= wkLives()) WK.toOffice = 2.4; else wkHint(wkT("h_rem", { n: wkLives() - WK.rem }), 3000);
}
function wkOffice() {
  const can = bossOpen() && performance.now() >= boss.cooldownUntil, at = WK.job; wkStop();
  if (can) { startBoss(); wkResume = at; } else { const fine = Math.min(state.money * 0.06, basePay() * 1500); state.money = Math.max(0, state.money - fine); toast(wkT("fine", { m: money(fine) })); sfx("fail"); requestRender(); wkGo(at); }
}

/* ---- кадр ---- */
function wkMe(dt) {
  const m = WK.me, K = WK.keys; if (wdMe(dt)) return; m.t += dt; if (m.busy > 0) m.busy -= dt;
  let d = (K.has("r") ? 1 : 0) - (K.has("l") ? 1 : 0); if (!d && m.auto) { d = Math.abs(m.auto - m.x) < 6 ? 0 : m.auto > m.x ? 1 : -1; if (!d) m.auto = null; }
  const free = !(m.busy > 0) && WK.nb.st !== "tell2";
  if (d && (m.st === "phone" || m.st === "sit" || m.st === "drink" || m.st === "cheer")) m.st = "idle";
  if (m.st === "drink") { m.en = Math.min(100, m.en + 26 * dt); if (m.t > 2.2) m.st = "idle"; }
  if (m.st === "cheer" && m.t > 1) m.st = "idle";
  const heavy = m.carry.filter(p => p.type === "heavy").length, moving = d && free && m.st === "idle";
  m.run = !!(moving && (K.has("u") || (m.auto && !m.carry.length && !WK.attract)) && m.push < 0 && m.en > 8);
  let v = m.push >= 0 ? 64 : m.run ? 138 : 82; v *= heavy ? 0.72 : 1; if (m.en < 12) v *= 0.62;
  m.vx = moving ? d * v : 0; if (moving && m.push < 0) m.dir = d;
  if (m.push >= 0) m.vx = Math.max(m.push >= 0 && d < 0 ? 0 : m.vx, 0);
  m.x = clamp(m.x + m.vx * dt, 20, Math.max(20, m.push >= 0 ? WK_AT.dock[0] + 40 : m.vx > 0 || m.x > WK_AT.edge - 10 ? Math.max(wdLimit(m.x + m.vx * dt), Math.min(m.x, wdLimit(9999))) : WK_W)); m.ph += Math.abs(m.vx) * dt * (m.run ? 0.115 : 0.15);
  if (m.push >= 0) { const g = WK.gr[m.push]; g.dx = m.x + 34 - g.x; if (m.x > WK_AT.dock[0] + 6 && m.x < WK_AT.dock[0] + 30) wkShip(); }
  const can = state.energyBuff ? 0.5 : 1;         // 2.10: банка из автомата
  m.en = clamp(m.en + dt * (m.run ? -9 * can : moving ? -can * (frHere("amir") ? 0.8 : 1) * (m.carry.length || m.push >= 0 ? 1.6 + heavy : 0.5) : m.st === "phone" ? 7 : m.st === "sit" ? 13 : 2.2), 0, 100);
  for (const p of m.carry) {
    if (p.type === "express") p.left -= dt;
    if (p.type === "fragile" && m.run) { p.run += dt; if (p.run > 0.5 && !p.warn) { p.warn = true; wkPop(wkT("careful"), m.x, 100, "bad"); sfx("block"); } if (p.run > 1.3) { m.carry.splice(m.carry.indexOf(p), 1); wkPop(t("sc_broke"), m.x, 96, "bad"); wkDust(m.x, 40, 14, "box"); sfx("fail"); state.complaints++; wkRunBreak(); WK.sin = { id: "crush", t: 1.2 }; wkCarryUi(); break; } }
  }
}
function wkBoss(dt) {
  const n = WK.nb; n.t += dt; wkeBoss(n, dt);
  if (n.st === "tell") { const dx = WK.me.x - n.x; n.dir = dx >= 0 ? 1 : -1; const go = Math.abs(dx) > 44; n.vx = go ? n.dir * 74 : 0; n.x += n.vx * dt; n.ph += Math.abs(n.vx) * dt * 0.15; if (n.t > 2.6) { n.st = "walk"; n.to = WK.me.x > 1300 ? pick([1200, 1660]) : pick([290, 1300]); n.t = 0; } return; }
  const fr = WK.crew.find(c => c.friend && c.st === "cover" && c.held); if (fr) { n.vx = 0; n.dir = fr.x >= n.x ? 1 : -1; return; }
  if (WK.seen) { n.vx = 0; return; }                       // присматривается
  if (n.wait > 0) { n.wait -= dt; n.vx = 0; if (n.turn > 0 && n.wait < n.turn) { n.dir *= -1; n.turn = 0; } return; }
  const dx = n.to - n.x; if (Math.abs(dx) < 4) { n.wait = rand(1.8, 4.2); n.turn = Math.random() < 0.6 ? n.wait * 0.5 : 0; let pts = [290, 540, 700, 835, 965, 1110, 1330, 1450, 1660, 1790, 1900, 2000].filter(p => Math.abs(p - n.x) > 100); const by = pts.filter(p => Math.abs(p - WK.me.x) < 520); if (by.length && Math.random() < 0.65) pts = by; n.to = pick(pts); n.vx = 0; return; }
  if (n.dodge > 0) { n.vx = 0; return; }
  n.dir = dx > 0 ? 1 : -1; n.vx = n.dir * n.spd * (n.away > WK.t ? 2.2 : 1); n.x += n.vx * dt; n.ph += Math.abs(n.vx) * dt * 0.17;
}
function wkCrewStep(c, dt) {
  if (frCrew(c, dt) || wdCrew(c, dt)) return;
  c.t += dt; const n = WK.nb, near = Math.abs(n.x - c.x) < 150 && (c.x - n.x) * n.dir > -20;
  const walk = (to, v) => { const dx = to - c.x; if (Math.abs(dx) < 3) return true; c.dir = dx > 0 ? 1 : -1; c.x += c.dir * v * dt; c.mv = true; c.ph += v * dt * 0.16; return false; };
  c.mv = false;
  if (c.st === "cover") { const side = c.x < n.x ? -40 : 40; if (!c.held) { if (walk(n.x + side, 120)) { c.held = true; c.t = 0; } } else { c.dir = n.x >= c.x ? 1 : -1; if (c.t > (c.say || 0)) { c.say = c.t + 3.2; wkSay(c, pick(wkT("s_talk").split("|")), 2600); } } if (WK.t - WK.cover > 12) { c.st = "idle"; c.held = false; c.wait = 1; } return; }
  if (c.st === "slack") { if (near) { c.st = "idle"; c.wait = 0; if (Math.random() < 0.5) wkSay(c, frSay(c, "shh") || wkT("s_shh"), 1600); } else if (c.t > c.wait) c.st = "idle"; return; }
  if (c.wait > 0) { c.wait -= dt; return; }
  if (!c.job) { if (Math.random() < 0.3 && !near) { c.st = "slack"; c.kind = Math.random() < 0.7 ? "phone" : "drink"; c.t = 0; c.wait = rand(3, 7); return; } c.job = "take"; c.to = rand(440, 520); }
  if (walk(c.to, (c.box ? 52 : 60) * (c.br === 2 && brOn(2) ? 1.6 : 1))) {
    if (c.job === "take") { c.box = true; c.job = "put"; const i = pick(WK.own); c.gi = i; c.to = WK.gr[i].x + rand(-14, 14); c.wait = 0.4; }
    else { const g = WK.gr[c.gi]; if (g.on && !g.away && g.n < WK_CAP && WK.me.push !== g.i && Math.random() < (c.br === 2 && brOn(2) ? 1 : 0.5)) g.n++; c.box = false; c.job = ""; c.wait = rand(0.5, 2.5); if (Math.random() < 0.18) wkSay(c, frSay(c, "idle") || pick(wkT("s_crew").split("|")), 2800); }
  }
}
function wkTarget() {                                        // куда показывает стрелка
  const ev = wkeTarget(); if (ev !== null && !WK.me.drive) return ev; const wd = wdTarget(); if (wd !== undefined) return wd;
  const m = WK.me; if (m.push >= 0) return WK_AT.dock[0]; const full = WK.gr.find(g => g.on && !g.away && g.n >= WK_CAP);
  if (m.carry.some(p => !p.scan)) return m.carry.length < wkHands() && Math.abs(m.x - 505) < 52 && WK.belt.some(p => p.x > 430) ? null : WK_AT.scan;
  const p = m.carry[m.carry.length - 1]; if (p) return p.type === "lost" ? null : WK.gr[p.city].away ? null : WK.gr[p.city].x; return full ? full.x : 505;
}
function wkLoop(now) {
  if (!WK) return;
  WK.raf = requestAnimationFrame(wkLoop);
  const dt = clamp((now - WK.last) / 1000, 0, 0.05); WK.last = now;
  if (brk || outro || briefing || boss.active) { const at = WK.job; wkStop(); wkResume = brk || boss.active ? at : ""; return; }
  if (document.hidden || modal.open || AC.check || WK.dlg) return;
  WK.t += dt; lastInput = Date.now();
  const m = WK.me;
  wkMe(dt); if (!WK) return; wkBoss(dt); wdStep(dt); brStep(dt); frStep(dt); WK.crew.forEach(c => wkCrewStep(c, dt));
  const jam = WK.ev && WK.ev.k === "jam"; wkeStep(dt); WK.beltAt -= jam ? 0 : dt; if (WK.beltAt <= 0) { WK.beltAt = rand(1.4, 3) * (WK.night === "friday" ? 0.45 : 1); wkBelt(); }
  if (!jam) WK.belt.forEach((p, i) => { const lim = i ? WK.belt[i - 1].x - 32 : 522; p.x = Math.min(p.x + 46 * dt, Math.max(p.x, lim)); });
  WK.gr.forEach(g => { if (g.away > 0) { g.away -= dt; if (g.away < 0) g.away = 0; } if (g.back) { g.dx -= 90 * dt; if (g.dx <= 0) { g.dx = 0; g.back = false; } } });
  if (WK.fly) { const f = WK.fly; f.t += dt / 0.5; if (f.t >= 1) { WK.fly = null; if (f.p.type === "fragile") { wkPop(t("sc_broke"), f.g.x, 96, "bad"); wkDust(f.g.x, 34, 14, "box"); sfx("fail"); state.complaints++; wkRunBreak(); } else wkPut(f.p, f.g); } }
  wkSins(dt); if (!WK) return;
  if (WK.toOffice > 0) { WK.toOffice -= dt; if (WK.toOffice <= 0) { wkOffice(); return; } }
  if (WK.beam > 0) WK.beam -= dt; if (WK.shake > 0) WK.shake = Math.max(0, WK.shake - 14 * dt);
  for (const p of WK.parts) { p.t += dt; p.x += p.vx * dt; p.vy -= 340 * dt; p.y = Math.max(1, p.y + p.vy * dt); } WK.parts = WK.parts.filter(p => p.t < p.life);
  wkDraw();
  const o = wkOption(), a = WK.el.querySelector(".act"), lab = o ? wkT("a_" + o[0]) : "—", hot = !!o && o[0] === "forks"; WK.el.querySelector(".run").classList.toggle("lit", hot); if (a.dataset.l !== lab) { a.dataset.l = lab; a.firstChild.textContent = lab; a.classList.toggle("off", !o || o[0] === "letgo" || o[0] === "off" || o[0] === "nodrive" || o[0] === "nocup"); a.classList.toggle("risk", !!o && (o[0] === "throw" || o[0] === "toss" || o[0] === "sit")); }
  WK.el.querySelector(".phone").classList.toggle("lit", m.st === "phone");
  const r = wkRoleHere(), rb = $("wkRole"); if (rb.dataset.r !== r) { rb.dataset.r = r; rb.hidden = !r; if (r) rb.textContent = wkT("role", { r: t("role_" + r) }); }
  $("wkEn").style.width = `${m.en}%`; $("wkEn").classList.toggle("low", m.en < 25);
  const mp = $("wkMap"); mp.querySelector(".me").style.left = `${m.x / WK_W * 100}%`; mp.querySelector(".nb").hidden = !!WK.nb.hide; mp.querySelector(".nb").style.left = `${WK.nb.x / WK_W * 100}%`;
  const ck = gameClock(), cE = $("wkClock"); if (cE.textContent !== ck) { cE.textContent = ck; $("wkMoney").textContent = `+${money(WK.earned)}`; }
  m.carry.forEach((p, i) => { if (p.type === "express") { const s = $("wkCarry").children[i]?.querySelector(".tm s"); if (s) s.style.width = `${clamp(p.left / 26 * 100, 0, 100)}%`; } });
  WK.says = WK.says.filter(s => { if (WK.t > s.end) { s.el.remove(); return false; } const x = (s.who.x - WK.cam) * WK.k; s.el.style.left = `${clamp(x, 94, WK.VW * WK.k - 94)}px`; s.el.style.top = `${(WK.fl - 102 - (s.who.dy || 0)) * WK.k}px`; s.el.style.visibility = x < -60 || x > WK.VW * WK.k + 60 ? "hidden" : ""; return true; });
}
function wkPerson(p, pose, mood, item, dy = 0) {
  const g = WK.g, X = Math.round(p.x - WK.camR), Y = WK.fl + 3 - FT_FLOOR - Math.round(dy); if (X < -70 || X > WK.VW + 70) return;
  g.fillStyle = "#0c0e1a55"; g.fillRect(X - 13, WK.fl + 1 - Math.round(dy), 26, 3); g.fillRect(X - 9, WK.fl - Math.round(dy), 18, 5);
  const f = wkFrame(p.look, pose, mood, item); if (p.dir < 0) { g.save(); g.translate(X, 0); g.scale(-1, 1); g.drawImage(f, -FT_CX, Y); g.restore(); } else g.drawImage(f, X - FT_CX, Y);
}
function wkBox(x, y, type, s = 0) {
  const g = WK.g, F = (a, b, c, d, q) => { g.fillStyle = q; g.fillRect(Math.round(a), Math.round(b), c, d); }, w = 20 + s, h = 17, X = x - w / 2, Y = y - h, q = type === "heavy" ? ["#7a4f2e", "#a5713e"] : ["#c08a50", "#e8c890"];
  F(X - 1, Y - 1, w + 2, h + 2, "#14151f"); F(X, Y, w, h, q[0]); F(X, Y, w, 2, "#dcae76"); F(X + w / 2 - 1, Y, 3, h, q[1]);
  const c = { fragile: "#1c7fb8", express: "#ff7a1c", lost: "#5b3fa8", heavy: "#15161b" }[type]; if (c) F(X + 1, Y + h - 7, 8, 6, c); else F(X + 2, Y + h - 6, 6, 4, "#f4f5f2");
}
function wkDraw() {
  const g = WK.g, m = WK.me, n = WK.nb, look = m.x + (m.dir * 22);
  WK.cam += (clamp(look - WK.VW / 2, 0, WK_W - WK.VW) - WK.cam) * 0.09; WK.camR = Math.round(WK.cam + (WK.shake && !reduceMotion ? rand(-1, 1) * WK.shake : 0));
  const cx = WK.camR, fl = WK.fl, F = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(Math.round(x - cx), Math.round(y), w, h); }, base = fl - 16;
  g.fillStyle = "#0b0d18"; g.fillRect(0, 0, WK.VW, WK.VH); g.drawImage(WK.st.cv, -cx, base - WK.st.F); if (WK.VH > base + 66) F(cx, base + 66, WK.VW, WK.VH, "#74778a");
  // лента
  F(344, base - 39, 192, 10, "#8d93a6"); for (let x = 344 + (WK.ev && WK.ev.k === "jam" ? 0 : (WK.t * 46) % 6); x < 534; x += 6) F(x, base - 39, 2, 10, "#5f6478"); F(342, base - 40, 196, 1, "#14151f");
  WK.belt.forEach(p => wkBox(p.x, base - 39, p.type));
  if (WK.beam > 0) { F(582, base - 60, 60, 2, "#ff3b52"); g.fillStyle = "#ff3b5240"; g.fillRect(582 - cx, base - 74, 60, 30); }
  wdBack(F, fl, base);
  // грады
  WK.gr.forEach(q => {
    const x = q.x + q.dx, y = base + 4; if (!q.on) { F(x - 26, y - 66, 52, 1, "#3a3f54"); return; }
    if (q.away) return;
    F(x - 30, y - 78, 60, 76, "#14151f"); F(x - 27, y - 66, 54, 60, "#3a1c22");
    for (let i = 0; i < q.n; i++) { const c = i % 3, r = Math.floor(i / 3); F(x - 26 + c * 18, y - 24 - r * 17, 17, 16, "#7a522c"); F(x - 25 + c * 18, y - 23 - r * 17, 15, 14, (i * 7) % 3 ? "#b9834c" : "#a9743f"); F(x - 19 + c * 18, y - 23 - r * 17, 2, 14, "#e0bd86"); }
    for (let i = 0; i <= 6; i++) F(x - 28 + i * 9, y - 66, 2, 62, WK_COL[q.i]); [66, 46, 26, 6].forEach(h => F(x - 28, y - h, 56, 2, WK_COL[q.i]));
    F(x - 30, y - 80, 60, 14, "#14151f"); F(x - 28, y - 78, 56, 10, "#f4f5f2"); g.fillStyle = "#15161b"; g.font = "700 12px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(m.carry.some(p => p.scan && p.type === "lost") ? `${SCAN_CITY[q.i][2][0]}xx` : SCAN_CITY[q.i][3], Math.round(x - cx), Math.round(y - 72.5));
    F(x - 24, y - 3, 8, 5, "#14151f"); F(x + 16, y - 3, 8, 5, "#14151f");
    for (let i = 0; i < WK_CAP; i++) F(x - 26 + i * 6.6, y - 85, 5, 3, i < q.n ? (q.n >= WK_CAP ? "#4fd36a" : "#ffd23a") : "#23263a");
  });
  // куда смотрит начальник
  const vx = n.x - cx, d = n.dir, see = n.see; g.beginPath(); g.moveTo(vx + d * 6, fl - 78); g.lineTo(vx + d * see, fl - 96); g.lineTo(vx + d * see, fl + 6); g.lineTo(vx + d * 6, fl - 66); g.closePath();
  const lit = WK.seen, cov = state.fin.on || n.st === "tell" || WK.crew.some(c => c.friend && c.held); if (!cov) { const gr = g.createLinearGradient(vx, 0, vx + d * see, 0), q = lit ? "255,59,82" : "255,233,150"; gr.addColorStop(0, `rgba(${q},${lit ? 0.5 : 0.3})`); gr.addColorStop(1, `rgba(${q},0.04)`); g.fillStyle = gr; g.fill(); }
  wkeDraw(F, fl, base);
  if (!m.drive) wdFork(F, fl);
  // люди
  WK.crew.slice().sort((a, b) => b.dy - a.dy).forEach(c => {
    if (c.st === "nap") { frNap(c, F, fl); return; } const fr = c.look.fr, jack = (fr === "bog" || (fr === "ign" && Math.floor(WK.t / 24) % 2 === 0)) && !c.z && (c.mv || c.st === "cover" || c.box) && c.st !== "down"; if (jack) frJack(c, F, fl);
    const i = Math.floor(c.ph) % 8, pose = (c.five || 0) > WK.t ? "five" : jack ? "p" + (c.mv ? i : 0) : fr === "vol" && !c.mv && !c.box && c.st === "idle" ? "cross" : fr === "san" && !c.mv && !c.box && c.st === "idle" && Math.sin(WK.t * 0.7) > 0 ? "fists" : c.st === "down" ? (c.t < 0.25 ? "fall" : "down") : c.up > 5 && !c.mv ? "step" : c.mv ? (c.box ? "c" : "w") + i : c.box ? "hold" : c.st === "slack" ? c.kind : c.st === "cover" ? (Math.sin(WK.t * 5) > 0 ? "point" : "stand") : Math.sin(WK.t * 2.4 + c.dy) > 0 ? "stand" : "stand2";
    wkPerson(c, pose, WK.grin > 0 || (fr === "rud" && Math.sin(WK.t * 0.8) > 0.4) || c.st === "slack" ? "happy" : c.st === "down" ? "hurt" : "", jack ? null : c.box && (c.mv || pose === "hold") ? "parcel" : pose === "phone" ? { near: "phone" } : pose === "drink" ? { near: "mug" } : pose === "clip" ? { near: "clip" } : null, c.dy + (c.up || 0)); if (fr === "and" && c.box && c.st !== "down") wkBox(c.x - cx + c.dir * 24, fl - 60 - c.dy, "heavy");
    if (c.friend && !frFresh(c.look.fr) && (state.career >= 2 || brOn(1)) && WK.t - WK.cover > 60) { const y = fl - 108 - c.dy; F(c.x - 8, y, 17, 9, "#14151f"); F(c.x - 7, y + 1, 15, 7, "#fff"); [-5, 0, 5].forEach(o => F(c.x + o - 1, y + 4, 2, 2, "#14151f")); };
  });
  frMarks(F, fl); wkeFloor(fl); wdFloor(fl);
  const nm = WK.sus > 0.1 || n.st === "tell" ? "angry" : "", ni = Math.floor(n.ph) % 8;
  wkPerson(n, n.st === "tell" && !(Math.abs(n.vx) > 1) ? "point" : Math.abs(n.vx) > 1 ? "k" + ni : "clip", nm, n.st === "tell" && !(Math.abs(n.vx) > 1) ? null : { near: n.look.item }, 2 + (n.up || 0));
  if (WK.sus > 0.02 && n.st !== "tell") { F(n.x - 14, fl - 104, 28, 6, "#14151f"); F(n.x - 13, fl - 103, Math.round(26 * WK.sus), 4, WK.sus > 0.6 ? "#ff3b52" : "#ffd23a"); }
  // я
  const i = Math.floor(m.ph) % 8, mv = Math.abs(m.vx) > 1, c = m.carry.length; let pose, item = null;
  if (m.st === "down") pose = m.t < 0.2 ? "fall" : "down"; else if (m.busy > 0) pose = m.pose; else if (m.push >= 0) pose = mv ? "p" + i : "p0"; else if (m.st === "phone") { pose = "phone"; item = { near: "phone" }; } else if (m.st === "sit") pose = "sit"; else if (m.st === "drink") { pose = Math.sin(WK.t * 4) > 0 ? "drink" : "clip"; item = { near: "mug" }; } else if (m.st === "cheer") pose = "cheer";
  else if (c) { pose = mv ? "c" + i : "hold"; item = "parcel"; } else pose = mv ? (m.run ? "r" : "w") + i : Math.sin(WK.t * 2.4) > 0 ? "stand" : "stand2";
  if (m.run && c) pose = "c" + i;
  if (WK.mug && !item && !c && m.st === "idle") item = { near: "mug" };
  const sy = m.st === "sit" ? 4 : 0;
  if (m.drive) wdFork(F, fl, true); else wkPerson(m, pose, m.st === "down" ? "hurt" : m.st === "phone" || m.st === "cheer" ? "happy" : m.en < 25 ? "tired" : "", item, -4 + sy);
  if (c > 1 && item === "parcel") for (let k = 1; k < c; k++) wkBox(m.x - cx + m.dir * 24, fl - 46 - (k - 1) * 18 + (mv ? Math.round(Math.sin(m.ph * 1.6)) : 0) - 8, m.carry[k].type);
  if (WK.fly) { const f = WK.fly; wkBox(f.x + (f.x1 - f.x) * f.t - cx, fl - f.y - Math.sin(f.t * Math.PI) * 38 + f.t * 14, f.p.type); }
  for (const p of WK.parts) F(p.x, fl - p.y, p.k === "box" ? 4 : 3, 3, p.k === "box" ? "#c08a50" : "#c3c6d4");
  brTags(fl);
  nightDraw(fl);
  // стрелка к следующему делу
  const tx = WK.attract ? null : wkTarget(); if (tx !== null && !(m.busy > 0)) { const sx = clamp(tx - cx, 12, WK.VW - 12), off = Math.abs(tx - cx - sx) > 1, by = Math.round(Math.abs(Math.sin(WK.t * 4)) * 4); g.fillStyle = "#14151f"; if (!off) { const y = fl - 112 - by; for (let k = 0; k < 7; k++) { g.fillRect(sx - 7 + k, y + k, 15 - k * 2, 2); } g.fillStyle = "#ffd23a"; for (let k = 0; k < 5; k++) g.fillRect(sx - 5 + k, y + k + 1, 11 - k * 2, 1); } else { const dd = tx > cx + WK.VW / 2 ? 1 : -1, y = fl - 60; [["#14151f", 11, 0], ["#ffd23a", 8, 2]].forEach(([q, n, o]) => { g.fillStyle = q; for (let k = 0; k < n; k++) g.fillRect(sx - dd * (k + o - by), y - k, 1, k * 2 + 1); }); } }
}

/* ---- входы: вкладка «Пешком» над кнопкой скана и в шапке участка ---- */
(() => {
  const tabs = $("zoneTabs"), b = document.createElement("button"); b.type = "button"; b.className = "zt-walk"; b.innerHTML = `<b data-i18n="wk_tab"></b>`; tabs.appendChild(b); b.firstChild.textContent = wkT("tab");
  b.addEventListener("click", e => { e.stopPropagation(); wkStart(zone === "unload" && wdCan("unload") ? "unload" : zone === "out" && wdCan("truck") ? "truck" : undefined); });
  document.addEventListener("click", e => { if (e.target.closest(".rs-walk")) wkStart(); });
  setInterval(() => { b.disabled = !wkCanOpen() && !WK; if (wkResume && wkCanOpen()) { const at = wkResume; wkResume = ""; wkStart(at); } }, 600);
})();
