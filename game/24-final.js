"use strict";
/* 2.11: финал. Директор (state.career 5) начинает «Последнюю ночь» с карточки в столовой: работают все, даже начальство, никто не следит, платят вдвое.
   Дела — FIN_NEED, счёт в state.fin { on, line, truck, unload, done }. Когда всё сделано — finalEnd(): рассвет, слова, общее фото, титры и картинка-итог.
   После финала игра продолжается, фото висит в столовой. Посмотреть концовку заранее: адрес игры с ?final на конце. */
const FIN_NEED = { line: 10, unload: 10, truck: 3 };
const finCan = () => state.career >= 5 && !state.fin.done;
const finText = () => Object.keys(FIN_NEED).map(k => `${t("fin_" + k)} ${Math.min(state.fin[k], FIN_NEED[k])}/${FIN_NEED[k]}`).join(" · ");
function finalStart() { if (!wkCanOpen()) return; state.fin.on = true; save(false); wkStart("line"); }
function finalInit() {                                       // вызывается из nightInit: начальство в жилетах помогает
  WK.night = "last"; WK.evAt = 1e9; WK.nb.see = 0; wkHint(t("fin_hint"), 7000);
  [["marcin", 1240], ["kacper", 1700]].forEach(([id, x]) => { if (id !== WK.nb.id) WK.crew.push({ look: FT_LOOK[id], z: "ped", x, dir: 1, ph: 0, st: "idle", t: 0, wait: 0.5, job: "", box: false, dy: 9 }); });
  setTimeout(() => WK && wkSay(WK.nb, t("fin_boss")), 2500);
}
function finalDid(k) {
  if (!state.fin.on || !(k in FIN_NEED)) return; state.fin[k]++; if (WK) wkGoalUi(true);
  if (Object.keys(FIN_NEED).every(q => state.fin[q] >= FIN_NEED[q]) && !WK.finDone) { WK.finDone = true; sfx("win"); wkHint(t("fin_done"), 3000); setTimeout(() => { if (WK) wkStop(); finalEnd(false); }, 2600); }
}
/* ---- рассвет ---- */
function finScene(g, tm, photo) {
  rg = g; const k = photo ? 1 : clamp(tm / 14, 0, 1), mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`;
  [[14, 18, 42], [30, 36, 74], [52, 54, 96], [84, 78, 118]].forEach((c, i) => R(0, i * 34, RW, 34, mix(c, [[92, 128, 178], [146, 160, 190], [226, 178, 148], [250, 206, 142]][i])));
  if (k < 0.7) for (let i = 0; i < 30; i++) R((i * 97) % RW, (i * 41) % 80, 1, 1, `rgba(255,255,255,${0.8 - k})`);
  RO(262, Math.round(150 - k * 62), 17, mix([120, 70, 60], [255, 226, 140])); RO(262, Math.round(150 - k * 62), 13, mix([150, 80, 60], [255, 244, 190]));
  for (let i = 0, x = 150; x < RW; i++) { const w = 18 + (i * 17) % 22, h = 16 + (i * 29) % 34; R(x, 136 - h, w, h, mix([16, 20, 40], [96, 100, 128])); for (let y = 136 - h + 4; y < 130; y += 7) for (let q = x + 3; q < x + w - 3; q += 6) if ((q * 7 + y) % 5 < 2) R(q, y, 2, 3, k < 0.6 ? "#d8a94a" : "#7f86a0"); x += w + 2; }
  for (let i = 0; i < RW; i += 3) { const y = 128 + Math.round(Math.sin(i * 0.05) * 3 + Math.sin(i * 0.13) * 2); if (i > 140) R(i, y, 3, 150 - y, mix([30, 38, 64], [168, 178, 204])); }
  // склад и ворота
  R(0, 34, 150, 108, RK); R(0, 36, 148, 106, "#6d7488"); for (let x = 0; x < 148; x += 7) R(x, 36, 1, 106, "#5f667a"); R(0, 36, 148, 6, "#c42f2a"); R(0, 40, 148, 2, "#8e1a1a"); RB(18, 48, 108, 14, "#f4f5f2"); RT("SORTOWNIA BIELSKO", 72, 56, 13, RK);
  [[14, "25"], [82, "26"]].forEach(([x, n]) => { R(x, 74, 54, 68, RK); R(x + 3, 77, 48, 65, "#ffe9b0"); R(x + 3, 122, 48, 20, "#8a8f9f"); R(x + 8, 96, 18, 26, "#d9122f"); for (let i = 0; i < 4; i++) R(x + 10 + i * 4, 98, 1, 24, "#3a1c22"); R(x + 30, 106, 16, 16, "#b9834c"); R(x + 36, 106, 3, 16, "#e0bd86"); RB(x + 20, 66, 14, 9, "#f4f5f2"); RT(n, x + 27, 71, 9, RK); });
  // снег, бус
  R(0, 142, RW, 66, mix([92, 104, 140], [226, 234, 246])); R(0, 142, RW, 2, mix([130, 142, 176], [255, 255, 255])); for (let i = 0; i < 40; i++) R((i * 71) % RW, 148 + (i * 37) % 56, 5 + i % 9, 1, mix([78, 90, 126], [200, 212, 232]));
  const bx = Math.round(photo ? 306 : Math.max(306, 420 - tm * 16)); R(bx, 104, 60, 42, RK); R(bx + 1, 105, 60, 38, "#f4f5f2"); R(bx + 5, 109, 14, 14, "#29406b"); R(bx + 22, 109, 16, 14, "#29406b"); R(bx + 41, 109, 16, 14, "#29406b"); R(bx + 1, 128, 60, 4, "#d9122f"); R(bx, 136, 3, 5, "#ffe9b0"); [bx + 12, bx + 46].forEach(x => { RO(x, 143, 7, RK); RO(x, 143, 3, "#8d93a6"); });
  // люди
  const ch = photo || tm > 15.5, b = i => (Math.sin(tm * 7 + i * 1.7) > 0 ? "cheer" : "win2"), P = [[FT_LOOK.marcin, 40, 1, "mug"], [FT_LOOK.norbid, 72, 1, "clip"], [FT_LOOK.kacper, 104, 1, "tab"], [frSlot(0), 212, -1], [frSlot(1), 238, -1], [frSlot(2), 264, -1], [frSlot(3), 290, -1]];
  P.forEach(([l, x, d, it], i) => { const y = 178 + (i % 2) * 8, go = clamp(tm - i * 0.25, 0, 3) / 3, px = photo ? x : x + (d > 0 ? -1 : 1) * (1 - go) * 190, mv = !photo && go < 1; rMan(l, mv ? "w" + Math.floor(tm * 9 + i) % 8 : ch ? (photo ? ["clip", "stand", "cheer", "stand2", "cheer", "stand", "clip"][i] : b(i)) : it ? "clip" : Math.sin(tm * 2 + i) > 0 ? "stand" : "stand2", px, y, d, ch ? "happy" : "", (photo ? i === 0 : !ch) && it && !mv ? { near: it } : photo && i === 6 ? { near: "mug" } : null); });
  rMan(FT_LOOK.player, ch ? (photo ? "stand" : b(9)) : tm < 2.4 ? "w" + Math.floor(tm * 9) % 8 : Math.sin(tm * 2) > 0 ? "stand" : "stand2", photo ? 158 : Math.min(158, 40 + tm * 50), 194, 1, "happy");
  if (!photo) for (let i = 0; i < 40; i++) R((i * 83 + tm * (6 + i % 5 * 3)) % RW, (i * 47 + tm * (16 + i % 4 * 6)) % RH, 1 + (i % 4 === 0), 1 + (i % 4 === 0), "#ffffff");
}
const FIN_SAY = [["norbert", 72, 3.2], ["marcin", 40, 5.8], ["kacper", 104, 8.4], ["crew", 238, 11], ["all", 158, 13.4]];
function finStats() {
  const h = Math.floor((state.playSeconds || 0) / 3600), m = Math.floor((state.playSeconds || 0) % 3600 / 60);
  return [["shifts", fmt(state.shiftsDone)], ["parcels", fmt(state.walkParcels)], ["gradas", fmt(state.walkGradas)], ["trailers", fmt(state.trailers)], ["trips", fmt(state.deliveries)], ["wins", fmt(state.bossWins)], ["money", money(state.totalEarned || state.money)], ["time", `${h}:${pad(m)}`]];
}
function finCard() {                                         // картинка, которой хвастаются
  const c = document.createElement("canvas"), s = document.createElement("canvas"); c.width = 1080; c.height = 1080; s.width = RW; s.height = RH; finScene(s.getContext("2d"), 30, true); const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.fillStyle = "#f4f5f2"; g.fillRect(0, 0, 1080, 1080); g.fillStyle = "#d9122f"; g.fillRect(0, 0, 1080, 120); g.drawImage(s, 0, 120, 1080, 624);
  const T = (q, x, y, z, f, al) => { g.fillStyle = f; g.font = `700 ${z}px Handjet, sans-serif`; g.textAlign = al || "left"; g.textBaseline = "middle"; g.fillText(q, x, y); };
  T("WAREHOUSE TYCOON", 540, 62, 86, "#fff", "center"); T(t("fin_card", { name: nm() }), 540, 796, 62, "#15161b", "center");
  finStats().forEach(([k, v], i) => { const x = 60 + (i % 4) * 246, y = 870 + (i >> 2) * 104; T(v, x, y, 50, "#15161b"); T(t("fin_s_" + k), x, y + 40, 30, "#5d6070"); }); return c;
}
const finShare = () => finSend(finCard(), t("fin_card", { name: nm() }));
function finSend(cv, txt) {
  cv.toBlob(b => { if (!b) return; const f = new File([b], "warehouse-tycoon.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: `${txt} ${location.origin + location.pathname}` }).catch(() => {});
    else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(t("fin_saved")); } }, "image/png");
}
function finalEnd(peek) {
  if (document.querySelector("dialog.fin")) return; if (!peek) { state.fin.on = false; state.fin.done = true; save(false); }
  window.DPDFinal = true; careerLook(); const look = FT_LOOK.player, keep = [look.cap, look.head, look.id]; look.cap = "#d9122f"; look.head = ftHead(FT_STYLE.helmet); look.id = "p5";
  const d = document.createElement("dialog"); d.className = "fin"; d.setAttribute("aria-label", t("fin_h"));
  d.innerHTML = `<div class="fin-pic"><canvas width="${RW}" height="${RH}"></canvas><p class="fin-say" hidden></p><i class="fin-flash"></i></div><div class="fin-in"><h2>${escapeHtml(t("fin_open"))}</h2><button type="button" class="fin-skip">${escapeHtml(t("fin_skip"))}</button>
    <div class="fin-end" hidden><p class="fin-lead">${escapeHtml(t("fin_lead", { name: nm() }))}</p><dl>${finStats().map(([k, v]) => `<div><dd>${escapeHtml(v)}</dd><dt>${escapeHtml(t("fin_s_" + k))}</dt></div>`).join("")}</dl>
    <p class="fin-cr"><b>${escapeHtml(t("fin_cr_crew"))}</b>${escapeHtml((state.hired.map(frName).join(", ") || "—"))}</p><p class="fin-cr"><b>${escapeHtml(t("fin_cr_boss"))}</b>Norbert, Marcin, Kacper</p><p class="fin-cr"><b>${escapeHtml(t("fin_cr_game"))}</b>GitKostek</p>
    <div class="fin-b"><button type="button" class="fin-share">${escapeHtml(t("fin_share"))}</button><button type="button" class="fin-go">${escapeHtml(t("fin_go"))}</button></div></div></div>`;
  document.body.appendChild(d); const q = s => d.querySelector(s), g = q("canvas").getContext("2d"), say = q(".fin-say"); let tm = 0, last = performance.now(), raf = 0, n = -1, over = false;
  const finish = () => { if (over) return; over = true; tm = Math.max(tm, 17.5); say.hidden = true; q(".fin-flash").classList.add("on"); sfx("win"); setTimeout(() => sfx("level"), 500); q(".fin-pic").classList.add("photo"); q("h2").textContent = t("fin_h"); q(".fin-skip").hidden = true; q(".fin-end").hidden = false; finScene(g, 30, true); d.scrollTop = 0; q(".fin-share").focus({ preventScroll: true }); };
  const loop = now => { raf = requestAnimationFrame(loop); tm += clamp((now - last) / 1000, 0, 0.05); last = now; if (over) return; finScene(g, tm, false);
    const i = FIN_SAY.findIndex(([, , at], j) => tm >= at && tm < (FIN_SAY[j + 1] ? FIN_SAY[j + 1][2] : 15.4)); if (i !== n) { n = i; say.hidden = i < 0; if (i >= 0) { say.textContent = t("fin_l_" + FIN_SAY[i][0], { name: nm() }); say.style.left = `${clamp(FIN_SAY[i][1] / RW * 100, 33, 67)}%`; sfx("tick"); } }
    if (tm > 17.5) finish(); };
  q(".fin-skip").addEventListener("click", finish); q(".fin-share").addEventListener("click", finShare); q(".fin-go").addEventListener("click", () => d.close()); d.addEventListener("keydown", e => e.stopPropagation());
  d.addEventListener("cancel", e => { if (!over) { e.preventDefault(); finish(); } });
  d.addEventListener("close", () => { cancelAnimationFrame(raf); d.remove(); window.DPDFinal = false; [look.cap, look.head, look.id] = keep; RM.bg = {}; lastWall = Date.now(); requestRender(); });
  d.showModal(); finScene(g, 0, false); raf = requestAnimationFrame(loop);
}
if (/[?&]final\b/.test(location.search)) { const iv = setInterval(() => { if (!window.DPDTitle && !introActive && !modal.open && !window.DPDNewsOpen) { clearInterval(iv); finalEnd(true); } }, 400); }
