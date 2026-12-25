"use strict";
/* 2.3: карьера — зачем играть завтра.
   Шесть должностей. У каждой — список дел (CAREER[n].need) и то, что она открывает (career_pN в i18n).
   Повышение — не чаще одного за смену. Табель: печать за первую законченную смену каждого календарного дня;
   печати не сгорают, если пропустить день; каждые пять — премия. С бригадира — приказ на смену. */
const CAREER = [null,
  { need: [["carry", () => state.walkParcels, 10], ["deliv", () => state.deliveries, 2]] },
  { need: [["shifts", () => state.shiftsDone, 3], ["sorted", () => state.sorted, 40], ["boss", () => state.bossWins, 1]] },
  { need: [["shifts", () => state.shiftsDone, 7], ["plans", () => state.plansMet, 4], ["boss", () => state.bossWins, 4], ["gradas", () => state.walkGradas, 5]] },
  { need: [["boss", () => state.bossWins, 10], ["trailers", () => state.trailers, 10], ["deliv", () => state.deliveries, 20], ["gradas", () => state.walkGradas, 12]] },
  { need: [["shifts", () => state.shiftsDone, 30], ["boss", () => state.bossWins, 25], ["gradas", () => state.walkGradas, 25], ["stamps", () => state.stamps, 10]] }
];
const ORDERS = ["speed", "belt", "calm"], STAMP_STEP = 5;
const careerOrder = () => (state.career >= 3 && state.orderShift === state.shiftsDone ? state.order : "");
const careerDone = () => { const c = CAREER[state.career + 1]; return !!c && c.need.every(n => n[1]() >= n[2]); };
const careerWait = () => state.careerShift === state.shiftsDone;               // в эту смену уже повышали
const careerReady = () => careerDone() && !careerWait();
const stampPay = () => Math.max(100, Math.round((D.auto * 480 + D.clickPower * 300) * PAY));
// как должность видно на бойце: лидер — красная кепка, бригадир и начальник — белая каска, директор — красная каска
function careerLook() {
  const l = FT_LOOK.player, c = state.career || 0, k = c >= 5 ? ["helmet", "#d9122f"] : c >= 3 ? ["helmet", "#eef0ec"] : c >= 2 ? ["cap", "#c4102b"] : ["puff", ""];
  l.head = ftHead(FT_STYLE[k[0]] || FT_STYLE.curly); l.cap = k[1]; l.id = "p" + c;
  return c;
}
function careerShiftEnd() {
  const d = new Date(), day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (state.stampDay !== day) {
    state.stampDay = day; state.stamps++;
    const n = state.stamps % STAMP_STEP;
    if (!n) { const m = stampPay(); earn(m); setTimeout(() => toast(t("cr_stamp_pay", { m: money(m) })), 2500); log(t("cr_stamp_pay", { m: money(m) }), "DONE"); }
    else setTimeout(() => toast(t("cr_stamp", { n: STAMP_STEP - n })), 2500);
  }
  recompute();
  if (careerReady()) setTimeout(() => toast(t("cr_ready_toast")), 6500);
}
function careerPromote() {
  if (!careerReady()) return;
  state.career++; state.careerShift = state.shiftsDone;
  careerLook(); recompute(); save(false);
  log(t("cr_log", { r: rank() }), "LVL"); sfx("level");
  const dlg = document.createElement("dialog");
  dlg.className = "news promo"; dlg.setAttribute("aria-labelledby", "prH");
  dlg.innerHTML = `<div class="nw-hall" aria-hidden="true"></div><article class="nw-sheet"><header><span>${escapeHtml(t("cr_order"))}</span><b>№${state.career}</b></header>
    <div class="pr-stage"><canvas width="${FT_W}" height="${FT_H}" aria-hidden="true"></canvas><em class="ft-stamp ok">${escapeHtml(t("bf_signed"))}</em></div>
    <div class="nw-in"><p class="pr-from">${escapeHtml(t("cr_from", { a: t("career_" + (state.career - 1)) }))}</p><h2 id="prH">${escapeHtml(rank())}</h2><p class="pr-perk">${escapeHtml(t("career_p" + state.career))}</p></div>
    <button type="button" class="nw-btn">${escapeHtml(t("cr_ok"))}</button></article>`;
  document.body.appendChild(dlg);
  const g = dlg.querySelector("canvas").getContext("2d"), img = g.createImageData(FT_W, FT_H);
  let k = 0; const tick = () => { ftRaster(img, FT_LOOK.player, WKP[k++ % 4 > 1 ? "clip" : "clip2"], "happy", { near: "clip" }, false); g.putImageData(img, 0, 0); }; tick();
  const iv = setInterval(tick, 260);
  const close = () => dlg.close();
  dlg.querySelector(".nw-btn").addEventListener("click", close);
  dlg.addEventListener("keydown", e => e.stopPropagation());
  dlg.addEventListener("close", () => { clearInterval(iv); dlg.remove(); requestRender(); });
  dlg.showModal(); dlg.querySelector(".nw-btn").focus({ preventScroll: true });
  setTimeout(() => sfx("win"), 500);
  careerDraw(true);
}
let careerKey = "";
function careerDraw(force) {
  const box = $("careerBox"), c = state.career, nx = CAREER[c + 1], ord = careerOrder();
  const vals = nx ? nx.need.map(n => Math.min(n[2], Math.floor(n[1]()))) : [], key = [c, vals, state.stamps, ord, careerWait(), state.orderShift, window.I18N && window.I18N.lang].join();
  if (!force && key === careerKey) return; careerKey = key;
  const inRow = state.stamps % STAMP_STEP, full = state.stampDay && inRow === 0 && state.stamps > 0 ? STAMP_STEP : inRow;
  box.innerHTML = `
    <div class="cr-now"><img src="${ftFaceURL("player")}" alt=""><div><small>${escapeHtml(t("cr_now"))}</small><b>${escapeHtml(rank())}</b></div></div>
    <ol class="cr-path" aria-label="${escapeHtml(t("cr_path"))}">${[0, 1, 2, 3, 4, 5].map(i => `<li class="${i < c ? "was" : i === c ? "cur" : ""}" title="${escapeHtml(t("career_" + i))}"></li>`).join("")}</ol>
    ${nx ? `<div class="cr-next"><p><b>${escapeHtml(t("cr_next", { r: t("career_" + (c + 1)) }))}</b><span>${escapeHtml(t("career_p" + (c + 1)))}</span></p>
      <ul>${nx.need.map((n, i) => `<li class="${vals[i] >= n[2] ? "ok" : ""}"><span>${escapeHtml(t("cr_n_" + n[0]))}</span><b>${vals[i] >= n[2] ? icon("check") : `${fmt(vals[i])} / ${fmt(n[2])}`}</b></li>`).join("")}</ul>
      <button type="button" class="secondary-btn" id="crUp"${careerReady() ? "" : " disabled"}>${escapeHtml(t(careerReady() ? "cr_up" : careerDone() ? "cr_wait" : "cr_todo"))}</button></div>` : `<p class="cr-top">${escapeHtml(t("cr_top"))}</p>`}
    ${c >= 3 ? `<div class="cr-ord"><b class="st-head">${escapeHtml(t("cr_ord_h"))}</b><div>${ORDERS.map(o => `<button type="button" data-ord="${o}" aria-pressed="${ord === o}"${ord && ord !== o ? " disabled" : ""}><b>${escapeHtml(t("cr_o_" + o))}</b><small>${escapeHtml(t("cr_o_" + o + "_d"))}</small></button>`).join("")}</div></div>` : ""}
    `;
  $("tabelBox").innerHTML = `<div class="cr-tab"><div>${Array.from({ length: STAMP_STEP }, (_, i) => `<i class="${i < full ? "on" : ""}">${i < full ? "OK" : i === STAMP_STEP - 1 ? "zł" : ""}</i>`).join("")}</div><small>${escapeHtml(t("cr_tab_d"))}</small></div>`;
}
$("careerBox").addEventListener("click", e => {
  if (e.target.closest("#crUp")) { careerPromote(); return; }
  const b = e.target.closest("[data-ord]");
  if (b && !careerOrder()) { state.order = b.dataset.ord; state.orderShift = state.shiftsDone; recompute(); save(false); sfx("buy"); toast(t("cr_ord_ok", { o: t("cr_o_" + state.order) })); careerDraw(true); requestRender(); }
});
setInterval(() => {
  if (document.hidden) return;
  careerDraw();
  const tab = document.querySelector('[data-tab-btn="goals"]'); let b = tab.querySelector(".cr-badge");
  if (!b) { b = document.createElement("i"); b.className = "nav-badge cr-badge"; b.textContent = "!"; tab.appendChild(b); }
  b.hidden = !(careerReady() || (state.career >= 3 && !careerOrder()));
}, 1000);
if (window.I18N) window.I18N.onChange(() => careerDraw(true));
careerLook(); careerDraw(true);
