"use strict";
/* 2.6: твоя бригада. Четыре кореша (BR), у каждого доверие и обучение: state.crew[i] = { t: 0…10 (может уйти в минус), l: уровень, n: своё имя }.
   Доверие растёт за помощь в живом складе (рассыпал посылки, просит кофе) и падает, если сбить вузеком. С BR_PERK открывается польза:
   0 — даёт энергетик, 1 — предупреждает о начальнике и прикрывает, 2 — быстро носит, 3 — сам чинит ленту и полки.
   Обучение стоит денег, даёт +10% ко всему доходу за уровень и требует доверия: это то, на что копят поздние смены. */
const BR_PERK = 3, BR_MAX = 10, BR = [0, 1, 2, 3];
const brName = i => state.crew[i].n || t("br_n" + i);
const brOn = i => frHere(FR_BR[i]) && state.crew[i].t >= BR_PERK;
// обучение — один курс на всю бригаду, а не цена за человека. brLv — сколько курсов прошли; каждый даёт +10% ко всему доходу
const brLv = () => state.crew.reduce((a, c) => a + c.l, 0);
const brCost = () => Math.round(3000 * Math.pow(3, Math.floor(brLv() / 4)) * (1 + (brLv() % 4) * 0.35) / 100) * 100;
const brNeed = () => Math.min(BR_MAX, Math.floor(brLv() / 4) + 1);
const brBest = () => Math.max(0, ...BR.filter(i => frHere(FR_BR[i])).map(i => state.crew[i].t));
const brCanTrain = () => brBest() >= brNeed() && state.money >= brCost();
BR.forEach(i => { FT_LOOK["br" + i] = WK_CREW[i]; }); FR_BR.concat(FR_NEW).forEach(id => { FT_LOOK["fr_" + id] = frLook(id); });

function brTrust(i, d) {
  const c = state.crew[i], was = brOn(i); if (i === 0) d = d > 0 ? d + 1 : Math.ceil(d / 2);   // Юрчик добрый
  c.t = clamp(c.t + d, -3, BR_MAX);
  if (WK) { const w = WK.crew.find(q => q.br === i); if (w) wkPop(t(d > 0 ? "br_up" : "br_down", { n: brName(i) }), w.x, 128, d > 0 ? "good" : "bad"); }
  if (!was && brOn(i)) { setTimeout(() => toast(t("br_open", { n: brName(i), p: t("br_p" + i) })), 900); sfx("achieve"); }
  brDraw(true);
}

/* ---- живой склад ---- */
function brInit() {                                          // свои кореша всегда на смене; прикрывает второй
  WK.crew.forEach((c, i) => { const k = FR_BR.indexOf(c.look.fr); if (i < 4 && k >= 0) c.br = k; });
  WK.boostAt = -99; WK.warnAt = 6; WK.told = false; WK.mug = false;
}
const brMan = i => WK.crew.find(c => c.br === i);
function brOption() {
  const m = WK.me, e = WK.ev; if (m.carry.length) return null;
  if (e && e.k === "ask") { if (!WK.mug && Math.abs(m.x - WK_AT.coffee) < 34) return ["brew"]; if (WK.mug && Math.abs(m.x - e.c.x) < 34) return ["give"]; }
  const b = brMan(0); if (b && brOn(0) && b.st !== "down" && m.en < 70 && Math.abs(m.x - b.x) < 30 && WK.t - WK.boostAt > 45) return ["boost"];
  return null;
}
function brAct(k) {
  const m = WK.me, e = WK.ev;
  if (k === "brew") { WK.mug = true; m.busy = 0.5; m.pose = "scan"; sfx("door"); wkHint(t("br_ask_go", { n: brName(e.c.br) })); }
  if (k === "give") { const c = e.c; WK.mug = false; m.pose = "scan"; m.busy = 0.25; c.st = "slack"; c.kind = "drink"; c.t = 0; wkeEnd(true, wkePay(60)); c.wait = 4; wkSay(c, frSay(c, "ok") || t("br_ask_ok")); brTrust(c.br, 2); }
  if (k === "boost") { const b = brMan(0); WK.boostAt = WK.t; m.en = Math.min(100, m.en + 60); m.st = "drink"; m.t = 1; sfx("vend" in SFX ? "vend" : "buy"); wkSay(b, frSay(b, "boost") || t("br_boost")); }
}
const brTarget = () => { const e = WK.ev; return e && e.k === "ask" && !WK.me.carry.length ? (WK.mug ? e.c.x : WK_AT.coffee) : null; };
function brAskStart(e) { e.c = pick(WK.crew.filter(c => c.br !== undefined && c.st !== "cover" && c.st !== "down")); e.c.box = false; e.c.job = ""; e.c.st = "idle"; e.c.wait = 60; WK.mug = false; wkSay(e.c, frSay(e.c, "ask") || t("br_ask_say"), 3000); }
function brStep(dt) {
  const n = WK.nb, m = WK.me, e = WK.ev; if (WK.mug && !(e && e.k === "ask")) WK.mug = false;
  if (e && brOn(3) && e.t > 9) { const c = brMan(3); if (e.k === "jam") { wkSay(c, frSay(c, "fix") || t("br_fix")); WK.shake = 3; wkeEnd(true, wkePay(35)); } else if (e.k === "slide") { wkSay(c, frSay(c, "fix") || t("br_fix")); wkeEnd(true, wkePay(35)); } }
  WK.warnAt -= dt;
  if (brOn(1) && WK.warnAt <= 0 && n.st !== "tell") { const d = m.x - n.x, a = Math.abs(d); if (a > WK.VW / 2 - 20 && a < 440 && d * n.dir > 0 && Math.abs(n.vx || 0) > 1) { WK.warnAt = 13; wkHint(t(d > 0 ? "br_warn_l" : "br_warn_r", { n: brName(1) }), 2200); sfx("whistle" in SFX ? "whistle" : "tick"); } }
  if (!WK.told && WK.t > 25 && n.st === "walk" && !(n.wait > 0)) { const i = BR.find(q => frHere(FR_BR[q]) && state.crew[q].t < 0); if (i !== undefined) { WK.told = true; n.to = clamp(m.x, 290, 1990); wkHint(t("br_told", { n: brName(i) }), 3600); } }
}
function brTags(fl) {                                        // имя над ближайшим корешем
  const g = WK.g, m = WK.me; if (m.drive) return;
  const c = WK.crew.filter(q => q.br !== undefined && q.st !== "down" && Math.abs(q.x - m.x) < 60).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0]; if (!c || WK.says.some(s => s.who === c)) return;
  const s = brName(c.br); g.font = "700 12px Handjet, sans-serif"; const w = Math.ceil(g.measureText(s).width) + 8, x = Math.round(c.x - WK.camR), y = Math.round(fl - 124 - c.dy); g.fillStyle = "#14151f"; g.fillRect(x - w / 2, y, w, 13); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y + 7);
}

/* ---- карточка во вкладке «Цели» ---- */
let brKey = "", brEdit = -1;
function brTrain() {
  const p = brCost(); if (!brCanTrain()) return; const c = state.crew.reduce((a, q) => (q.l < a.l ? q : a));
  state.money -= p; c.l++; recompute(); save(false); sfx("buy"); toast(t("br_trained", { l: brLv() * 10 })); brDraw(true); requestRender();
}
function brDraw(force) {
  const box = $("crewBox"); if (!box || brEdit >= 0) return;
  const key = JSON.stringify(state.crew) + brCanTrain() + state.shiftsDone + state.hired.join() + frSelfieOn() + (window.I18N && window.I18N.lang); if (!force && key === brKey) return; brKey = key;
  const sum = brLv(), p = brCost(), low = brBest() < brNeed();
  box.innerHTML = `<p class="br-d">${sum ? `<b>+${sum * 10}%</b> ` : ""}${escapeHtml(t(frCount() ? "br_d" : "fr_none"))}</p>${BR.filter(i => frHere(FR_BR[i])).map(i => {
    const c = state.crew[i];
    return `<article class="br-row fr-row"><img src="${ptURL(FR_BR[i])}" alt=""><div class="br-m"><button type="button" class="br-name" data-ren="${i}" title="${escapeHtml(t("br_ren"))}">${escapeHtml(brName(i))}</button><small class="${brOn(i) ? "on" : ""}">${escapeHtml(brOn(i) ? t("br_p" + i) : t("br_lock", { p: t("br_p" + i), n: BR_PERK }))}</small>
      <div class="br-t${c.t < 0 ? " neg" : ""}" role="img" aria-label="${escapeHtml(t("br_trust", { n: c.t }))}">${Array.from({ length: BR_MAX }, (_, k) => `<i class="${k < Math.abs(c.t) ? "on" : ""}"></i>`).join("")}</div></div></article>`; }).join("")}${FR_NEW.filter(frHere).map(id => `<article class="br-row fr-row"><img src="${ptURL(id)}" alt=""><div class="br-m"><b class="br-name">${escapeHtml(t("fr_" + id))}</b><small class="on">${escapeHtml(t("fr_p_" + id))}</small></div></article>`).join("")}${frLeft().length ? `<p class="fr-wait">${escapeHtml(t("fr_more_s", { n: frCount() }))}</p>` : ""}${brBest() > 0 ? `<button type="button" class="fr-selfie more" data-tr="1"${brCanTrain() ? "" : " disabled"}><b>${escapeHtml(t("br_course"))}</b><small>${escapeHtml(low ? t("br_need", { n: brNeed() }) : `${money(p)}. ${t("br_course_s")}`)}</small></button>` : ""}<button type="button" class="fr-selfie" data-selfie="1"${frSelfieOn() ? "" : " disabled"}><b>${escapeHtml(t("fr_photo"))}</b><small>${escapeHtml(t(frSelfieOn() ? "fr_photo_ok" : "fr_photo_no"))}</small></button>`;
}
$("crewBox").addEventListener("click", e => {
  if (e.target.closest("[data-selfie]")) { frSelfieOpen(); return; } const a = e.target.closest("[data-tr]"), r = e.target.closest("[data-ren]");
  if (a) { brTrain(); return; } if (!r) return;
  const i = +r.dataset.ren, f = document.createElement("input"); brEdit = i; f.className = "br-in"; f.maxLength = 12; f.value = brName(i); f.setAttribute("aria-label", t("br_ren")); r.replaceWith(f); f.focus(); f.select();
  let done = false; const end = ok => { if (done) return; done = true; const v = f.value.trim().slice(0, 12); if (ok) { state.crew[i].n = v === t("br_n" + i) ? "" : v; save(false); } brEdit = -1; brDraw(true); };
  f.addEventListener("blur", () => end(true)); f.addEventListener("keydown", k => { k.stopPropagation(); if (k.key === "Enter") end(true); if (k.key === "Escape") end(false); });
});
setInterval(() => { if (!document.hidden) brDraw(); }, 1000);
if (window.I18N) window.I18N.onChange(() => { brEdit = -1; brDraw(true); });
brDraw(true);
