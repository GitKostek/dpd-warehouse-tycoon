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
