/* 2.0: этикетка текущей посылки и посылка «Что нового». Оформление — v2.css. */
"use strict";
(() => {
  const el = id => document.getElementById(id);
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  /* ---- этикетка: город, вес, номер, штрихкод; отсканированная улетает вправо ---- */
  const CITIES = [["BIELSKO-BIAŁA", "BIE"], ["CIESZYN", "CIE"], ["PSZCZYNA", "PSZ"]];
  const bars = () => {
    let x = 0, d = "";
    while (x < 150) { const w = rnd(1, 3); d += `M${x} 0h${w}v10h-${w}z`; x += w + rnd(1, 3); }
    return `<path d="${d}" fill="currentColor"/>`;
  };
  const label = document.querySelector(".current-parcel");
  let kind = null, ghosts = 0;
  const fill = id => {
    const [city, code] = CITIES[rnd(0, 2)], heavy = id === "heavy", lost = id === "lost";
    el("cpCity").textContent = lost ? "?????" : city;
    el("cpKg").textContent = `${heavy ? rnd(22, 31) : rnd(0, 9)},${rnd(1, 9)} kg`;
    el("cpNum").textContent = `${lost ? "???" : code} ${rnd(1000, 9999)} ${rnd(1000, 9999)}`;
    const svg = el("cpBars"); svg.setAttribute("viewBox", "0 0 150 10"); svg.innerHTML = bars();
    label.dataset.type = id;
    const tag = el("cpTag"); tag.hidden = id === "standard";
    if (!tag.hidden) tag.textContent = t("tag_" + id);
    kind = id;
  };
  const fly = () => {
    if (calm || ghosts > 1 || !label.offsetParent) return;
    const g = label.cloneNode(true);
    g.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
    g.classList.add("cp-ghost"); g.setAttribute("aria-hidden", "true");
    g.style.cssText = `left:${label.offsetLeft}px;top:${label.offsetTop}px;width:${label.offsetWidth}px;height:${label.offsetHeight}px`;
    label.parentNode.appendChild(g); ghosts++;
    setTimeout(() => { g.remove(); ghosts--; }, 330);
  };
  window.DPDLabel = id => fill(id);
  // улетает только то, что отсканировал сам игрок: копию снимаем до того, как scan() сменит посылку
  const baseSpawn = spawnBox;
  spawnBox = function (type, mine) { if (mine) fly(); return baseSpawn.apply(this, arguments); };
  fill(currentParcel.id);
  if (window.I18N) window.I18N.onChange(() => { if (kind !== "standard") el("cpTag").textContent = t("tag_" + kind); });

  /* ---- «Что нового»: посылка падает, вскрывается, из неё выезжает накладная ---- */
  const SEEN = "dpd-news", VER = "2.24";
  const dlg = document.createElement("dialog");
  dlg.className = "news"; dlg.setAttribute("aria-labelledby", "newsH");
  dlg.innerHTML = `
    <div class="nw-hall" aria-hidden="true"></div>
    <div class="nw-box" id="nwBox">
      <svg viewBox="0 0 96 80" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="8" y="26" width="80" height="50" fill="#17120d"/><rect x="10" y="28" width="76" height="46" fill="#5d3d20"/>
        <g class="nw-front"><rect x="10" y="30" width="76" height="44" fill="#c08a50"/><rect x="10" y="30" width="76" height="2" fill="#dcae76"/><rect x="10" y="70" width="76" height="4" fill="#99683a"/><rect x="82" y="32" width="4" height="38" fill="#a97642"/>
          <rect x="18" y="38" width="38" height="28" fill="#17120d"/><rect x="19" y="39" width="36" height="26" fill="#f4f5f2"/><rect x="19" y="39" width="36" height="5" fill="#d9122f"/>
          <path d="M22 54h2v8h-2zM25 54h1v8h-1zM28 54h3v8h-3zM32 54h1v8h-1zM35 54h2v8h-2zM39 54h1v8h-1zM41 54h3v8h-3zM46 54h1v8h-1zM48 54h3v8h-3z" fill="#17120d"/><rect x="22" y="47" width="18" height="2" fill="#17120d"/><rect x="22" y="50" width="11" height="1" fill="#777"/>
          <path d="M65 41h2v2h2v2h2v2h-4v12h-4V47h-4v-2h2v-2h2v-2zM75 41h2v2h2v2h2v2h-4v12h-4V47h-4v0h2v-4h2v-2zM59 62h22v2H59z" fill="#7c5229"/></g>
        <g class="nw-flap l"><rect x="8" y="18" width="41" height="12" fill="#17120d"/><rect x="10" y="20" width="38" height="8" fill="#dcae76"/><rect x="10" y="26" width="38" height="2" fill="#c08a50"/></g>
        <g class="nw-flap r"><rect x="47" y="18" width="41" height="12" fill="#17120d"/><rect x="48" y="20" width="38" height="8" fill="#d3a268"/><rect x="48" y="26" width="38" height="2" fill="#b57f47"/></g>
        <g class="nw-tape"><rect x="42" y="20" width="12" height="18" fill="#f4f5f2"/><rect x="42" y="24" width="12" height="3" fill="#d9122f"/><rect x="42" y="31" width="12" height="3" fill="#d9122f"/></g>
      </svg>
      <p class="nw-tease"><span data-i18n="news_ver">Обновление</span> <b>${VER}</b></p>
      <button type="button" class="nw-btn" id="nwOpen" data-i18n="news_open">Вскрыть посылку</button>
    </div>
    <article class="nw-sheet" id="nwSheet" hidden>
      <header><span data-i18n="news_ver">Обновление</span><b>${VER}</b></header>
      <dl><div><dt data-i18n="news_from">Отправитель</dt><dd>SORTOWNIA PL-BB</dd></div><div><dt data-i18n="news_to">Получатель</dt><dd id="nwName"></dd></div></dl>
      <div class="nw-in"><h2 id="newsH" data-i18n="news_h">Склад переехал</h2>
      <ul>${[1, 2, 3, 4].map(n => `<li><b data-i18n="news_${n}"></b><span data-i18n="news_${n}s"></span></li>`).join("")}</ul></div>
      <svg class="nw-bars" viewBox="0 0 150 10" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${bars()}</svg>
      <button type="button" class="nw-btn" id="nwGo" data-i18n="news_go">На смену</button>
    </article>`;
  document.body.appendChild(dlg);
  if (window.I18N) window.I18N.applyDom(dlg);
  let boot = false;
  const reveal = () => {
    dlg.classList.add("open"); sfx("buy");
    setTimeout(() => { el("nwBox").hidden = true; el("nwSheet").hidden = false; el("nwGo").focus({ preventScroll: true }); if (dlg.open) sfx("level"); }, calm ? 0 : 620);
  };
  const show = atBoot => {
    if (dlg.open) return;
    boot = atBoot; window.DPDNewsOpen = true;
    dlg.classList.remove("open"); el("nwBox").hidden = false; el("nwSheet").hidden = true;
    el("nwName").textContent = state.playerName || el("whoName").textContent;
    dlg.showModal(); el("nwOpen").focus({ preventScroll: true });
  };
  el("nwOpen").addEventListener("click", reveal);
  el("nwGo").addEventListener("click", () => dlg.close());
  dlg.addEventListener("keydown", e => e.stopPropagation());
  dlg.addEventListener("close", () => {
    window.DPDNewsOpen = false;
    try { localStorage.setItem(SEEN, VER); } catch (e) { /* ignore */ }
    if (boot && !modal.open) bootBriefing();          // планёрка ждала, пока закроют посылку
  });
  ["verBtn", "newsBtn"].forEach(id => el(id).addEventListener("click", () => show(false)));
  let seen = VER;
  try { seen = localStorage.getItem(SEEN); } catch (e) { /* без памяти браузера не показываем каждый раз */ }
  window.DPDNewsBoot = () => { if (seen !== VER && window.DPDReturning) show(true); };   // 2.8: после титульного экрана
  if (seen !== VER) {
    if (window.DPDReturning) { /* ждём титул */ }                  // вернувшийся игрок
    else { try { localStorage.setItem(SEEN, VER); } catch (e) { /* ignore */ } }   // новичку рассказывать не о чем
  }
})();

/* ---- 2.1: телефон — сцена крупнее экрана, её можно двигать пальцем; камера сама показывает твоё место ---- */
(() => {
  const cam = document.getElementById("sceneCam"), sc = document.getElementById("scene");
  if (!cam || !sc) return;
  const FULL = ["on-break", "outro-on", "office-on", "picking", "briefing"];      // эти экраны рисуются на всю ширину, без камеры
  const zoomed = () => cam.scrollWidth - cam.clientWidth > 4;
  const pan = () => sc.style.setProperty("--pan", `${zoomed() ? Math.round(cam.scrollLeft) : 0}px`);
  cam.addEventListener("scroll", pan, { passive: true });
  let touched = 0;
  cam.addEventListener("touchstart", () => { touched = Date.now(); }, { passive: true });
  const target = () => {
    const z = sc.dataset.zone || "line", me = z === "line" && crew.player && crew.player.offsetParent ? crew.player : null;
    if (me) return me.offsetLeft + me.offsetWidth / 2 + sc.clientWidth * 0.06;
    return sc.clientWidth * (z === "unload" ? 0.5 : z === "out" ? 0.62 : 0.4);
  };
  const look = smooth => { if (!zoomed()) { pan(); return; } cam.scrollTo({ left: Math.max(0, target() - cam.clientWidth / 2), behavior: smooth && !reduceMotion ? "smooth" : "instant" }); pan(); };
  let zone = "", full = false;
  const check = () => {
    const f = FULL.some(c => sc.classList.contains(c)), z = sc.dataset.zone;
    if (f !== full) { full = f; cam.classList.toggle("full", f); requestAnimationFrame(() => look(false)); }
    if (z !== zone) { zone = z; requestAnimationFrame(() => look(false)); }
  };
  new MutationObserver(check).observe(sc, { attributes: true, attributeFilter: ["class", "data-zone"] });
  if (window.ResizeObserver) new ResizeObserver(() => { if (Date.now() - touched > 1500) look(false); }).observe(cam);
  check(); requestAnimationFrame(() => look(false)); setTimeout(() => look(false), 900);
})();
