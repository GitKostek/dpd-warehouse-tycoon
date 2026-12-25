"use strict";
/* 2.7: игра начинается с живого склада, а прежний экран — «офис», куда заходят тратить деньги.
   Первая ночь (state.tour 0…3, 9 — пройдена): посылки → вузек → фура → офис. Без происшествий и начальника.
   Особые ночи (nightKind): каждая третья смена — dark (нет света), friday (Black Friday), audit (проверка из Варшавы).
   wkGo(at) — войти на склад, когда станет можно; строка цели под картой — wkGoalUi(). */
const NIGHTS = ["dark", "friday", "audit"], NIGHT_PAY = { last: 2, dark: 1.3, friday: 1.2, audit: 1.5 }, TOUR_NEED = [2, 1, 3], TOUR_JOB = ["line", "truck", "unload"];
const nightKind = () => (state.fin.on ? "last" : state.shiftsDone % 3 === 2 ? NIGHTS[Math.floor(state.shiftsDone / 3) % 3] : "");
const nightMult = () => NIGHT_PAY[nightKind()] || 1;
const tourOn = () => state.tour < 9;
const ROLE_AT = { scan: "line", sort: "line", unload: "unload", truck: "truck" };

function wkGo(at) {                                          // ждём, пока закроются карточки и сцена освободится
  let n = 0; const iv = setInterval(() => { if (WK || ++n > 40) { clearInterval(iv); return; } if (wkCanOpen()) { clearInterval(iv); wkStart(at); } }, 250);
}
function firstNight() {                                      // новый игрок: без планёрки, сразу посылка в руках
  if (!state.shiftPlan) state.shiftPlan = computePlan(); newTasks(); lastWall = Date.now(); acc = 0; wkGo("line");
}
function nightInit() {
  const n = nightKind();
  if (tourOn()) {
    state.tour = clamp(state.tour, 0, 3); WK.tourN = 0; WK.evAt = 1e9; WK.nb.wait = 1e9; WK.nb.x = 290; WK.nb.turn = 0; WK.nb.dir = -1; tourStep(true);
    if (state.tour === 0) { const m = WK.me, p = WK.belt.shift(); p.type = "standard"; m.x = 520; m.carry = [p]; WK.belt.forEach(q => { q.type = "standard"; }); wkCarryUi(); }
  } else if (n === "last") finalInit();
  else if (n) {
    WK.night = n; if (n === "audit") { WK.nb.see *= 1.3; WK.nb.spd *= 1.3; }
    wkHint(t("nt_" + n + "_h"), 6500); setTimeout(() => sfx("alarm"), 400);
  }
  wkGoalUi(true); wkRunUi();
}
/* ---- первая ночь ---- */
function tourStep(first) {
  const s = state.tour; if (s > 2) { WK.job = "line"; wkGoalUi(true); wkHint(t("tr_h3"), 9000); $("wkX").classList.add("call"); return; }
  WK.job = TOUR_JOB[s]; WK.tourN = 0; WK.me.en = 100;
  if (s === 1) { WK.or = { from: { x: WK_AT.dock[1], lv: 0 }, to: { b: 0, lv: 0, x: WK_AT.rack[0] }, st: 0, t: 0, s: 5, kind: "in" }; WK.rk[0][0] = null; }
  if (!first || s) { WK.me.auto = s === 1 ? WK.fk.x - 12 : WK_AT.edge + 50; }
  wkHint(t("tr_h" + s), 7000); wkGoalUi(true);
}
function tourDid(kind) {                                     // line — посылка в граде, truck — рейс, unload — коробка на ленте
  finalDid(kind);
  if (!WK || !tourOn() || TOUR_JOB[state.tour] !== kind) return;
  if (++WK.tourN < TOUR_NEED[state.tour]) { wkGoalUi(true); return; }
  state.tour++; const m = basePay() * 90 + 12; earn(m); WK.earned += m; sfx("achieve"); wkPop(`+${money(m)}`, WK.me.x, 126, "good");
  if (kind === "truck") setTimeout(() => { if (WK && WK.me.drive) { WK.fk.v = 0; wdAct("off"); } if (WK) tourStep(); }, 900); else setTimeout(() => WK && tourStep(), 900);
  save(false);
}
function tourEnd() { state.tour = 9; save(false); }
/* ---- строка цели ---- */
let wkGoalKey = "";
function wkGoalUi(force) {
  if (!WK) return; let s;
  if (tourOn()) s = state.tour > 2 ? t("tr_g3") : `${t("tr_g" + state.tour)}  ${WK.tourN}/${TOUR_NEED[state.tour]}`;
  else { const c = CAREER[state.career + 1]; if (state.fin.on) s = finText(); else if (!c) s = t(finCan() ? "fin_call" : "cr_top"); else if (careerReady()) s = t("gl_ready"); else { const n = c.need.find(q => q[1]() < q[2]); s = n ? `${t("career_" + (state.career + 1))}: ${t("cr_n_" + n[0]).toLowerCase()}  ${fmt(Math.floor(n[1]()))}/${fmt(n[2])}` : t("cr_wait"); } }
  if (WK.night) s = `${t("nt_" + WK.night)} ×${String(nightMult()).replace(".", ",")}  ·  ${s}`;
  if (!force && s === wkGoalKey) return; wkGoalKey = s; $("wkGoal").textContent = s;
  const up = $("tabUpgBadge"), n = up && !up.hidden ? up.textContent : ""; $("wkX").dataset.n = n; $("wkX").classList.toggle("has", !!n && !tourOn());
}
setInterval(() => wkGoalUi(), 900);
/* ---- темнота ---- */
let nkCv = null;
function nightDraw(fl) {
  if (WK.night !== "dark") return; nkCv = nkCv || document.createElement("canvas"); if (nkCv.width !== WK.VW || nkCv.height !== WK.VH) { nkCv.width = WK.VW; nkCv.height = WK.VH; }
  const g = nkCv.getContext("2d"), m = WK.me, cx = WK.camR; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, nkCv.width, nkCv.height); g.fillStyle = "rgba(6,8,18,.86)"; g.fillRect(0, 0, nkCv.width, nkCv.height); g.globalCompositeOperation = "destination-out";
  const glow = (x, y, r, a) => { [1, 0.78, 0.56].forEach(k => { g.fillStyle = `rgba(0,0,0,${a})`; const R = Math.round(r * k); for (let i = -R; i < R; i += 4) { const w = Math.round(Math.sqrt(R * R - i * i) / 4) * 4; g.fillRect(Math.round(x - w), Math.round(y + i), w * 2, 4); } }); };
  const x = m.x - cx, d = m.dir; glow(x, fl - 46, m.drive ? 84 : 66, 0.5);
  for (let k = 0; k < 2; k++) { g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.moveTo(x, fl - 80); g.lineTo(x + d * (m.drive ? 250 : 175), fl - 118 + k * 22); g.lineTo(x + d * (m.drive ? 250 : 175), fl + 16 - k * 12); g.lineTo(x, fl - 56); g.fill(); }
  const n = WK.nb, nx = n.x - cx; g.fillStyle = "rgba(0,0,0,.62)"; g.beginPath(); g.moveTo(nx, fl - 80); g.lineTo(nx + n.dir * n.see, fl - 98); g.lineTo(nx + n.dir * n.see, fl + 8); g.lineTo(nx, fl - 60); g.fill(); glow(nx, fl - 60, 26, 0.35);
  [WK_AT.scan, WK_AT.coffee - 8, WK_AT.park - 20].forEach(q => glow(q - cx, fl - 92, 34, 0.4)); WK.crew.forEach(c => glow(c.x - cx, fl - 60, 16, 0.22));
  WK.g.drawImage(nkCv, 0, 0);
}
/* ---- офис: одна главная цель, остальное свёрнуто ---- */
document.querySelectorAll("details.gl").forEach(d => {
  const k = "dpd-gl-" + d.id; try { d.open = localStorage.getItem(k) === "1"; } catch (e) { /* без памяти */ }
  d.addEventListener("toggle", () => { try { localStorage.setItem(k, d.open ? "1" : "0"); } catch (e) { /* без памяти */ } });
});
setInterval(() => {
  if (document.hidden || WK) return;
  const b = $("goWalk"); b.hidden = !(wkCanOpen() || (brk && RM.on)); const can = brCanTrain(); $("glCrew").classList.toggle("hot", can);
}, 600);
$("goWalk").addEventListener("click", () => wkStart());
$("rpOffice").addEventListener("click", () => { RM.line = true; chooseRole("scan", true); });
