"use strict";
/* 2.8: титульный экран. Фон — настоящий живой склад в режиме витрины (WK.attract): люди ходят, начальник патрулирует, игрок гуляет сам.
   Пока открыт титул (window.DPDTitle), смена стоит. titleGo() закрывает его и запускает обычный старт: «Что нового», вступление или планёрку.
   Звук включается здесь: браузеры разрешают его только после нажатия. Трейлер — файл trailer.mp4 рядом с index.html. */
const TITLE = { el: null, sound: true, iv: 0 };
function titleSound() {                                       // новичку и тем, кто звук не трогал, — включён
  try { const v = localStorage.getItem("dpd-snd"); return v === null ? true : v === "1"; } catch (e) { return true; }
}
function titleDraw() {
  const q = k => TITLE.el.querySelector(k), old = state.introDone;
  q(".tt-play").textContent = t(old ? "tt_continue" : "tt_play");
  q(".tt-who").textContent = old ? `${state.playerName ? state.playerName + " · " : ""}${rank()} · ${money(state.money)}` : t("tt_sub");
  q(".tt-tr").textContent = t("tt_trailer");
  const s = q(".tt-snd"); s.innerHTML = `${icon(TITLE.sound ? "soundOn" : "soundOff")}<span>${escapeHtml(t(TITLE.sound ? "tt_snd_on" : "tt_snd_off"))}</span>`; s.setAttribute("aria-pressed", String(TITLE.sound));
  q(".tt-fan").textContent = t("tt_fan");
  if (window.I18N) TITLE.el.querySelectorAll("[data-lang]").forEach(b => b.classList.toggle("active", b.dataset.lang === I18N.lang));
}
function titleOpen() {
  const el = document.createElement("section"); el.className = "tt"; el.setAttribute("aria-label", "DPD Warehouse Tycoon"); TITLE.el = el; TITLE.sound = titleSound();
  el.innerHTML = `<div class="tt-in"><h1 class="tt-sign"><i></i><i></i><span>DPD · Bielsko-Biała</span><b>WAREHOUSE</b><b>TYCOON</b></h1>
    <p class="tt-who"></p><button type="button" class="tt-play"></button><button type="button" class="tt-tr"></button>
    <div class="tt-row"><button type="button" class="tt-snd"></button><div class="tt-lang"><button type="button" data-lang="ru">RU</button><button type="button" data-lang="pl">PL</button></div></div></div>
    <small class="tt-fan"></small>`;
  document.body.appendChild(el); document.body.classList.add("tt-on"); titleDraw();
  wkStart("line", true);
  el.querySelector(".tt-play").addEventListener("click", titleGo);
  el.querySelector(".tt-tr").addEventListener("click", titleTrailer);
  el.querySelector(".tt-snd").addEventListener("click", () => { TITLE.sound = !TITLE.sound; try { localStorage.setItem("dpd-snd", TITLE.sound ? "1" : "0"); } catch (e) { /* без памяти */ } titleDraw(); });
  if (window.I18N) I18N.onChange(() => { if (window.DPDTitle) titleDraw(); });
  TITLE.iv = setInterval(() => {                              // витрина: игрок гуляет туда-сюда, облако могло подгрузить сохранение
    if (!WK) return; const m = WK.me; if (!m.auto) m.auto = m.x > 1100 ? 520 : 1850; m.en = 100; titleDraw();
  }, 700);
}
function titleTrailer() {
  const d = document.createElement("dialog"); d.className = "tt-video";
  d.innerHTML = `<video src="trailer.mp4" poster="og.png" controls autoplay playsinline></video><p hidden>${escapeHtml(t("tt_novideo"))}</p><button type="button">${escapeHtml(t("tt_close"))}</button>`;
  document.body.appendChild(d); const v = d.querySelector("video"); v.muted = !TITLE.sound;
  v.addEventListener("error", () => { v.hidden = true; d.querySelector("p").hidden = false; }); v.addEventListener("ended", () => d.close());
  d.querySelector("button").addEventListener("click", () => d.close()); d.addEventListener("keydown", e => e.stopPropagation());
  d.addEventListener("close", () => { v.pause(); d.remove(); }); d.showModal();
}
function titleGo() {
  if (!window.DPDTitle) return;
  clearInterval(TITLE.iv); wkStop(); window.DPDTitle = false; document.body.classList.remove("tt-on"); TITLE.el.remove();
  state.sound = TITLE.sound; if (state.sound) { if (window.DPDAudio) window.DPDAudio.unlock(); audio(); sfx("buy"); }
  lastWall = Date.now(); acc = 0; requestRender();
  if (window.DPDNewsBoot) window.DPDNewsBoot();
  bootStart();
}
$("soundBtn").addEventListener("click", () => { try { localStorage.setItem("dpd-snd", state.sound ? "1" : "0"); } catch (e) { /* без памяти */ } });
titleOpen();
