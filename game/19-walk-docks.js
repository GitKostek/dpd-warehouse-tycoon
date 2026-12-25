"use strict";
/* 2.5: правая половина живого склада — вузек со стеллажами и разгрузка фуры.
   Участок игрока: WK.job = "line" | "truck" | "unload" (по нему ведёт стрелка и выбираются происшествия).
   Разгрузка (WK.tr): стена коробок колоннами. Снял верхнюю — положил или бросил на телескопическую ленту. Колонна может поехать на тебя.
   Вузек (WK.fk): едет с разгоном, вилы на полу или у верхней полки. С поднятым грузом быстро ехать нельзя — свалится. Людям сигналим.
   Заказы вузека — WK.or {from, to, st}. Место: { x, lv, b } — b номер полки, без b это ворота 25. */
Object.assign(WK_AT, { park: 1612, rack: [1712, 1796, 1880], feed: 1962, drv: 2012, edge: 2044, wall: 2176 });
const WD_LV = [0, 70], WD_COLS = 8, WD_ROWS = 4, WD_MAX = 1996, WD_LAY = 1.5, WD_TRIP = 42;
Object.assign(WKE, { rush: { left: 42 }, glass: { left: 34 }, slide: { left: 17 } });
Object.assign(WKP, {
  drive: ftP({ ln: 3, fa: 60, fe: 24, ba: 48, be: 34, fl: 80, fk: 74, bl: 74, bk: 78 }), honk: ftP({ ln: 9, hd: -6, fa: 78, fe: 6, ba: 48, be: 34, fl: 80, fk: 74, bl: 74, bk: 78 }),
  reach: ftP({ ln: 6, fa: 128, fe: 14, ba: 120, be: 22, fl: -12, fk: 4, bl: 14, bk: 6 }), prop: ftP({ ln: 10, fa: 150, fe: 6, ba: 142, be: 10, fl: -16, fk: 6, bl: 20, bk: 4 }),
  step: ftP({ ln: -12, fa: 60, fe: 50, ba: 50, be: 60, fl: -4, fk: 6, bl: 6, bk: 6 })
});
const WD_DRV = { id: "drv", hair: "#8d9397", skin: "#d9a47e", eye: "#1d1a18", shirt: "#4d5a3c", sleeve: "#4d5a3c", pants: "#3a4a63", boot: "#5a4433", stubble: true, wide: 1.16, tall: -2, cap: "#2f5f9e", head: ftHead(FT_STYLE.cap) };
const wdCan = () => true;                                   // 2.7: на живом складе вузек и фура доступны с первой смены

/* ---- начало ---- */
function wdTrailer() {
  const cols = [];
  for (let c = 0; c < WD_COLS; c++) cols.push(Array.from({ length: WD_ROWS }, (_, r) => ({ type: r === 0 && Math.random() < 0.4 ? "heavy" : Math.random() < 0.16 ? "fragile" : Math.random() < 0.09 ? "express" : "standard", s: Math.floor(Math.random() * 99) })));
  return { cols, st: "in", x: 520, v: 0, no: `${pick(["SBI", "SK", "KR", "WA", "PO"])} ${Math.floor(rand(1000, 9999))}` };
}
function wdInit(at) {
  WK.tr = wdTrailer(); WK.tr.st = "open"; WK.tr.x = 0; WK.tb = []; WK.fb = []; WK.wob = null; WK.laid = 0; WK.job = at || "line"; WK.lamp = 0;
  WK.fk = { x: WK_AT.park, v: 0, h: 0, hT: 0, tilt: 0, load: null, dir: 1, horn: 0, last: 0 };
  WK.rk = [0, 1, 2].map(() => [0, 1].map(() => (Math.random() < 0.5 ? { s: Math.floor(Math.random() * 99) } : null))); WK.rk[1][1] = { s: 7 }; WK.rk[0][0] = null; wdOrder("in");
  const used = WK.crew.map(c => c.look), free = frExtras().filter(l => !used.includes(l)), L = i => free[i % free.length] || WK_CREW[i + FR_N];
  WK.crew.push({ look: L(0), z: "ped", x: 1500, dir: 1, ph: 0, st: "idle", t: 0, wait: 1, job: "", box: false, dy: 7 }, { look: L(1), z: "load", x: 2110, dir: 1, ph: 3, st: "idle", t: 0, wait: 4, job: "", box: false, dy: 11 }, { look: WD_DRV, z: "drv", x: WK_AT.drv, dir: 1, ph: 0, st: "idle", t: 0, wait: 6, job: "", box: false, dy: 14 });
  const m = WK.me; if (at === "unload") m.x = WK_AT.edge + 40; else if (at === "truck") m.x = WK_AT.park - 30; if (at === "unload" || at === "truck") { m.dir = 1; WK.nb.x = m.x - 420; WK.nb.to = m.x - 180; }
}
const wdLeft = () => WK.tr.cols.reduce((a, c) => a + c.length, 0);
const wdFi = () => WK.tr.cols.findIndex(c => c.length);
const wdFront = () => { const i = wdFi(); return WK_AT.wall + (i < 0 ? WD_COLS : i) * 32 - 16; };
const wdEnd = () => Math.min(wdFront(), WK_AT.wall + 7 * 32) - 86;             // конец телескопической ленты
const wdParcel = (type, s) => { const city = WK.own.length ? pick(WK.own) : 0; return { type, city, s, index: cityIndex(city), scan: false, raw: true, left: 26, run: 0 }; };
const wdName = p => (p.b === undefined ? wkT("gate25") : wkT(p.lv ? "shelf_up" : "shelf_lo", { n: p.b + 1 }));
function wdOrder(kind) {
  const all = [0, 1, 2].flatMap(b => [0, 1].map(lv => ({ b, lv, x: WK_AT.rack[b] }))), full = all.filter(p => WK.rk[p.b][p.lv]), empty = all.filter(p => !WK.rk[p.b][p.lv]), dock = { x: WK_AT.dock[1], lv: 0 };
  if (!full.length) kind = "in"; if (!empty.length) kind = "out";
  WK.or = kind === "in" ? { from: dock, to: pick(empty), st: 0, t: 0, s: Math.floor(Math.random() * 99), kind } : { from: pick(full), to: dock, st: 0, t: 0, kind };
  if (WK.el) wkCarryUi();
}

/* ---- что можно сделать ---- */
function wdOption() {
  const m = WK.me, f = WK.fk, T = WK.tr;
  if (m.drive) {
    const slow = Math.abs(f.v) < 60, o = WK.or, fx = m.x + m.dir * 64, near = x => { const q = (x - m.x) * m.dir; return q > -20 && q < 86; }, at = p => near(p.x), fork = h => (f.hT === h ? null : ["forks", h]), lv = p => Math.abs(f.h - WD_LV[p.lv]) < 9;
    if (WK.ev && WK.ev.k === "slide" && !f.load && near(WK.ev.x) && slow) return f.h > 58 ? ["prop"] : fork(WD_LV[1]);
    if (f.load && f.load.gr !== undefined) return near(WK_AT.dock[0]) && slow ? ["fkship"] : fork(0);
    if (slow && !f.load && o.st === 0 && at(o.from)) return lv(o.from) ? ["fkup"] : fork(WD_LV[o.from.lv]);
    if (slow && f.load && o.st === 1 && at(o.to)) return lv(o.to) ? ["fkdown"] : fork(WD_LV[o.to.lv]);
    if (slow && !f.load) { const g = WK.gr.find(q => q.on && !q.away && !q.dx && (q.n >= WK_CAP || wkeReady(q)) && near(q.x)); if (g) return f.h < 9 ? ["fkgr", g] : fork(0); }
    return Math.abs(f.v) < 8 && !f.load && WK.t - f.last > 1 && !(o.st === 0 && Math.abs(fx - o.from.x) < 40) ? ["off"] : null;
  }
  if (m.push >= 0 || m.st === "sit" || m.st === "down") return null;
  if (WK.ev && WK.ev.k === "slide" && !m.carry.length && Math.abs(m.x - WK.ev.x) < 24) return ["prop"];
  const raw = m.carry.some(p => p.raw), room = m.carry.length < wkHands();
  if (T.st === "open" && m.x > WK_AT.edge - 10 && wdCan("unload")) {
    const end = wdEnd(), fr = wdFront(), fb = WK.fb.find(b => Math.abs(b.x - m.x) < 24);
    if (raw && Math.abs(m.x - end) < 24) return ["lay"];
    if (room && fb && !m.carry.some(p => !p.raw)) return ["pick2", fb];
    if (room && !WK.wob && wdFi() >= 0 && m.x > fr - 46 && !m.carry.some(p => !p.raw)) return ["grab"];
    if (raw && m.dir < 0 && m.x > end + 23 && m.x < end + 130) return ["toss"];
    if (raw && m.x > end + 23 && !room) return ["toss"];
  } else { const fb = WK.fb.find(b => Math.abs(b.x - m.x) < 24); if (fb && room) return ["pick2", fb]; }
  if (Math.abs(m.x - f.x) < 34 && !m.carry.length) return wdCan("truck") ? ["drive"] : ["nodrive"];
  return null;
}
function wdAct(k, a) {
  const m = WK.me, f = WK.fk, T = WK.tr, o = WK.or;
  if (k === "drive") { m.drive = true; m.st = "idle"; m.auto = null; m.x = f.x; m.dir = f.dir; f.last = WK.t; WK.job = "truck"; sfx("engine"); wdBtns(); wkCarryUi(); wdOnce("fk"); }
  else if (k === "nodrive") { wkHint(wkT("h_nodrive")); sfx("block"); }
  else if (k === "off") { m.drive = false; f.x = m.x; f.dir = m.dir; f.v = 0; f.hT = 0; m.busy = 0.2; sfx("door"); wdBtns(); wkCarryUi(); }
  else if (k === "forks") wdForks(a);
  else if (k === "fkup") { const p = o.from; f.load = p.b === undefined ? { s: o.s } : WK.rk[p.b][p.lv]; if (p.b !== undefined) WK.rk[p.b][p.lv] = null; f.off = o.from.x - m.x - m.dir * 64; o.st = 1; o.t = 0; f.last = WK.t; sfx("block"); wkDust(m.x + m.dir * 40, 20, 5, "dust"); wkCarryUi(); }
  else if (k === "fkdown") {
    const p = o.to, late = o.t > 13, r = basePay() * WD_TRIP * (late ? 0.7 : 1) * wkMult() * roleMult("truck"); f.load.off = m.x + m.dir * 64 - p.x; if (p.b !== undefined) WK.rk[p.b][p.lv] = f.load; else WK.gone = { s: f.load.s, t: 1.1, off: f.load.off }; f.load = null; f.last = WK.t;
    state.deliveries++; state.shiftTrips++; WK.earned += r; roleCredit(null, r, 26, null, false, 4); taskEvent("r_trip"); tourDid("truck"); roleXpAdd("truck", 3); wkRunUp();
    wkPop(`+${money(r)}`, m.x, 116, late ? "" : "good"); sfx("buy"); wkDust(m.x + m.dir * 40, 12, 7, "dust"); wdOrder(o.kind === "in" ? "out" : "in");
  }
  else if (k === "fkgr") { f.off = a.x - m.x - m.dir * 64; f.load = { gr: a.i }; a.away = 999; f.last = WK.t; sfx("block"); wkHint(wkT("h_fkgr")); wkCarryUi(); }
  else if (k === "fkship") { const i = f.load.gr; f.load = null; f.last = WK.t; wkShip(i); wkCarryUi(); }
  else if (k === "prop") { m.pose = "prop"; m.busy = m.drive ? 0 : 0.5; const up = m.drive; wkeEnd(true, wkePay(up ? 120 : 70)); wkPop(wkT("e_slide_ok"), m.x, 130, "dim"); }
  else if (k === "grab") {
    const i = wdFi(), c = T.cols[i], b = c.pop(); m.carry.push(wdParcel(b.type, b.s)); m.dir = 1; m.pose = c.length > 1 ? "reach" : "bend"; m.busy = b.type === "heavy" ? 0.42 : 0.16; WK.job = "unload"; sfx("throw"); wkDust(wdFront(), 40, 2, "dust"); wkCarryUi();
    if (c.length >= 2 && WK.laid > 2 && Math.random() < 0.15) { WK.wob = { i, t: 1.25, T: 1.25 }; sfx("alarm"); wkPop(wkT("fall"), wdFront() - 10, 128, "bad"); }
    wdOnce("un");
  }
  else if (k === "pick2") { WK.fb.splice(WK.fb.indexOf(a), 1); m.carry.push(a.p); m.pose = "bend"; m.busy = 0.22; sfx("throw"); wkCarryUi(); }
  else if (k === "lay" || k === "toss") {
    const p = m.carry.splice(m.carry.findIndex(q => q.raw), 1)[0]; m.dir = -1; wkCarryUi();
    if (k === "toss") { m.pose = "toss"; m.busy = 0.24; sfx("throw"); WK.fly2 = (WK.fly2 || []).concat({ p, x: m.x - 14, x1: wdEnd() - 6, y: 54, t: 0 }); WK.sin = { id: "throw", t: 0.8 }; }
    else { m.pose = "scan"; m.busy = 0.13; wdLaid(p); }
  }
}
function wdLaid(p) {
  const e = WK.ev, r = SCAN_PAY[p.type] * basePay() * WD_LAY * wkMult() * roleMult("unload") * (e && e.k === "glass" && p.type === "fragile" ? 2 : 1); WK.tb.push({ x: wdEnd() - 4, type: p.type });
  WK.earned += r; roleCredit(p.type, r, 5, null, false); wkPop(`+${money(r)}`, wdEnd(), 92, p.type === "standard" ? "" : "good"); sfx("buy");
  tourDid("unload"); if (++WK.laid % 3 === 0) wkRunUp(); if (WK.laid % 6 === 0) roleXpAdd("unload", 1);
  if (e && (e.k === "rush" || (e.k === "glass" && p.type === "fragile"))) { e.need--; wkeCard(); if (e.need <= 0) { const d = WK.crew.find(c => c.z === "drv"); wkSay(d, wkT("e_" + e.k + "_s")); wkeEnd(true, wkePay(e.k === "rush" ? 150 : 110)); } }
}
function wdForks(h) { const f = WK.fk; f.hT = h !== undefined ? h : f.hT ? 0 : WD_LV[1]; sfx("tick"); wdBtns(); }
function wdHorn() { const f = WK.fk; if (f.horn > 0) return; f.horn = 0.9; sfx("horn"); WK.crew.forEach(c => { if (Math.abs(c.x - WK.me.x) < 250 && c.st !== "down" && c.z !== "drv") { c.dodge = 2.4; if (Math.random() < 0.4) wkSay(c, pick(wkT("s_dodge").split("|")), 1000); } }); if (Math.abs(WK.nb.x - WK.me.x) < 250) WK.nb.dodge = 2.4; }
function wdOnce(k) { let s = ""; try { s = localStorage.getItem("dpd-wk-tip") || ""; if (!s.includes(k)) localStorage.setItem("dpd-wk-tip", s + k + ","); else return; } catch (e) { return; } wkHint(wkT("tip_" + k), 6500); }
function wdBtns() {
  const d = WK.me.drive, el = WK.el; el.classList.toggle("driving", !!d);
  el.querySelector(".run").firstChild.textContent = wkT(d ? (WK.fk.hT ? "forks_dn" : "forks_up") : "run"); el.querySelector(".phone").firstChild.textContent = wkT(d ? "horn" : "phone");
}
function wdTicket() {                                        // бирка заказа вместо «в руках пусто»
  const f = WK.fk, o = WK.or; if (!WK.me.drive) return "";
  if (f.load && f.load.gr !== undefined) return `<div class="wk-tk t-lost"><b>${SCAN_CITY[f.load.gr][0]}</b><small>${escapeHtml(wkT("to", { p: wkT("gate24") }))}</small></div>`;
  return `<div class="wk-tk t-express"><b>${escapeHtml(wdName(o.st ? o.to : o.from))}</b><small>${escapeHtml(wkT(o.st ? "tk_put" : "tk_get"))}</small>${o.st ? `<i class="tm"><s id="wdTm"></s></i>` : ""}</div>`;
}

/* ---- шаг ---- */
function wdMe(dt) {                                          // true — игрок за рулём, ходьбу пропускаем
  const m = WK.me, f = WK.fk, K = WK.keys;
  if (m.st === "down") { m.t += dt; m.vx = 0; if (m.t > 1.3) m.st = "idle"; return true; }
  if (!m.drive) return false;
  m.t += dt; if (m.busy > 0) m.busy -= dt; if (f.horn > 0) f.horn -= dt;
  let d = (K.has("r") ? 1 : 0) - (K.has("l") ? 1 : 0); if (d) m.auto = null; else if (m.auto) { d = Math.abs(m.auto - m.x) < 26 + Math.abs(f.v) * 0.2 ? 0 : m.auto > m.x ? 1 : -1; if (!d) m.auto = null; }
  const max = 205 * (perk("truck", 0) ? 1.1 : 1) * (f.load ? 0.84 : 1), to = d * max, a = d && Math.sign(d) === Math.sign(f.v || d) ? 330 : 520, old = f.v;
  f.v += clamp(to - f.v, -a * dt, a * dt); if (d && f.v * d > 0) m.dir = d;
  m.x += f.v * dt; if (m.x < 372) { m.x = 372; f.v = 0; } if (m.x > WD_MAX - 86) { m.x = WD_MAX - 86; f.v = 0; }
  m.vx = f.v; f.x = m.x; f.dir = m.dir; f.h += clamp(f.hT - f.h, -120 * dt, 120 * dt); m.en = Math.min(100, m.en + 3 * dt);
  const hot = f.load && f.h > 16 && Math.abs(f.v) > 92; f.tilt = clamp(f.tilt + (hot ? 1.05 : -1.6) * dt + (f.load ? Math.abs(f.v - old) * 0.0006 : 0), 0, 1.2);
  if (hot && f.tilt > 0.25 && !f.warn) { f.warn = true; wkPop(wkT("low_forks"), m.x, 126, "bad"); sfx("tick"); } if (f.tilt < 0.05) f.warn = false;
  if (f.tilt >= 1 && f.load) wdSpill();
  if (WK.or.st === 1 && f.load && f.load.gr === undefined) { WK.or.t += dt; const s = $("wdTm"); if (s) s.style.width = `${clamp(100 - WK.or.t / 13 * 100, 0, 100)}%`; }
  if (Math.abs(f.v) > 74) {
    const q = Math.sign(f.v), hit = c => { const x = (c.x - m.x) * q; return x > 8 && x < 64 && !(c.dodge > 0); };
    const c = WK.crew.find(v => v.st !== "down" && v.z !== "drv" && v.z !== "load" && hit(v));
    if (c) { c.st = "down"; c.t = 0; c.box = false; c.held = false; c.job = ""; c.dir = -q; wkSay(c, frSay(c, "bump") || pick(wkT("s_bump").split("|")), 1800); wdCrash(); WK.sin = { id: "bump", t: 2 }; if (c.br !== undefined) brTrust(c.br, -2); }
    else if (WK.nb.st !== "tell" && hit(WK.nb)) { wdCrash(); wkCaught("bump"); }
  }
  return true;
}
function wdCrash() { const f = WK.fk; f.v *= -0.35; f.tilt += f.load ? 0.45 : 0; WK.shake = 6; state.bumps++; slip("bump"); wkRunBreak(); sfx("block"); if (window.DPDVibe) window.DPDVibe.buzz(80); }
function wdSpill() {
  const f = WK.fk, m = WK.me, x = clamp(m.x + m.dir * 62, 400, 1930), g = f.load.gr; f.load = null; f.tilt = 0; f.v *= 0.2; WK.shake = 7; sfx("fail"); state.complaints++; wkDust(x, 40, 22, "box"); wkPop(wkT("dropped"), x, 110, "bad"); wkRunBreak(); WK.sin = { id: "crush", t: 1.6 };
  if (g !== undefined) { WK.gr[g].n = 0; WK.gr[g].away = 4; } else { [-20, 6, 30].forEach(d => WK.fb.push({ x: x + d, p: { ...wdParcel("standard", 3), raw: false } })); wdOrder(WK.or.kind === "in" ? "out" : "in"); }
  wkCarryUi();
}
function wdCrew(c, dt) {                                     // true — этого человека ведём здесь
  if (c.dodge > 0) c.dodge -= dt; c.up = clamp((c.up || 0) + (c.dodge > 0 ? 70 : -40) * dt, 0, 13);
  if (c.st === "down") { c.t += dt; c.mv = false; if (c.t > 1.7) { c.st = "idle"; c.wait = 0.8; } return true; }
  if (c.dodge > 0 && c.st !== "cover") { c.mv = false; c.t += dt; return true; }
  if (!c.z) return false;
  c.t += dt; c.mv = false; const T = WK.tr;
  const walk = (to, v) => { const dx = to - c.x; if (Math.abs(dx) < 4) return true; c.dir = dx > 0 ? 1 : -1; c.x += c.dir * v * dt; c.mv = true; c.ph += v * dt * 0.16; return false; };
  if (c.wait > 0) { c.wait -= dt; return true; }
  if (c.z === "drv") { c.dir = Math.random() < 0.5 ? 1 : -1; c.kind = pick(["phone", "clip", "drink"]); c.wait = rand(3, 7); if (T.st === "open" && Math.abs(WK.me.x - c.x) < 260 && Math.random() < 0.5) wkSay(c, pick(wkT("s_drv").split("|"))); return true; }
  if (c.z === "ped") {
    if (c.st === "slack") { c.st = "idle"; }
    if (!c.to) { c.to = pick([1440, 1570, 1660, 1760, 1850, 1930].filter(x => Math.abs(x - c.x) > 80)); c.box = Math.random() < 0.4; }
    if (walk(c.to, 46)) { c.to = 0; c.box = false; if (Math.random() < 0.55) { c.st = "slack"; c.kind = "phone"; c.wait = rand(2.5, 5); } else c.wait = rand(0.5, 1.5); }
    return true;
  }
  // грузчик в фуре: носит не спеша, от поехавшей колонны отходит
  if (T.st !== "open") { c.box = false; c.job = ""; if (walk(1985, 90)) c.wait = 0.5; return true; }
  if (WK.wob) { walk(wdFront() - 90, 120); return true; }
  if (c.job === "lay") { if (walk(wdEnd() + 6, 50)) { WK.tb.push({ x: wdEnd() - 4, type: "standard" }); c.box = false; c.job = ""; c.wait = rand(3, 6.5); if (Math.random() < 0.15) wkSay(c, pick(wkT("s_load").split("|"))); } return true; }
  if (wdFi() < 0) { walk(wdEnd() - 30, 60); return true; }
  if (walk(wdFront() - 34, 50)) { if (WK.tr.cols[wdFi()].length > 1 || wdLeft() > 6) { T.cols[wdFi()].pop(); c.box = true; c.job = "lay"; c.wait = 0.3; } else c.wait = 2; }
  return true;
}
function wdStep(dt) {
  const T = WK.tr, m = WK.me, f = WK.fk, ease = 1 - Math.min(1, dt * 9); f.off = (f.off || 0) * ease; WK.rk.forEach(c => c.forEach(q => { if (q && q.off) q.off *= ease; })); if (WK.gone) { WK.gone.off *= ease; if ((WK.gone.t -= dt) <= 0) WK.gone = null; } WK.lamp += dt; if (WK.nb.dodge > 0) WK.nb.dodge -= dt; WK.nb.up = clamp((WK.nb.up || 0) + (WK.nb.dodge > 0 ? 70 : -40) * dt, 0, 12);
  if (!m.drive && f.h > 0) f.h = Math.max(0, f.h - 120 * dt);
  WK.tb.forEach(b => { b.x -= 74 * dt; }); const n = WK.tb.length; WK.tb = WK.tb.filter(b => b.x > WK_AT.feed + 8); if (WK.tb.length < n && WK.own.length) WK.beltAt = Math.min(WK.beltAt, 0.4);
  if (WK.fly2) { WK.fly2 = WK.fly2.filter(q => { q.t += dt / 0.36; if (q.t < 1) return true; if (q.p.type === "fragile") { wkPop(t("sc_broke"), q.x1, 96, "bad"); wkDust(q.x1, 38, 14, "box"); sfx("fail"); state.complaints++; wkRunBreak(); } else if (Math.random() < 0.09) { WK.fb.push({ x: q.x1 - 10, p: q.p }); wkPop(wkT("miss"), q.x1, 90, "dim"); sfx("block"); } else wdLaid(q.p); return false; }); }
  if (WK.wob) {
    WK.wob.t -= dt; if (WK.wob.t <= 0) {
      const c = T.cols[WK.wob.i], fr = wdFront(); WK.wob = null; WK.shake = 6; sfx("hit"); wkDust(fr - 20, 50, 16, "dust"); c.splice(0).forEach((b, i) => WK.fb.push({ x: fr - 14 - i * 21, p: wdParcel(b.type, b.s) }));
      if (m.x > fr - 66 && m.x > WK_AT.edge) { m.carry.splice(0).forEach((p, i) => WK.fb.push({ x: m.x - 30 - i * 18, p })); wkCarryUi(); m.st = "down"; m.t = 0; m.en = Math.max(0, m.en - 22); wkPop(wkT("ouch"), m.x, 70, "bad"); wkRunBreak(); if (window.DPDVibe) window.DPDVibe.buzz(80); } else { wkPop(wkT("dodged"), m.x, 110, "good"); wkRunUp(); }
    }
  }
  const ld = WK.crew.find(c => c.z === "load");
  if (T.st === "open" && !wdLeft() && !WK.fb.some(b => b.x > WK_AT.edge) && !m.carry.some(p => p.raw) && !ld.box && !(WK.fly2 || []).length) {
    const r = basePay() * 160 * wkMult() * roleMult("unload"); T.st = "empty"; if (WK.laid) { WK.earned += r; earn(r); state.trailers++; state.shiftTrailers++; taskEvent("r_trailer"); roleXpAdd("unload", 4); addXP(50); checkAchievements(); wkPop(`+${money(r)}`, m.x, 112, "good"); sfx("achieve"); } WK.laid = 0; if (m.x > WK_AT.edge) { wkHint(wkT("h_empty"), 4500); if (m.st === "idle") { m.st = "cheer"; m.t = 0; } }
    if (WK.ev && (WK.ev.k === "rush" || WK.ev.k === "glass")) wkeEnd(false);
  }
  if (T.st === "empty" && m.x < WK_AT.edge - 14 && ld.x < WK_AT.edge - 10 && !WK.tb.some(b => b.x > WK_AT.edge)) { T.st = "out"; sfx("engine"); }
  if (T.st === "out") { T.v += 190 * dt; T.x += T.v * dt; if (T.x > 620) { WK.tr = wdTrailer(); WK.tr.wait = 2.5; WK.fb = WK.fb.filter(b => b.x < WK_AT.edge); } }
  if (T.st === "in") { if (T.wait > 0) T.wait -= dt; else { T.x -= Math.max(16, T.x * 1.5) * dt; if (T.x <= 0) { T.x = 0; T.st = "open"; sfx("block"); WK.shake = 2; if (Math.abs(m.x - WK_AT.edge) < 300) wkHint(wkT("h_newtr")); } } }
}
function wdLimit(x) { const T = WK.tr; return T.st === "open" || T.st === "empty" ? Math.min(x, T.st === "empty" ? WK_AT.wall + 220 : wdFront() - 17) : Math.min(x, WK_AT.edge - 18); }
function wdTarget() {                                        // null — стрелки нет, undefined — решает линия
  const m = WK.me, f = WK.fk, T = WK.tr;
  if (m.st === "down") return null;
  if (WK.ev && WK.ev.k === "slide" && !m.carry.length && !(m.drive && f.load)) return WK.ev.x;
  if (m.drive && !f.load && WK.ev && WK.ev.k === "truck") { const g = WK.gr[WK.ev.city]; if (wkeReady(g) && !g.away) return g.x; }
  if (m.drive) return f.load && f.load.gr !== undefined ? WK_AT.dock[0] : (WK.or.st ? WK.or.to : WK.or.from).x;
  if (m.carry.some(p => p.raw)) return T.st === "open" ? wdEnd() : WK_AT.scan; if (m.carry.length || m.push >= 0) return undefined;
  if (WK.job === "truck") return f.x;
  if (WK.job === "unload") { if (T.st === "empty") return WK_AT.edge - 30; if (T.st !== "open") return null; const b = WK.fb.find(q => q.x > WK_AT.edge); return b ? b.x : wdFront() - 28; }
  return undefined;
}

/* ---- происшествия этих участков ---- */
function wdKinds() {
  if (WK.job === "unload") return WK.tr.st === "open" && wdLeft() >= 9 && WK.me.x > 1900 ? ["rush", "glass"].filter(k => k !== WK.evLast) : [];
  const k = []; if (WK.rk.some((b, i) => b[1] && !(WK.or.st === 0 && WK.or.from.b === i && WK.or.from.lv === 1))) k.push("slide"); if (WK.gr.some(g => g.on && !g.away && g.n >= WKE.truck.need)) k.push("truck"); return k.length > 1 ? k.filter(q => q !== WK.evLast) : k;
}
function wdEvStart(e) {
  if (e.k === "rush") e.need = Math.min(9, wdLeft() - 2);
  if (e.k === "glass") { const i = wdFi(); WK.tr.cols[i] = Array.from({ length: Math.max(3, WK.tr.cols[i].length) }, () => ({ type: "fragile", s: Math.floor(Math.random() * 99) })); e.need = 3; }
  if (e.k === "slide") { const i = pick([0, 1, 2].filter(b => WK.rk[b][1] && !(WK.or.st === 0 && WK.or.from.b === b && WK.or.from.lv === 1))); e.b = i; e.x = WK_AT.rack[i]; }
}
function wdEvLost(e) {
  if (e.k !== "slide") return; WK.rk[e.b][1] = null; WK.shake = 7; sfx("fail"); wkDust(e.x, 60, 24, "box"); [-24, 2, 26].forEach(d => WK.fb.push({ x: e.x + d, p: { ...wdParcel("standard", 5), raw: false } })); if (WK.or.st === 0 && WK.or.from.b === e.b) wdOrder("in");
}

/* ---- рисунок: неподвижное ---- */
function wdStage(g, F, r) {
  const sign = (x, y, w, s, bg, fg) => { r(x - 1, y - 1, w + 2, 15, "#111018"); r(x, y, w, 13, bg); g.fillStyle = fg; g.font = "700 13px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x + w / 2, y + 7); r(x + 6, y - 9, 1, 8, "#111018"); r(x + w - 7, y - 9, 1, 8, "#111018"); };
  // стоянка вузека: разметка и зарядка
  r(1568, F + 6, 92, 2, "#f7c01d"); r(1568, F + 28, 92, 2, "#f7c01d"); for (let x = 1568; x < 1660; x += 12) r(x, F + 8, 3, 20, "#f7c01d30");
  r(1578, F - 70, 26, 34, "#111018"); r(1580, F - 68, 22, 30, "#d9dce4"); r(1583, F - 64, 16, 9, "#15402a"); r(1585, F - 62, 8, 2, "#4fd36a"); r(1585, F - 50, 5, 5, "#d9122f"); r(1593, F - 50, 5, 5, "#2f9a55"); r(1590, F - 36, 3, 22, "#111018"); r(1590, F - 16, 16, 3, "#111018");
  sign(1586, F - 122, 54, "WÓZEK", "#d9122f", "#fff");
  // стеллажи
  const x0 = WK_AT.rack[0] - 42, x1 = WK_AT.rack[2] + 42; r(x0, F - 152, x1 - x0, 152, "#2b2f42");
  for (let x = x0; x < x1; x += 14) r(x, F - 152, 1, 150, "#323750");
  [0, 1, 2, 3].forEach(i => { const x = x0 + i * 84; r(x - 4, F - 160, 8, 160, "#111018"); r(x - 3, F - 159, 6, 159, "#2f5f9e"); r(x - 3, F - 159, 2, 159, "#4a86cf"); for (let y = F - 152; y < F; y += 9) r(x, y, 2, 3, "#15243d"); r(x - 6, F - 3, 12, 3, "#111018"); });
  [70, 146].forEach(h => { r(x0, F - h, x1 - x0, 7, "#111018"); r(x0 + 4, F - h + 1, x1 - x0 - 8, 5, "#e8731c"); r(x0 + 4, F - h + 1, x1 - x0 - 8, 1, "#ffa55c"); });
  WK_AT.rack.forEach((x, i) => { [["A", F - 62], ["B", F - 138]].forEach(([c, y], k) => { r(x - 9, y - 6, 18, 9, "#f4f5f2"); g.fillStyle = "#15161b"; g.font = "700 9px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(`${i + 1}${c}`, x, y - 1); void k; }); });
  for (let x = x0 + 2; x < x1; x += 14) r(x, F + 10, 9, 2, "#f7c01d");
  sign(WK_AT.rack[1] - 34, F - 182, 68, "REGAŁY", "#1b1e2b", "#ffd23a");
  // выход к фуре: край здания, двор, снег
  const e = WK_AT.edge;
  const sky = g.createLinearGradient(0, F - 264, 0, F); sky.addColorStop(0, "#0a0e20"); sky.addColorStop(1, "#1f2947"); g.fillStyle = sky; g.fillRect(e, 0, WK_W - e, F + 30);
  for (let i = 0; i < 46; i++) r(e + (i * 97) % (WK_W - e), (i * 53) % Math.max(20, F - 110), 1 + (i % 7 === 0), 1, "#8fa0cc");
  let hx = e; for (let i = 0; hx < WK_W; i++) { const w = 26 + (i * 17) % 34, h = 26 + (i * 29) % 44; r(hx, F - h, w, h, "#111628"); for (let y = F - h + 6; y < F - 8; y += 9) for (let x = hx + 5; x < hx + w - 5; x += 8) if ((x * 7 + y * 3) % 5 < 2) r(x, y, 3, 4, "#d8a94a"); hx += w + 3; }
  for (let x = e; x < WK_W; x += 9) r(x, F - 26, 1, 26, "#3a4362"); r(e, F - 26, WK_W - e, 1, "#4a5578"); r(e, F - 14, WK_W - e, 1, "#3a4362");
  r(e, F, WK_W - e, WK_H - F, "#aeb9d2"); r(e, F, WK_W - e, 3, "#dfe7f5"); for (let i = 0; i < 60; i++) r(e + (i * 71) % (WK_W - e - 14), F + 6 + (i * 37) % 56, 6 + i % 9, 1, i % 2 ? "#c9d3e8" : "#95a2c0");
  [30, 46].forEach(y => { r(e, F + y, WK_W - e, 4, "#8794b4"); for (let x = e; x < WK_W; x += 7) r(x, F + y + 1, 4, 2, "#76839f"); });
  // косяк и уплотнитель ворот
  r(e - 12, 0, 13, F + 34, "#111018"); r(e - 11, 0, 11, F + 34, "#3a3f54"); r(e - 11, 0, 3, F + 34, "#50566f"); for (let y = F - 150; y < F + 30; y += 12) { r(e - 11, y, 11, 6, "#f7c01d"); }
  sign(e - 104, F - 178, 86, "WYŁADUNEK 26", "#f4f5f2", "#15161b");
  // приёмник телескопической ленты
  r(1938, F - 98, 30, 98, "#111018"); r(1940, F - 96, 26, 96, "#22263a"); for (let i = 0; i < 4; i++) r(1942 + i * 6, F - 96, 5, 54, i % 2 ? "#d9a915" : "#1a1c26"); r(1946, F - 112, 14, 14, "#111018"); r(1948, F - 110, 10, 10, "#2f9a55");
}
let wdTrCv = null;
function wdTruckArt() {                                      // прицеп в разрезе и тягач; пол прицепа — на уровне склада
  if (wdTrCv) return wdTrCv; const c = document.createElement("canvas"); c.width = 560; c.height = 240; const g = c.getContext("2d"), r = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); }, F = 160, L = 404;
  const wheel = (x, y, R) => { for (let i = -R; i <= R; i++) { const w = Math.floor(Math.sqrt(R * R - i * i)); r(x - w, y + i, w * 2 + 1, 1, "#111018"); } for (let i = -R + 5; i <= R - 5; i++) { const w = Math.floor(Math.sqrt((R - 5) ** 2 - i * i)); r(x - w, y + i, w * 2 + 1, 1, "#8d93a6"); } r(x - 2, y - 2, 5, 5, "#3a3f54"); };
  r(0, F - 146, L, 176, "#111018"); r(0, F - 143, L - 3, 6, "#d9122f"); r(0, F - 143, L - 3, 2, "#ff4a5e"); r(0, F - 137, L - 3, 2, "#8e0d20");
  r(0, F - 135, L - 5, 135, "#b9bdc9"); for (let x = 6; x < L - 6; x += 18) { r(x, F - 135, 9, 135, "#c8ccd6"); r(x + 9, F - 135, 1, 135, "#9aa0b0"); } [40, 84].forEach(h => { r(0, F - h, L - 5, 5, "#8a90a2"); for (let x = 4; x < L - 8; x += 9) r(x, F - h + 2, 4, 1, "#4b5064"); });
  const sh = g.createLinearGradient(0, F - 135, 0, F); sh.addColorStop(0, "#0b0d1888"); sh.addColorStop(0.5, "#0b0d1833"); sh.addColorStop(1, "#0b0d1855"); g.fillStyle = sh; g.fillRect(0, F - 135, L - 5, 135); const dp = g.createLinearGradient(0, 0, L, 0); dp.addColorStop(0, "#0b0d1800"); dp.addColorStop(1, "#0b0d1899"); g.fillStyle = dp; g.fillRect(0, F - 135, L - 5, 135);
  r(0, F, L - 4, 26, "#7a5c3e"); r(0, F, L - 4, 2, "#111018"); for (let y = 7; y < 26; y += 6) r(0, F + y, L - 4, 1, "#654b32"); for (let x = 22; x < L; x += 58) r(x, F + 2, 1, 24, "#654b32");
  r(0, F + 26, L, 9, "#111018"); r(0, F + 27, L - 1, 6, "#d9122f"); for (let x = 8; x < L; x += 30) r(x, F + 28, 12, 3, "#f4f5f2");
  r(214, F + 35, 120, 5, "#2c3042"); [240, 278, 316].forEach(x => wheel(x, F + 48, 15)); r(120, F + 35, 6, 22, "#2c3042"); r(114, F + 55, 18, 4, "#2c3042");
  // тягач
  r(412, F - 122, 94, 172, "#111018"); r(414, F - 120, 88, 160, "#f4f5f2"); r(414, F - 120, 88, 14, "#d9122f"); r(462, F - 92, 42, 46, "#111018"); r(465, F - 89, 34, 40, "#29406b"); r(468, F - 86, 10, 34, "#4a6da6"); r(430, F - 40, 26, 3, "#c3c6d4"); r(414, F + 4, 90, 36, "#2c3042"); r(500, F + 8, 10, 14, "#ffe9b0"); r(414, F - 20, 88, 6, "#d9122f"); r(404, F + 22, 14, 10, "#111018"); wheel(432, F + 48, 16); wheel(486, F + 48, 16);
  return (wdTrCv = c);
}
/* ---- рисунок: живое ---- */
function wdCrate(F, x, y, w, h, b) {                          // x — левый край, y — низ
  const T = [["#b9834c", "#d6a66c", "#96683a"], ["#a9743f", "#c8935a", "#875a2f"], ["#c0905c", "#dcb27c", "#9c7142"]][b.s % 3], c = { fragile: "#1c7fb8", express: "#ff7a1c", heavy: "#15161b" }[b.type]; F(x, y - h, w, h, "#14151f"); F(x + 1, y - h + 1, w - 2, h - 2, T[0]); F(x + 1, y - h + 1, w - 2, 2, T[1]); F(x + w - 3, y - h + 1, 2, h - 2, T[2]);
  F(x + (b.s % 2 ? 6 : w / 2 - 2), y - h + 1, 4, h - 2, "#e0bd86"); if (c) { F(x + w - 13, y - 11, 9, 8, "#f4f5f2"); F(x + w - 12, y - 10, 7, 6, c); if (b.type === "heavy") F(x + 1, y - 4, w - 2, 3, "#15161b"); } else { F(x + w - 13, y - 9, 8, 5, "#f4f5f2"); F(x + w - 12, y - 7, 6, 1, "#15161b"); }
}
function wdPal(F, x, y, p) {                                  // паллета с коробками, x — середина, y — низ
  F(x - 25, y - 7, 50, 7, "#14151f"); F(x - 24, y - 6, 48, 2, "#c29a68"); [-24, -4, 16].forEach(o => F(x + o, y - 4, 8, 3, "#a5835a"));
  const b = (dx, dy, w, h, k) => wdCrate(F, x + dx, y - 7 - dy, w, h, { s: p.s + k, type: (p.s + k) % 11 === 0 ? "heavy" : "standard" }); b(-23, 0, 23, 18, 0); b(0, 0, 23, 18, 1); if (p.s % 4) { b(-20, 18, 20, 16, 2); b(0, 18, 18, 14, 3); } else b(-15, 18, 30, 17, 2);
  F(x - 23, y - 26, 46, 1, "#e8f2ff80"); F(x - 23, y - 14, 46, 1, "#e8f2ff60");
}
function wdBack(F, fl, base) {
  const g = WK.g, cx = WK.camR, T = WK.tr, e = WK_AT.edge, vis = (a, b) => b > cx && a < cx + WK.VW;
  // стеллажи и заказ
  if (vis(1420, 1940)) {
    WK.rk.forEach((c, b) => c.forEach((p, lv) => { if (!p) return; const sl = WK.ev && WK.ev.k === "slide" && WK.ev.b === b && lv === 1, k = sl ? 1 - WK.ev.left / WKE.slide.left : 0; if (sl) { const X = Math.round(WK_AT.rack[b] - cx), Y = base - 70; g.save(); g.translate(X + 16, Y); g.rotate((0.05 + k * 0.22) * 1 + Math.sin(WK.t * 14) * 0.02); g.translate(-16, 0); wdPal((x, y, w, h, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), w, h); }, 0, 0, p); g.restore(); } else wdPal(F, WK_AT.rack[b] + (p.off || 0), base - (lv ? 70 : 2), p); }));
    const o = WK.or; if (WK.me.drive || WK.job === "truck") { const p = o.st ? o.to : o.from, y = base - (p.lv ? 70 : 2), on = Math.sin(WK.t * 6) > -0.3, q = o.st ? "#4fd36a" : "#ffd23a"; if (on) { [[-28, -44, 10, 2], [18, -44, 10, 2], [-28, -44, 2, 10], [26, -44, 2, 10], [-28, -2, 10, 2], [18, -2, 10, 2], [-28, -10, 2, 10], [26, -10, 2, 10]].forEach(z => F(p.x + z[0], y + z[1], z[2], z[3], q)); } }
  }
  if (WK.or.kind === "in" && WK.or.st === 0) wdPal(F, WK_AT.dock[1], base + 6, { s: WK.or.s });
  if (WK.gone) wdPal(F, WK_AT.dock[1] + WK.gone.off, base + 6 - Math.max(0, 0.5 - WK.gone.t) * 10, WK.gone);
  if (!vis(WK_AT.feed - 40, WK_W)) return;
  // снег во дворе
  for (let i = 0; i < 54; i++) { const x = e + ((i * 83 + WK.t * (8 + i % 5 * 4)) % (WK_W - e)), y = ((i * 47 + WK.t * (26 + i % 4 * 9)) % 230); F(x, base - 226 + y, 1 + (i % 3 === 0), 1 + (i % 3 === 0), "#e8eefc"); }
  const X = e + T.x; g.drawImage(wdTruckArt(), Math.round(X - cx), base - 160);
  if (T.st !== "open" && T.st !== "empty") { F(X, base - 135, 4, 165, "#111018"); F(X + 1, base - 134, 60, 160, "#c3c6d4"); F(X + 60, base - 134, 2, 160, "#111018"); [20, 42].forEach(o => F(X + o, base - 134, 2, 160, "#6f7488")); if (T.st === "out") { F(X - 1, base + 26, 5, 6, "#ff3b52"); } return; }
  g.fillStyle = "#ffe9b018"; g.beginPath(); g.moveTo(e + 60 - cx, base - 133); g.lineTo(e + 90 - cx, base - 133); g.lineTo(e + 190 - cx, base + 26); g.lineTo(e - cx, base + 26); g.fill(); F(e + 58, base - 135, 34, 4, "#fff1c4");
  // стена коробок
  T.cols.forEach((c, i) => c.forEach((b, r) => { const w = WK.wob && WK.wob.i === i ? (1 - WK.wob.t / WK.wob.T) : 0, dx = w ? -Math.round((w * w * 20 + Math.sin(WK.t * 40) * 1.5) * (r + 1) / 4) : 0; wdCrate(F, WK_AT.wall + i * 32 - 16 + dx, base + 5 - r * 29 + (r && w ? Math.round(w * r) : 0), 31, 29, b); }));
  // телескопическая лента
  const x1 = wdEnd(), x0 = WK_AT.feed; F(x0, base - 38, x1 - x0, 12, "#14151f"); F(x0, base - 37, x1 - x0 - 1, 7, "#8d93a6"); for (let x = x1 - 4 - (WK.t * 74) % 6; x > x0; x -= 6) F(x, base - 37, 2, 7, "#5f6478"); F(x0, base - 30, x1 - x0 - 1, 3, "#f7c01d"); F(x0, base - 26, x1 - x0 - 34, 5, "#c42f2a"); F(x1 - 5, base - 42, 6, 18, "#14151f"); F(x1 - 4, base - 41, 4, 16, Math.sin(WK.t * 5) > 0 ? "#4fd36a" : "#2f9a55");
  [x0 + 26, x1 - 30].forEach(x => { F(x, base - 22, 5, 26, "#14151f"); F(x + 1, base - 22, 3, 25, "#6f7488"); F(x - 3, base + 2, 11, 5, "#14151f"); });
  WK.tb.forEach(b => wkBox(b.x - cx, base - 37, b.type, 2));
}
function wdFork(F, fl, driver) {
  const f = WK.fk, m = WK.me, x = m.drive ? m.x : f.x, D = m.drive ? m.dir : f.dir, y = fl + 3, mv = Math.abs(f.v), bob = m.drive ? (Math.sin(WK.t * 34) > 0 ? 1 : 0) : 0;
  if (x < WK.camR - 120 || x > WK.camR + WK.VW + 120) return;
  const R = (lx, ly, w, h, q) => F(D > 0 ? x + lx : x - lx - w, y + ly, w, h, q), disc = (lx, ly, r, q) => { for (let i = -r; i <= r; i++) { const w = Math.floor(Math.sqrt(r * r - i * i)); R(lx - w, ly + i, w * 2 + 1, 1, q); } };
  R(-48, -1, 112, 4, "#0c0e1a55");
  // мачта и вилы
  const h = Math.round(f.h), top = -98 - Math.max(0, h - 24);
  R(27, top, 9, -top - 6, "#14151f"); R(28, top + 1, 3, -top - 8, "#565c72"); R(32, top + 1, 3, -top - 8, "#3a3f54"); R(36, -32 - h, 5, 30, "#14151f"); R(37, -31 - h, 3, 28, "#8d93a6"); R(39, -7 - h, 48, 5, "#14151f"); R(39, -6 - h, 47, 2, "#aab0c2");
  // задние стойки, спинка
  R(-32, -100 - bob, 4, 60, "#14151f"); R(-29, -68 - bob, 8, 28, "#14151f"); R(-28, -67 - bob, 6, 26, "#3a3f54"); R(-28, -44 - bob, 24, 6, "#14151f"); R(-27, -43 - bob, 22, 3, "#3a3f54");
  if (driver) wkPerson({ look: m.look, x: x - D * 12, dir: D }, f.horn > 0.5 ? "honk" : "drive", f.tilt > 0.3 ? "hurt" : "", null, 3 + bob);
  // руль, корпус, противовес
  R(8, -58 - bob, 9, 3, "#14151f"); R(13, -56 - bob, 3, 12, "#14151f");
  const body = (a, b, c, d, q, hi, lo) => { R(a, b - bob, c, d, "#14151f"); R(a + 1, b + 1 - bob, c - 2, d - 2, q); R(a + 1, b + 1 - bob, c - 2, 2, hi); R(a + 1, b + d - 4 - bob, c - 2, 3, lo); };
  body(12, -48, 16, 40, "#d9122f", "#ff4a5e", "#9c0c22"); body(-22, -38, 36, 30, "#d9122f", "#ff4a5e", "#9c0c22"); body(-48, -46, 28, 38, "#363b4e", "#565c72", "#22263a"); R(-48, -46 - bob, 4, 5, "#14151f"); R(-44, -32 - bob, 18, 2, "#22263a"); R(-44, -27 - bob, 18, 2, "#22263a"); R(-18, -30 - bob, 28, 9, "#f4f5f2"); R(-15, -28 - bob, 13, 2, "#d9122f"); R(-15, -25 - bob, 20, 1, "#15161b"); R(-50, -40 - bob, 3, 6, WK.keys.size || mv < 5 ? "#ff3b52" : "#7a1a28");
  // крыша, передняя стойка, маячок
  R(17, -98 - bob, 4, 52, "#14151f"); R(-36, -104 - bob, 62, 6, "#14151f"); R(-35, -103 - bob, 60, 2, "#565c72"); R(-30, -109 - bob, 8, 5, "#14151f"); R(-29, -108 - bob, 6, 4, m.drive && Math.sin(WK.t * 9) > 0 ? "#ffb52e" : "#a86a10"); R(22, -94 - bob, 5, 6, "#ffe9b0");
  disc(-34, -8, 10, "#14151f"); disc(-34, -8, 5, "#8d93a6"); disc(17, -9, 11, "#14151f"); disc(17, -9, 6, "#8d93a6"); const a = x * 0.09 * D; [[-34, -8, 4], [17, -9, 5]].forEach(w => R(w[0] + Math.round(Math.cos(a) * w[2]) - 1, w[1] + Math.round(Math.sin(a) * w[2]) - 1, 3, 3, "#3a3f54"));
  // груз
  const L = f.load; if (L) {
    const lx = x + D * 64 + (f.off || 0), ly = y - 7 - h, g = WK.g; g.save(); g.translate(Math.round(lx - WK.camR) + D * 20, Math.round(ly)); g.rotate(D * f.tilt * 0.3 + (f.tilt > 0.2 ? Math.sin(WK.t * 26) * 0.02 : 0)); g.translate(-D * 20, 0); const G = (x2, y2, w, hh, q) => { g.fillStyle = q; g.fillRect(Math.round(x2), Math.round(y2), w, hh); };
    if (L.gr === undefined) wdPal(G, 0, 0, L); else { G(-30, -76, 60, 76, "#14151f"); G(-27, -64, 54, 60, "#3a1c22"); for (let i = 0; i < WK.gr[L.gr].n; i++) { G(-26 + (i % 3) * 18, -22 - Math.floor(i / 3) * 17, 17, 16, "#7a522c"); G(-25 + (i % 3) * 18, -21 - Math.floor(i / 3) * 17, 15, 14, i % 2 ? "#b9834c" : "#a9743f"); } for (let i = 0; i <= 6; i++) G(-28 + i * 9, -64, 2, 62, WK_COL[L.gr]); [64, 44, 24, 4].forEach(q => G(-28, -q, 56, 2, WK_COL[L.gr])); G(-28, -76, 56, 11, "#f4f5f2"); g.fillStyle = "#15161b"; g.font = "700 12px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(SCAN_CITY[L.gr][3], 0, -70); }
    g.restore();
  }
  if (f.horn > 0.35) [0, 1, 2].forEach(i => R(44 + i * 7, -92 - i * 4 + Math.round(f.horn * 6), 3, 9 + i * 8, "#ffd23a"));
  if (f.tilt > 0.12 && L) { F(x - 16, y - 122, 32, 6, "#14151f"); F(x - 15, y - 121, Math.round(30 * Math.min(1, f.tilt)), 4, f.tilt > 0.55 ? "#ff3b52" : "#ffd23a"); }
}
function wdFloor(fl) { WK.fb.forEach((b, i) => wkBox(b.x - WK.camR, fl + 3 + (i % 3) * 3, b.p.type, 4)); if (WK.fly2) WK.fly2.forEach(q => wkBox(q.x + (q.x1 - q.x) * q.t - WK.camR, fl - q.y - Math.sin(q.t * Math.PI) * 26, q.p.type, 2)); }
