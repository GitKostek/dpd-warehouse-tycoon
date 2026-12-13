/* DPD Warehouse Tycoon — мобильные улучшения (1.37.0): запрет зума жестами, кнопка закрытия окон */
(() => {
  "use strict";
  // iOS Safari: щипок и жесты масштабирования
  ["gesturestart", "gesturechange", "gestureend"].forEach(ev =>
    document.addEventListener(ev, e => e.preventDefault(), { passive: false }));

  // Окна: крестик в углу + закрытие свайпом вниз по шапке
  const modal = document.getElementById("modal");
  if (!modal) return;
  const head = modal.querySelector(".modal-head");
  if (head && !head.querySelector(".modal-x")) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "modal-x"; b.textContent = "✕";
    b.setAttribute("aria-label", (document.documentElement.lang === "pl") ? "Zamknij" : "Закрыть");
    b.addEventListener("click", () => modal.close());
    head.appendChild(b);
  }
  if (head) {
    let y0 = null;
    head.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; }, { passive: true });
    head.addEventListener("touchend", e => {
      if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) modal.close();
      y0 = null;
    }, { passive: true });
  }
})();

/* ---- 1.38: стрелки между зонами (Выгрузка ← Линия → Отгрузка) ---- */
(() => {
  "use strict";
  const scene = document.getElementById("scene"), tabs = document.getElementById("zoneTabs");
  if (!scene || !tabs) return;
  const ORDER = ["unload", "line", "out"];
  const box = document.createElement("div");
  box.className = "zone-arrows"; box.setAttribute("aria-hidden", "false");
  const mk = side => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "za-btn " + side;
    b.innerHTML = '<i></i><span></span><em hidden></em>';
    b.addEventListener("click", () => {
      const to = b.dataset.to; if (!to) return;
      const tab = tabs.querySelector('[data-zone="' + to + '"]'); if (tab) tab.click();
    });
    box.appendChild(b); return b;
  };
  const L = mk("l"), R = mk("r");
  scene.appendChild(box);
  const label = z => { const b = tabs.querySelector('[data-zone="' + z + '"] b'); return b ? b.textContent : z; };
  const fill = (btn, z, arrow) => {
    if (!z) { btn.hidden = true; btn.dataset.to = ""; return; }
    btn.hidden = false; btn.dataset.to = z;
    btn.querySelector("i").textContent = arrow;
    btn.querySelector("span").textContent = label(z);
    const badge = tabs.querySelector('[data-zone="' + z + '"] .zt-badge'), em = btn.querySelector("em");
    em.hidden = !badge || badge.hidden || !badge.textContent; em.textContent = badge ? badge.textContent : "";
  };
  let busy = false;
  const update = () => {
    if (busy) return; busy = true;
    const cur = ORDER.indexOf(scene.dataset.zone || "line");
    const i = cur < 0 ? 1 : cur;
    fill(L, ORDER[i - 1], "◀"); fill(R, ORDER[i + 1], "▶");
    busy = false;
  };
  new MutationObserver(update).observe(scene, { attributes: true, attributeFilter: ["data-zone"] });
  new MutationObserver(update).observe(tabs, { subtree: true, childList: true, characterData: true, attributes: true });
  if (window.I18N && window.I18N.onChange) window.I18N.onChange(update);
  update();
})();

/* ---- 1.39.1: короткий отклик вибрацией (Android; iPhone в браузере вибрацию не поддерживает) ---- */
(() => {
  "use strict";
  if (!navigator.vibrate || !window.matchMedia("(pointer: coarse)").matches) return;
  // выключатель в настройках, запоминается на этом устройстве
  const on = () => { try { return localStorage.getItem("dpd-vibro") !== "0"; } catch (e) { return true; } };
  const buzz = ms => { if (on()) navigator.vibrate(ms); };
  window.DPDVibe = {
    buzz, on,
    set: v => { try { localStorage.setItem("dpd-vibro", v ? "1" : "0"); } catch (e) { /* ignore */ } buzz(25); }
  };
  // в фазе перехвата — пока кнопка ещё не перерисовалась после покупки
  document.addEventListener("click", e => {
    if (!e.isTrusted || !e.target.closest) return;
    const b = e.target.closest("#workBtn, .mobile-bar button, .buy-btn, .za-btn");
    if (b && !b.disabled) buzz(b.classList.contains("buy-btn") ? 25 : 10);
  }, true);
})();
