"use strict";
/* 2.2: 1) кнопки и этикетка для разных посылок (логика — SC и scan*() в 03-gameplay.js);
        2) короткая стычка с Norbid в первую смену — чтобы новичок сразу увидел бой;
        3) метка «REC» на вкладке «Начальство»: сколько твоих промахов записали камеры. */

/* ---- посылки ---- */
function scanUi(fx) {
  const b = document.body, k = scanKind();
  b.dataset.parcel = k;
  b.classList.toggle("sc-hold", fx === "hold");
  const label = document.querySelector(".work-controls > .current-parcel:not(.cp-ghost)");
  label.classList.toggle("crack", SC.crack > 0 && currentParcel.id === "fragile" && fx !== "fail");
  if (["crack", "fail", "lift"].includes(fx)) restartClass(label, fx === "lift" ? "sc-lift" : "sc-shake");
}
(() => {
  const S = id => document.getElementById(id);
  const row = () => { const d = document.createElement("div"); d.className = "city-row"; d.innerHTML = `<b class="ci"></b>` + SCAN_CITY.map((c, i) => `<button type="button" data-c="${i}"><b>${c[0]}</b><small>${c[2].length > 1 ? `${c[2][0]}–${c[2][c[2].length - 1]}` : c[2][0]}</small></button>`).join(""); d.addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b && e.isTrusted) { scanCity(+b.dataset.c, e); } }); return d; };
  S("workBtn").after(row()); S("mobileBar").appendChild(row());
  // удержание: палец или мышь
  for (const id of ["workBtn", "mbScan"]) {
    const b = S(id);
    b.addEventListener("pointerdown", e => { if (e.button > 0 || scanKind() !== "fragile") return; SC.down = true; scanHoldStart(e); });
    b.addEventListener("contextmenu", e => e.preventDefault());
  }
  const up = () => { if (!SC.down) return; SC.down = false; SC.swallow = performance.now(); scanHoldEnd(); };
  window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up); window.addEventListener("blur", () => { up(); scanHoldEnd(); });
  // этикетка: следующие посылки, индекс потерянной, время срочной
  const label = document.querySelector(".work-controls > .current-parcel"), next = document.createElement("span"), life = document.createElement("i");
  next.className = "cp-next"; life.className = "cp-life"; label.querySelector(".cp-route").appendChild(next); label.appendChild(life);
  const base = window.DPDLabel;
  window.DPDLabel = id => {
    base(id);
    const c = SCAN_CITY[SC.city];
    S("cpCity").textContent = id === "lost" ? SC.index : c[0];
    S("cpNum").textContent = `${id === "lost" ? "???" : c[1]} ${S("cpNum").textContent.split(" ").slice(1).join(" ")}`;
    document.querySelectorAll(".city-row .ci").forEach(e => { e.textContent = SC.index; });
    next.innerHTML = SC.queue.slice(0, 3).map(k => `<i data-t="${k}">${icon(PARCELS.find(p => p.id === k).icon)}</i>`).join("");
    scanUi("");
  };
  window.DPDLabel(currentParcel.id);
  S("parcelInfo").textContent = t("sc_i_" + currentParcel.id);
  let last = performance.now(), kind = "";
  setInterval(() => {
    const now = performance.now(), dt = Math.min(200, now - last); last = now;
    const k = scanKind(); if (k !== kind) { kind = k; if (!SC.hold) scanUi(""); }
    if (k !== "express" || document.hidden) return;
    if (SC.life > 0) { SC.life -= dt * (state.scanSeen.includes("express") ? 1 : 0.5); life.style.width = `${Math.max(0, SC.life / SCAN_LIFE * 100)}%`; if (SC.life <= 0) { SC.late = true; sfx("block"); requestRender(); } }
  }, 80);
})();

/* ---- первая стычка ---- */
function startDemoFight() {
  state.demoDone = true; save(false);
  const info = { ...bossInfo(1) };
  boss = { ...newBossRun(), active: true, calling: true, endsAt: Infinity, nextMechAt: Infinity, nextTalkAt: Infinity, nextAccuseAt: Infinity };
  if (rush.visible) hideRush(performance.now());
  goFloor(); scene.classList.add("boss-mode"); showActor(info); sfx("alarm");
  office.timers.push(setTimeout(() => { if (boss.active) bossSay(t("ft_demo_call"), 2400); }, 500));
  office.timers.push(setTimeout(() => ftStart(info, true), reduceMotion ? 500 : 2600));
  requestRender();
}
function ftDemoEnd(won) {
  endFightCommon(); setMood(won ? "beaten" : "smug"); bossSay(t("ft_demo_bye"), 2300);
  boss.cooldownUntil = performance.now() + 8000; state.bossHp = bossMaxHp(state.bossLevel);
  if (won) { earn(40); addXP(30); crewCheer(); sfx("win"); }
  toast(t(won ? "ft_demo_t1" : "ft_demo_t0")); leaveFight(2000); save(false); requestRender();
}
setInterval(() => {
  // метка REC
  const n = (state.slips || []).filter(s => !s.used).length, b = document.querySelector('[data-tab-btn="boss"]');
  let r = b.querySelector(".rec-badge"); if (!r) { r = document.createElement("i"); r.className = "nav-badge rec-badge"; b.appendChild(r); }
  r.hidden = !n; r.textContent = `● ${n}`; r.title = t("sc_rec_n", { n });
  if (state.demoDone || state.shiftsDone > 0 || state.shiftSeconds < 100 || state.shiftSeconds > 225 || !scanFree() || !eqHas("cage1") || document.hidden || SC.hold) return;
  if (mobileTabs() && document.body.dataset.tab !== "floor") return;
  startDemoFight();
}, 1000);
