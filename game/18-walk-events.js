"use strict";
/* 2.4: происшествия живого склада (WK.ev), серия без замечаний (WK.run), повадки начальников и праздничный зал.
   Одновременно идёт одно происшествие. Виды: jam — встала лента; truck — срочная фура; spill — кореш рассыпал посылки.
   Подключается из 17-walk.js: wkeInit, wkeStep, wkeOption, wkeAct, wkeTarget, wkeDraw, wkeBoss, wkeStage. */
const WKE = { jam: { left: 30, x: 356 }, truck: { left: 55, need: 4 }, spill: { left: 26 }, ask: { left: 50 } };
const wkeFest = () => !!document.querySelector(".ny");
const wkMult = () => (1 + Math.min(0.5, WK.run * 0.05)) * nightMult() * frMult();        // каждая посылка без замечаний +5%, до +50%
function wkeInit() {
  WK.ev = null; WK.evAt = 14; WK.evLast = ""; WK.run = 0;
  const k = "dpd-wk-boss", id = WK.info.id; let seen = ""; try { seen = localStorage.getItem(k) || ""; } catch (e) { /* без памяти */ }
  if (!WK.attract && state.walkParcels > 0 && !seen.includes(id)) { try { localStorage.setItem(k, seen + id + ","); } catch (e) { /* без памяти */ } wkHint(wkT("b_" + id), 5200); }
  if (wkeFest()) WK.crew.forEach((c, i) => { if (c.look.fr ? c.look.fr === "bog" : i % 2 === 0) c.look = { ...c.look, id: c.look.id + "x", cap: "#c4102b", head: ftHead(FT_STYLE.santa) }; });
  wkRunUi();
}
function wkRunUi() { const e = $("wkRun"), m = wkMult(); e.hidden = m <= 1; e.textContent = `×${m.toFixed(2).replace(".", ",")}`; }
function wkRunUp() { WK.run++; if (WK.run > state.walkBest) state.walkBest = WK.run; wkRunUi(); }
function wkRunBreak() { if (frCalm()) return; if (WK.run > 2) wkPop(wkT("run_lost"), WK.me.x, 118, "dim"); WK.run = 0; wkRunUi(); }
const wkeReady = g => { const e = WK.ev; return !!e && e.k === "truck" && e.city === g.i && g.n >= WKE.truck.need; };
const wkePay = k => basePay() * k * wkMult();

function wkeStart() {
  const kinds = WK.job !== "line" ? wdKinds() : ["jam", "truck", "spill", "ask"].filter(k => k !== WK.evLast && !(k === "ask" && !WK.crew.some(c => c.br !== undefined)) && !(k === "jam" && !WK.belt.length)), k = pick(kinds); if (!k) return; const e = { k, left: WKE[k].left, t: 0 };
  if (k === "truck") { const gs = WK.gr.filter(g => g.on && !g.away && g.i !== WK.me.push); if (!gs.length) return; e.city = pick(gs).i; }
  if (k === "ask") brAskStart(e);
  if (k === "jam") { e.hp = 4; e.x = WKE.jam.x; }
  if (k === "spill") { const c = WK.crew.find(q => !q.friend && !q.z && q.st === "idle" && q.x > 560 && q.x < 1200) || WK.crew.filter(q => !q.z).pop(); e.c = c; c.job = ""; c.box = false; c.st = "idle"; c.wait = 30; e.x = clamp(c.x, 420, 1180); c.x = e.x; e.bx = [-26, 4, 32].map((d, i) => ({ x: e.x + d, r: i })); wkDust(e.x, 40, 14, "box"); wkSay(c, wkT("e_spill_s"), 2600); }
  wdEvStart(e); WK.ev = e; WK.evLast = k; sfx(k === "truck" ? "horn" : k === "jam" ? "alarm" : "fail"); wkeCard();
  wkHint(wkT("e_" + k + "_h", { c: k === "truck" ? SCAN_CITY[e.city][0] : "", n: k === "ask" ? brName(e.c.br) : k === "truck" ? WKE.truck.need : e.need }), 4200);
}
function wkeEnd(ok, reward) {
  const e = WK.ev; WK.ev = null; WK.evAt = rand(20, 34) * (WK.night === "friday" ? 0.5 : 1); wkeCard();
  if (e.c) { e.c.wait = 0.5; }
  if (ok) { WK.earned += reward; earn(reward); addXP(25); wkPop(`+${money(reward)}`, WK.me.x, 112, "good"); sfx("win"); }
}
function wkeCard() {
  const el = $("wkEv"), e = WK.ev; el.hidden = !e; if (!e) return;
  el.className = "wk-ev " + e.k; el.innerHTML = `<b>${escapeHtml(wkT("e_" + e.k, { c: e.k === "truck" ? SCAN_CITY[e.city][0] : "", n: e.k === "ask" ? brName(e.c.br) : e.need }))}</b><i><s></s></i>`;
}
function wkeStep(dt) {
  const e = WK.ev;
  if (!e) { WK.evAt -= dt; if (WK.evAt <= 0 && !WK.toOffice && WK.nb.st !== "tell") { WK.evAt = 6; wkeStart(); } return; }
  e.t += dt; e.left -= dt; $("wkEv").querySelector("s").style.width = `${clamp(e.left / WKE[e.k].left * 100, 0, 100)}%`;
  if (e.k === "jam" && Math.random() < dt * 7) WK.parts.push({ k: "dust", x: e.x + rand(-8, 8), y: 60, vx: rand(-14, 14), vy: rand(150, 190), t: 0, life: 0.9 });
  if (e.left <= 0) {
    wkPop(wkT("e_" + e.k + "_x"), WK.me.x, 112, "dim"); sfx(e.k === "truck" ? "engine" : "tick");
    wdEvLost(e); if (e.k === "spill") wkSay(e.c, wkT("e_spill_b"), 1800); wkeEnd(false);
  }
}
function wkeOption() {
  const e = WK.ev, m = WK.me; if (!e || m.carry.length) return null;
  if (e.k === "jam" && Math.abs(m.x - e.x) < 34) return ["kick"];
  if (e.k === "spill" && e.bx.some(b => Math.abs(b.x - m.x) < 24)) return ["pickup"];
  return null;
}
function wkeAct(k) {
  const e = WK.ev, m = WK.me;
  if (k === "kick") { e.hp--; m.pose = "kick"; m.dir = e.x + 6 >= m.x ? 1 : -1; m.busy = 0.24; WK.shake = 3; sfx("hit"); wkDust(e.x, 44, 6, "dust"); if (e.hp <= 0) { wkeEnd(true, wkePay(70)); wkSay(WK.crew[0], wkT("e_jam_s")); } }
  if (k === "pickup") {
    const b = e.bx.slice().sort((a, c) => Math.abs(a.x - m.x) - Math.abs(c.x - m.x))[0]; e.bx.splice(e.bx.indexOf(b), 1); m.pose = "bend"; m.busy = 0.26; sfx("throw");
    if (!e.bx.length) { const c = e.c; wkeEnd(true, wkePay(60)); WK.cover = -99; if (c.br !== undefined) brTrust(c.br, 1); wkSay(c, frSay(c, "spill") || wkT("e_spill_t"), 2400); }
  }
}
const wkeTarget = () => { const e = WK.ev, m = WK.me; if (!e || m.carry.length || m.push >= 0) return null; if (e.k === "ask") return brTarget(); if (e.k === "jam") return e.x; if (e.k === "spill") return e.bx[0].x; if (e.k !== "truck") return null; const g = WK.gr[e.city]; return g.n >= WKE.truck.need && !g.away ? g.x : null; };
function wkeShip(g) { const e = WK.ev; if (e && e.k === "truck" && e.city === g.i) { setTimeout(() => WK && wkSay(WK.crew[0], wkT("e_truck_s")), 300); wkeEnd(true, wkePay(300)); } }

/* Повадки. Norbert держится рядом с тобой. Kacper резко оборачивается на ходу. Marcin подолгу стоит за градой и тогда его нет на карте. */
function wkeBoss(n, dt) {
  n.hide = false; if (n.st === "tell") return;
  if (n.id === "norbid" && n.wait > 0 && !n.pick) { n.pick = true; if (Math.random() < 0.45) n.to = clamp(WK.me.x + rand(-160, 160), 290, 2000); }
  if (!(n.wait > 0)) n.pick = false;
  if (n.id === "kacper" && !(n.wait > 0) && !WK.seen) { n.flip = (n.flip === undefined ? rand(3, 6) : n.flip) - dt; if (n.flip <= 0) { n.flip = rand(4, 8); n.wait = 1.3; n.turn = 0; n.dir *= -1; } }
  if (n.id === "marcin") { const at = WK_AT.gr.some(x => Math.abs(n.x - x) < 26); if (n.wait > 0 && at) { n.hide = true; if (!n.long) { n.long = true; n.wait += 2.5; } } else n.long = false; if (!(n.wait > 0) && Math.random() < dt * 0.12 && WK.me.x < 1300) n.to = pick(WK_AT.gr); }
}

/* ---- рисунок ---- */
function wkeStage(g, F, r) {
  if (!wkeFest()) return;
  g.fillStyle = "#1d3a2a"; for (let x = 0; x < WK_AT.edge - 12; x += 2) { const y = Math.round(F - 150 + Math.sin((x % 118) / 118 * Math.PI) * 13); g.fillRect(x, y, 2, 3); }
  // ёлка между градами и паллетой
  const tx = 1088, tier = (y, w, h) => { for (let i = 0; i < h; i++) { const k = 3 + Math.round((w - 3) * (Math.floor(i / 3) * 3 + 3) / h); r(tx - k - 1, y + i, k * 2 + 2, 1, "#0f1a16"); r(tx - k, y + i, k, 1, "#2f8a50"); r(tx, y + i, k, 1, "#226b3d"); } r(tx - w - 1, y + h, w * 2 + 2, 1, "#0f1a16"); };
  r(tx - 4, F - 12, 8, 12, "#4a3420"); tier(F - 42, 25, 30); tier(F - 64, 20, 27); tier(F - 84, 14, 24); r(tx - 3, F - 91, 6, 6, "#14151f"); r(tx - 2, F - 90, 4, 4, "#ffd23a");
  [[-12, 20, 0], [8, 18, 1], [-3, 30, 3], [14, 22, 2], [-9, 44, 1], [7, 48, 0], [-2, 62, 2], [4, 70, 3]].forEach(([x, y, c]) => r(tx + x, F - y, 3, 3, ["#ff3b52", "#ffd23a", "#f4f5f2", "#58b4ff"][c]));
  r(tx + 12, F - 14, 16, 14, "#14151f"); r(tx + 13, F - 13, 14, 13, "#d9122f"); r(tx + 19, F - 13, 3, 13, "#ffd23a");
}
function wkeDraw(F, fl, base) {
  const e = WK.ev, g = WK.g;
  if (wkeFest()) { const C = ["#ff3b52", "#ffd23a", "#4fd36a", "#58b4ff"]; for (let x = 6, i = 0; x < WK_AT.edge - 14; x += 14, i++) if (x > WK.camR - 8 && x < WK.camR + WK.VW + 8) { const y = base - 147 + Math.round(Math.sin((x % 118) / 118 * Math.PI) * 13); F(x - 1, y, 5, 6, "#14151f"); F(x, y + 1, 3, 4, (Math.floor(WK.t * 1.6) + i) % 3 ? C[i % 4] : "#4a4f63"); } }
  if (!e) return;
  if (e.k === "jam") { F(e.x - 14, base - 118, 28, 14, "#14151f"); F(e.x - 12, base - 116, 24, 10, Math.sin(WK.t * 9) > 0 ? "#ff3b52" : "#6b1a26"); F(e.x - 1, base - 114, 2, 4, "#fff"); F(e.x - 1, base - 109, 2, 2, "#fff"); for (let i = 0; i < 4; i++) F(e.x - 13 + i * 7, base - 124, 5, 3, i < e.hp ? "#ff3b52" : "#4fd36a"); }
  if (e.k === "truck") { const x = WK_AT.dock[0], on = Math.sin(WK.t * 8) > 0; F(x - 20, base - 62, 10, 7, on ? "#ffd23a" : "#7a5c10"); F(x + 10, base - 62, 10, 7, on ? "#7a5c10" : "#ffd23a"); F(x - 24, base - 48, 48, 14, "#14151f"); g.fillStyle = "#ffd23a"; g.font = "700 11px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(SCAN_CITY[e.city][3], Math.round(x - WK.camR), base - 40.5); }
}
function wkeFloor(fl) { const e = WK.ev; if (e && e.k === "spill") e.bx.forEach((b, i) => wkBox(b.x - WK.camR, fl + 2 + (i % 2) * 3, i ? "standard" : "fragile")); }
