/* DPD Warehouse Tycoon — game logic (build 1.6.0)
 * Fan-made, unofficial. Single static file, no dependencies.
 * Save key is unchanged since 1.0, old saves are migrated automatically.
 */
(() => {
  "use strict";

  /* ======================================================================
   * Constants
   * ==================================================================== */
  const $ = id => document.getElementById(id);
  const t = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
  const SAVE_KEY = "dpd-warehouse-tycoon-v1";
  const SAVE_VERSION = 4;
  const CODE_PREFIX = "DPDWT2:";
  const SHIFT_LEN = 480;          // игровых минут в смене; 1 реальная секунда = 1 игровая минута
  const SHIFT_START = 22 * 60;    // смена начинается в 22:00
  const SHIFT_BONUS = 0.10;       // премия в конце смены — 10% от заработанного за смену
  const OFFLINE_CAP = 4 * 3600;   // офлайн-доход начисляется максимум за 4 часа
  const OFFLINE_RATE = 0.5;       // ...и на половине обычной скорости
  const BOSS_TIME = 30;           // секунд на проверку начальника
  const BOSS_PASSIVE = 0.25;      // доля автоматики, которая идёт в урон по начальнику
  const TASK_LIFETIME = 2600;     // сколько живёт задание Kacper
  const SHIELD_TIME = 2600;       // длина кофе-паузы Marcin
  const REPAIR_CLICKS = 8;
  const COMBO_WINDOW = 1400;      // мс между кликами, чтобы комбо не сбросилось
  const COMBO_CAP = 50;           // максимум +50%
  const RUSH_LIFETIME = 7000;
  const MAX_BOXES = 18;
  const MAX_BOTS = 6;             // сколько нанятых работников видно на сцене
  const PALLET_SIZE = 9;
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ======================================================================
   * Icons (24×24 stroke icons, drawn by hand for this game)
   * ==================================================================== */
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    line: '<path d="M7 10V5.5h6V10"/><rect x="2" y="10" width="20" height="5" rx="2.5"/><circle cx="6" cy="12.5" r=".6"/><circle cx="12" cy="12.5" r=".6"/><circle cx="18" cy="12.5" r=".6"/><path d="M5 15v5M19 15v5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5"/>',
    soundOn: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    soundOff: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
    save: '<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
    sliders: '<path d="M4 6h10M4 12h4M12 12h8M4 18h12"/><circle cx="16.5" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18.5" cy="18" r="2"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    scanner: '<path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3"/><path d="M7 8v8M10 8v8M12.5 8v8M15 8v8M17 8v8"/>',
    barcode: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9v6M9.5 9v6M12 9v6M15 9v6M17 9v6"/><path d="M12 19v2.5"/>',
    helmet: '<path d="M4 15a8 8 0 0 1 16 0"/><path d="M2.5 15h19v2.5h-19z"/><path d="M10 7.5V5h4v2.5"/>',
    can: '<path d="M8 4h8l-.5 2 .5 1v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7l.5-1z"/><path d="M12.5 9.5 10.5 13h3l-2 3.5"/>',
    sorter: '<path d="M3 12h6l4-6h8M13 18h8M9 12l4 6"/><path d="M18 3l3 3-3 3M18 15l3 3-3 3"/>',
    forklift: '<path d="M3 18V9h5l3 5v4"/><path d="M15 4v14h6"/><path d="M11 14h4"/><circle cx="6" cy="19" r="1.8"/><circle cx="11.5" cy="19" r="1.8"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    robot: '<path d="M4 21h8M8 21v-3"/><circle cx="8" cy="15.5" r="2.5"/><path d="M9.5 13.5l4-6"/><circle cx="14.5" cy="6" r="2"/><path d="M16.3 6.8 20 10M20 10l1.5-1.5M20 10l-1.5 1.5"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9M7.5 5.2l9 4.5"/>',
    fragile: '<path d="M8 3h8v4a4 4 0 0 1-8 0z"/><path d="M12 11v8M8.5 21h7"/>',
    heavy: '<path d="M9 8a3 3 0 0 1 6 0"/><path d="M6.5 9h11l2 11h-15z"/><path d="M10 15h4"/>',
    express: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    lost: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5"/><path d="M12 17.2v.1"/>',
    truck: '<path d="M2 6h12v10H2z"/><path d="M14 9h4l3 3.5V16h-7"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    wrench: '<path d="M20 8.5a4.5 4.5 0 0 1-6.2 4.2L6.5 20a2 2 0 0 1-2.8-2.8L11 9.9A4.5 4.5 0 0 1 16.5 4l-3 3 .5 2.5 2.5.5z"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="2.5"/><path d="M3 7v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7"/><path d="M9 16c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4"/><path d="M15 9.5c3.3 0 6 1.1 6 2.5s-2.7 2.5-6 2.5"/>',
    siren: '<path d="M6 18v-6a6 6 0 0 1 12 0v6"/><path d="M4 18h16v3H4zM12 2v2M4.5 5l1.4 1.4M19.5 5l-1.4 1.4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16a3.4 3.4 0 0 1 6.4 0M14 10h4M14 13.5h4"/>',
    medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5 6 3h4l2 5 2-5h4l-2.5 7.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M10 2h4"/>',
    flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7 10 6 12.5 6 15a6 6 0 0 0 6 6z"/>',
    pallet: '<path d="M3 17h18M3 20h18M5 17v3M12 17v3M19 17v3"/><rect x="5" y="9" width="6" height="8"/><rect x="13" y="11" width="6" height="6"/><rect x="8" y="3" width="6" height="6"/>'
  };
  const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;


  /* ======================================================================
   * Scene art (flat SVG, no gradients or gloss)
   * ==================================================================== */
  function workerSVG({ helmet = "#e8ecea", vest = "#e9c548", vestDark = "#c9a63a", skin = "#d6a37c", tool = "" } = {}) {
    const scanner = tool === "scanner" ? '<g class="w-tool"><rect x="2" y="41.5" width="8" height="4" rx="1" fill="#1e2427"/><rect x="2" y="42.2" width="2" height="2.6" fill="#e52b3c"/></g>' : "";
    const board = tool === "clipboard" ? '<g class="w-tool"><rect x="1" y="36" width="9" height="11" rx="1" fill="#b68a52"/><rect x="2.4" y="38" width="6.2" height="8" fill="#f2f2ee"/></g>' : "";
    return `<svg viewBox="0 0 40 72" aria-hidden="true">
      <g class="w-leg w-leg-l"><rect x="13" y="44" width="6" height="23" rx="2" fill="#2a3134"/><rect x="12" y="65" width="8" height="4" rx="1.5" fill="#151a1c"/></g>
      <g class="w-leg w-leg-r"><rect x="21" y="44" width="6" height="23" rx="2" fill="#2a3134"/><rect x="20" y="65" width="8" height="4" rx="1.5" fill="#151a1c"/></g>
      <rect x="10" y="22" width="20" height="25" rx="5" fill="#3b4549"/>
      <path d="M12 24h16v21H12z" fill="${vest}"/><path d="M18.5 24h3v21h-3z" fill="${vestDark}"/>
      <rect x="12" y="33" width="16" height="2.4" fill="#dfe5e6"/><rect x="12" y="39" width="16" height="2.4" fill="#dfe5e6"/>
      <g class="w-arm w-arm-l"><rect x="5" y="24" width="6" height="18" rx="3" fill="#3b4549"/><circle cx="8" cy="42.5" r="2.6" fill="${skin}"/>${scanner}${board}</g>
      <g class="w-arm w-arm-r"><rect x="29" y="24" width="6" height="18" rx="3" fill="#3b4549"/><circle cx="32" cy="42.5" r="2.6" fill="${skin}"/>
        <g class="w-can"><rect x="30" y="40" width="4.5" height="7" rx="1" fill="#3a7bd5"/><rect x="30" y="42" width="4.5" height="1.5" fill="#e9c548"/></g></g>
      <circle cx="20" cy="14.5" r="6.3" fill="${skin}"/>
      <circle cx="17.8" cy="15.4" r=".8" fill="#1c1f20"/><circle cx="22.2" cy="15.4" r=".8" fill="#1c1f20"/>
      <path d="M12.6 13a7.4 7.4 0 0 1 14.8 0z" fill="${helmet}"/><rect x="11" y="12" width="18" height="2.4" rx="1.2" fill="${helmet}"/>
      <g class="w-box"><rect x="9" y="27" width="22" height="15" rx="1" fill="#b5793f" stroke="#7c4f27" stroke-width=".8"/><rect x="18" y="27" width="4" height="15" fill="#d6a467"/><rect x="24" y="36" width="5" height="3.5" fill="#eef0ea"/><rect x="10" y="27.5" width="7" height="4" style="fill: var(--tag, #eef0ea)"/><rect x="11" y="34" width="5" height="5" rx="1" fill="#d8293a"/><path d="M12 36.2h3v2h-3z" fill="none" stroke="#fff" stroke-width=".6"/></g>
    </svg>`;
  }

  // Внешность начальства. id остаются прежними (совместимость), меняются только вид и имена.
  const BOSS_LOOKS = {
    norbid: { skin: "#f2d3bb", hair: "#7d5f3e", brow: "#3b2a1e", top: "#2f3a40", slim: true, head: "norwid", legs: 32 },
    kacper: { skin: "#ecc3a2", hair: "#f1dc93", brow: "#b8973f", top: "#4d5d6b", head: "spiky", mouth: "braces", hold: "clipboard", legs: 42 },
    marcin: { skin: "#d9a47e", hair: "#4a3426", brow: "#2a201b", top: "#3a4248", head: "helmet", face: "mustache", hold: "mug", legs: 32 }
  };
  const MOUTHS = {
    basic: `<g fill="none" stroke="#3a2420" stroke-width="1.3" stroke-linecap="round">
        <path class="m m-angry" d="M21 24q3-2 6 0"/><path class="m m-worried" d="M20.8 23.6q1.6-1.2 3.2 0t3.2 0"/>
        <path class="m m-smug" d="M21 23q3 2.2 6 0"/></g>
      <ellipse class="m m-beaten" cx="24" cy="23.8" rx="1.5" ry="1.2" fill="#3a2420"/>`,
    braces: `<g class="m m-angry"><rect x="20.6" y="22.3" width="6.8" height="2.9" rx="1.1" fill="#fff" stroke="#3a2420" stroke-width=".7"/>
        <path d="M20.9 23.75h6.2" stroke="#8d9aa0" stroke-width=".55"/><circle cx="22.3" cy="23.75" r=".42" fill="#6f7c82"/><circle cx="24" cy="23.75" r=".42" fill="#6f7c82"/><circle cx="25.7" cy="23.75" r=".42" fill="#6f7c82"/></g>
      <g class="m m-smug"><path d="M20.4 22.2h7.2q-.5 3.6-3.6 3.6t-3.6-3.6z" fill="#fff" stroke="#3a2420" stroke-width=".7"/>
        <path d="M20.8 23.2h6.4" stroke="#8d9aa0" stroke-width=".55"/><circle cx="22.3" cy="23.2" r=".42" fill="#6f7c82"/><circle cx="24" cy="23.2" r=".42" fill="#6f7c82"/><circle cx="25.7" cy="23.2" r=".42" fill="#6f7c82"/></g>
      <path class="m m-worried" d="M20.8 23.6q1.6-1.2 3.2 0t3.2 0" fill="none" stroke="#3a2420" stroke-width="1.3" stroke-linecap="round"/>
      <ellipse class="m m-beaten" cx="24" cy="23.8" rx="1.5" ry="1.2" fill="#3a2420"/>`,
    calm: `<g fill="none" stroke="#7a4a3c" stroke-width="1.1" stroke-linecap="round">
        <path class="m m-angry" d="M22 24.4h4"/><path class="m m-worried" d="M22 24.5q1-.8 2 0t2 0"/><path class="m m-smug" d="M22 24.1q2 1.1 4 0"/></g>
      <ellipse class="m m-beaten" cx="24" cy="24.4" rx="1.2" ry=".9" fill="#5a3328"/>`
  };
  function bossHead(L) {
    const sweat = '<path class="m m-worried m-beaten" d="M32.6 10.5q1.6 2.6 0 3.4q-1.6-.8 0-3.4z" fill="#8fd0ff"/>';
    if (L.head === "norwid") {
      // Узкое вытянутое лицо, выраженная челюсть, тёмно-русые волнистые волосы с пробором посередине,
      // светлые глаза, тёмные брови, прямой нос, тонкие усы, лёгкая щетина.
      return `
      <path d="M15.6 19q-1-9.6 2.6-12.6q3-2.4 5.8-1.6q2.8-.8 5.8 1.6q3.6 3 2.6 12.6q-.4 2.6-1.4 3.8l-.2-8.4q-1.8-5-6.8-5.4q-5 .4-6.8 5.4l-.2 8.4q-1-1.2-1.4-3.8z" fill="${L.hair}"/>
      <circle cx="16.4" cy="18.4" r="1.7" fill="${L.skin}"/><circle cx="31.6" cy="18.4" r="1.7" fill="${L.skin}"/>
      <path d="M16.8 14.2q-.2-7.4 7.2-7.6q7.4.2 7.2 7.6l-.4 6.4q-.8 5.2-4.6 7.2l-2.2.6-2.2-.6q-3.8-2-4.6-7.2z" fill="${L.skin}"/>
      <path d="M18.4 22.6q1 4.2 3.6 5.2l2 .5 2-.5q2.6-1 3.6-5.2q-2.4 3-5.6 3.1q-3.2-.1-5.6-3.1z" fill="${L.hair}" opacity=".28"/>
      <path d="M24 7q-3.6.3-5.8 3.4q-.9 1.9-.5 4.2q1.4-3 3.4-4q-.6 2 .3 3.3q.8-3.5 2.6-5.6zM24 7q3.6.3 5.8 3.4q.9 1.9.5 4.2q-1.4-3-3.4-4q.6 2-.3 3.3q-.8-3.5-2.6-5.6z" fill="${L.hair}"/>
      <g class="b-eyes"><circle cx="21" cy="17.8" r="1.25" fill="#8fb7d6"/><circle cx="27" cy="17.8" r="1.25" fill="#8fb7d6"/><circle cx="21" cy="17.8" r=".55" fill="#1c1f20"/><circle cx="27" cy="17.8" r=".55" fill="#1c1f20"/></g>
      <path class="m m-angry m-smug" d="M18.9 15.4 22.6 15.9M29.1 15.4 25.4 15.9" stroke="${L.brow}" stroke-width="1.25" stroke-linecap="round"/>
      <path class="m m-worried m-beaten" d="M19 16 22.6 15M29 16 25.4 15" stroke="${L.brow}" stroke-width="1.25" stroke-linecap="round"/>
      <path d="M24.1 17.6l-.4 3.5h1" fill="none" stroke="#c99a80" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M21.7 22.7q2.3-.8 4.6 0" fill="none" stroke="${L.hair}" stroke-width=".85" stroke-linecap="round"/>
      ${MOUTHS.calm}${sweat}`;
    }
    const hair = {
      helmet: '<path d="M14.6 13.8a9.4 9.4 0 0 1 18.8 0z" fill="#eceff0"/><rect x="13" y="12.6" width="22" height="2.4" rx="1.2" fill="#cfd6d8"/><rect x="23" y="4.6" width="2" height="8" fill="#e52b3c"/>',
      spiky: `<path d="M14.8 15.5l1.4-5.5 2.6 3 1.6-5.5 2.6 4 1.6-5.5 2.4 4.5 2-4 1 5 1.6 4.5q-8.8-3.6-17.4-.5z" fill="${L.hair}"/>`
    }[L.head] || "";
    const face = L.face === "mustache" ? `<path d="M19.4 21.4q2.3-1.6 4.6-.4q2.3-1.2 4.6.4q-2.3 1.4-4.6.5q-2.3.9-4.6-.5z" fill="${L.hair}"/>` : "";
    return `
      <circle cx="15.2" cy="18.5" r="2" fill="${L.skin}"/><circle cx="32.8" cy="18.5" r="2" fill="${L.skin}"/>
      <circle cx="24" cy="17" r="9" fill="${L.skin}"/>${hair}
      <circle cx="20.6" cy="18.6" r="1.15" fill="#1c1f20"/><circle cx="27.4" cy="18.6" r="1.15" fill="#1c1f20"/>
      <path class="m m-angry m-smug" d="M17.6 15.2 22 16.7M30.4 15.2 26 16.7" stroke="${L.brow}" stroke-width="1.6" stroke-linecap="round"/>
      <path class="m m-worried m-beaten" d="M18 16.6 22 15.2M30 16.6 26 15.2" stroke="${L.brow}" stroke-width="1.6" stroke-linecap="round"/>
      ${face}${MOUTHS[L.mouth || "basic"]}${sweat}`;
  }
  function bossSVG(id, portrait = false) {
    const L = BOSS_LOOKS[id] || BOSS_LOOKS.norbid;
    const tall = L.legs - 32;                          // Kacper выше остальных
    const tx = L.slim ? 14 : 12, tw = L.slim ? 20 : 24;  // Norbid худощавый
    const al = L.slim ? 8 : 6, ar = L.slim ? 34 : 35, aw = L.slim ? 6 : 7;
    const hl = al + aw / 2, hr = ar + aw / 2;
    const torsoExtra = {
      norbid: '<path d="M20 28l4 7 4-7" fill="none" stroke="#c62535" stroke-width="1.2"/><rect x="21.4" y="35" width="5.2" height="6.4" rx=".8" fill="#eef0ea"/><rect x="22.2" y="36" width="3.6" height="1.4" fill="#c62535"/>',
      kacper: '<path d="M13 30h8v27h-8zM27 30h8v27h-8z" fill="#ee8a2c"/><rect x="13" y="45" width="8" height="2.4" fill="#e8ecea"/><rect x="27" y="45" width="8" height="2.4" fill="#e8ecea"/>',
      marcin: '<path d="M16 28h16l-3 4h-10z" fill="#c62535"/><rect x="27" y="36" width="6" height="4" rx="1" fill="#eef0ea"/><rect x="15" y="44" width="18" height="2" fill="#c62535"/>'
    }[id] || "";
    const hold = {
      clipboard: '<g class="b-hold"><rect x="34" y="47" width="10" height="13" rx="1" fill="#b68a52"/><rect x="35.5" y="49.5" width="7" height="9" fill="#f2f2ee"/><path d="M36.5 52h5M36.5 54.5h5M36.5 57h3" stroke="#9aa2a4" stroke-width=".8"/></g>',
      mug: '<g class="b-hold"><rect x="34.5" y="51" width="7.5" height="8.5" rx="1.2" fill="#f1f1ec"/><path d="M42 53.2h1.6a2 2 0 0 1 0 4H42" fill="none" stroke="#f1f1ec" stroke-width="1.3"/><rect x="34.5" y="53.5" width="7.5" height="2" fill="#9b1f2b"/></g>'
    }[L.hold] || "";
    const vb = portrait ? "8 3 32 34" : `0 0 48 ${96 + tall}`;
    return `<svg class="boss-svg" data-mood="angry" viewBox="${vb}" aria-hidden="true"><g class="b-body">
      <g class="b-leg b-leg-l"><rect x="15" y="56" width="8" height="${L.legs}" rx="2.5" fill="#2b3236"/><rect x="13" y="${54 + L.legs}" width="11" height="5" rx="2" fill="#151a1c"/></g>
      <g class="b-leg b-leg-r"><rect x="25" y="56" width="8" height="${L.legs}" rx="2.5" fill="#2b3236"/><rect x="24" y="${54 + L.legs}" width="11" height="5" rx="2" fill="#151a1c"/></g>
      <g class="b-arm b-arm-l"><rect x="${al}" y="29" width="${aw}" height="25" rx="${aw / 2}" fill="${L.top}"/><circle cx="${hl}" cy="55" r="3.1" fill="${L.skin}"/></g>
      <rect x="${tx}" y="27" width="${tw}" height="31" rx="6" fill="${L.top}"/>${torsoExtra}
      <g class="b-arm b-arm-r"><rect x="${ar}" y="29" width="${aw}" height="25" rx="${aw / 2}" fill="${L.top}"/><circle cx="${hr}" cy="55" r="3.1" fill="${L.skin}"/>${hold}</g>
      <rect x="21.2" y="23" width="5.6" height="6" fill="${L.skin}"/>
      ${bossHead(L)}
    </g></svg>`;
  }

  const forkliftSVG = () => `<svg viewBox="0 0 84 54" aria-hidden="true">
    <g class="fk-load"><rect x="54" y="33" width="27" height="4" fill="#9b6a3a"/><rect x="56" y="17" width="11" height="16" fill="#b5793f" stroke="#7c4f27" stroke-width=".8"/><rect x="58" y="19" width="4" height="4" rx=".8" fill="#d8293a"/><rect x="68" y="22" width="11" height="11" fill="#8d5a2b" stroke="#5e3a1b" stroke-width=".8"/></g>
    <rect x="50" y="4" width="4" height="40" fill="#3a4248"/><rect x="54" y="37" width="27" height="3" fill="#3a4248"/>
    <rect x="4" y="22" width="12" height="18" rx="2" fill="#c8961f"/><rect x="10" y="24" width="38" height="16" rx="3" fill="#e8b23a"/>
    <path d="M16 24V6h24l6 18" fill="none" stroke="#2b3236" stroke-width="2.6"/><rect x="14" y="4" width="28" height="3" rx="1" fill="#2b3236"/>
    <circle cx="28" cy="15" r="4" fill="#d6a37c"/><path d="M23.6 14a4.4 4.4 0 0 1 8.8 0z" fill="#e8ecea"/><rect x="24" y="19" width="8" height="6" rx="1.5" fill="#e9c548"/>
    <rect x="12" y="30" width="8" height="2" fill="#1b2225"/>
    <g class="fk-wheel"><circle cx="18" cy="43" r="7" fill="#1d2326"/><circle cx="18" cy="43" r="2.5" fill="#6b777b"/><rect x="17.2" y="36.5" width="1.6" height="3" fill="#6b777b"/></g>
    <g class="fk-wheel"><circle cx="42" cy="44" r="6" fill="#1d2326"/><circle cx="42" cy="44" r="2.2" fill="#6b777b"/><rect x="41.2" y="38.5" width="1.6" height="2.6" fill="#6b777b"/></g>
  </svg>`;

  const robotSVG = () => `<svg viewBox="0 0 64 92" aria-hidden="true">
    <rect x="20" y="80" width="24" height="12" rx="2" fill="#4b575b"/><rect x="26" y="74" width="12" height="8" fill="#3a4248"/>
    <rect x="22" y="84" width="20" height="2" fill="#e9c548"/>
    <g class="r-arm1"><rect x="28.5" y="44" width="7" height="36" rx="3" fill="#e07b2a"/>
      <g class="r-arm2"><rect x="29" y="16" width="6" height="32" rx="3" fill="#e8b23a"/><circle cx="32" cy="46" r="4.2" fill="#2b3236"/>
        <path d="M27 16h10M28 16v-5M36 16v-5" stroke="#2b3236" stroke-width="2.4" fill="none"/>
        <rect class="r-box" x="26" y="0" width="12" height="10" fill="#b5793f" stroke="#7c4f27" stroke-width=".8"/></g>
      <circle cx="32" cy="78" r="5" fill="#2b3236"/></g>
  </svg>`;

  /* ======================================================================
   * Game data
   * ==================================================================== */
  const PARCELS = [
    { id: "standard", name: "Стандартная посылка", icon: "box", pay: 1, xp: 2, info: "Сканируй и отправляй дальше" },
    { id: "fragile", name: "Хрупкий груз", icon: "fragile", pay: 3, xp: 5, info: "Осторожно! Не урони, пожалуйста" },
    { id: "heavy", name: "Тяжёлая посылка", icon: "heavy", pay: 6, xp: 8, info: "Спина сама себя не побережёт" },
    { id: "express", name: "Экспресс-доставка", icon: "express", pay: 10, xp: 12, info: "Срочно на сортировочную линию" },
    { id: "lost", name: "Потерянная посылка", icon: "lost", pay: 20, xp: 20, info: "Никто не знает, откуда она взялась" }
  ];

  // Порядок первых пяти улучшений менять нельзя: он совпадает с форматом сохранений 1.0–1.1.
  const UPGRADES = [
    { id: "scanner", name: "Профессиональный сканер", desc: "Увеличивает оплату за ручную сортировку", icon: "scanner", base: 35, growth: 1.62, click: 1, effect: "+1 zł за клик", scene: "Табло на воротах сканера" },
    { id: "belt", name: "Конвейерная лента", desc: "Автоматически обрабатывает посылки", icon: "line", base: 90, growth: 1.62, auto: 1, effect: "+1 посылка / сек", scene: "Лента крутится быстрее" },
    { id: "worker", name: "Сотрудник на линии", desc: "Нанять ещё одного работника склада", icon: "helmet", base: 190, growth: 1.62, auto: 3, workers: 1, effect: "+3 посылки / сек", scene: "Новый человек на складе" },
    { id: "energy", name: "Энергетик XXL", desc: "Сомнительная, но эффективная мотивация", icon: "can", base: 350, growth: 1.62, click: 5, effect: "+5 zł за клик", scene: "Холодильник, бригада бегает быстрее" },
    { id: "sorter", name: "Автоматический сортировщик", desc: "Промышленная система сортировки", icon: "sorter", base: 700, growth: 1.62, auto: 8, effect: "+8 посылок / сек", scene: "Машина на ленте" },
    { id: "forklift", name: "Погрузчик", desc: "Паллеты переезжают сами. Почти.", icon: "forklift", base: 2500, growth: 1.55, auto: 20, req: 5, effect: "+20 посылок / сек", scene: "Ездит по складу" },
    { id: "ring", name: "Кольцевой сканер", desc: "Сканер на пальце: руки свободны, темп выше", icon: "barcode", base: 3200, growth: 1.6, click: 20, req: 6, effect: "+20 zł за клик", scene: "Двойной луч сканера" },
    { id: "brigadier", name: "Опытный бригадир", desc: "Раздаёт задачи так, что линия не простаивает", icon: "clipboard", base: 6000, growth: 1.9, autoMult: 0.1, req: 8, effect: "+10% к автоматике", scene: "Командует сменой" },
    { id: "robot", name: "Робот-паллетайзер", desc: "Не устаёт, не опаздывает, не просит отпуск", icon: "robot", base: 15000, growth: 1.55, auto: 60, req: 12, effect: "+60 посылок / сек", scene: "Грузит паллеты" }
  ];
  const upgradeIndex = id => UPGRADES.findIndex(u => u.id === id);
  const lvlOf = id => state.upgrades[upgradeIndex(id)] || 0;

  const EVENTS = [
    { id: "truck", title: "Прибыла дополнительная фура!", desc: "Поток заказов вырос. Доход увеличен вдвое.", icon: "truck", duration: 20, multiplier: 2, kind: "good" },
    { id: "breakdown", title: "Конвейер вышел из строя", desc: "Автоматика стоит. Почини ленту вручную или дождись техника.", icon: "wrench", duration: 15, paused: true, kind: "bad" },
    { id: "premium", title: "Премиальная смена", desc: "За каждую посылку начисляется тройная оплата.", icon: "coins", duration: 18, multiplier: 3, kind: "good" },
    { id: "rush", title: "Срочный заказ", desc: "Экспресс-посылки заполонили склад. Бонус к доходу ×2.", icon: "siren", duration: 15, multiplier: 2, kind: "good" },
    { id: "peak", title: "Чёрная пятница", desc: "Объёмы как в сезон распродаж. Доход ×1,5.", icon: "pallet", duration: 30, multiplier: 1.5, kind: "good" }
  ];

  // Начальство. Реплики: польские словечки + русский, как на настоящем складе.
  const BOSSES = [
    {
      id: "norbid", name: "Norbid", title: "Начальник смены", mech: null,
      trait: "Давит темпом и придирается. Просто отчитывайся быстрее, чем он успевает ворчать.",
      lines: {
        intro: ["Szybciej, {name}! Это что за темп?", "Так, {name}. Посмотрим на твои цифры."],
        idle: ["Я в твои годы по 200 посылок в час делал.", "Gdzie są paczki, {name}?", "Сканер не греется? Значит, мало работаешь.", "Быстрее, быстрее!", "Кто так сканирует?"],
        low: ["Hmm… ну допустим.", "Ладно, ладно. Вижу."],
        lose: ["No dobra, {name}. Премия твоя.", "Хм. Неплохо для ночной смены."],
        win: ["Premii nie będzie, {name}!", "Завтра поговорим, {name}."]
      }
    },
    {
      id: "kacper", name: "Kacper", title: "Региональный менеджер", mech: "tasks",
      trait: "Кидает срочные задания. Лови их кликом: +2 сек и двойной урон. Пропустишь — минус 3 секунды.",
      lines: {
        intro: ["{name}, держи пачку заданий!", "У меня для тебя кое-что срочное, {name}."],
        idle: ["Отчёт к утру!", "Kto to zostawił?!", "Это тоже срочно. И это.", "Почему таблица пустая?"],
        low: ["Кто тебя учил так быстро?", "Ok, ok, не торопись так."],
        lose: ["Ok, {name}… zaliczone.", "Ладно, справились. Пока что."],
        win: ["Задания сами себя не закроют!", "Jutro to samo."],
        task: ["Лови задание!", "{name}, срочно!", "Ещё одно!"],
        miss: ["Не успел!", "Минус время!"]
      }
    },
    {
      id: "marcin", name: "Marcin", title: "Директор логистики", mech: "shield",
      trait: "Уходит на кофе-паузу: пока пьёт кофе, отчёты не засчитываются. Жди и бей после.",
      lines: {
        intro: ["{name}, сначала кофе. Потом цифры.", "Excel не врёт, {name}. Покажи результат."],
        idle: ["Excel не врёт!", "Я слежу за KPI.", "Где сводная таблица?", "Хм…"],
        low: ["Кофе уже не помогает…", "Неожиданно эффективно."],
        lose: ["Dobra robota, {name}. Серьёзно.", "Записываю в KPI: отлично."],
        win: ["Jutro to samo.", "KPI не выполнен."],
        shield: ["Перерыв на кофе!", "Минутку, я пью кофе.", "Не мешай, у меня перерыв."]
      }
    }
  ];
  const ROMAN = ["", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"];
  function bossInfo(level = state.bossLevel) {
    const idx = (level - 1) % BOSSES.length;
    const cycle = Math.floor((level - 1) / BOSSES.length);
    const b = BOSSES[idx];
    const mechs = [];
    if (b.mech) mechs.push(b.mech);
    if (cycle >= 1 && !mechs.includes("tasks")) mechs.push("tasks");
    if (cycle >= 2 && !mechs.includes("shield")) mechs.push("shield");
    let trait = b.trait;
    if (cycle >= 1) trait += t(mechs.length > 1 ? "rev_both" : "rev_tasks");
    return { ...b, idx, cycle, mechs, trait, fullName: b.name + (ROMAN[cycle] ?? ` ${cycle + 1}`) };
  }

  const ACHIEVEMENTS = [
    { id: "first", name: "Первая коробка", desc: "Обработать 1 посылку", icon: "box", goal: 1, value: s => s.parcels },
    { id: "p100", name: "Работник месяца", desc: "Обработать 100 посылок", icon: "medal", goal: 100, value: s => s.parcels },
    { id: "p1k", name: "Поток не остановить", desc: "Обработать 1 000 посылок", icon: "express", goal: 1000, value: s => s.parcels },
    { id: "m10k", name: "Маленький бизнес", desc: "Заработать 10 000 zł", icon: "coins", goal: 10000, value: s => s.totalEarned },
    { id: "shift1", name: "Первая смена", desc: "Отработать полную смену", icon: "moon", goal: 1, value: s => s.shiftsDone },
    { id: "boss1", name: "Norbid доволен", desc: "Пройти проверку Norbid", icon: "idcard", goal: 1, value: s => s.bossWins },
    { id: "boss3", name: "Вся верхушка", desc: "Победить Norbid, Kacper и Marcin", icon: "trophy", goal: 3, value: s => s.bossWins },
    { id: "combo", name: "В потоке", desc: "Набрать комбо 50", icon: "flame", goal: 50, value: s => s.bestCombo },
    { id: "rush10", name: "Ловкие руки", desc: "Поймать 10 срочных посылок", icon: "siren", goal: 10, value: s => s.rushCaught },
    { id: "sort500", name: "Сортировщик года", desc: "Бригада рассортировала 500 посылок", icon: "sorter", goal: 500, value: s => s.sorted },
    { id: "pallet25", name: "Паллетный мастер", desc: "Отгрузить 25 паллет", icon: "pallet", goal: 25, value: s => s.palletsShipped },
    { id: "crew10", name: "Своя бригада", desc: "Нанять 10 сотрудников", icon: "helmet", goal: 10, value: s => s.upgrades[2] || 0 },
    { id: "lvl10", name: "Карьерный рост", desc: "Достичь 10 уровня", icon: "chart", goal: 10, value: s => s.level },
    { id: "p10k", name: "Региональный хаб", desc: "Обработать 10 000 посылок", icon: "truck", goal: 10000, value: s => s.parcels },
    { id: "boss6", name: "Реванш", desc: "Пройти 6 проверок", icon: "idcard", goal: 6, value: s => s.bossWins },
    { id: "m250k", name: "Серьёзный бизнес", desc: "Заработать 250 000 zł", icon: "coins", goal: 250000, value: s => s.totalEarned },
    { id: "p100k", name: "Логистическая империя", desc: "Обработать 100 000 посылок", icon: "pallet", goal: 100000, value: s => s.parcels }
  ];

  // Польские тексты данных лежат в i18n.js; русские — здесь. При смене языка поля подменяются на месте.
  const DATA_SETS = [["parcels", PARCELS, ["name", "info"]], ["upgrades", UPGRADES, ["name", "desc", "effect", "scene"]],
    ["events", EVENTS, ["title", "desc"]], ["bosses", BOSSES, ["title", "trait", "lines"]], ["achievements", ACHIEVEMENTS, ["name", "desc"]]];
  const RU_DATA = new Map();
  DATA_SETS.forEach(([, arr, fields]) => arr.forEach(o => RU_DATA.set(o, Object.fromEntries(fields.map(f => [f, o[f]])))));
  function applyDataLang() {
    const pl = window.I18N && window.I18N.lang === "pl" ? window.I18N.dataPl : null;
    DATA_SETS.forEach(([kind, arr]) => arr.forEach(o => Object.assign(o, RU_DATA.get(o), (pl && pl[kind] && pl[kind][o.id]) || {})));
  }
  applyDataLang();

  /* ======================================================================
   * State
   * ==================================================================== */
  // Здоровье начальника растёт и с номером проверки, и с силой игрока: бой всегда занимает ~16–40 отчётов.
  function bossMaxHp(level = state.bossLevel) {
    const base = 100 * Math.pow(level, 1.35);
    const clicks = Math.min(16 + 2 * level, 40);
    const scaled = Math.max(1, D.clickPower * 3) * clicks + D.auto * BOSS_PASSIVE * 14;
    return Math.round(Math.max(base, scaled));
  }
  const bossReward = () => Math.round(Math.max(200 * Math.pow(state.bossLevel, 1.3), (D.auto + D.clickPower * 4) * 45));

  const fresh = () => ({
    version: SAVE_VERSION,
    money: 0, parcels: 0, level: 1, xp: 0, totalEarned: 0, record: 0,
    upgrades: UPGRADES.map(() => 0),
    bossLevel: 1, bossHp: 100, bossWins: 0,
    eventId: null, eventSeconds: 0, repairLeft: 0, nextEventIn: 40,
    shiftSeconds: 0, shiftsDone: 0, shiftParcels: 0, shiftEarned: 0, bestShift: 0,
    clicks: 0, bestCombo: 0, rushCaught: 0, playSeconds: 0, palletsShipped: 0, safeShifts: 0, sorted: 0,
    ach: [], sound: false, buyMode: "1", lastSaved: Date.now(),
    playerName: "", introDone: false
  });

  let state = fresh();
  let D = { clickPower: 1, auto: 0, autoMult: 1, workers: 0 };   // derived from upgrades
  let currentParcel = PARCELS[0];
  let combo = 0, lastClickAt = 0;
  const newBossRun = () => ({ maxHp: 0, active: false, exiting: false, endsAt: 0, cooldownUntil: 0, shieldUntil: 0, nextMechAt: 0, nextTalkAt: 0, bubbleUntil: 0, saidLow: false, mechTurn: 0, tasks: [] });
  let boss = newBossRun();
  let rush = { visible: false, endsAt: 0, nextAt: 0 };
  let nextAutoBoxAt = 0;
  let toastTimer = 0;
  let renderQueued = false;
  const boxes = [];

  /* ======================================================================
   * Helpers
   * ==================================================================== */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const pad = n => String(n).padStart(2, "0");
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function fmt(n) {
    n = Math.floor(n);
    const a = Math.abs(n);
    if (a < 1e6) return n.toLocaleString("pl-PL");
    for (const [v, s] of [[1e12, "bln"], [1e9, "mld"], [1e6, "mln"]]) {
      if (a >= v) return (n / v).toLocaleString("pl-PL", { maximumFractionDigits: 2 }) + " " + s;
    }
    return String(n);
  }
  const fmtRate = n => (n < 100 && n % 1 !== 0) ? n.toLocaleString("pl-PL", { maximumFractionDigits: 1 }) : fmt(n);
  const money = n => `${fmt(n)} zł`;
  const gameClock = () => { const m = (SHIFT_START + state.shiftSeconds) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
  function fmtDuration(sec) {
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
    return h > 0 ? t("dur_h", { h, m }) : m > 0 ? t("dur_m", { m }) : t("dur_s", { s: sec });
  }
  const nm = () => state.playerName || t("intern_name");
  const fillName = text => String(text).replace(/\{name\}/g, nm());
  const restartClass = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  const currentEvent = () => (state.eventId && state.eventSeconds > 0) ? EVENTS.find(e => e.id === state.eventId) || null : null;
  const eventMult = () => currentEvent()?.multiplier || 1;
  const autoPaused = () => !!currentEvent()?.paused;
  const comboMult = () => 1 + Math.min(Math.max(combo - 1, 0), COMBO_CAP) / 100;
  const rank = () => t(state.level >= 20 ? "rank_dir" : state.level >= 12 ? "rank_boss" : state.level >= 7 ? "rank_brig" : state.level >= 3 ? "rank_senior" : "rank_intern");

  function recompute() {
    let click = 1, auto = 0, workers = 0, mult = 1;
    UPGRADES.forEach((u, i) => {
      const n = state.upgrades[i] || 0;
      click += (u.click || 0) * n;
      auto += (u.auto || 0) * n;
      workers += (u.workers || 0) * n;
      mult += (u.autoMult || 0) * n;
    });
    D = { clickPower: click, auto: auto * mult, autoMult: mult, workers };
  }


  /* ======================================================================
   * Sound (WebAudio, no files)
   * ==================================================================== */
  let actx = null;
  function audio() {
    if (window.DPDAudio) return window.DPDAudio.ctx();   // общий канал с вступлением (важно для iPhone)
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, start, dur, type = "square", vol = 0.05, slideTo) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + start;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.03);
  }
  const SFX = {
    scan: () => tone(1850, 0, 0.06, "square", 0.025),
    buy: () => { tone(523, 0, 0.08, "triangle", 0.08); tone(784, 0.07, 0.12, "triangle", 0.08); },
    level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.14, "triangle", 0.07)),
    event: () => { tone(660, 0, 0.1, "sine", 0.07); tone(880, 0.11, 0.14, "sine", 0.07); },
    alarm: () => { tone(220, 0, 0.18, "sawtooth", 0.035); tone(220, 0.25, 0.18, "sawtooth", 0.035); },
    hit: () => tone(190, 0, 0.09, "triangle", 0.09, 95),
    win: () => [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.18, "triangle", 0.07)),
    fail: () => { tone(300, 0, 0.2, "sawtooth", 0.035, 150); tone(200, 0.18, 0.3, "sawtooth", 0.035, 90); },
    rush: () => { tone(988, 0, 0.07, "square", 0.035); tone(1319, 0.08, 0.09, "square", 0.035); },
    throw: () => tone(640, 0, 0.08, "triangle", 0.05, 1100),
    block: () => tone(520, 0, 0.12, "sine", 0.06, 260),
    achieve: () => { tone(784, 0, 0.1, "triangle", 0.07); tone(1175, 0.09, 0.18, "triangle", 0.07); }
  };
  function sfx(name) { if (!state.sound) return; try { SFX[name] && SFX[name](); } catch (e) { /* audio is optional */ } }

  /* ======================================================================
   * UI feedback: toast, log, floating numbers, modal
   * ==================================================================== */
  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  const LOG_LIMIT = 7;
  function log(message, status = "OK") {
    const list = $("logList");
    const row = document.createElement("div");
    row.className = "log-row new";
    row.innerHTML = `<time>${gameClock()}</time><span>${escapeHtml(message)}</span><b class="s-${status.toLowerCase()}">${escapeHtml(status)}</b>`;
    list.prepend(row);
    while (list.children.length > LOG_LIMIT) list.lastElementChild.remove();
  }

  function floatText(text, anchor, big = false) {
    if (!anchor) return;
    const layer = $("floatLayer");
    const ar = anchor.getBoundingClientRect();
    if (!ar.width) return;
    const el = document.createElement("span");
    el.className = "float-num" + (big ? " big" : "");
    el.textContent = text;
    const x = ar.left + window.scrollX + ar.width / 2 + rand(-ar.width * 0.35, ar.width * 0.35) - 20;
    el.style.left = `${clamp(x, 4, document.documentElement.clientWidth - 90)}px`;
    el.style.top = `${ar.top + window.scrollY - 8}px`;
    layer.appendChild(el);
    el.addEventListener("animationend", () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 1500);
  }

  const modal = $("modal");
  const modalQueue = [];
  function openModal(opts) {
    if (modal.open) { modalQueue.push(opts); return; }
    $("modalIcon").innerHTML = icon(opts.icon || "box");
    $("modalEyebrow").textContent = opts.eyebrow || "";
    $("modalTitle").textContent = opts.title || "";
    $("modalBody").innerHTML = opts.html || "";
    const actions = $("modalActions");
    actions.innerHTML = "";
    (opts.actions || [{ label: t("ok"), primary: true }]).forEach(a => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn" + (a.primary ? " btn-primary" : "") + (a.danger ? " btn-danger" : "");
      b.textContent = a.label;
      b.addEventListener("click", () => { const keep = a.onClick && a.onClick() === false; if (!keep) modal.close(); });
      actions.appendChild(b);
    });
    if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
    if (opts.onOpen) opts.onOpen($("modalBody"));
    const primary = actions.querySelector(".btn-primary");
    if (primary && !opts.noAutofocus) primary.focus();
  }
  modal.addEventListener("close", () => {
    const next = modalQueue.shift();
    if (next) setTimeout(() => openModal(next), 150);
  });
  modal.addEventListener("click", e => { if (e.target === modal) modal.close(); });


  /* ======================================================================
   * Scene helpers & effects
   * ==================================================================== */
  const scene = $("scene");
  const actor = $("bossActor");
  const sceneRect = () => scene.getBoundingClientRect();
  function scenePoint(el, fy = 0.5) {
    const s = sceneRect(), r = el.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height * fy };
  }
  function sceneFx(cls, text, x, y, ttl = 1800) {
    const el = document.createElement("span");
    el.className = cls;
    if (text) el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    $("sceneFx").appendChild(el);
    setTimeout(() => el.remove(), ttl);
    return el;
  }
  const sceneNum = (text, x, y, kind = "") => sceneFx(`fx-num ${kind}`, text, x + rand(-10, 10), y, 1000);
  function highlight(el, label) {
    const s = sceneRect();
    if (el && !el.hidden) {
      const r = el.getBoundingClientRect();
      if (r.width) {
        const ring = sceneFx("fx-ring", "", r.left - s.left - 6, r.top - s.top - 6, 1000);
        ring.style.width = `${r.width + 12}px`;
        ring.style.height = `${r.height + 12}px`;
        if (label) sceneFx("fx-label", label, clamp(r.left - s.left + r.width / 2, 70, s.width - 70), Math.max(26, r.top - s.top - 24), 1900);
        return;
      }
    }
    if (label) sceneFx("fx-label", label, s.width * 0.2, s.height * 0.42, 1900);
  }

  /* ---- Boxes & pallet ---- */
  const boxSpeed = () => 0.11 * (1 + Math.min(lvlOf("belt"), 20) * 0.03);
  function spawnBox(type) {
    if (reduceMotion || document.hidden || autoPaused()) return;
    const lane = $("boxLane");
    const w = lane.clientWidth;
    if (!w) return;
    if (boxes.length >= MAX_BOXES) { const old = boxes.shift(); old.anim.cancel(); old.el.remove(); }
    const el = document.createElement("i");
    el.className = `box box-${type}`;
    lane.appendChild(el);
    const bw = el.offsetWidth || 34;
    const endX = w - bw - 2;
    const anim = el.animate(
      [{ transform: `translateX(${-bw - 4}px)` }, { transform: `translateX(${endX}px)` }],
      { duration: (endX + bw + 4) / boxSpeed(), easing: "linear", fill: "forwards" }
    );
    const rec = { el, anim };
    boxes.push(rec);
    anim.onfinish = () => {
      el.remove();
      const i = boxes.indexOf(rec);
      if (i >= 0) boxes.splice(i, 1);
      addPalletBox(type);
    };
  }
  function setBeltPaused(paused) {
    scene.classList.toggle("stopped", paused);
    boxes.forEach(b => paused ? b.anim.pause() : b.anim.play());
  }
  function randomBoxType() {
    const r = Math.random();
    return r < 0.55 ? "standard" : r < 0.7 ? "fragile" : r < 0.85 ? "heavy" : r < 0.95 ? "express" : "lost";
  }
  function flashScanner() {
    restartClass($("scanBeam"), "flash");
    restartClass($("gate"), "flash");
  }

  let palletCount = 0, palletShipping = false;
  function addPalletBox(type) {
    if (palletShipping) return;
    const b = document.createElement("i");
    b.className = `pbox-${type}`;
    $("palletStack").appendChild(b);
    if (++palletCount < PALLET_SIZE) return;
    palletShipping = true;
    setTimeout(() => {
      $("pallet").classList.add("shipping");
      setTimeout(() => {
        $("palletStack").innerHTML = "";
        $("pallet").classList.remove("shipping");
        palletCount = 0;
        palletShipping = false;
        state.palletsShipped++;
        renderSceneInfo();
        checkAchievements();
      }, 700);
    }, 350);
  }
  function clearPallet() {
    $("palletStack").innerHTML = "";
    $("pallet").classList.remove("shipping");
    palletCount = 0;
    palletShipping = false;
  }

  /* ---- Roll cages: the crew sorts parcels by destination ---- */
  const CAGES = [
    { city: "KRAKÓW", color: "#e52b3c", x: 26, xm: 24 },
    { city: "KATOWICE", color: "#4f8fd6", x: 52.5, xm: 47 },
    { city: "WROCŁAW", color: "#3fa36b", x: 71, xm: 64 }
  ];
  const CAGE_SIZE = 9;
  // На телефоне клетки стоят левее, чтобы не закрывать холодильник с энергетиками.
  const narrow = window.matchMedia ? matchMedia("(max-width: 600px)") : { matches: false };
  const cageX = c => (narrow.matches ? c.xm : c.x);
  function initCages() {
    const box = $("cages");
    box.innerHTML = "";
    CAGES.forEach(c => {
      const el = document.createElement("div");
      el.className = "cage";
      el.style.setProperty("--x", `${c.x}%`);
      el.style.setProperty("--xm", `${c.xm}%`);
      el.style.setProperty("--c", c.color);
      el.innerHTML = `<b>${c.city}</b>`;
      box.appendChild(el);
      c.el = el; c.count = 0; c.busy = false;
    });
  }
  function putInCage(cage, type) {
    state.sorted++;
    if (cage.busy) return;
    const b = document.createElement("i");
    if (type === "heavy" || type === "lost") b.className = type;
    cage.el.appendChild(b);
    if (++cage.count < CAGE_SIZE) return;
    cage.busy = true;
    setTimeout(() => {
      const s = sceneRect(), r = cage.el.getBoundingClientRect();
      sceneFx("fx-label", `→ ${cage.city}`, r.left - s.left + r.width / 2, Math.max(26, r.top - s.top - 30), 1600);
      cage.el.classList.add("rolling");
      setTimeout(() => {
        cage.el.querySelectorAll("i").forEach(i => i.remove());
        cage.count = 0;
        cage.el.classList.remove("rolling");
        restartClass(cage.el, "returning");
        cage.busy = false;
      }, 1500);
    }, 400);
  }
  // Работник снимает с ленты ближайшую коробку — она исчезает с конвейера.
  function takeFromBelt(bot) {
    const br = bot.el.getBoundingClientRect();
    const cx = br.left + br.width / 2;
    let best = -1, bestD = 60;
    boxes.forEach((b, i) => {
      const r = b.el.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - cx);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best < 0) return "standard";
    const rec = boxes.splice(best, 1)[0];
    const type = (rec.el.className.match(/box-(\w+)/) || [])[1] || "standard";
    rec.anim.cancel();
    rec.el.remove();
    return type;
  }

  /* ---- Crew: player, foreman, hired workers that actually work ---- */
  const crew = { player: null, foreman: null, bots: [] };
  const HELMETS = ["#e8ecea", "#e9c548", "#4f8fd6", "#e8ecea", "#63c58b", "#f08a2b"];
  const SKINS = ["#d6a37c", "#c08a64", "#e3b48f", "#a8714e", "#d9a47e", "#e8bd98"];
  function makeMember(cls, svg) {
    const m = document.createElement("div");
    m.className = `crew-member ${cls}`;
    m.innerHTML = `<div class="cm-inner">${svg}</div>`;
    m.firstChild.style.animationDelay = `${-rand(0, 2.4).toFixed(2)}s`;
    $("crew").appendChild(m);
    return m;
  }
  function initCrew() {
    crew.bots.forEach(b => { b.dead = true; clearTimeout(b.timer); });
    $("crew").innerHTML = "";
    crew.bots = [];
    crew.foreman = null;
    crew.player = makeMember("player", workerSVG({ helmet: "#e52b3c", tool: "scanner" }));
  }
  function syncCrew(fromDoor) {
    const want = Math.min(D.workers, MAX_BOTS);
    while (crew.bots.length < want) addBot(fromDoor);
    while (crew.bots.length > want) { const b = crew.bots.pop(); b.dead = true; clearTimeout(b.timer); b.el.remove(); }
    const hasForeman = lvlOf("brigadier") > 0;
    if (hasForeman && !crew.foreman) crew.foreman = makeMember("foreman", workerSVG({ vest: "#ee8a2c", vestDark: "#c96f1c", tool: "clipboard" }));
    if (!hasForeman && crew.foreman) { crew.foreman.remove(); crew.foreman = null; }
  }
  function addBot(fromDoor) {
    const i = crew.bots.length;
    const el = makeMember("bot" + (fromDoor ? " enter" : ""), workerSVG({ helmet: HELMETS[i % HELMETS.length], skin: SKINS[i % SKINS.length] }));
    const bot = { el, x: fromDoor ? -6 : rand(24, 72), dead: false, timer: 0, repairing: false };
    el.style.left = `${bot.x}%`;
    crew.bots.push(bot);
    if (reduceMotion) { el.style.left = `${24 + i * 9}%`; return bot; }
    bot.timer = setTimeout(() => botThink(bot), fromDoor ? 60 : rand(100, 1500));
    return bot;
  }
  const walkSpeed = () => 46 * (1 + Math.min(lvlOf("energy"), 10) * 0.07);   // px/сек — энергетик ускоряет бригаду
  function botGo(bot, x, then) {
    if (bot.dead) return;
    const w = $("crew").clientWidth || 600;
    const dur = Math.max(0.15, Math.abs(x - bot.x) / 100 * w / walkSpeed());
    bot.el.classList.add("walking");
    bot.el.style.transition = `left ${dur.toFixed(2)}s linear`;
    bot.el.style.left = `${x}%`;
    bot.x = x;
    bot.timer = setTimeout(() => { if (bot.dead) return; bot.el.classList.remove("walking"); then(); }, dur * 1000);
  }
  function botWait(bot, ms, then) { bot.timer = setTimeout(() => { if (!bot.dead) then(); }, ms); }
  function botBend(bot, then) {
    restartClass(bot.el, "bend");
    botWait(bot, 450, () => { bot.el.classList.remove("bend"); then(); });
  }
  function botThink(bot) {
    if (bot.dead) return;
    const el = bot.el;
    const think = () => botThink(bot);
    if (document.hidden) return botWait(bot, 1000, think);
    if (autoPaused()) {                       // авария: бегут чинить ленту
      if (bot.repairing) return botWait(bot, 800, think);
      el.classList.remove("carrying", "drinking");
      return botGo(bot, rand(28, 62), () => { bot.repairing = true; el.classList.add("repair"); botWait(bot, 800, think); });
    }
    if (bot.repairing) { bot.repairing = false; el.classList.remove("repair"); }
    if (boss.active) return botWait(bot, 600, think);   // проверка: все замерли
    if (el.classList.contains("carrying")) {
      const cage = bot.dest || CAGES[0];
      return botGo(bot, cageX(cage) + rand(-2.5, 2.5), () => botBend(bot, () => {
        el.classList.remove("carrying");
        putInCage(cage, bot.cargo);
        bot.dest = null;
        botWait(bot, rand(200, 800), think);
      }));
    }
    if (lvlOf("energy") > 0 && Math.random() < 0.1) {
      return botGo(bot, rand(73, 76), () => {
        el.classList.add("drinking");
        botWait(bot, 1500, () => { el.classList.remove("drinking"); think(); });
      });
    }
    botGo(bot, rand(22, 72), () => botBend(bot, () => {
      bot.cargo = takeFromBelt(bot);
      bot.dest = pick(CAGES);
      el.style.setProperty("--tag", bot.dest.color);
      el.classList.add("carrying");
      botWait(bot, 120, think);
    }));
  }
  function crewMembers() { return [crew.player, crew.foreman, ...crew.bots.map(b => b.el)].filter(Boolean); }
  function crewCheer() {
    const list = crewMembers();
    list.forEach(el => restartClass(el, "cheer"));
    setTimeout(() => list.forEach(el => el.classList.remove("cheer")), 1400);
  }
  function playerSwing() {
    if (!crew.player) return;
    restartClass(crew.player, "scan");
    clearTimeout(playerSwing.t);
    playerSwing.t = setTimeout(() => crew.player && crew.player.classList.remove("scan"), 170);
  }

  /* ---- Machines that appear with upgrades ---- */
  function syncForklifts() {
    const lvl = lvlOf("forklift");
    const want = lvl >= 8 ? 2 : lvl >= 1 ? 1 : 0;
    const box = $("forklifts");
    while (box.children.length < want) {
      const f = document.createElement("div");
      f.className = "forklift" + (box.children.length ? " second" : "");
      f.innerHTML = `<div class="fk-inner">${forkliftSVG()}</div>`;
      box.appendChild(f);
    }
    while (box.children.length > want) box.lastElementChild.remove();
  }
  function syncScene(fromDoor = false) {
    const gate = $("gate");
    gate.classList.toggle("t1", lvlOf("scanner") >= 1);
    gate.classList.toggle("t2", lvlOf("scanner") >= 5);
    gate.classList.toggle("ring", lvlOf("ring") >= 1);
    const bl = lvlOf("belt");
    scene.style.setProperty("--belt-dur", `${(1.3 / (1 + bl * 0.25)).toFixed(2)}s`);
    $("belt").classList.toggle("pro", bl >= 5);
    $("belt").classList.toggle("max", bl >= 15);
    const en = lvlOf("energy");
    $("fridge").hidden = en < 1;
    const cans = Math.min(en * 2, 12), fc = $("fridgeCans");
    if (fc.children.length !== cans) fc.innerHTML = "<i></i>".repeat(cans);
    const so = lvlOf("sorter");
    $("sorter").hidden = so < 1;
    const lights = Math.min(so, 6), sl = $("sorterLights");
    if (sl.children.length !== lights) sl.innerHTML = "<i></i>".repeat(lights);
    const robot = $("robot");
    robot.hidden = lvlOf("robot") < 1;
    if (!robot.hidden && !robot.firstElementChild) robot.innerHTML = robotSVG();
    syncForklifts();
    syncCrew(fromDoor);
    renderSceneInfo();
  }
  function renderSceneInfo() {
    $("sceneCode").textContent = t("scene_code", { n: fmt(state.palletsShipped) });
    $("safeShifts").textContent = state.safeShifts;
  }
  function announceUpgrade(id, lvl) {
    const u = UPGRADES[upgradeIndex(id)];
    const label = lvl > 1 ? t("upg_lvl_label", { name: u.name, lvl }) : `+ ${u.name}`;
    const target = {
      scanner: $("gate"), ring: $("gate"), belt: $("belt"), energy: $("fridge"), sorter: $("sorter"),
      forklift: $("forklifts").lastElementChild, brigadier: crew.foreman, robot: $("robot")
    }[id];
    if (id === "worker") {
      const s = sceneRect();
      sceneFx("fx-label", lvlOf("worker") > MAX_BOTS ? t("worker_more", { n: fmt(D.workers) }) : t("new_worker"), s.width * 0.18, s.height * 0.38, 1900);
      return;
    }
    // Погрузчик въезжает с опозданием на кадр — подождём, чтобы рамка попала по нему.
    requestAnimationFrame(() => highlight(target, label));
  }

  /* ---- Rush parcel ---- */
  function scheduleRush(now) { rush.nextAt = now + rand(40000, 85000); }
  function showRush(now) {
    const btn = $("rushParcel");
    btn.style.left = `${rand(14, 72)}%`;
    btn.style.top = `${rand(14, 30)}%`;
    btn.hidden = false;
    rush.visible = true;
    rush.endsAt = now + RUSH_LIFETIME;
    sfx("rush");
  }
  function hideRush(now) {
    $("rushParcel").hidden = true;
    rush.visible = false;
    scheduleRush(now);
  }
  function catchRush() {
    if (!rush.visible) return;
    const reward = Math.max(50, Math.round(D.auto * eventMult() * 25 + D.clickPower * 30));
    earn(reward);
    addXP(15);
    state.rushCaught++;
    floatText(`+${money(reward)}`, $("rushParcel"), true);
    log(t("log_rush", { m: money(reward) }), "DONE");
    sfx("rush");
    hideRush(performance.now());
    checkAchievements();
    requestRender();
  }

  /* ======================================================================
   * Core gameplay
   * ==================================================================== */
  function earn(amount) {
    state.money += amount;
    state.totalEarned += amount;
    state.shiftEarned += amount;
  }

  function addXP(amount) {
    state.xp += amount;
    let leveled = false;
    while (state.xp >= state.level * 100) {
      state.xp -= state.level * 100;
      state.level++;
      const bonus = state.level * 25;
      earn(bonus);
      toast(t("toast_level", { l: state.level, m: money(bonus) }));
      log(t("log_level", { l: state.level, m: money(bonus) }), "LVL");
      UPGRADES.filter(u => u.req === state.level).forEach(u => log(t("log_unlock", { n: u.name }), "LVL"));
      leveled = true;
    }
    if (leveled) sfx("level");
  }

  function chooseParcel() {
    currentParcel = pick(PARCELS);
    const ic = $("parcelIcon");
    ic.innerHTML = icon(currentParcel.icon);
    ic.dataset.type = currentParcel.id;
    restartClass(ic, "pop");
    $("parcelName").textContent = currentParcel.name;
    $("parcelInfo").textContent = currentParcel.info;
  }

  const clickReward = () => currentParcel.pay * D.clickPower * eventMult() * comboMult();

  function scan() {
    if (boss.active) { attackBoss(); return; }
    if (boss.exiting) return;
    const now = performance.now();
    combo = (now - lastClickAt < COMBO_WINDOW) ? combo + 1 : 1;
    lastClickAt = now;
    if (combo > state.bestCombo) state.bestCombo = combo;

    const p = currentParcel;
    const reward = clickReward();
    earn(reward);
    state.parcels++;
    state.shiftParcels++;
    state.clicks++;
    state.record = Math.max(state.record, state.parcels);
    addXP(p.xp);
    if (p.pay >= 10) log(t("log_parcel", { p: p.name, m: money(reward) }));

    spawnBox(p.id);
    flashScanner();
    playerSwing();
    floatText(`+${money(reward)}`, $("workBtn"), p.pay >= 10);
    sfx("scan");
    chooseParcel();
    checkAchievements();
    requestRender();
  }

  /* ---- Upgrades ---- */
  const unitCost = (i, lvl) => Math.floor(UPGRADES[i].base * Math.pow(UPGRADES[i].growth, lvl));
  function buyPlan(i) {
    const lvl = state.upgrades[i];
    if (state.buyMode === "max") {
      let n = 0, total = 0;
      while (n < 1000) {
        const c = unitCost(i, lvl + n);
        if (total + c > state.money) break;
        total += c; n++;
      }
      return n > 0 ? { n, cost: total, afford: true } : { n: 1, cost: unitCost(i, lvl), afford: false };
    }
    const n = Number(state.buyMode) || 1;
    let total = 0;
    for (let k = 0; k < n; k++) total += unitCost(i, lvl + k);
    return { n, cost: total, afford: state.money >= total };
  }
  const isLocked = i => state.level < (UPGRADES[i].req || 0);

  function buyUpgrade(i) {
    const u = UPGRADES[i];
    if (isLocked(i)) return;
    const plan = buyPlan(i);
    if (!plan.afford) return;
    state.money -= plan.cost;
    state.upgrades[i] += plan.n;
    recompute();
    const label = plan.n > 1 ? `${u.name} ×${plan.n}` : u.name;
    toast(`${label}: ${u.scene.toLowerCase()}`);
    log(t("log_bought", { n: label }), "BUY");
    sfx("buy");
    restartClass(upgradeRows[i].row, "bought");
    syncScene(true);
    announceUpgrade(u.id, state.upgrades[i]);
    checkAchievements();
    requestRender();
    save(false);
  }

  /* ---- Events ---- */
  function triggerEvent() {
    const options = EVENTS.filter(e => e.id !== state.lastEventId);
    const e = pick(options.length ? options : EVENTS);
    state.eventId = e.id;
    state.lastEventId = e.id;
    state.eventSeconds = e.duration;
    state.repairLeft = e.paused ? REPAIR_CLICKS : 0;
    if (e.paused) {
      setBeltPaused(true);
      state.safeShifts = 0;
      renderSceneInfo();
      restartClass(document.querySelector(".safety-sign"), "reset");
    }
    toast(e.title);
    log(t("log_event", { t: e.title }), "EVENT");
    sfx(e.kind === "bad" ? "alarm" : "event");
    requestRender();
  }
  function endEvent(reason) {
    const wasPaused = autoPaused();
    state.eventId = null;
    state.eventSeconds = 0;
    state.repairLeft = 0;
    state.nextEventIn = Math.round(rand(35, 70));
    if (wasPaused) setBeltPaused(false);
    log(reason || t("log_event_end"));
    requestRender();
  }
  function repair() {
    if (!autoPaused()) return;
    state.repairLeft = Math.max(0, state.repairLeft - 1);
    sfx("hit");
    if (state.repairLeft === 0) {
      addXP(20);
      toast(t("toast_repaired"));
      sfx("win");
      endEvent(t("log_repaired"));
      crewCheer();
      return;
    }
    requestRender();
  }

  /* ======================================================================
   * Boss fight: Norbid, Kacper, Marcin
   * ==================================================================== */
  const bossDamage = () => Math.max(1, D.clickPower * 3);
  let actorBossId = null;

  function bossSay(text, ms = 2600) {
    const b = $("bossBubble");
    b.textContent = fillName(text);
    b.hidden = false;
    restartClass(b, "pop");
    boss.bubbleUntil = performance.now() + ms;
    restartClass(actor, "talking");
  }
  const fightMax = () => boss.maxHp || bossMaxHp();
  const bossMood = () => state.bossHp / fightMax() > 0.55 ? "angry" : "worried";
  function setMood(m) {
    actor.querySelector(".boss-svg")?.setAttribute("data-mood", m);
    $("bossPortrait").querySelector(".boss-svg")?.setAttribute("data-mood", m);
  }
  function updateActorHud() {
    $("actorBar").style.width = `${clamp(state.bossHp / fightMax() * 100, 0, 100)}%`;
    if (boss.active && performance.now() >= boss.shieldUntil) setMood(bossMood());
  }
  function showActor(info) {
    if (actorBossId !== info.id) { $("bossBody").innerHTML = bossSVG(info.id); actorBossId = info.id; }
    actor.dataset.boss = info.id;
    $("actorName").textContent = info.fullName;
    $("bossBubble").hidden = true;
    actor.classList.remove("leaving", "shielding", "hit");
    actor.hidden = false;
    actor.style.transition = "none";
    actor.style.left = "-22%";
    void actor.offsetWidth;
    actor.style.transition = "";
    actor.style.left = "";
    actor.classList.add("walking");
    setTimeout(() => actor.classList.remove("walking"), 900);
    updateActorHud();
  }
  function hideActor(delay) {
    actor.classList.add("leaving");
    setTimeout(() => {
      actor.classList.add("walking");
      actor.style.left = "-25%";
      setTimeout(() => {
        actor.hidden = true;
        actor.classList.remove("walking", "leaving");
        $("bossBubble").hidden = true;
        boss.exiting = false;
        requestRender();
      }, 950);
    }, delay);
  }

  function startBoss() {
    const now = performance.now();
    if (boss.active || boss.exiting || now < boss.cooldownUntil) return;
    const info = bossInfo();
    boss = { ...newBossRun(), active: true, endsAt: now + BOSS_TIME * 1000 + 900, nextMechAt: now + 3800, nextTalkAt: now + 5500 };
    boss.maxHp = bossMaxHp();
    state.bossHp = boss.maxHp;
    if (rush.visible) hideRush(now);
    scene.classList.add("boss-mode");
    showActor(info);
    setTimeout(() => { if (boss.active) bossSay(pick(info.lines.intro), 2800); }, 750);
    log(t("log_boss_start", { b: info.fullName }), "EVENT");
    sfx("alarm");
    const r = sceneRect();
    if (r.bottom < 80 || r.top > window.innerHeight - 140) scene.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    requestRender();
  }

  function throwReport(onHit) {
    const fx = $("sceneFx");
    if (reduceMotion || !crew.player || fx.querySelectorAll(".fx-report").length > 10) { onHit(); return; }
    const from = scenePoint(crew.player, 0.4), to = scenePoint($("bossBody"), 0.35);
    const cx = (from.x + to.x) / 2, cy = Math.min(from.y, to.y) - 70;
    const frames = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * cx + t * t * to.x - 7;
      const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * cy + t * t * to.y - 9;
      frames.push({ transform: `translate(${x}px, ${y}px) rotate(${Math.round(t * 420)}deg)` });
    }
    const el = document.createElement("i");
    el.className = "fx-report";
    fx.appendChild(el);
    const a = el.animate(frames, { duration: 380, easing: "linear" });
    a.onfinish = () => { el.remove(); onHit(); };
  }
  function hitFx(dmg) {
    restartClass(actor, "hit");
    const h = scenePoint($("bossBody"), 0.12);
    sceneNum(`−${fmt(dmg)}`, h.x, h.y - 14);
  }
  function attackBoss() {
    if (!boss.active || boss.exiting) return;
    playerSwing();
    if (performance.now() < boss.shieldUntil) {
      const h = scenePoint($("bossBody"), 0.12);
      sceneNum(t("not_counted"), h.x, h.y - 14, "block");
      sfx("block");
      return;
    }
    const dmg = bossDamage();
    throwReport(() => hitFx(dmg));
    sfx("throw");
    damageBoss(dmg);
  }
  function damageBoss(dmg) {
    if (!boss.active) return;
    state.bossHp = Math.max(0, state.bossHp - dmg);
    updateActorHud();
    if (!boss.saidLow && state.bossHp > 0 && state.bossHp / fightMax() < 0.3) {
      boss.saidLow = true;
      bossSay(pick(bossInfo().lines.low));
    }
    if (state.bossHp <= 0) winBoss();
    requestRender();
  }

  function bossTask(info) {
    restartClass(actor, "throw");
    setTimeout(() => actor.classList.remove("throw"), 500);
    bossSay(pick(info.lines.task), 1600);
    const s = sceneRect();
    const x = rand(0.38, 0.84) * s.width, y = rand(0.2, 0.52) * s.height;
    const el = document.createElement("button");
    el.type = "button";
    el.className = "task-target";
    el.setAttribute("aria-label", t("task_aria"));
    el.innerHTML = "<i></i>";
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    scene.appendChild(el);
    const from = scenePoint($("bossBody"), 0.3);
    if (!reduceMotion) el.animate([{ transform: `translate(${from.x - x}px, ${from.y - y}px) scale(.4)` }, { transform: "none" }], { duration: 320, easing: "ease-out" });
    const task = { el, timer: 0 };
    boss.tasks.push(task);
    const remove = () => { clearTimeout(task.timer); el.remove(); boss.tasks = boss.tasks.filter(t => t !== task); };
    el.addEventListener("click", e => {
      e.stopPropagation();
      remove();
      if (!boss.active) return;
      boss.endsAt += 2000;
      sceneNum(t("plus2"), x, y - 22, "good");
      const dmg = bossDamage() * 2;
      throwReport(() => hitFx(dmg));
      damageBoss(dmg);
      sfx("rush");
    });
    task.timer = setTimeout(() => {
      remove();
      if (!boss.active) return;
      boss.endsAt -= 3000;
      sceneNum(t("minus3"), x, y - 22, "bad");
      bossSay(pick(info.lines.miss), 1500);
      sfx("fail");
    }, TASK_LIFETIME);
  }
  function bossShield(info) {
    boss.shieldUntil = performance.now() + SHIELD_TIME;
    actor.classList.add("shielding");
    setMood("smug");
    bossSay(pick(info.lines.shield), SHIELD_TIME);
    sfx("event");
  }
  function bossTick(now) {
    if (!boss.active) return;
    if (now >= boss.endsAt) { failBoss(); return; }
    if (actor.classList.contains("shielding") && now >= boss.shieldUntil) { actor.classList.remove("shielding"); updateActorHud(); }
    const info = bossInfo();
    if (info.mechs.length && now >= boss.nextMechAt) {
      const mech = info.mechs[boss.mechTurn++ % info.mechs.length];
      if (mech === "tasks") bossTask(info); else bossShield(info);
      boss.nextMechAt = now + rand(5200, 7200);
    }
    if (now >= boss.nextTalkAt) {
      if (now >= boss.bubbleUntil) bossSay(pick(info.lines.idle));
      boss.nextTalkAt = now + rand(4200, 6500);
    }
  }
  function endFightCommon() {
    boss.active = false;
    boss.exiting = true;
    boss.tasks.forEach(t => { clearTimeout(t.timer); t.el.remove(); });
    boss.tasks = [];
    boss.shieldUntil = 0;
    actor.classList.remove("shielding");
    scene.classList.remove("boss-mode");
  }
  function winBoss() {
    const info = bossInfo();
    const reward = bossReward();
    endFightCommon();
    setMood("beaten");
    bossSay(pick(info.lines.lose), 2300);
    earn(reward);
    addXP(60 + state.bossLevel * 20);
    state.bossWins++;
    state.bossLevel++;
    state.bossHp = bossMaxHp(state.bossLevel);
    boss.cooldownUntil = performance.now() + 10000;
    crewCheer();
    const p = scenePoint($("bossBody"), 0);
    sceneNum(`+${money(reward)}`, p.x, p.y - 24, "good");
    toast(t("toast_boss_win", { b: info.fullName, m: money(reward) }));
    log(t("log_boss_win", { b: info.fullName, m: money(reward) }), "DONE");
    sfx("win");
    hideActor(2000);
    checkAchievements();
    save(false);
    requestRender();
  }
  function failBoss() {
    const info = bossInfo();
    endFightCommon();
    setMood("smug");
    bossSay(pick(info.lines.win), 2300);
    boss.cooldownUntil = performance.now() + 20000;
    state.bossHp = bossMaxHp(state.bossLevel);
    toast(t("toast_boss_fail", { b: info.fullName }));
    log(t("log_boss_fail", { b: info.fullName }), "FAIL");
    sfx("fail");
    hideActor(2000);
    requestRender();
  }
  function cancelFight() {
    if (boss.active || boss.exiting) endFightCommon();
    boss = newBossRun();
    actor.hidden = true;
    actor.classList.remove("walking", "leaving", "shielding");
    $("bossBubble").hidden = true;
  }

  /* ---- Shift ---- */
  function endShift() {
    const bonus = Math.round(state.shiftEarned * SHIFT_BONUS);
    const report = { no: state.shiftsDone + 1, parcels: state.shiftParcels, earned: state.shiftEarned, bonus };
    earn(bonus);
    state.bestShift = Math.max(state.bestShift, Math.floor(state.shiftParcels));
    state.shiftsDone++;
    state.safeShifts++;
    state.shiftSeconds = 0;
    state.shiftParcels = 0;
    state.shiftEarned = 0;
    renderSceneInfo();
    log(t("log_shift_closed", { n: pad(report.no), m: money(bonus) }), "DONE");
    log(t("log_shift_start", { n: pad(report.no + 1) }));
    sfx("win");
    checkAchievements();
    save(false);
    openModal({
      icon: "moon", eyebrow: t("report_eyebrow", { n: pad(report.no) }), title: t("report_title", { name: nm() }),
      html: `<p>${t("report_intro")}</p>
        <div class="report">
          <div><small>${t("lbl_parcels")}</small><b>${fmt(report.parcels)}</b></div>
          <div><small>${t("lbl_earned")}</small><b>${money(report.earned)}</b></div>
          <div class="accent"><small>${t("lbl_bonus")}</small><b>+${money(report.bonus)}</b></div>
          <div><small>${t("lbl_best")}</small><b>${fmt(state.bestShift)}</b></div>
        </div>
        <p>${t("report_next")}</p>`,
      actions: [{ label: t("btn_new_shift"), primary: true }]
    });
  }

  /* ---- Achievements ---- */
  function checkAchievements(silent = false) {
    ACHIEVEMENTS.forEach(a => {
      if (state.ach.includes(a.id)) return;
      if (a.value(state) >= a.goal) {
        state.ach.push(a.id);
        if (!silent) {
          toast(t("toast_ach", { n: a.name }));
          log(t("log_ach", { n: a.name }), "DONE");
          sfx("achieve");
        }
      }
    });
  }

  /* ======================================================================
   * Rendering
   * ==================================================================== */
  const upgradeRows = [];
  function buildUpgrades() {
    const list = $("upgradeList");
    list.innerHTML = "";
    upgradeRows.length = 0;
    UPGRADES.forEach((u, i) => {
      const row = document.createElement("div");
      row.className = "upgrade";
      row.innerHTML = `<div class="upgrade-icon">${icon(u.icon)}</div>
        <div class="upgrade-info"><b>${escapeHtml(u.name)}</b><small>${escapeHtml(u.desc)}</small><div class="upgrade-level"></div></div>
        <button type="button" class="buy-btn"></button>`;
      const btn = row.querySelector(".buy-btn");
      btn.addEventListener("click", () => buyUpgrade(i));
      list.appendChild(row);
      upgradeRows.push({ row, btn, level: row.querySelector(".upgrade-level"), iconEl: row.querySelector(".upgrade-icon"), lockedShown: null });
    });
  }
  function updateUpgrades() {
    UPGRADES.forEach((u, i) => {
      const r = upgradeRows[i];
      const locked = isLocked(i);
      if (locked) {
        if (r.lockedShown !== true) {
          r.row.classList.add("locked");
          r.iconEl.innerHTML = icon("lock");
          r.btn.innerHTML = t("lvl_short", { n: u.req });
          r.lastHtml = null;
          r.btn.disabled = true;
          r.btn.setAttribute("aria-label", t("locked_aria", { n: u.name, l: u.req }));
          r.level.textContent = t("locked_text", { l: u.req, e: u.effect });
          r.lockedShown = true;
        }
        return;
      }
      if (r.lockedShown !== false) {
        r.row.classList.remove("locked");
        r.iconEl.innerHTML = icon(u.icon);
        r.lockedShown = false;
      }
      const plan = buyPlan(i);
      const html = `${money(plan.cost)}${plan.n > 1 ? `<small>×${plan.n}</small>` : ""}`;
      if (r.lastHtml !== html) { r.btn.innerHTML = html; r.lastHtml = html; }
      r.btn.disabled = !plan.afford;
      r.btn.setAttribute("aria-label", t("buy_btn_aria", { n: u.name + (plan.n > 1 ? ` ×${plan.n}` : ""), m: money(plan.cost) }));
      r.row.classList.toggle("affordable", plan.afford);
      const lvlText = t("upg_level", { l: state.upgrades[i], e: u.effect });
      if (r.level.textContent !== lvlText) r.level.textContent = lvlText;
    });
  }

  const achRows = [];
  function buildAchievements() {
    const list = $("achievementList");
    list.innerHTML = "";
    achRows.length = 0;
    ACHIEVEMENTS.forEach(a => {
      const row = document.createElement("div");
      row.className = "achievement";
      row.innerHTML = `<div class="achievement-icon">${icon(a.icon)}</div><div><b>${escapeHtml(a.name)}</b><small></small><div class="ach-bar"><span></span></div></div>`;
      list.appendChild(row);
      achRows.push({ row, a, small: row.querySelector("small"), bar: row.querySelector(".ach-bar span"), iconEl: row.querySelector(".achievement-icon"), done: null });
    });
  }
  function updateAchievements() {
    let done = 0;
    achRows.forEach(r => {
      const isDone = state.ach.includes(r.a.id);
      if (isDone) done++;
      if (isDone !== r.done) {
        r.row.classList.toggle("done", isDone);
        r.iconEl.innerHTML = icon(isDone ? "check" : r.a.icon);
        r.done = isDone;
      }
      const value = Math.min(r.a.value(state), r.a.goal);
      r.small.textContent = isDone ? t("ach_done", { d: r.a.desc }) : `${r.a.desc} · ${fmt(value)}/${fmt(r.a.goal)}`;
      r.bar.style.width = `${value / r.a.goal * 100}%`;
    });
    $("achCount").textContent = `${done} / ${ACHIEVEMENTS.length}`;
  }

  function renderEvent() {
    const e = currentEvent();
    const panel = $("eventPanel");
    const status = $("eventStatus");
    if (e) {
      panel.dataset.kind = e.kind;
      $("eventIcon").innerHTML = icon(e.icon);
      $("eventTitle").textContent = e.title;
      $("eventDesc").textContent = e.desc;
      $("eventTimer").textContent = t("sec", { n: state.eventSeconds });
      $("eventBar").style.width = `${state.eventSeconds / e.duration * 100}%`;
      status.textContent = t(e.kind === "bad" ? "ev_bad" : "ev_active");
      status.className = "tiny-status " + (e.kind === "bad" ? "bad" : "warn");
      const rb = $("repairBtn");
      rb.hidden = !e.paused;
      $("repairLeft").textContent = state.repairLeft;
    } else {
      panel.dataset.kind = "ok";
      $("eventIcon").innerHTML = icon("check");
      $("eventTitle").textContent = t("ev_ok_title");
      $("eventDesc").textContent = t("ev_ok_desc");
      $("eventTimer").textContent = "—";
      status.textContent = t("ev_normal");
      status.className = "tiny-status";
      $("repairBtn").hidden = true;
    }

    const chip = $("sceneChip");
    const top = document.querySelector(".top-status");
    if (boss.active) {
      chip.hidden = false; chip.className = "scene-chip boss";
      chip.textContent = t("chip_boss", { b: bossInfo().fullName.toUpperCase(), n: Math.max(0, Math.ceil((boss.endsAt - performance.now()) / 1000)) });
    } else if (e && e.paused) {
      chip.hidden = false; chip.className = "scene-chip bad"; chip.textContent = t("chip_stopped");
    } else if (e) {
      chip.hidden = false; chip.className = "scene-chip";
      chip.textContent = t("chip_income", { x: String(e.multiplier).replace(".", ","), n: state.eventSeconds });
    } else {
      chip.hidden = true;
    }
    const stopped = !!(e && e.paused);
    top.classList.toggle("alert", stopped);
    $("lineStatus").textContent = t(stopped ? "status_stopped" : "status_active");
    $("liveDot").classList.toggle("warn", stopped);
  }

  let portraitKey = null, readyKey = null;
  function renderRoster() {
    const cycle = Math.floor((state.bossLevel - 1) / BOSSES.length);
    $("bossRoster").innerHTML = BOSSES.map((b, i) => {
      const lvl = cycle * BOSSES.length + i + 1;
      const st = lvl < state.bossLevel ? "beaten" : lvl === state.bossLevel ? "current" : "upcoming";
      const label = t(st === "beaten" ? "roster_beaten" : st === "current" ? "roster_current" : "roster_next");
      return `<div class="${st}"><span class="face">${bossSVG(b.id, true)}</span><div><b>${b.name}${ROMAN[cycle] ?? ""}</b><small>${label}</small></div></div>`;
    }).join("");
  }
  function renderBoss() {
    const now = performance.now();
    const info = bossInfo();
    const maxHp = boss.active || boss.exiting ? fightMax() : bossMaxHp();
    const hpNow = boss.active ? state.bossHp : maxHp;
    const key = `${info.id}:${state.bossLevel}`;
    if (portraitKey !== key) {
      $("bossPortrait").innerHTML = bossSVG(info.id, true);
      $("bossName").textContent = info.fullName;
      $("bossTitle").textContent = info.title;
      $("bossTrait").textContent = info.trait;
      $("bossLevelTag").textContent = t("boss_tag", { n: state.bossLevel });
      renderRoster();
      portraitKey = key;
    }
    $("bossHp").textContent = `${fmt(hpNow)} / ${fmt(maxHp)}`;
    $("bossBar").style.width = `${clamp(hpNow / maxHp * 100, 0, 100)}%`;
    const btn = $("bossBtn"), hint = $("bossHint"), panel = $("bossPanel"), ready = $("bossReady");
    panel.classList.toggle("fighting", boss.active);
    $("bossTimeWrap").hidden = !boss.active;
    const canStart = !boss.active && !boss.exiting && now >= boss.cooldownUntil;
    if (boss.active) {
      const left = Math.max(0, (boss.endsAt - now) / 1000);
      $("bossTimeBar").style.width = `${clamp(left / BOSS_TIME * 100, 0, 100)}%`;
      btn.disabled = false;
      btn.textContent = t("boss_btn_hit", { d: fmt(bossDamage()) });
      const passive = autoPaused() ? 0 : D.auto * eventMult() * BOSS_PASSIVE;
      hint.textContent = t("boss_hint_active", { n: Math.ceil(left) }) + (passive >= 1 ? t("boss_hint_passive", { v: fmtRate(passive) }) : "");
    } else if (boss.exiting) {
      btn.disabled = true;
      btn.textContent = t("boss_over");
    } else if (!canStart) {
      btn.disabled = true;
      btn.textContent = t("boss_cd", { n: Math.ceil((boss.cooldownUntil - now) / 1000) });
      hint.textContent = t("boss_cd_hint");
    } else {
      btn.disabled = false;
      btn.textContent = t("boss_call", { b: info.name.toUpperCase(), n: BOSS_TIME });
      hint.textContent = t("boss_reward_hint", { m: money(bossReward()) });
    }
    ready.hidden = !canStart;
    if (canStart && readyKey !== key) {
      ready.innerHTML = `<span class="mini-face">${bossSVG(info.id, true)}</span>${escapeHtml(t("boss_ready", { b: info.fullName.toUpperCase() }))}`;
      readyKey = key;
    }
  }
  function render() {
    renderQueued = false;
    const mult = eventMult();
    const rate = autoPaused() ? 0 : D.auto * mult;

    $("money").innerHTML = `${fmt(state.money)} <small>zł</small>`;
    $("incomeRate").textContent = autoPaused() ? t("rate_stopped") : t("rate", { v: fmtRate(rate) });
    $("parcels").textContent = fmt(state.parcels);
    $("level").textContent = pad(state.level);
    $("rank").textContent = rank();
    $("avatar").title = `${nm()} · ${rank()}`;
    $("whoName").textContent = nm();
    $("whoRank").textContent = rank();
    $("navName").textContent = t("nav_name", { name: nm() });
    $("workers").textContent = fmt(D.workers);
    $("autoRate").textContent = fmtRate(D.auto);
    const need = state.level * 100;
    $("xpBar").style.width = `${Math.min(100, state.xp / need * 100)}%`;
    $("xpProgress").setAttribute("aria-valuenow", Math.round(state.xp / need * 100));
    $("xpText").textContent = `${fmt(state.xp)} / ${fmt(need)} XP`;

    const s = state.shiftSeconds;
    $("shiftTime").textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)} / 08:00`;
    $("shiftBar").style.width = `${s / SHIFT_LEN * 100}%`;
    $("gameClock").textContent = gameClock();
    $("shiftNo").textContent = `SHIFT ${pad(state.shiftsDone + 1)}`;
    $("shiftParcels").textContent = fmt(state.shiftParcels);
    $("shiftEarned").textContent = money(state.shiftEarned);
    $("shiftBonus").textContent = money(state.shiftEarned * SHIFT_BONUS);
    $("bestShift").textContent = fmt(Math.max(state.bestShift, state.shiftParcels));

    const wb = $("workBtn");
    wb.classList.toggle("attack", boss.active);
    $("workLabel").textContent = t(boss.active ? "report_btn" : "scan_btn");
    $("clickReward").textContent = boss.active ? `−${fmt(bossDamage())} HP` : `+${money(clickReward())}`;
    $("gateScreen").textContent = `+${fmt(currentParcel.pay * D.clickPower * eventMult())} zł`;
    $("record").textContent = fmt(Math.max(state.record, state.parcels));
    $("totalEarned").textContent = money(state.totalEarned);
    $("upgradeCount").textContent = fmt(state.upgrades.reduce((a, b) => a + b, 0));
    $("shiftsDone").textContent = fmt(state.shiftsDone);
    $("bossWins").textContent = fmt(state.bossWins);
    $("bestCombo").textContent = fmt(state.bestCombo);
    $("sortedCount").textContent = fmt(state.sorted);
    $("playTime").textContent = fmtDuration(state.playSeconds);

    const sb = $("soundBtn");
    if (sb.dataset.on !== String(state.sound)) {
      sb.innerHTML = icon(state.sound ? "soundOn" : "soundOff");
      sb.setAttribute("aria-pressed", String(state.sound));
      sb.dataset.on = String(state.sound);
    }
    document.querySelectorAll("[data-buy]").forEach(b => b.classList.toggle("active", b.dataset.buy === state.buyMode));

    document.title = `${money(state.money)} · DPD Warehouse Tycoon`;
    updateUpgrades();
    updateAchievements();
    renderEvent();
    renderBoss();
    renderCombo();
  }
  function requestRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(render);
  }

  function renderCombo() {
    const el = $("combo");
    const active = combo >= 3 && performance.now() - lastClickAt < COMBO_WINDOW;
    el.classList.toggle("active", active);
    el.classList.toggle("hot", active && combo >= 25);
    $("comboMult").textContent = `×${(active ? comboMult() : 1).toFixed(2).replace(".", ",")}`;
    $("comboCount").textContent = active ? t("combo_streak", { n: combo }) : "0";
  }


  /* ======================================================================
   * Save / load / migration
   * ==================================================================== */
  function normalize(saved) {
    const s = fresh();
    if (!saved || typeof saved !== "object") return s;
    const num = (v, d = 0) => (typeof v === "number" && isFinite(v) && v >= 0) ? v : d;
    ["money", "parcels", "xp", "totalEarned", "record", "bossWins", "shiftsDone", "shiftParcels", "shiftEarned",
      "bestShift", "clicks", "bestCombo", "rushCaught", "playSeconds", "eventSeconds", "repairLeft", "palletsShipped", "safeShifts", "sorted"]
      .forEach(k => { s[k] = num(saved[k], s[k]); });
    s.level = Math.max(1, Math.floor(num(saved.level, 1)));
    s.bossLevel = Math.max(1, Math.floor(num(saved.bossLevel, 1)));
    s.bossHp = bossMaxHp(s.bossLevel);
    if (Array.isArray(saved.upgrades)) s.upgrades = UPGRADES.map((_, i) => Math.floor(num(saved.upgrades[i], 0)));
    // В 1.0–1.1 shiftSeconds считал реальные секунды без сброса.
    s.shiftSeconds = Math.floor(num(saved.shiftSeconds, 0)) % SHIFT_LEN;
    let ev = null;
    if (typeof saved.eventId === "string") ev = EVENTS.find(e => e.id === saved.eventId);
    else if (saved.event && saved.event.title) ev = EVENTS.find(e => e.title === saved.event.title);
    if (ev && s.eventSeconds > 0) { s.eventId = ev.id; s.eventSeconds = Math.min(Math.ceil(s.eventSeconds), ev.duration); }
    else { s.eventId = null; s.eventSeconds = 0; s.repairLeft = 0; }
    if (ev && ev.paused && !s.repairLeft) s.repairLeft = REPAIR_CLICKS;
    s.nextEventIn = clamp(Math.floor(num(saved.nextEventIn, 40)), 5, 120);
    s.ach = Array.isArray(saved.ach) ? saved.ach.filter(id => ACHIEVEMENTS.some(a => a.id === id)) : [];
    s.sound = saved.sound === true;
    s.buyMode = ["1", "10", "max"].includes(saved.buyMode) ? saved.buyMode : "1";
    s.lastSaved = num(saved.lastSaved, Date.now());
    s.record = Math.max(s.record, s.parcels);
    s.playerName = typeof saved.playerName === "string" ? saved.playerName.replace(/\s+/g, " ").trim().slice(0, 20) : "";
    // У тех, кто уже играл до 1.4, вступление не показываем принудительно (его можно открыть в настройках).
    s.introDone = saved.introDone === true || (saved.introDone === undefined && (s.parcels > 0 || s.totalEarned > 0));
    return s;
  }

  function serialize() {
    state.record = Math.max(state.record, state.parcels);
    state.lastSaved = Date.now();
    // Производные значения тоже пишем — для совместимости со старыми сборками.
    return JSON.stringify({ ...state, auto: D.auto, clickPower: D.clickPower, workers: D.workers });
  }
  function save(showToast = true) {
    try {
      localStorage.setItem(SAVE_KEY, serialize());
      if (showToast) toast(t("toast_saved"));
    } catch (e) {
      if (showToast) toast(t("toast_save_fail"));
    }
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      state = raw ? normalize(JSON.parse(raw)) : fresh();
    } catch (e) {
      state = fresh();
    }
  }

  // Код сохранения: base64 от JSON, с юникодом.
  function encodeSave() {
    const bytes = new TextEncoder().encode(serialize());
    let bin = "";
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return CODE_PREFIX + btoa(bin);
  }
  function decodeSave(code) {
    code = String(code || "").trim();
    if (code.startsWith(CODE_PREFIX)) code = code.slice(CODE_PREFIX.length);
    const bin = atob(code.replace(/\s+/g, ""));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data !== "object" || !Array.isArray(data.upgrades)) throw new Error("bad save");
    return normalize(data);
  }

  function applyState(next) {
    cancelFight();
    state = next;
    combo = 0;
    recompute();
    setBeltPaused(autoPaused());
    clearPallet();
    initCages();
    initCrew();
    syncScene(false);
    upgradeRows.forEach(r => { r.lockedShown = null; });
    achRows.forEach(r => { r.done = null; });
    portraitKey = null; readyKey = null;
    checkAchievements(true);
    requestRender();
  }

  function applyOffline() {
    const away = (Date.now() - state.lastSaved) / 1000;
    if (away < 60 || D.auto <= 0) return null;
    const sec = Math.min(away, OFFLINE_CAP);
    const produced = D.auto * sec * OFFLINE_RATE;
    state.parcels += produced;
    state.money += produced;
    state.totalEarned += produced;
    state.record = Math.max(state.record, state.parcels);
    return { away, sec, produced };
  }

  function catchUp(sec) {
    if (D.auto <= 0 || autoPaused()) return;
    const produced = D.auto * sec;
    state.parcels += produced;
    earn(produced);
    state.record = Math.max(state.record, state.parcels);
    toast(t("toast_catchup", { m: money(produced) }));
  }

  /* ======================================================================
   * Settings & reset
   * ==================================================================== */
  function openSettings() {
    openModal({
      icon: "sliders", eyebrow: t("set_eyebrow"), title: t("set_title"), noAutofocus: true,
      html: `<p>${t("set_text")}</p>
        <h4>${t("set_lang")}</h4>
        <div class="row lang-switch big" role="group"><button type="button" data-lang="ru" class="${window.I18N && I18N.lang === "ru" ? "active" : ""}">Русский</button><button type="button" data-lang="pl" class="${window.I18N && I18N.lang === "pl" ? "active" : ""}">Polski</button></div>
        <h4>${t("set_name")}</h4>
        <div class="row"><input id="nameInput" class="name-input" maxlength="20" spellcheck="false" value="${escapeHtml(state.playerName)}" placeholder="${t("name_ph")}"><button type="button" class="btn" id="nameSave">${t("btn_save")}</button><button type="button" class="btn" id="introReplay">${t("btn_replay")}</button></div>
        <h4>${t("set_code")}</h4>
        <textarea id="exportCode" readonly spellcheck="false"></textarea>
        <div class="row"><button type="button" class="btn" id="copyCode">${t("btn_copy")}</button></div>
        <h4>${t("set_load")}</h4>
        <textarea id="importCode" spellcheck="false" placeholder="${t("import_ph", { p: CODE_PREFIX })}"></textarea>
        <div class="row"><button type="button" class="btn" id="importBtn">${t("btn_import")}</button><button type="button" class="btn btn-danger" id="resetFromSettings">${t("btn_reset_all")}</button></div>`,
      actions: [{ label: t("btn_close"), primary: true }],
      onOpen: body => {
        const out = body.querySelector("#exportCode");
        out.value = encodeSave();
        body.querySelector("#copyCode").addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(out.value); toast(t("toast_copied")); }
          catch (e) { out.select(); document.execCommand && document.execCommand("copy"); toast(t("toast_copy_manual")); }
        });
        body.querySelector("#importBtn").addEventListener("click", () => {
          const input = body.querySelector("#importCode").value;
          if (!input.trim()) { toast(t("toast_paste_first")); return; }
          try {
            const next = decodeSave(input);
            next.lastSaved = Date.now();
            applyState(next);
            save(false);
            modal.close();
            log(t("log_loaded"), "DONE");
            toast(t("toast_loaded"));
          } catch (e) {
            toast(t("toast_bad_code"));
          }
        });
        body.querySelector("#resetFromSettings").addEventListener("click", () => { modal.close(); confirmReset(); });
        const saveName = () => {
          const v = body.querySelector("#nameInput").value.replace(/\s+/g, " ").trim().slice(0, 20);
          if (!v) { toast(t("toast_name_empty")); return; }
          state.playerName = v;
          save(false);
          requestRender();
          toast(t("toast_renamed", { n: v }));
        };
        body.querySelector("#nameSave").addEventListener("click", saveName);
        body.querySelector("#nameInput").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); saveName(); } });
        body.querySelector("#introReplay").addEventListener("click", () => { modal.close(); setTimeout(runIntro, 150); });
      }
    });
  }

  function confirmReset() {
    openModal({
      icon: "lock", eyebrow: t("reset_eyebrow"), title: t("reset_title"),
      html: t("reset_html"),
      actions: [
        { label: t("btn_cancel") },
        { label: t("btn_reset_yes"), danger: true, onClick: () => {
          try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
          const keepSound = state.sound;
          const next = fresh();
          next.sound = keepSound;
          applyState(next);
          $("logList").innerHTML = "";
          log(t("log_reset"));
          chooseParcel();
          save(false);
          toast(t("toast_reset"));
          setTimeout(runIntro, 250);
        } }
      ]
    });
  }


  /* ======================================================================
   * Main loop
   * ==================================================================== */
  function step() {
    state.playSeconds++;
    state.shiftSeconds++;

    if (D.auto > 0 && !autoPaused()) {
      const produced = D.auto;
      state.parcels += produced;
      state.shiftParcels += produced;
      state.record = Math.max(state.record, state.parcels);
      earn(produced * eventMult());
      addXP(produced);
      if (boss.active && performance.now() >= boss.shieldUntil) {
        const dmg = produced * eventMult() * BOSS_PASSIVE;
        if (dmg >= 1 && !document.hidden) {
          const h = scenePoint($("bossBody"), 0.3);
          sceneNum(`−${fmtRate(dmg)}`, h.x + 26, h.y, "small");
        }
        damageBoss(dmg);
      }
    }

    if (state.eventId) {
      state.eventSeconds--;
      if (state.eventSeconds <= 0) endEvent();
    } else if (!boss.active && --state.nextEventIn <= 0) {   // во время проверки события ждут
      triggerEvent();
    }

    if (state.shiftSeconds >= SHIFT_LEN) endShift();
    if (state.playSeconds % 15 === 0) save(false);
    checkAchievements();
    $("clock").textContent = new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
    requestRender();
  }

  let lastWall = Date.now();
  let acc = 0;
  let introActive = false;
  function loop() {
    if (introActive) { lastWall = Date.now(); acc = 0; return; }
    const wall = Date.now();
    acc += clamp(wall - lastWall, 0, 24 * 3600 * 1000);
    lastWall = wall;
    if (acc > 15000) {               // вкладка спала: начисляем пропущенное без событий
      const gap = Math.floor(acc / 1000) - 1;
      catchUp(gap);
      acc -= gap * 1000;
    }
    while (acc >= 1000) { step(); acc -= 1000; }

    const now = performance.now();
    bossTick(now);
    const bubble = $("bossBubble");
    if (!bubble.hidden && now >= boss.bubbleUntil) bubble.hidden = true;
    if (boss.active || boss.exiting || now < boss.cooldownUntil + 300) renderBoss();

    if (rush.visible) {
      const left = (rush.endsAt - now) / RUSH_LIFETIME;
      $("rushBar").style.width = `${clamp(left * 100, 0, 100)}%`;
      if (left <= 0) hideRush(now);
    } else if (now >= rush.nextAt && !document.hidden && !boss.active && !boss.exiting) {
      showRush(now);
    }
    if (D.auto > 0 && !autoPaused() && now >= nextAutoBoxAt) {
      spawnBox(randomBoxType());
      nextAutoBoxAt = now + clamp(2600 / Math.sqrt(D.auto), 380, 2600) * rand(0.7, 1.3);
    }
    if (combo > 0 && now - lastClickAt >= COMBO_WINDOW) { combo = 0; renderCombo(); }
    else if (combo >= 3) renderCombo();
  }

  /* ======================================================================
   * Navigation highlight
   * ==================================================================== */
  const navLinks = [...document.querySelectorAll(".nav-item")];
  let navLockUntil = 0;
  function setActiveNav(hash) { navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === hash)); }
  function updateNavFromScroll() {
    if (Date.now() < navLockUntil) return;
    const line = window.innerHeight * 0.35;
    let current = "#overview", best = -Infinity;
    navLinks.forEach(a => {
      const el = document.querySelector(a.getAttribute("href"));
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      if (top <= line && top > best + 1) { best = top; current = a.getAttribute("href"); }
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = "#performance";
    setActiveNav(current);
  }
  navLinks.forEach(a => a.addEventListener("click", () => { setActiveNav(a.getAttribute("href")); navLockUntil = Date.now() + 900; }));
  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; updateNavFromScroll(); });
  }, { passive: true });


  /* ======================================================================
   * Wiring
   * ==================================================================== */
  document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); });
  if (window.I18N) {
    window.I18N.applyDom();
    window.I18N.onChange(() => {
      applyDataLang();
      buildUpgrades();
      buildAchievements();
      portraitKey = null; readyKey = null;
      $("parcelName").textContent = currentParcel.name;
      $("parcelInfo").textContent = currentParcel.info;
      renderSceneInfo();
      render();
      toast(t("toast_lang"));
      if (modal.open && $("modalEyebrow").textContent === (window.I18N.lang === "pl" ? "НАСТРОЙКИ" : "USTAWIENIA")) { modal.close(); setTimeout(openSettings, 120); }
    });
  }

  $("workBtn").addEventListener("click", scan);
  $("bossBtn").addEventListener("click", () => boss.active ? attackBoss() : startBoss());
  $("bossReady").addEventListener("click", startBoss);
  $("bossBody").addEventListener("click", attackBoss);
  $("repairBtn").addEventListener("click", repair);
  $("rushParcel").addEventListener("click", catchRush);
  $("saveBtn").addEventListener("click", () => save(true));
  $("settingsBtn").addEventListener("click", openSettings);
  $("resetBtn").addEventListener("click", confirmReset);
  $("soundBtn").addEventListener("click", () => {
    state.sound = !state.sound;
    if (state.sound) { if (window.DPDAudio) window.DPDAudio.unlock(); audio(); sfx("buy"); }
    else if (window.DPDAudio) window.DPDAudio.stop();
    toast(t(state.sound ? "toast_sound_on" : "toast_sound_off"));
    requestRender();
    save(false);
  });
  document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
    state.buyMode = b.dataset.buy;
    requestRender();
  }));

  document.addEventListener("keydown", e => {
    if (introActive || e.repeat || modal.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName || "").toLowerCase();
    if (["input", "textarea", "select", "button", "a"].includes(tag)) return;
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      const btn = $("workBtn");
      btn.classList.add("pressed");
      setTimeout(() => btn.classList.remove("pressed"), 90);
      scan();
    }
  });

  document.addEventListener("visibilitychange", () => { if (document.hidden) save(false); });
  // После клика мышью/пальцем снимаем фокус с кнопки, чтобы Пробел не нажимал её повторно
  // (иначе после покупки Пробел покупал бы улучшение вместо сканирования).
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button");
    if (b && e.detail > 0 && !modal.contains(b)) b.blur();
  });
  window.addEventListener("pagehide", () => save(false));
  window.addEventListener("beforeunload", () => save(false));

  /* ======================================================================
   * Boot
   * ==================================================================== */
  load();
  recompute();
  const offline = applyOffline();
  buildUpgrades();
  buildAchievements();
  checkAchievements(true);
  chooseParcel();
  initCages();
  initCrew();
  syncScene(false);
  setBeltPaused(autoPaused());
  scheduleRush(performance.now() - 20000);
  log(t("log_boot", { n: pad(state.shiftsDone + 1) }));
  $("clock").textContent = new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  render();
  updateNavFromScroll();
  setInterval(loop, 250);

  if (window.DPDAudio) window.DPDAudio.wanted = () => introActive || state.sound;
  function runIntro() {
    if (introActive) return;
    if (!window.DPDIntro) { state.introDone = true; save(false); return; }
    introActive = true;
    cancelFight();
    window.DPDIntro.play({
      name: state.playerName,
      addressee: state.playerName,
      sound: state.introDone ? state.sound : true,
      shiftNo: state.shiftsDone + 1
    }).then(({ name, sound }) => {
      const first = !state.introDone;
      state.playerName = name;
      state.introDone = true;
      state.sound = sound;
      introActive = false;
      lastWall = Date.now();
      scheduleRush(performance.now());
      if (first) log(t("log_new_worker", { n: name }), "DONE");
      toast(t("toast_welcome", { n: name }));
      save(false);
      requestRender();
    });
  }

  if (!state.introDone) runIntro();
  else if (offline) {
    log(t("log_offline", { m: money(offline.produced) }), "DONE");
    openModal({
      icon: "clock", eyebrow: t("off_eyebrow"), title: t("off_title"),
      html: `<p>${t("off_text", { d: fmtDuration(offline.away), cap: offline.away > OFFLINE_CAP ? t("off_cap") : "" })}</p>
        <div class="report">
          <div><small>${t("lbl_parcels")}</small><b>${fmt(offline.produced)}</b></div>
          <div class="accent"><small>${t("lbl_earned")}</small><b>+${money(offline.produced)}</b></div>
        </div>`,
      actions: [{ label: t("btn_collect"), primary: true }]
    });
  }
  save(false);
})();
