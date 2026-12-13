/* DPD Warehouse Tycoon — game logic (build 1.10.0)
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
  const BUILD = "1.39.4";         // должен совпадать с version.json — по нему открытая старая вкладка понимает, что вышло обновление
  const CODE_PREFIX = "DPDWT2:";
  const SHIFT_LEN = 480;          // игровых минут в смене; 1 реальная секунда = 1 игровая минута
  const SHIFT_START = 0;          // смена начинается в 00:00 и идёт до 08:00
  const BREAK_AT = 240, BREAK_LEN = 30;   // перерыв 04:00–04:30 (игровые минуты от начала смены)
  const TUT_FULL = 3;                     // сколько шагов обучения (после 3-й смены открыто всё)
  const PAY = 0.5;                        // 1.29: доход в 2 раза меньше (посылок столько же, денег за них — половина)
  const DEV_HOST = location.protocol === "file:" || /^(127\.0\.0\.1|localhost)$/.test(location.hostname);   // тестовые крючки — только на своём компьютере
  const RESTED_MULT = 1.15;               // досидели перерыв — бригада быстрее до конца смены
  const COURIER_AT = 330;                 // 05:30 — к воротам подъезжают курьеры
  const COURIERS = 12, COURIER_GAP = 7;   // 12 машин за смену, новая примерно каждые 7 минут
  const SHIFT_BONUS = 0.10;       // премия в конце смены — 10% от заработанного за смену
  const OFFLINE_CAP = 3600;       // пока тебя нет, засчитывается максимум 1 час...
  const OFFLINE_RATE = 0.05;      // ...и бригада без начальника работает на 5% обычной скорости
  const AFK_AFTER = 300;          // 5 минут без единого действия — ты «АФК», линия тоже на 5%
  const BOSS_TIME = 30;           // секунд на проверку начальника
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
    cage: '<rect x="4" y="3" width="16" height="16" rx="1"/><path d="M4 8.3h16M4 13.6h16M9.3 3v16M14.7 3v16"/><circle cx="7" cy="21" r="1"/><circle cx="17" cy="21" r="1"/>',
    pallet: '<path d="M3 17h18M3 20h18M5 17v3M12 17v3M19 17v3"/><rect x="5" y="9" width="6" height="8"/><rect x="13" y="11" width="6" height="6"/><rect x="8" y="3" width="6" height="6"/>'
  };
  const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;


  /* ======================================================================
   * Scene art (flat SVG, no gradients or gloss)
   * ==================================================================== */
  // Работники склада в профиль (лицом вправо; влево — зеркально через CSS), с тонким контуром.
  // Без касок: обычные причёски, у половины наушники; разная одежда, жилетки не у всех.
  const INK = "#1b1c1a";
  // Люди в «детальном» стиле: реальные пропорции, тонкая обводка, перчатки, рабочие ботинки, карманы, наколенники,
  // светоотражающие полосы. Рисуем в координатах 60×120; viewBox шире, чтобы на складе фигура заняла прежнее место (40×72).
  const tint = (hex, k) => {
    const n = parseInt(String(hex).slice(1), 16);
    if (!Number.isFinite(n)) return hex;
    const f = c => Math.max(0, Math.min(255, Math.round(c * (1 + k))));
    return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, "0")).join("");
  };
  const W_VB = "-3.33 0 66.67 120";
  const W_INK = "#1d1a18", W_BOOT = "#24211f", W_SOLE = "#4a4440", W_GLOVE = "#3b3f43", W_REFL = "#dfe3e1", W_REFL_E = "#9aa1a3";
  const HAIR = {
    short: c => `<path d="M22.6 12.4q-.8-8.4 7.4-10q7-1.2 10.4 3.6q-3.2-.6-5.6.8q-1.4 2.2-1 5l-1.8-.4q-1.4-2.6-3.6-1.4q-1 1.6-.6 4.6l-2.4.6q-2.4-.6-2.8-2.8z" fill="${c}"/>
      <path d="M26 5.5q3-2 7-1.6M24.4 8.4q2.6-2.4 6-2.6" stroke="${tint(c, 0.45)}" stroke-width=".5" fill="none"/>`,
    buzz: c => `<path d="M22.8 12.2q-.4-8.6 7.6-9.6q6.6-.8 9.6 3.8q-3.6-.8-6.6.2q-1.4 1.6-1.4 4.2l-1.4-.2q-1.6-1.8-3.4-.8q-.8 1.4-.6 3.6l-2.4.4q-1.2-.6-1.4-1.6z" fill="${c}"/>
      <path d="M25 6.4h.01M27.6 4.8h.01M30.4 4h.01M33.4 4.2h.01M28.6 7.4h.01M25.6 9.6h.01" stroke="${tint(c, 0.55)}" stroke-width=".8" stroke-linecap="round" fill="none"/>`,
    beanie: c => `<path d="M22.2 11.6q-.6-9.4 9.2-9.8q9.2.2 9.6 8.6l-.1 1.6q-9.4-1.6-18.7-.4z" fill="${c}"/>
      <path d="M21.8 11.8q9.6-1.6 19.4-.2l-.2 3.2q-9.6-1.4-19.2 0z" fill="${tint(c, -0.25)}"/>
      <path d="M25 4.6v6.6M28.6 3v8M32.2 2.4v8.6M35.8 3v8.2M39 4.8v6.4" stroke="${tint(c, 0.35)}" stroke-width=".45" fill="none"/>`,
    curly: c => `<path d="M22.2 13q-2.4-2-.4-4.4q-.4-3 2.6-3.6q1-3 4.4-2.4q2.4-2.4 5.6-.8q3.6-.6 4.8 2.4q2.6 1 1.8 3.8q-3-1.2-5.2 0q-1.6-1.4-3.4-.4q-1.2 1.8-.8 4.4l-1.8-.4q-1.6-2.2-3.4-1q-.8 1.6-.4 3.6l-2.6.6q-1.6-.6-1.2-1.8z" fill="${c}"/>
      <path d="M25.4 6.2q1.4-.8 2.6.2M30.8 3.4q1.6-.4 2.4.8M35.6 4.4q1.4.2 1.8 1.4" stroke="${tint(c, 0.45)}" stroke-width=".5" fill="none"/>`,
    long: c => `<path d="M22.6 12.4q-.8-8.4 7.4-10q7-1.2 10.4 3.6q-3.6-.8-6.4.6q-2 2.4-1.6 5.6l-2-.4q-1.6-2.2-3.4-1.2q-1 1.4-.8 3.8l-2 .6q-1.4-1.2-1.6-2.6z" fill="${c}"/>`,
    bun: c => `<circle cx="23.4" cy="5" r="3.6" fill="${c}"/><path d="M22.6 12.4q-.8-8.4 7.4-10q7-1.2 10.4 3.6q-3.2-.6-5.6.8q-1.4 2.2-1 5l-1.8-.4q-1.4-2.6-3.6-1.4q-1 1.6-.6 4.6l-2.4.6q-2.4-.6-2.8-2.8z" fill="${c}"/>`,
    // прямые волосы до шеи, ровная чёлка до бровей, ухо закрыто
    neck: c => `<path d="M21.6 21.8q-1.8-9.4.4-14.2q2.8-5.8 9.8-6q7.8.2 10.2 6.6q.4 1.6-.2 3.2q-.8-1-1.6-1.2q-3.2-1.4-6.8-.8q-2.6.6-3.4 2.4q-.8 2.8.6 6.4q.8 3.2-1.4 4.8l-2.8.6q-2.4-.2-3.6-1.4z" fill="${c}"/>
      <path d="M33.6 6l-.4 3.6M36.6 6.2l-.2 3.4M39.4 7l-.1 2.6M26.4 9.6q-1 5.4.4 10.8" stroke="${tint(c, 0.4)}" stroke-width=".45" fill="none"/>`,
    // прямые волосы средней длины, пробор сбоку, до мочки уха
    mid: c => `<path d="M22 20.2q-1.8-8.6.6-13.4q2.8-5 9.6-5.2q7.6.2 9.8 6q-2.6-1.4-5.4-1.2q-3.2.4-4.8 2.4q-1.6 2.2-1.2 5.4q.6 3.2-.4 6l-2.6.6q-2.8-.2-5.6-.6z" fill="${c}"/>
      <path d="M27 4.4q4-1.2 8.4.6M25 7q3.6-2 8-1.4M24.6 11q-.6 3.6.4 6.6" stroke="${tint(c, 0.35)}" stroke-width=".45" fill="none"/>`,
    hood: c => `<path d="M21.4 27.6q-3.4-8.4-1.2-16q2.6-9.2 11.8-9.8q8.4 0 10.6 6.8q-4.6-2.6-9.6-1.2q-3.6 1.6-4 7.6l.6 13.2z" fill="${tint(c, 0.15)}"/>
      <path d="M33 7.4q-3.6 1.6-4 7.6l.6 13" stroke="${tint(c, -0.3)}" stroke-width=".8" fill="none"/>`
  };
  const HAIR_BACK = {
    long: c => `<path d="M23 9.4q-3.6 7.4-1.8 18l4.6 1.4q-.4-8.6 1.6-14z" fill="${c}"/>`,
    neck: c => `<path d="M22.8 9q-3.2 7.4-1.4 14.6l5.6.8q-.6-7.6 1-13.2z" fill="${c}"/>`,
    mid: c => `<path d="M22.8 9.6q-2.8 6.4-1.2 12.4l4.6.4q-.6-6.8.8-11.6z" fill="${c}"/>`
  };
  // Телосложение (1.34): build — "thin" худой, "stocky" плотный (раньше broad), "heavy" полный, с животом;
  // h — рост (0.9 — невысокий, 1.1 — высокий): фигура масштабируется от ступней.
  const BUILD_X = { thin: 0.88, stocky: 1.12, heavy: 1.2 };
  const LIMB_X = { thin: 0.88, stocky: 1.06, heavy: 1.16 };
  function bellySVG(vest, top, lower, lo2) {
    const x = y => { const t = (y - 36) / 27; return 39 + 22 * t * (1 - t); };
    const seg = (y1, y2, fill) => {
      const pts = [`38 ${y1}`];
      for (let y = y1; y < y2; y += 1.5) pts.push(`${x(y).toFixed(2)} ${y}`);
      pts.push(`${x(y2).toFixed(2)} ${y2}`, `38 ${y2}`);
      return `<path d="M${pts.join("L")}z" fill="${fill}" stroke="none"/>`;
    };
    let out = "";
    if (vest) {
      out += seg(36, 60.2, vest) + seg(60.2, 63, lo2);
      out += seg(46.6, 50, W_REFL) + seg(53.2, 56.6, W_REFL);
    } else if (lower) out += seg(36, 46.4, top) + seg(46.4, 60.6, lower) + seg(60.6, 63, lo2);
    else out += seg(36, 60.6, top) + seg(60.6, 63, lo2);
    return out + '<path d="M38.8 36Q50 49.5 38.8 63" fill="none"/>';
  }
  function workerSVG({ hair = "#3a2a20", style = "short", phones = "", top = "#3a414a", pants = "#262a2f", vest = "#e9c548", broad = false, skin = "#d6a37c", tool = "", lower = "", stripe = false, beard = false, glove = W_GLOVE, pose = "", eye = "", nose = "", freckles = false, coat = "", build = "", h = 1 } = {}) {
    if (!build && broad) build = "stocky";
    const O = W_INK, sk2 = tint(skin, -0.16), t2 = tint(top, -0.28), p2 = tint(pants, -0.3), lo = lower || top, lo2 = tint(lo, -0.28);
    const bx = BUILD_X[build] || 1, lx = LIMB_X[build] || 1;
    const sx = (k, c) => k === 1 ? "" : ` transform="matrix(${k} 0 0 1 ${(c * (1 - k)).toFixed(2)} 0)"`;   // растянуть по ширине вокруг x = c
    const v2 = vest ? tint(vest, -0.16) : "";
    // плечи и бёдра — точки, вокруг которых двигаются руки и ноги (см. styles.css)
    const sleeve = (fill, cuff) => `<g${sx(lx, 0)}><path d="M-2.8-1.4q2.8-1.8 5.6 0l-.4 13.6l-.6 11.8h-4.4l-.4-11.8z" fill="${fill}"/><path d="M-2.4 23.2h4.8l-.1 1.8h-4.6z" fill="${cuff}"/></g>`;
    const hand = fill => `<path d="M-2.6 24.8q2.6-1.2 5.2 0l.4 4q-.2 2.6-2.9 2.6q-2.8 0-3.1-2.6z" fill="${fill}"/><path d="M2.2 26q1.6.4 1.4 2.4l-.6 1q-1-.2-1.2-1.4z" fill="${fill}"/>`;
    const scanner = tool === "scanner" ? `<g class="w-tool"><path d="M-1.4 25.6h3.4v9.6q0 1.2-1.2 1.2h-1q-1.2 0-1.2-1.2z" fill="#22272b"/><path d="M1.6 27.4h2.4v3.4h-2.4z" fill="#22272b"/><rect class="w-led" x="-.8" y="33.4" width="2.2" height="1.6" fill="#e52b3c" stroke="none"/></g>` : "";
    const board = tool === "clipboard" ? `<g class="w-tool"><rect x="-2" y="25" width="11" height="14" rx="1" fill="#b68a52"/><rect x="-.6" y="27.4" width="8.2" height="10.4" fill="#f2f2ee" stroke-width=".4"/><path d="M.6 30h5.6M.6 32.4h5.6M.6 34.8h3.6" stroke="#9aa2a4" stroke-width=".6"/><rect x="1.6" y="24" width="3.8" height="2" rx=".6" fill="#8d9497"/></g>` : "";
    const can = `<g class="w-can"><rect x="-2" y="20.8" width="4.6" height="8.4" rx="1" fill="#3a7bd5"/><path d="M-2 22.6h4.6" stroke="#cfe0f7" stroke-width=".6"/></g>`;
    const vestSvg = vest ? `
      <path d="M20.2 30.4q4-3.4 9-3.4q6.2 0 9 3.4l1 18.2l-.4 11.6h-19.2l-.4-11.6z" fill="${vest}"/>
      <path d="M20.2 30.4q2.2-1.8 4.6-2.6l-.6 32.4h-4.4l-.4-11.6z" fill="${v2}" stroke="none"/>
      <path d="M20.3 46.6h19.2l.1 3.4h-19.4zM20.2 53.2h19.4l-.1 3.4h-19.3z" fill="${W_REFL}" stroke="${W_REFL_E}" stroke-width=".4"/>
      <rect x="31.4" y="28.8" width="3" height="17.6" fill="${W_REFL}" stroke="${W_REFL_E}" stroke-width=".4"/>
      <path d="M29.2 27.2v33" stroke-width=".45" stroke="${v2}"/>` : `
      ${coat === "puffer" ? `<path d="M19.2 36.6h21M19 43.4h21.6M19.2 50.2h21.2M19.4 57h21" stroke="${tint(top, -0.32)}" stroke-width=".6" fill="none"/><path d="M29.6 27.4v33" stroke="${tint(top, 0.45)}" stroke-width=".6"/><path d="M24.6 26.4q4.8 2.4 9.8-.2l.6 2.8q-5.4 2.2-10.8 0z" fill="${tint(top, -0.12)}"/>`
        : coat === "zip" ? `<path d="M29.4 27.2v33" stroke="#cfd3d5" stroke-width=".55"/><path d="M24.6 26.6q4.6 2.2 9.6-.2l.4 2.4q-5.2 2-10.4 0z" fill="${tint(top, -0.15)}"/><path d="M21.6 46h5.6M32.4 46h5.6" stroke="${tint(top, -0.35)}" stroke-width=".6"/>`
        : `<path d="M23.6 49.4h12.2l.8 8h-13.8z" fill="${tint(lo, -0.12)}"/><path d="M23.6 49.4q6-1.4 12.2 0" stroke-width=".5" fill="none"/>
      <path d="M30.6 27.4l-.6 7.4M32.6 27.6l.4 6.8" stroke="${tint(top, 0.5)}" stroke-width=".6" fill="none"/>`}`;
    const torsoW = sx(bx, 29.5);
    const beardSvg = beard
      ? `<path d="M30.6 17.4q1.4 5.4 6.4 6q4 .2 5.4-2.8q-1.6.8-3.6.4q-2.6-.6-3.4-2.6z" fill="${hair}" opacity=".9"/>`
      : `<path d="M31 18.4q2 4.4 6.6 4.8q2.8 0 4.2-1.6q-4.8.6-10.8-3.2z" fill="${sk2}" opacity=".55" stroke="none"/>`;
    const cans = phones ? `<path d="M27.6 4.4q6.4-4.4 12.6 1.4" stroke="${O}" stroke-width="1.6" fill="none"/><ellipse cx="29.2" cy="13.4" rx="2.8" ry="3.6" fill="${phones}"/>` : "";
    const laser = tool === "scanner" ? `<g stroke="none"><path class="w-laser" d="M62 50L106 79L97 90z" fill="#ff3b4d"/><path class="w-laser w-laser-core" d="M62 50L102 84" stroke="#ffe3e6" stroke-width="1.4"/></g>` : "";
    const hs = h && Math.abs(h - 1) > 0.005 ? ` style="scale:${(+h).toFixed(3)};transform-origin:50% 100%"` : "";
    return `<svg viewBox="${W_VB}" aria-hidden="true"${hs}><g stroke="${O}" stroke-width=".7" stroke-linejoin="round">
      <g class="w-arm w-arm-l"${pose === "drive" ? ' style="transform: rotate(-30deg)"' : ""}><g transform="translate(22.6 30.8)">${sleeve(t2, tint(top, -0.4))}${hand(tint(glove, -0.2))}</g></g>
      <g class="w-leg w-leg-l"><g${sx(lx, 24)}>
        <path d="M20 63h9l-.8 24.4l-.6 22.8h-8.2l-.2-22.8z" fill="${p2}"/>
        <path d="M17.4 109.4h10.6q3.2 0 4.2 3.2l.8 4.4h-15.8z" fill="${tint(W_BOOT, -0.2)}"/><rect x="17.2" y="116.2" width="16.2" height="2" fill="${W_SOLE}"/>
      </g></g>
      <g class="w-leg w-leg-r"><g${sx(lx, 31)}>
        <path d="M25.8 63h10l-.4 24l-.6 22.6h-8.4l-.4-22.6z" fill="${pants}"/>
        <path d="M27 69.6h6.6l-.2 9h-6.2z" fill="${tint(pants, -0.12)}"/><path d="M27 72h6.6" stroke-width=".45"/>
        <rect x="26" y="83.6" width="9.6" height="7.2" rx="2" fill="${tint(pants, -0.42)}"/>
        ${stripe ? `<path d="M35.2 64.4l-.5 44" stroke="#e8ebe8" stroke-width="1.1" fill="none"/>` : ""}
        <path d="M24.8 109.2h11.2q4.4 0 5.8 3.6l.6 4.2h-17.6z" fill="${W_BOOT}"/><path d="M36.2 109.4q4 .4 5.2 3.4" stroke="${W_SOLE}" stroke-width="1.1" fill="none"/>
        <rect x="24.6" y="116.2" width="18.2" height="2.2" fill="${W_SOLE}"/>
      </g></g>
      <g${torsoW}>
        <path d="M18.6 31q1.8-6 9.6-6.6q8.4.4 10.4 6.6l1.4 18l-.6 15.4h-21.4l-.6-15.4z" fill="${top}"/>
        ${lower ? `<path d="M19.2 46.4h20.6l.4 3.4l-.6 14.6h-21.4l-.6-14.6z" fill="${lo}"/>` : ""}
        ${style === "hood" ? "" : `<path d="M19.4 27.4q-3.4-.4-3 4.6q1 3.4 4.4 2.6z" fill="${t2}"/>`}
        <path d="M18.8 60.6h21.2l-.2 4.4h-20.8z" fill="${lo2}"/>
        ${vestSvg}
        ${build === "heavy" ? bellySVG(vest, top, lower, lo2) : ""}
      </g>
      ${(HAIR_BACK[style] || (() => ""))(hair)}
      <path d="M26.4 19.6h6.4l.4 8h-6.8z" fill="${sk2}"/>
      <path d="M23 12.6q0-9.6 9-10q8.4 0 9.8 7.6l1.8 4.2q.4 1.2-.8 1.4l-1.2.2l.4 3q0 2.8-2.6 3.2l-2.8.3q-1.2 2.6-4.8 2.6q-5.4-.2-7.6-4.8q-1.6-3.4-1.4-7.7z" fill="${skin}"/>
      ${beardSvg}
      ${build === "heavy" ? `<path d="M30.4 25.6q3.4 3 7.6 1.2q1.4-.8 1.6-2.4q-2 1.6-4.6 1.6q-2.6 0-4.6-.4z" fill="${skin}"/><path d="M31.4 26.6q3 1.6 6 .4" fill="none" stroke-width=".45"/>` : ""}
      <ellipse cx="29" cy="13.6" rx="1.8" ry="2.6" fill="${sk2}"/><path d="M28.4 12.4q1.2.8.6 2.6" fill="none" stroke-width=".5"/>
      ${nose === "big" ? `<path d="M41.2 9.4q3.6 2.6 4.8 5.8q.2 1.4-1.4 1.6l-3.2.2" fill="${skin}"/><path d="M42.8 15.4q.9.4 1.6.1" stroke-width=".45" fill="none"/>` : ""}
      ${eye ? `<path d="M36.3 11q1.6-1.4 3.2 0q-1.6 1.1-3.2 0z" fill="#f6f4ee" stroke-width=".35"/><circle cx="38.1" cy="11" r=".85" fill="${eye}" stroke="none"/><circle cx="38.3" cy="11" r=".38" fill="#1a1412" stroke="none"/>`
        : `<path d="M36.6 11q1.4-1 2.6 0q-1.3.8-2.6 0z" fill="#2a201c" stroke-width=".4"/>`}
      ${freckles ? `<g fill="#b96a3e" opacity=".8" stroke="none"><circle cx="35.2" cy="15" r=".38"/><circle cx="36.7" cy="16" r=".32"/><circle cx="38" cy="15.2" r=".36"/><circle cx="34.3" cy="16.4" r=".3"/><circle cx="39.6" cy="14.3" r=".3"/><circle cx="36" cy="14" r=".28"/></g>` : ""}
      <path d="M35.8 8.6q2-1 3.9-.2" stroke="${tint(hair, -0.1)}" stroke-width="1" fill="none" stroke-linecap="round"/>
      <path d="M39.6 18.6q1.2.4 2.2-.2" stroke-width=".6" fill="none" stroke-linecap="round"/>
      ${(HAIR[style] || HAIR.short)(hair)}${cans}
      <g class="w-box"><rect x="34" y="31" width="22" height="19" rx="1" fill="#b5793f"/><path d="M45 31v19" stroke="#d6a467" stroke-width="3.6"/><path d="M34 31h22" stroke="#8d5a2b" stroke-width=".5"/>
        <rect x="35.6" y="33" width="7.6" height="5" fill="var(--tag, #eef0ea)" stroke="none" style="fill: var(--tag, #eef0ea)"/>
        <rect x="35.6" y="40.6" width="7" height="5.4" fill="#f2f2ee" stroke-width=".4"/><path d="M36.6 42.2h5M36.6 44.2h3.4" stroke="#7d8285" stroke-width=".5"/>
        <rect x="48.6" y="42" width="5.4" height="5.4" rx="1" fill="#d8293a" stroke="none"/></g>
      <g class="w-arm w-arm-r"${pose === "drive" ? ' style="transform: rotate(-58deg)"' : ""}><g transform="translate(31.4 30.6)">${sleeve(top, tint(top, -0.3))}${hand(glove)}${scanner}${board}${can}</g></g>
      ${laser}
    </g></svg>`;
  }

  // Внешность начальства. id остаются прежними (совместимость), меняются только вид и имена.
  const BOSS_LOOKS = {
    norbid: { skin: "#f2d3bb", hair: "#7d5f3e", brow: "#3b2a1e", top: "#2f3a40", slim: true, head: "norwid", legs: 32 },
    kacper: { skin: "#ecc3a2", hair: "#c9a14e", brow: "#7d5f28", top: "#4d5d6b", head: "kacper", mouth: "braces", hold: "clipboard", legs: 42 },   // 1.34: волосы темнее, лицо прорисовано
    marcin: { skin: "#d9a47e", hair: "#4a3426", brow: "#2a201b", top: "#3a4248", head: "bald", face: "mustache", hold: "mug", legs: 32 }        // 1.34: лысый
  };
  const MOUTHS = {
    basic: `<g fill="none" stroke="#3a2420" stroke-width="1.3" stroke-linecap="round">
        <path class="m m-angry" d="M21 24q3-2 6 0"/><path class="m m-worried" d="M20.8 23.6q1.6-1.2 3.2 0t3.2 0"/>
        <path class="m m-smug" d="M21 23q3 2.2 6 0"/></g>
      <ellipse class="m m-beaten" cx="24" cy="23.8" rx="1.5" ry="1.2" fill="#3a2420"/>`,
    // сжатые зубы с брекетами: зубы, проволока и маленькие замочки
    braces: `<g class="m m-angry"><path d="M20.6 22.5q3.4-1.1 6.8 0v2q-3.4 1.2-6.8 0z" fill="#fbfaf6" stroke="#3a2420" stroke-width=".65"/>
        <path d="M22.3 22.2v2.6M24 22.1v2.9M25.7 22.2v2.6" stroke="#c9c6bd" stroke-width=".35"/><path d="M20.9 23.55q3.1.45 6.2 0" fill="none" stroke="#8d9aa0" stroke-width=".5"/>
        <g fill="#7d8a90" stroke="none"><rect x="21.2" y="23.2" width=".7" height=".7"/><rect x="22.85" y="23.35" width=".7" height=".7"/><rect x="24.45" y="23.35" width=".7" height=".7"/><rect x="26.1" y="23.2" width=".7" height=".7"/></g></g>
      <g class="m m-smug"><path d="M20.3 22.1h7.4q-.4 3.9-3.7 3.9t-3.7-3.9z" fill="#5b2a26" stroke="#3a2420" stroke-width=".65"/><path d="M20.6 22.3h6.8l-.3 1.6q-3.1.7-6.2 0z" fill="#fbfaf6" stroke="none"/>
        <path d="M20.9 23.1q3.1.4 6.2 0" fill="none" stroke="#8d9aa0" stroke-width=".5"/><g fill="#7d8a90" stroke="none"><rect x="21.6" y="22.75" width=".65" height=".65"/><rect x="23.65" y="22.85" width=".65" height=".65"/><rect x="25.7" y="22.75" width=".65" height=".65"/></g></g>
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
      <path d="M18.4 22.6q1 4.2 3.6 5.2l2 .5 2-.5q2.6-1 3.6-5.2q-2.4 3-5.6 3.1q-3.2-.1-5.6-3.1z" fill="${L.hair}" opacity=".28" stroke="none"/>
      <path d="M24 7q-3.6.3-5.8 3.4q-.9 1.9-.5 4.2q1.4-3 3.4-4q-.6 2 .3 3.3q.8-3.5 2.6-5.6zM24 7q3.6.3 5.8 3.4q.9 1.9.5 4.2q-1.4-3-3.4-4q.6 2-.3 3.3q-.8-3.5-2.6-5.6z" fill="${L.hair}"/>
      <g class="b-eyes" stroke="none"><circle cx="21" cy="17.8" r="1.25" fill="#8fb7d6"/><circle cx="27" cy="17.8" r="1.25" fill="#8fb7d6"/><circle cx="21" cy="17.8" r=".55" fill="#1c1f20"/><circle cx="27" cy="17.8" r=".55" fill="#1c1f20"/></g>
      <path class="m m-angry m-smug" d="M18.9 15.4 22.6 15.9M29.1 15.4 25.4 15.9" stroke="${L.brow}" stroke-width="1.25" stroke-linecap="round"/>
      <path class="m m-worried m-beaten" d="M19 16 22.6 15M29 16 25.4 15" stroke="${L.brow}" stroke-width="1.25" stroke-linecap="round"/>
      <path d="M24.1 17.6l-.4 3.5h1" fill="none" stroke="#c99a80" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M21.7 22.7q2.3-.8 4.6 0" fill="none" stroke="${L.hair}" stroke-width=".85" stroke-linecap="round"/>
      ${MOUTHS.calm}${sweat}`;
    }
    if (L.head === "kacper") {
      // Высокий молодой менеджер: овальное лицо, светлые глаза, торчащие пряди тёмного блонда, брекеты.
      const h1 = tint(L.hair, -0.2), h2 = tint(L.hair, 0.2), sk2 = tint(L.skin, -0.12);
      return `
      <circle cx="16.2" cy="18.6" r="1.9" fill="${L.skin}"/><circle cx="31.8" cy="18.6" r="1.9" fill="${L.skin}"/>
      <path d="M16 18.4q.2.9.9 1.3M32 18.4q-.2.9-.9 1.3" fill="none" stroke="${sk2}" stroke-width=".6"/>
      <path d="M16.6 14.6q-.2-7.8 7.4-8q7.6.2 7.4 8l-.3 5.8q-.7 5.4-4.6 7.4l-2.5.7-2.5-.7q-3.9-2-4.6-7.4z" fill="${L.skin}"/>
      <path d="M17.2 20.6q.6 4.6 4 6.8l2.8.8q-3.6-1.6-4.8-4.6q-.8-1.8-.6-3.6z" fill="${sk2}" opacity=".5" stroke="none"/>
      <path d="M15.8 15.8q-.8-6.4 2.6-9.2l-.4-3.2 2.4 1.8.8-3.4 2.4 2.4 1.6-3.2 1.6 3.2 2.6-2.4.4 3.4 2.6-1.4-.6 3.2q3.2 3 2.6 8.8q-1.6-3.4-3.8-4.6q-1-.2-1.4.8q-1.2-1.8-3.2-1.6q-2.6.2-3.6 2q-1-1-2.4-.4q-2.2 1.2-3.2 3.8z" fill="${L.hair}"/>
      <path d="M18.4 6.6q1.6.4 2.2 2.6M22.8 4.6q1 1.6.8 3.8M26.4 4.6q.4 2 0 3.6M29.4 5.6q-.2 1.8-1 3.2M20 9.4q1.8-1.4 3.6-1.2" fill="none" stroke="${h2}" stroke-width=".55" stroke-linecap="round"/>
      <path d="M16.8 13.4q1.4-3 3.4-3.6M31.4 13q-1-2.6-3.2-3.4" fill="none" stroke="${h1}" stroke-width=".55" stroke-linecap="round"/>
      <path d="M16.4 16.6q.4-1.8 1-2.6v3.6zM31.6 16.6q-.4-1.8-1-2.6v3.6z" fill="${L.hair}"/>
      <g class="b-eyes" stroke="none"><path d="M19.2 18.1q1.6-1.3 3.2 0q-1.6 1.1-3.2 0zM25.6 18.1q1.6-1.3 3.2 0q-1.6 1.1-3.2 0z" fill="#f7f5ef"/>
        <circle cx="20.8" cy="18.1" r=".78" fill="#6f93ad"/><circle cx="27.2" cy="18.1" r=".78" fill="#6f93ad"/><circle cx="20.8" cy="18.1" r=".36" fill="#1c1f20"/><circle cx="27.2" cy="18.1" r=".36" fill="#1c1f20"/>
        <circle cx="21.05" cy="17.85" r=".2" fill="#fff"/><circle cx="27.45" cy="17.85" r=".2" fill="#fff"/></g>
      <path d="M19.1 17.6q1.7-1.2 3.4 0M25.5 17.6q1.7-1.2 3.4 0" fill="none" stroke="#3a2a20" stroke-width=".45"/>
      <path class="m m-angry m-smug" d="M18.6 15.6 22.6 16.3M29.4 15.6 25.4 16.3" stroke="${L.brow}" stroke-width="1.15" stroke-linecap="round"/>
      <path class="m m-worried m-beaten" d="M18.8 16.3 22.6 15.3M29.2 16.3 25.4 15.3" stroke="${L.brow}" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M24.1 18q.1 2 -.6 3.3q.6.5 1.4.1" fill="none" stroke="#c99a80" stroke-width=".65" stroke-linecap="round" stroke-linejoin="round"/>
      ${MOUTHS.braces}${sweat}`;
    }
    const hair = {
      bald: `<path d="M15.4 17.4q-.2-3.2 1.2-5l.9 5.2zM32.6 17.4q.2-3.2-1.2-5l-.9 5.2z" fill="${L.hair}" opacity=".45" stroke="none"/>
        <ellipse cx="20.2" cy="10.8" rx="3.2" ry="1.5" fill="#fff" opacity=".3" stroke="none" transform="rotate(-28 20.2 10.8)"/>
        <path d="M20.4 12.6q3.6-.9 7.2 0M21.2 13.9q2.8-.6 5.6 0" fill="none" stroke="${tint(L.skin, -0.2)}" stroke-width=".45" stroke-linecap="round"/>`,
      helmet: '<path d="M14.6 13.8a9.4 9.4 0 0 1 18.8 0z" fill="#eceff0"/><rect x="13" y="12.6" width="22" height="2.4" rx="1.2" fill="#cfd6d8"/><rect x="23" y="4.6" width="2" height="8" fill="#e52b3c"/>',
      short: `<path d="M15 16q-.5-9.5 9-9.5q9.5 0 9 9q-3-4-10-4q-5 .5-8 4.5z" fill="${L.hair}"/>`,
      spiky: `<path d="M14.8 15.5l1.4-5.5 2.6 3 1.6-5.5 2.6 4 1.6-5.5 2.4 4.5 2-4 1 5 1.6 4.5q-8.8-3.6-17.4-.5z" fill="${L.hair}"/>`
    }[L.head] || "";
    const face = L.face === "mustache" ? `<path d="M19.4 21.4q2.3-1.6 4.6-.4q2.3-1.2 4.6.4q-2.3 1.4-4.6.5q-2.3.9-4.6-.5z" fill="${L.hair}"/>` : "";
    return `
      <circle cx="15.2" cy="18.5" r="2" fill="${L.skin}"/><circle cx="32.8" cy="18.5" r="2" fill="${L.skin}"/>
      <circle cx="24" cy="17" r="9" fill="${L.skin}"/>${hair}
      <g stroke="none"><ellipse cx="20.6" cy="18.6" rx="1.7" ry="1.25" fill="#f4f1ea"/><ellipse cx="27.4" cy="18.6" rx="1.7" ry="1.25" fill="#f4f1ea"/>
        <circle cx="20.8" cy="18.6" r=".95" fill="#3b2418"/><circle cx="27.6" cy="18.6" r=".95" fill="#3b2418"/><circle cx="21.05" cy="18.3" r=".25" fill="#fff"/><circle cx="27.85" cy="18.3" r=".25" fill="#fff"/></g>
      <path class="m m-angry m-smug" d="M17.6 15.2 22 16.7M30.4 15.2 26 16.7" stroke="${L.brow}" stroke-width="1.6" stroke-linecap="round"/>
      <path class="m m-worried m-beaten" d="M18 16.6 22 15.2M30 16.6 26 15.2" stroke="${L.brow}" stroke-width="1.6" stroke-linecap="round"/>
      ${face}${MOUTHS[L.mouth || "basic"]}${sweat}`;
  }
  // cycle: 0 — первая встреча, 1 — «II» (гарнитура), 2+ — «III» и дальше (ещё и красная повязка «контроль»).
  function bossSVG(id, portrait = false, cycle = 0) {
    const L = BOSS_LOOKS[id] || BOSS_LOOKS.norbid;
    const tall = L.legs - 32;                          // Kacper выше остальных
    const tx = L.slim ? 14 : 12, tw = L.slim ? 20 : 24;  // Norbid худощавый
    const al = L.slim ? 8 : 6, ar = L.slim ? 34 : 35, aw = L.slim ? 6 : 7;
    const hl = al + aw / 2, hr = ar + aw / 2;
    const top2 = tint(L.top, -0.24), sk2 = tint(L.skin, -0.14), PANT = "#2b3236", PANT2 = "#20262a";
    // штанины со стрелкой, ботинки с подошвой
    const leg = (x, fill) => `<path d="M${x} 56h8l-.5 ${L.legs - 1}h-7z" fill="${fill}"/><path d="M${x + 4} 58v${L.legs - 5}" stroke="${tint(fill, 0.4)}" stroke-width=".5"/>
      <path d="M${x - 2} ${55 + L.legs}q0-2.6 3.6-2.6h5.2q3.4 0 3.4 2.6v2.6h-12.2z" fill="#151a1c"/><path d="M${x - 2} ${57.4 + L.legs}h12.2" stroke="#4a4440" stroke-width="1"/>`;
    // рукав сужается к запястью, манжета, кисть с большим пальцем
    const arm = (x, cx, fill) => `<path d="M${x} 31q${aw / 2}-2.6 ${aw} 0l-.5 22h-${aw - 1}z" fill="${fill}"/><path d="M${x + .5} 51.4h${aw - 1}l-.1 1.8h-${aw - .8}z" fill="${tint(fill, -0.3)}"/>
      <path d="M${cx - 2.8} 53q2.8-1.2 5.6 0l.4 3.6q-.4 2.6-3.2 2.6t-3.2-2.6z" fill="${L.skin}"/><path d="M${cx + 2.4} 54q1.4.6 1 2.4" fill="none" stroke-width=".5"/>`;
    const torso = `<path d="M${tx} 33q0-6 6-6h${tw - 12}q6 0 6 6l-.6 25h-${tw - 1.2}z" fill="${L.top}"/>
      <path d="M${tx} 33q0-6 6-6h1.6l-1.2 31h-5.8z" fill="${top2}" stroke="none"/>`;
    const torsoExtra = {
      // Norbid: тёмная куртка нараспашку, светлая рубашка, красный шнурок с пропуском
      norbid: `<path d="M19.6 27l4.4 10.4 4.4-10.4z" fill="#e9ecef"/><path d="M19.6 27l3 13.4M28.4 27l-3 13.4" stroke="${tint(L.top, 0.35)}" stroke-width=".7" fill="none"/>
        <path d="M24 37.6v20" stroke="${top2}" stroke-width=".8"/><path d="M15.6 47h5.4M27 47h5.4" stroke="${top2}" stroke-width=".7"/>
        <path d="M20 28l4 7 4-7" fill="none" stroke="#c62535" stroke-width="1.2"/><rect x="21.4" y="35" width="5.2" height="6.4" rx=".8" fill="#eef0ea"/><rect x="22.2" y="36" width="3.6" height="1.4" fill="#c62535"/><path d="M22.2 38.8h3.6M22.2 40h2.4" stroke="#9aa1a3" stroke-width=".4"/>`,
      // Kacper: светоотражающий жилет поверх кофты
      kacper: `<path d="M12.6 31q0-4 4-4.4h4.6v31h-8.2zM35.4 31q0-4-4-4.4h-4.6v31h8.2z" fill="#ee8a2c"/><path d="M12.8 31q0-3.6 3-4.2v31h-3.2z" fill="#c9701f" stroke="none"/>
        <path d="M12.6 44h8.6v2.8h-8.6zM26.8 44h8.6v2.8h-8.6zM12.6 50h8.6v2.8h-8.6zM26.8 50h8.6v2.8h-8.6z" fill="#e8ecea" stroke="#9aa1a3" stroke-width=".4"/>
        <path d="M24 28v29" stroke="${top2}" stroke-width=".7"/>`,
      // Marcin: рабочая рубашка с красным воротником, карман с ручкой, ремень с пряжкой
      marcin: `<path d="M16 28h16l-3 4h-10z" fill="#c62535"/><path d="M24 32v24" stroke="${top2}" stroke-width=".7"/><circle cx="24" cy="38" r=".7" fill="${top2}"/><circle cx="24" cy="44" r=".7" fill="${top2}"/>
        <rect x="27" y="36" width="6" height="5" rx=".8" fill="${tint(L.top, 0.1)}"/><path d="M28.6 33.6v4" stroke="#4f8fd6" stroke-width="1"/>
        <rect x="14.6" y="52" width="18.8" height="3" fill="#1f2326"/><rect x="22" y="51.6" width="4" height="3.8" rx=".6" fill="#b8b9b2"/>`
    }[id] || "";
    const hold = {
      clipboard: '<g class="b-hold"><rect x="34" y="47" width="10" height="13" rx="1" fill="#b68a52"/><rect x="35.5" y="49.5" width="7" height="9" fill="#f2f2ee"/><path d="M36.5 52h5M36.5 54.5h5M36.5 57h3" stroke="#9aa2a4" stroke-width=".8"/><rect x="37" y="46" width="4" height="2.4" rx=".6" fill="#8d9497"/></g>',
      mug: '<g class="b-hold"><rect x="34.5" y="51" width="7.5" height="8.5" rx="1.2" fill="#f1f1ec"/><path d="M42 53.2h1.6a2 2 0 0 1 0 4H42" fill="none" stroke="#f1f1ec" stroke-width="1.3"/><rect x="34.5" y="53.5" width="7.5" height="2" fill="#c62535"/><path d="M36.4 48.4q.8-1.4 0-2.6M39.2 48.4q.8-1.4 0-2.6" stroke="#c9ccc6" stroke-width=".6" fill="none"/></g>'
    }[L.hold] || "";
    const extraMug = L.hold === "mug" ? "" : '<g class="b-mug-extra"><rect x="34.5" y="51" width="7.5" height="8.5" rx="1.2" fill="#f1f1ec"/><path d="M42 53.2h1.6a2 2 0 0 1 0 4H42" fill="none" stroke="#f1f1ec" stroke-width="1.3"/></g>';
    const vb = portrait ? "8 3 32 34" : `0 0 48 ${96 + tall}`;
    return `<svg class="boss-svg" data-mood="angry" viewBox="${vb}" aria-hidden="true"><g class="b-body" stroke="#1d1a18" stroke-width=".6" stroke-linejoin="round">
      <g class="b-leg b-leg-l">${leg(15, PANT2)}</g>
      <g class="b-leg b-leg-r">${leg(25, PANT)}</g>
      <g class="b-arm b-arm-l">${arm(al, hl, top2)}${cycle >= 2 ? `<path d="M${al - .3} 35.6h${aw + .6}l-.2 3.6h-${aw + .2}z" fill="#c62535"/><path d="M${al + .4} 37.4h${aw - .8}" stroke="#f2f2ee" stroke-width=".7"/>` : ""}</g>
      ${torso}${torsoExtra}
      <g class="b-arm b-arm-r">${arm(ar, hr, L.top)}${hold}${extraMug}</g>
      <path d="M21.2 23h5.6v6h-5.6z" fill="${sk2}"/>
      ${bossHead(L)}
      <g class="b-rage" stroke="none"><ellipse cx="19.2" cy="21.4" rx="2.1" ry="1.1" fill="#e0533d" opacity=".5"/><ellipse cx="28.8" cy="21.4" rx="2.1" ry="1.1" fill="#e0533d" opacity=".5"/>
        <path d="M29.6 8.6l1.3 1.3m.6-1.9-.4 1.6m-2.9.9 1.6-.3" stroke="#d8293a" stroke-width=".8" stroke-linecap="round" fill="none"/></g>
      ${cycle >= 1 ? `<g class="b-headset"><rect x="31.7" y="16.4" width="2.6" height="4" rx="1.1" fill="#25292c"/><path d="M32.3 20.2q-1.4 3.8-5.4 4.6" fill="none" stroke="#25292c" stroke-width=".75"/><circle cx="26.7" cy="24.8" r=".75" fill="#25292c"/><circle cx="33" cy="17.4" r=".35" fill="#4fd37a" stroke="none"/></g>` : ""}
      <g class="b-phone"><path d="M33.4 12.6l2.8-.5 1.4 10.2-2.8.5z" fill="#1d2023"/><path d="M33.95 13.5l1.75-.3 1.1 8.1-1.75.3z" fill="#6ec3ff" opacity=".55" stroke="none"/><path d="M34.2 21.4q1.2 2.6 3.8 1.4l-.3-3q-2-.8-3.5 1.6z" fill="${L.skin}"/></g>
    </g></svg>`;
  }

  // Электротележка: батарейный отсек, наклонная рукоять с аварийной кнопкой, площадка с поручнем, маячок,
  // ролики под вилами. Водитель стоит на площадке — та же модель, что у людей на складе.
  const forkliftSVG = (me = false) => {
    const look = me ? { ...PLAYER_LOOK, tool: "" } : { hair: "#1d1f22", style: "beanie", top: "#2b2e32", pants: "#1e2023", vest: "#f26a1f", beard: true };
    const driver = workerSVG({ ...look, pose: "drive" }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    return `<svg viewBox="0 0 200 104" aria-hidden="true"><g stroke="#1d1a18" stroke-width=".9" stroke-linejoin="round">
    <path d="M4 89h26v6h-26z" fill="#3d4246"/><path d="M7 91.4h20M7 93.2h20" stroke="#5d6468" stroke-width=".6"/>
    <path d="M9 89V62h17" stroke="#8d9497" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <g transform="translate(-1 16.5) scale(.62)">${driver}</g>
    <g class="fk-load"><path d="M88 80h88v6h-88z" fill="#a87645"/><path d="M90 82.4h84" stroke="#7b5330" stroke-width=".7"/><path d="M96 80v6M131 80v6M166 80v6" stroke="#7b5330" stroke-width=".9"/>
      <rect x="92" y="54" width="36" height="26" fill="#c4935c"/><path d="M110 54v26" stroke="#e3bf8c" stroke-width="4"/><rect x="95" y="66" width="11" height="7" fill="#f2f2ee" stroke-width=".5"/>
      <rect x="131" y="50" width="40" height="30" rx="3" fill="#e3e5e6"/><path d="M131 60h40M131 70h40" stroke="#c4c9cc" stroke-width="1.4"/><rect x="134" y="53" width="9" height="5" fill="#e52b3c" stroke-width=".5"/></g>
    <path d="M78 88h108q4.4 0 5.4 3.2l-.8 2.8h-112.6z" fill="#8d9497"/><path d="M80 89.4h104" stroke="#b4bbbe" stroke-width=".7"/>
    <circle cx="180" cy="96" r="3" fill="#24272a"/><circle cx="150" cy="96" r="3" fill="#24272a"/>
    <rect x="72" y="56" width="10" height="40" rx="1.2" fill="#3d4246"/><path d="M74.4 60v32M79.6 60v32" stroke="#5d6468" stroke-width=".6"/>
    <path d="M28 96V66q0-10 10.6-11h27.6q8 .4 8.8 8l1 33z" fill="#e8701e"/>
    <path d="M28.4 86h47.2l.4 10H28z" fill="#c45a14"/>
    <path d="M33.6 57q1-4.6 6.4-5h26q5.2.4 6.2 5v4.2H33.6z" fill="#26292c"/>
    <path d="M58 65v18M61.6 65v18M65.2 65v18" stroke="#c45a14" stroke-width="1"/>
    <rect x="35.6" y="68" width="16" height="7" rx="1" fill="#eef0ec"/><path d="M38 70.4h11M38 72.8h7" stroke="#9aa1a3" stroke-width=".7"/>
    <g class="fk-wheel"><circle cx="50" cy="94" r="7" fill="#1f2224"/><circle cx="50" cy="94" r="2.8" fill="#8d9497"/><path d="M50 88.4v2.4M50 97.2v2.4M44.4 94h2.4M53.2 94h2.4" stroke="#5d6468" stroke-width="1"/></g>
    <circle cx="33" cy="96.4" r="3.8" fill="#1f2224"/><circle cx="33" cy="96.4" r="1.3" fill="#8d9497"/>
    <path d="M60 54L38 44" stroke="#26292c" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M30 38h11q3 0 3 3v5q0 3-3 3h-11q-3 0-3-3v-5q0-3 3-3z" fill="#26292c"/>
    <circle cx="35.6" cy="43.4" r="2" fill="#d8262f"/><circle cx="40.4" cy="41.6" r=".9" fill="#4f8fd6" stroke="none"/><circle cx="40.4" cy="45.4" r=".9" fill="#4f8fd6" stroke="none"/>
    <path d="M70 52v-7" stroke="#26292c" stroke-width="1.4"/><path class="fk-beacon" d="M66.8 45q3.2-5 6.4 0z" fill="#f39a1e"/>
  </g></svg>`;
  };

  const robotSVG = () => `<svg viewBox="0 0 64 92" aria-hidden="true"><g stroke="#1b1c1a" stroke-width=".9" stroke-linejoin="round">
    <rect x="20" y="80" width="24" height="12" rx="2" fill="#4b575b"/><rect x="26" y="74" width="12" height="8" fill="#3a4248"/>
    <rect x="22" y="84" width="20" height="2" fill="#e9c548"/>
    <g class="r-arm1"><rect x="28.5" y="44" width="7" height="36" rx="3" fill="#e07b2a"/>
      <g class="r-arm2"><rect x="29" y="16" width="6" height="32" rx="3" fill="#e8b23a"/><circle cx="32" cy="46" r="4.2" fill="#2b3236"/>
        <path d="M27 16h10M28 16v-5M36 16v-5" stroke="#2b3236" stroke-width="2.4" fill="none"/>
        <rect class="r-box" x="26" y="0" width="12" height="10" fill="#b5793f" stroke="#7c4f27" stroke-width=".8"/></g>
      <circle cx="32" cy="78" r="5" fill="#2b3236"/></g>
  </g></svg>`;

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
    { id: "scanner", name: "Профессиональный сканер", desc: "Увеличивает оплату за ручную сортировку", icon: "scanner", base: 35, growth: 1.62, click: 1, effect: "+0,5 zł за клик", scene: "Табло на воротах сканера" },
    { id: "belt", name: "Конвейерная лента", desc: "Автоматически обрабатывает посылки", icon: "line", base: 90, growth: 1.62, auto: 1, effect: "+1 посылка / сек", scene: "Лента крутится быстрее" },
    { id: "worker", name: "Сотрудник на линии", desc: "Нанять ещё одного работника склада", icon: "helmet", base: 190, growth: 1.62, auto: 3, workers: 1, effect: "+3 посылки / сек", scene: "Новый человек на складе" },
    { id: "energy", name: "Энергетик XXL", desc: "Сомнительная, но эффективная мотивация", icon: "can", base: 350, growth: 1.62, click: 5, effect: "+2,5 zł за клик", scene: "Холодильник, бригада бегает быстрее" },
    { id: "sorter", name: "Автоматический сортировщик", desc: "Промышленная система сортировки", icon: "sorter", base: 700, growth: 1.62, auto: 8, effect: "+8 посылок / сек", scene: "Машина на ленте" },
    { id: "forklift", name: "Погрузчик", desc: "Паллеты переезжают сами. Почти.", icon: "forklift", base: 2500, growth: 1.55, auto: 20, req: 5, effect: "+20 посылок / сек", scene: "Ездит по складу" },
    { id: "ring", name: "Кольцевой сканер", desc: "Сканер на пальце: руки свободны, темп выше", icon: "barcode", base: 3200, growth: 1.6, click: 20, req: 6, effect: "+10 zł за клик", scene: "Двойной луч сканера" },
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
      id: "norbid", name: "Norbid", title: "Начальник смены",
      trait: "Давит темпом и придирается к каждой коробке.",
      lines: {
        intro: ["Szybciej, {name}! Это что за темп?", "Так, {name}. Посмотрим на твои цифры."],
        idle: ["Я в твои годы по 200 посылок в час делал.", "Gdzie są paczki, {name}?", "Сканер не греется? Значит, мало работаешь.", "Быстрее, быстрее!", "Кто так сканирует?"],
        low: ["Hmm… ну допустим.", "Ладно, ладно. Вижу."],
        lose: ["No dobra, {name}. Премия твоя.", "Хм. Неплохо для ночной смены."],
        win: ["Premii nie będzie, {name}!", "Завтра поговорим, {name}."],
        weak: ["Alo? Tak, panie dyrektorze…", "Минутку, директор звонит."],
        stop: ["STOP! Пересчёт!", "Стоять! Что это за коробка?"],
        order: ["Пересчитай по порядку, {name}!", "Po kolei, {name}! 1, 2, 3."],
        rage: ["Ну всё, {name}! Szybciej!", "Я сейчас сам встану на сканер!"]
      }
    },
    {
      id: "kacper", name: "Kacper", title: "Региональный менеджер",
      trait: "Вечно спешит, и у него всё срочно.",
      lines: {
        intro: ["{name}, держи пачку заданий!", "У меня для тебя кое-что срочное, {name}."],
        idle: ["Отчёт к утру!", "Kto to zostawił?!", "Это тоже срочно. И это.", "Почему таблица пустая?"],
        low: ["Кто тебя учил так быстро?", "Ok, ok, не торопись так."],
        lose: ["Ok, {name}… zaliczone.", "Ладно, справились. Пока что."],
        win: ["Задания сами себя не закроют!", "Jutro to samo."],
        task: ["Лови задание!", "{name}, срочно!", "Ещё одно!"],
        miss: ["Не успел!", "Минус время!"],
        order: ["По номерам, {name}! Сначала первая!", "1, 2, 3 — это же просто!"],
        stop: ["Стоп-стоп-стоп! Kto to podpisał?", "STOP! Это не та накладная!"],
        weak: ["О, мне пишет директор…", "Секунду, отвечу в чате."],
        rage: ["Всё срочно! ВСЁ!", "Ты вообще читаешь задания?!"]
      }
    },
    {
      id: "marcin", name: "Marcin", title: "Директор логистики",
      trait: "Живёт в Excel и не расстаётся с кружкой кофе.",
      lines: {
        intro: ["{name}, сначала кофе. Потом цифры.", "Excel не врёт, {name}. Покажи результат."],
        idle: ["Excel не врёт!", "Я слежу за KPI.", "Где сводная таблица?", "Хм…"],
        low: ["Кофе уже не помогает…", "Неожиданно эффективно."],
        lose: ["Dobra robota, {name}. Серьёзно.", "Записываю в KPI: отлично."],
        win: ["Jutro to samo.", "KPI не выполнен."],
        shield: ["Перерыв на кофе!", "Минутку, я пью кофе.", "Не мешай, у меня перерыв."],
        excel: ["Открою-ка сводную таблицу…", "Excel всё помнит, {name}."],
        weak: ["Алло. Да, KPI в норме…", "Минутку, звонят из Варшавы."],
        rage: ["Где мой кофе?!", "KPI горит, {name}!"]
      }
    }
  ];
  const ROMAN = ["", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"];
  // 1.34: у каждого начальника свои приёмы, и с каждым кругом (II, III…) их больше, а со II он ещё и злится.
  const BOSS_MECHS = {
    norbid: [["weak"], ["weak", "stop"], ["weak", "stop", "order"]],
    kacper: [["tasks"], ["tasks", "order"], ["tasks", "order", "stop", "weak"]],
    marcin: [["shield"], ["shield", "excel"], ["shield", "excel", "tasks", "weak"]]
  };
  const ALL_MECHS = ["weak", "tasks", "shield", "stop", "order", "excel"];
  function bossInfo(level = state.bossLevel) {
    const idx = (level - 1) % BOSSES.length;
    const cycle = Math.floor((level - 1) / BOSSES.length);
    const b = BOSSES[idx];
    const mechs = cycle >= 3 ? ALL_MECHS : BOSS_MECHS[b.id][cycle];
    const rageAt = cycle === 0 ? 0 : cycle === 1 ? 0.35 : 0.5;     // доля терпения, на которой начальник злится
    return { ...b, idx, cycle, mechs, rageAt, fullName: b.name + (ROMAN[cycle] ?? ` ${cycle + 1}`) };
  }
  const bossBtnKey = () => office.dlg ? "of_answer_btn" : stopOn() ? "boss_stop_btn" : performance.now() < boss.shieldUntil ? "boss_coffee_btn" : weakOn() ? "boss_weak_short" : "report_btn";
  function bossTraitHtml(info) {
    const li = info.mechs.map(m => `<li><b>${escapeHtml(t("mech_" + m))}</b> — ${escapeHtml(t("mech_" + m + "_d"))}</li>`);
    li.unshift(`<li class="accuse"><b>${escapeHtml(t("mech_accuse"))}</b> — ${escapeHtml(t("mech_accuse_d", { n: accuseCount(info), taste: t("taste_" + info.id) }))}</li>`);
    if (info.rageAt) li.push(`<li class="rage"><b>${escapeHtml(t("mech_rage"))}</b> — ${escapeHtml(t("mech_rage_d", { p: Math.round(info.rageAt * 100) }))}</li>`);
    return `<p>${escapeHtml(info.trait)}</p><ul class="boss-moves">${li.join("")}</ul>`;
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
    { id: "plan5", name: "Ударник", desc: "Выполнить план 5 смен", icon: "clipboard", goal: 5, value: s => s.plansMet },
    { id: "tasks10", name: "Слово держит", desc: "Выполнить 10 заданий смены", icon: "check", goal: 10, value: s => s.tasksDone },
    { id: "fix10", name: "Глаз-алмаз", desc: "Исправить 10 ошибок на смене", icon: "wrench", goal: 10, value: s => s.fixes },
    { id: "pallet25", name: "Паллетный мастер", desc: "Отгрузить 25 паллет", icon: "pallet", goal: 25, value: s => s.palletsShipped },
    { id: "crew10", name: "Своя бригада", desc: "Нанять 10 сотрудников", icon: "helmet", goal: 10, value: s => s.upgrades[2] || 0 },
    { id: "lvl10", name: "Карьерный рост", desc: "Достичь 10 уровня", icon: "chart", goal: 10, value: s => s.level },
    { id: "p10k", name: "Региональный хаб", desc: "Обработать 10 000 посылок", icon: "truck", goal: 10000, value: s => s.parcels },
    { id: "boss6", name: "Реванш", desc: "Пройти 6 проверок", icon: "idcard", goal: 6, value: s => s.bossWins },
    { id: "m250k", name: "Серьёзный бизнес", desc: "Заработать 250 000 zł", icon: "coins", goal: 250000, value: s => s.totalEarned },
    { id: "p100k", name: "Логистическая империя", desc: "Обработать 100 000 посылок", icon: "pallet", goal: 100000, value: s => s.parcels },
    { id: "sort300", name: "Клетки на автомате", desc: "Разложить 300 посылок по клеткам", icon: "cage", goal: 300, value: s => s.sortDone },
    { id: "streak30", name: "Чистая серия", desc: "Серия 30 у клеток", icon: "flame", goal: 30, value: s => s.bestStreak },
    { id: "trailer10", name: "Грузчик", desc: "Разгрузить 10 прицепов", icon: "truck", goal: 10, value: s => s.trailers },
    { id: "gold5", name: "Золотые руки", desc: "5 прицепов на золотое время", icon: "medal", goal: 5, value: s => s.goldTrailers },
    { id: "trip25", name: "Водила", desc: "Сделать 25 рейсов на вузеке", icon: "forklift", goal: 25, value: s => s.deliveries },
    { id: "clean10", name: "Ни царапины", desc: "10 рейсов подряд без наездов", icon: "check", goal: 10, value: s => s.bestClean }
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
  // Здоровье начальника растёт и с номером проверки, и с силой игрока.
  // 1.34: бой длиннее (~34–76 отчётов плюс ~22 с работы бригады), чтобы приёмы начальника успели сыграть.
  function bossMaxHp(level = state.bossLevel) {
    const base = 100 * Math.pow(level, 1.35);
    const clicks = Math.min(55 + 6 * level, 130);              // 1.35: бой в бюро, бригада по начальнику не бьёт
    const scaled = Math.max(1, D.clickPower * 3) * clicks;
    return Math.round(Math.max(base, scaled));
  }
  const bossReward = () => Math.round(Math.max(200 * Math.pow(state.bossLevel, 1.3), (D.auto + D.clickPower * 4) * 45) * PAY);

  const fresh = () => ({
    version: SAVE_VERSION,
    money: 0, parcels: 0, level: 1, xp: 0, totalEarned: 0, record: 0,
    upgrades: UPGRADES.map(() => 0),
    bossLevel: 1, bossHp: 100, bossWins: 0,
    eventId: null, eventSeconds: 0, repairLeft: 0, nextEventIn: 40,
    shiftSeconds: 0, shiftsDone: 0, shiftParcels: 0, shiftEarned: 0, bestShift: 0,
    clicks: 0, bestCombo: 0, rushCaught: 0, playSeconds: 0, palletsShipped: 0, safeShifts: 0, sorted: 0, shiftPlan: 0, plansMet: 0, tasksDone: 0, tasks: [],
    breakDone: false, rested: false, couriersSent: 0, energyBuff: false, bunBuff: false, giftDone: false, fixes: 0, complaints: 0, ambience: true, volume: 0.8,
    ach: [], sound: false, buyMode: "1", lastSaved: Date.now(),
    playerName: "", introDone: false, lbOff: false,
    role: "scan", shortRole: "", rolesSeen: false, tut: 0, tutNew: 0, roleXp: { scan: 0, sort: 0, unload: 0, truck: 0 }, trailers: 0, deliveries: 0, bumps: 0,
    roleHelp: {}, sortDone: 0, bestStreak: 0, goldTrailers: 0, cleanRun: 0, bestClean: 0, shiftSort: 0, shiftSortBad: 0, shiftTrailers: 0, shiftTrips: 0
  });

  let state = fresh();
  let D = { clickPower: 1, auto: 0, autoMult: 1, workers: 0 };   // derived from upgrades
  let currentParcel = PARCELS[0];
  let combo = 0, lastClickAt = 0;
  const newBossRun = () => ({ maxHp: 0, active: false, exiting: false, endsAt: 0, cooldownUntil: 0, shieldUntil: 0, nextMechAt: 0, nextTalkAt: 0, bubbleUntil: 0, saidLow: false, mechTurn: 0, tasks: [],
    weakUntil: 0, stopFrom: 0, stopUntil: 0, raged: false, order: null, excel: null, lastMech: "", lastTick: 0, calling: false, nextAccuseAt: 0 });
  const office = { on: false, timers: [], dlg: null, used: [], accused: 0, sayTimer: 0 };   // 1.35: бой идёт в бюро смены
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
  const ENERGY_MULT = 1.25, BUN_COMBO = 1.6;
  const comboWindow = () => COMBO_WINDOW * (state.bunBuff ? BUN_COMBO : 1);   // булочка: комбо держится дольше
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
    o.connect(g).connect(out() || a.destination);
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
    achieve: () => { tone(784, 0, 0.1, "triangle", 0.07); tone(1175, 0.09, 0.18, "triangle", 0.07); },
    horn: () => { tone(415, 0, 0.16, "square", 0.035); tone(415, 0.24, 0.32, "square", 0.035); },
    door: () => tone(110, 0, 0.14, "square", 0.05, 60),
    engine: () => tone(60, 0, 1.3, "sawtooth", 0.025, 120)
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
    modal.dataset.kind = opts.kind || "";
    modal._onClose = opts.onClose || null;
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
    const after = modal._onClose;
    modal._onClose = null;
    if (after) setTimeout(after, 120);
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
  function spawnBox(type, atGate = false) {
    if (reduceMotion || document.hidden || autoPaused()) return;
    const lane = $("boxLane");
    const w = lane.clientWidth;
    if (!w) return;
    if (boxes.length >= MAX_BOXES) { const old = boxes.shift(); old.anim.cancel(); old.el.remove(); }
    const el = document.createElement("i");
    el.className = `box box-${type}`;
    // Пачки разные: фолиопаки, маленькие кубики, огромные коробки, мягкие пакеты.
    if (type === "standard") {
      const r = Math.random();
      if (r < 0.26) { el.classList.add("fp"); const v = pick(["", "", "k", "w"]); if (v) el.classList.add(v); }
      else if (r < 0.42) el.classList.add("sm");
      else if (r < 0.5) el.classList.add("huge");
      else if (r < 0.6) el.classList.add("foil");
      else if (r < 0.63) el.classList.add("pink");
    } else if (type === "heavy" && Math.random() < 0.35) el.classList.add("huge");
    lane.appendChild(el);
    const bw = el.offsetWidth || 34;
    const endX = w - bw - 2;
    let startX = -bw - 4;
    if (atGate) {   // коробка, которую ты отсканировал, появляется прямо под лучом
      const lr = lane.getBoundingClientRect(), gr = $("gate").getBoundingClientRect();
      startX = clamp(gr.left + gr.width / 2 - lr.left - bw / 2, 0, endX);
    }
    const path = atGate ? null : curvePath(lane, bw, endX);
    const frames = atGate
      ? [{ transform: `translateX(${startX}px) translateY(-8px) scale(.85)`, opacity: 0.4 }, { transform: `translateX(${startX + 6}px) translateY(0) scale(1)`, opacity: 1, offset: 0.06 }, { transform: `translateX(${endX}px)`, opacity: 1 }]
      : path.frames;
    const anim = el.animate(frames, { duration: Math.max(300, (atGate ? endX - startX : path.len) / boxSpeed()), easing: "linear", fill: "forwards" });
    const rec = { el, anim };
    boxes.push(rec);
    anim.onfinish = () => {
      el.remove();
      const i = boxes.indexOf(rec);
      if (i >= 0) boxes.splice(i, 1);
      addPalletBox(type);
    };
  }
  // Путь коробки: из проёма в стене вниз по изгибу ленты и дальше прямо через скан (точки — в единицах рисунка изгиба).
  const CURVE_PTS = [[27, 2, 0.5, 0], [27, 12, 0.58, 1], [27.5, 36, 0.7, 1], [28.5, 58, 0.84, 1], [40, 79, 0.95, 1]];
  function curvePath(lane, bw, endX) {
    const cv = document.querySelector(".belt-curve");
    const lr = lane.getBoundingClientRect(), cr = cv ? cv.getBoundingClientRect() : null;
    const start = -bw - 4;
    if (!cr || !cr.width) return { frames: [{ transform: `translateX(${start}px)` }, { transform: `translateX(${endX}px)` }], len: endX - start };
    const ux = cr.width / 70, uy = cr.height / 92;
    const pts = CURVE_PTS.map(([sx, sy, sc, op]) => ({ x: cr.left - lr.left + sx * ux - bw / 2, y: Math.min(0, cr.top + sy * uy - lr.bottom), sc, op }));
    pts.push({ x: 2, y: 0, sc: 1, op: 1 }, { x: endX, y: 0, sc: 1, op: 1 });
    let len = 0;
    const at = [0];
    for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, (pts[i].y - pts[i - 1].y) * 1.4); at.push(len); }
    return { len, frames: pts.map((p, i) => ({ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${p.sc})`, opacity: p.op, offset: at[i] / len })) };
  }
  // Изгиб ленты тянется от стены до самой ленты — высоту подгоняем под размер сцены.
  function fitCurve() {
    const cv = document.querySelector(".belt-curve"), wall = document.querySelector(".scene-wall"), belt = $("belt");
    if (!cv || !wall || !belt) return;
    const wr = wall.getBoundingClientRect(), br = belt.getBoundingClientRect(), cr = cv.parentNode.getBoundingClientRect();
    if (!wr.height || !br.height) return;
    const h = Math.max(30, (br.bottom - wr.bottom) * 92 / 90);
    cv.style.height = `${h.toFixed(1)}px`;
    cv.style.bottom = `${(cr.bottom - br.bottom - h * 2 / 92).toFixed(1)}px`;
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
        taskEvent("pallet");
        renderSceneInfo();
        checkAchievements();
      }, 700);
    }, 350);
  }
  function shipPalletNow() {
    if (palletShipping || !palletCount) return;
    palletShipping = true;
    $("pallet").classList.add("shipping");
    setTimeout(() => {
      $("palletStack").innerHTML = "";
      $("pallet").classList.remove("shipping");
      palletCount = 0;
      palletShipping = false;
    }, 700);
  }
  function clearPallet() {
    $("palletStack").innerHTML = "";
    $("pallet").classList.remove("shipping");
    palletCount = 0;
    palletShipping = false;
  }

  /* ---- Roll cages: the crew sorts parcels by destination ---- */
  const CAGES = [
    { city: "KRAKÓW", color: "#e52b3c", x: 26, xm: 28 },
    { city: "KATOWICE", color: "#4f8fd6", x: 52.5, xm: 50 },
    { city: "WROCŁAW", color: "#3fa36b", x: 71, xm: 72 }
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
    initParked();
  }
  function putInCage(cage, type) {
    state.sorted++;
    taskEvent("sorted");
    if (cage.busy) return;
    const b = document.createElement("i");
    if (type === "heavy" || type === "lost") b.className = type;
    cage.el.appendChild(b);
    dropSound();
    const r = Math.random();
    if (!b.className) b.className = r < 0.22 ? "fp" : r < 0.36 ? "sm" : r < 0.42 ? "bg" : "";   // фолиопаки, маленькие, большие
    if (++cage.count < CAGE_SIZE) return;
    rollCage(cage);
  }
  // Полную (или почти полную) клетку увозят к воротам; через секунду ставят пустую.
  function rollCage(cage, viaTruck) {
    if (cage.busy || !cage.count) return;
    cage.busy = true;
    asfx("rattle");
    setTimeout(() => {
      const s = sceneRect(), r = cage.el.getBoundingClientRect();
      sceneFx("fx-label", `→ ${cage.city}`, r.left - s.left + r.width / 2, Math.max(26, r.top - s.top - 30), 1600);
      cage.el.classList.add("rolling");
      setTimeout(() => {
        cage.el.querySelectorAll("i").forEach(i => i.remove());
        if (!viaTruck) addParked(CAGES.indexOf(cage), cage.count);   // клетку откатили в отгрузку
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
  const crew = { player: null, foreman: null, bots: [], extras: [], crowd: [] };
  // Внешность нанятых: причёска, цвет волос, наушники (у половины).
  const CREW_LOOKS = [
    { hair: "#1d1f22", style: "beanie", top: "#2b2e32", pants: "#1e2023", vest: "#f26a1f", stripe: true, beard: true, w: 39, build: "heavy", h: 0.97 },
    { hair: "#8a4a2a", style: "curly", top: "#33373b", pants: "#1d1f22", vest: "#f26a1f", stripe: true, w: 37, build: "thin", h: 1.08 },
    { hair: "#e6d5a0", style: "short", top: "#17191b", pants: "#2c2e31", vest: "#f26a1f", w: 36, h: 0.9 },
    { hair: "#2c2f33", style: "hood", top: "#2c2f33", pants: "#232528", vest: "#f26a1f", build: "stocky", beard: true, w: 41, h: 1.04 },
    { hair: "#2b211b", style: "buzz", phones: "#e52b3c", top: "#7a7f84", pants: "#30343a", vest: null, w: 38, h: 1.1 },
    { hair: "#4a3426", style: "bun", top: "#3a3f45", pants: "#1f2124", vest: "#c9ec3c", stripe: true, w: 35, build: "thin", h: 0.92 }
  ];
  const SKINS = ["#d6a37c", "#c08a64", "#e3b48f", "#a8714e", "#d9a47e", "#e8bd98"];
  // Друзья с работы: едут с тобой на автобусе после смены (уже в своей одежде).
  const FRIEND_LOOKS = [
    { hair: "#e6c56e", style: "short", skin: "#f1d2b8", eye: "#4f7fb8", top: "#2b3a55", pants: "#2e3a4f", coat: "puffer" },                     // блондин
    { hair: "#16171a", style: "neck", skin: "#ecc9a6", eye: "#3b2416", top: "#1d1f22", pants: "#4a5a78", coat: "zip" },                        // волосы по шею
    { hair: "#b4492a", style: "short", skin: "#f3d6c2", eye: "#3c8c4e", freckles: true, top: "#5b6b3a", pants: "#2c3036", coat: "zip" },      // рыжий, зелёные глаза
    { hair: "#1b1a1c", style: "mid", skin: "#e2b894", eye: "#6a4426", nose: "big", top: "#6b7075", pants: "#1f2226" }                          // большой нос, карие глаза
  ];
  const CASUAL_TOPS = ["#3a3f45", "#7a2f2f", "#2f4a3a", "#43383a", "#1f3a5c", "#5a5148", "#2b2e32"];
  // Та же внешность, но без жилетки, перчаток и сканера: смена кончилась.
  const casualLook = (look, i) => ({ ...look, vest: null, tool: "", stripe: false, lower: "", glove: look.skin || "#d6a37c",
    top: look.vest ? CASUAL_TOPS[i % CASUAL_TOPS.length] : look.top, coat: look.coat || (i % 3 === 0 ? "puffer" : i % 3 === 1 ? "zip" : "") });
  const PLAYER_LOOK = { hair: "#3a2a20", style: "short", phones: "#e52b3c", top: "#2e3440", pants: "#23272c", vest: "#e9c548", tool: "scanner" };
  const FOREMAN_LOOK = { hair: "#8d9397", style: "buzz", top: "#21407e", lower: "#15171a", pants: "#1d1f22", vest: null, broad: true, tool: "clipboard" };   // бригадир: куртка как у курьеров, но чёрно-синяя
  function makeMember(cls, svg, parent) {
    const m = document.createElement("div");
    m.className = `crew-member ${cls}`;
    m.innerHTML = `<div class="cm-inner">${svg}</div>`;
    m.firstChild.style.animationDelay = `${-rand(0, 2.4).toFixed(2)}s`;
    (parent || $("crew")).appendChild(m);
    return m;
  }
  function initCrew() {
    [...crew.bots, ...crew.extras, ...crew.crowd].forEach(b => { b.dead = true; clearTimeout(b.timer); });
    $("crew").innerHTML = "";
    crew.bots = [];
    crew.extras = [];
    crew.crowd = [];
    crew.foreman = null;
    crew.player = makeMember("player face-left", workerSVG(PLAYER_LOOK));
    const tag = document.createElement("b");
    tag.className = "you-tag";
    tag.textContent = nm();
    crew.player.appendChild(tag);
    crew.player.dataset.tool = "scanner";
    placePlayer();
  }
  function syncCrew(fromDoor) {
    const want = Math.min(D.workers, MAX_BOTS);
    while (crew.bots.length < want) addBot(fromDoor);
    while (crew.bots.length > want) { const b = crew.bots.pop(); b.dead = true; clearTimeout(b.timer); b.el.remove(); }
    const hasForeman = lvlOf("brigadier") > 0;
    if (hasForeman && !crew.foreman) crew.foreman = makeMember("foreman", workerSVG(FOREMAN_LOOK));
    if (!hasForeman && crew.foreman) { crew.foreman.remove(); crew.foreman = null; }
    syncExtras();
  }

  /* ---- Colleagues from other brigades: the hall is never empty, even before you hire anyone ---- */
  const EXTRA_COUNT = 3;
  const CROWD_TARGET = 11;         // столько людей слушает планёрку
  const X_HAIR = [["#1d1f22", "short"], ["#3a2a20", "buzz"], ["#6b4a2a", "curly"], ["#c9b27a", "short"], ["#2b211b", "bun"], ["#1d1f22", "beanie"], ["#4a3426", "long"], ["#2c2f33", "hood"], ["#8a8f91", "short"]];
  const X_TOPS = ["#2b2e32", "#3a3f45", "#4a5058", "#1f3a5c", "#5a2a2e", "#2f4a3a", "#17191b", "#6a6e73", "#43383a"];
  const X_PANTS = ["#1e2023", "#2c2e31", "#30343a", "#243042"];
  const X_VESTS = ["#f26a1f", "#f26a1f", "#f26a1f", "#f26a1f", "#c9ec3c", null];   // жёлтая жилетка с красными наушниками — только у тебя
  const BUILDS = ["thin", "", "", "stocky", "heavy"];
  function randomLook() {
    const [hair, style] = pick(X_HAIR);
    return { hair, style, top: pick(X_TOPS), pants: pick(X_PANTS), vest: pick(X_VESTS), stripe: Math.random() < 0.35, build: pick(BUILDS), h: +rand(0.9, 1.1).toFixed(2),
      phones: Math.random() < 0.15 ? pick(["#1d1f22", "#e8eaea", "#3f6fc4"]) : undefined, beard: style !== "bun" && style !== "long" && Math.random() < 0.3, skin: pick(SKINS), w: Math.round(rand(35, 40)) };
  }
  function makeColleague(cls, x, d, parent) {
    const look = randomLook();
    const el = makeMember(`bot extra ${cls}`, workerSVG(look), parent);
    el.style.width = `${look.w}px`;
    el.style.marginLeft = `${-look.w / 2}px`;
    const m = { el, x, dead: false, timer: 0, look, extra: true };
    el.style.left = `${x}%`;
    setDepth(m, d);
    return m;
  }
  // Ходят по своим делам между лентой и клетками, иногда что-то поднимают.
  function extraThink(e) {
    if (e.dead) return;
    const again = () => extraThink(e);
    if (document.hidden || boss.active || briefing || brk || outro) return botWait(e, 900, again);
    const x = rand(8, 88), d = rand(0.05, 0.95);
    botGo(e, x, () => {
      if (Math.random() < 0.3) restartClass(e.el, "bend");
      botWait(e, rand(1800, 5200), again);
    }, d);
  }
  function syncExtras() {
    while (crew.extras.length < EXTRA_COUNT) {
      const e = makeColleague("", rand(10, 85), rand(0.1, 0.9));
      crew.extras.push(e);
      if (!reduceMotion) e.timer = setTimeout(() => extraThink(e), rand(200, 2000));
    }
  }
  // Остановить человека на складе (наехали или посигналили), потом он продолжит своё.
  function hallPause(m, ms, dodge) {
    if (!m || m.dead || !m.el.isConnected) return;
    clearTimeout(m.timer);
    const sr = scene.getBoundingClientRect(), r = m.el.getBoundingClientRect();
    const [front, back] = depthRange();
    let x = ((r.left + r.width / 2) - sr.left) / sr.width * 100;
    let d = clamp(((sr.bottom - r.bottom) / sr.height * 100 - front) / (back - front), 0, 1);
    if (!r.width) { const lp = livePos(m); x = lp.x; d = lp.d; }
    stopMove(m);
    m.el.style.transition = "none";
    m.el.style.left = `${x.toFixed(2)}%`;
    m.x = x;
    setDepth(m, d);
    m.el.classList.remove("walking");
    const resume = () => (m.resume ? m.resume() : m.extra ? extraThink(m) : botThink(m));
    if (dodge) botGo(m, clamp(x + dodge, 4, 92), () => botWait(m, ms, resume), d);
    else botWait(m, ms, resume);
  }
  function hallSay(el, text) {
    if (!el || !el.isConnected) return;
    el.querySelectorAll(".chat").forEach(c => c.remove());
    const c = document.createElement("span");
    c.className = "chat";
    c.textContent = text;
    el.appendChild(c);
    setTimeout(() => c.remove(), 1600);
  }
  function addBot(fromDoor) {
    const i = crew.bots.length;
    const look = CREW_LOOKS[i % CREW_LOOKS.length];
    const el = makeMember("bot" + (fromDoor ? " enter" : ""), workerSVG({ ...look, skin: SKINS[i % SKINS.length] }));
    el.style.width = `${look.w}px`;
    el.style.marginLeft = `${-look.w / 2}px`;
    const bot = { el, x: fromDoor ? -6 : rand(24, 72), dead: false, timer: 0, repairing: false, look: { ...look, skin: SKINS[i % SKINS.length] } };
    el.style.left = `${bot.x}%`;
    setDepth(bot, rand(0.2, 0.8));
    crew.bots.push(bot);
    if (reduceMotion) { el.style.left = `${24 + i * 9}%`; return bot; }
    bot.timer = setTimeout(() => botThink(bot), fromDoor ? 60 : rand(100, 1500));
    return bot;
  }
  const walkSpeed = () => 46 * (1 + Math.min(lvlOf("energy"), 10) * 0.07);   // px/сек — энергетик ускоряет бригаду
  // Глубина: 0 — у самой ленты (ближе к нам, крупнее), 1 — у клеток и ворот (дальше, мельче).
  const depthRange = () => (narrow.matches ? [28, 40] : [28, 37.5]);
  function setDepth(m, d) {
    m.d = clamp(d, 0, 1);
    const [front, back] = depthRange();
    m.el.style.bottom = `${front + (back - front) * m.d}%`;
    m.el.style.scale = (1 - m.d * 0.17).toFixed(3);
    m.el.style.zIndex = String(60 - Math.round(m.d * 40));
  }
  // 1.31: человек сразу ставится в точку назначения, а путь туда проигрывается сдвигом (translate + scale).
  // Сдвиг считает видеокарта — браузеру не надо пересчитывать страницу каждый кадр (на телефонах это главное).
  const MOVE_FLIP = !!(window.CSS && CSS.supports && CSS.supports("translate", "1px 1px") && Element.prototype.animate);
  function stopMove(m) {
    if (m && m.anim) { try { m.anim.cancel(); } catch (e) { /* ignore */ } m.anim = null; }
    if (m) m.mv = null;
  }
  function botGo(bot, x, then, d) {
    if (bot.dead) return;
    const cr = bot.el.parentNode || $("crew");
    const w = cr.clientWidth || scene.clientWidth || 600, h = cr.clientHeight || scene.clientHeight || 320;
    const [front, back] = depthRange();
    // откуда и куда идёт — схема вузека считает место по времени, даже когда зона не на экране
    const from = livePos(bot);
    const nd = d === undefined ? (bot.d === undefined ? 0.5 : bot.d) : clamp(d, 0, 1);
    const dy = Math.abs(nd - from.d) * (back - front) / 100 * h;
    const dur = Math.max(0.15, Math.hypot(Math.abs(x - from.x) / 100 * w, dy * 1.6) / walkSpeed());
    if (Math.abs(x - from.x) > 0.3) bot.el.classList.toggle("face-left", x < from.x);
    bot.el.classList.add("walking");
    if (MOVE_FLIP) {
      if (bot.anim) { try { bot.anim.cancel(); } catch (e) { /* ignore */ } bot.anim = null; }
      bot.el.style.transition = "none";
      const ox = (from.x - x) / 100 * w, oy = -(from.d - nd) * (back - front) / 100 * h;
      const s0 = 1 - from.d * 0.17, s1 = 1 - nd * 0.17;
      bot.el.style.left = `${x}%`;
      setDepth(bot, nd);
      if (Math.abs(ox) > 0.5 || Math.abs(oy) > 0.5 || Math.abs(s0 - s1) > 0.001) {
        bot.anim = bot.el.animate([{ translate: `${ox.toFixed(1)}px ${oy.toFixed(1)}px`, scale: s0.toFixed(3) }, { translate: "0px 0px", scale: s1.toFixed(3) }],
          { duration: dur * 1000, easing: "linear" });
      }
    } else {
      bot.el.style.transition = `left ${dur.toFixed(2)}s linear, bottom ${dur.toFixed(2)}s linear, scale ${dur.toFixed(2)}s linear`;
      bot.el.style.left = `${x}%`;
      setDepth(bot, nd);
    }
    bot.mv = { x0: from.x, d0: from.d, x1: x, d1: nd, t0: performance.now(), dur: dur * 1000 };
    bot.x = x;
    bot.timer = setTimeout(() => { if (bot.dead) return; bot.el.classList.remove("walking"); then(); }, dur * 1000);
  }
  function fridgeX() {
    const cr = $("crew").getBoundingClientRect(), r = $("fridge").getBoundingClientRect();
    return cr.width && r.width ? clamp((r.left + r.width / 2 - cr.left) / cr.width * 100, 4, 96) : 74;
  }
  function livePos(bot) {
    const m = bot.mv;
    if (!m) return { x: bot.x === undefined ? 50 : bot.x, d: bot.d === undefined ? 0.5 : bot.d };
    const k = m.dur > 0 ? clamp((performance.now() - m.t0) / m.dur, 0, 1) : 1;
    return { x: m.x0 + (m.x1 - m.x0) * k, d: m.d0 + (m.d1 - m.d0) * k };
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
      return botGo(bot, rand(28, 62), () => { bot.repairing = true; el.classList.add("repair"); botWait(bot, 800, think); }, rand(0, 0.15));
    }
    if (bot.repairing) { bot.repairing = false; el.classList.remove("repair"); }
    if (boss.active || briefing) return botWait(bot, 600, think);   // проверка или планёрка: все стоят
    if (brk || outro) return botWait(bot, 800, think);                       // перерыв: все на кухне
    if (el.classList.contains("carrying")) {
      const cage = bot.dest || CAGES[0];
      return botGo(bot, cageX(cage) + rand(-2.5, 2.5), () => botBend(bot, () => {
        el.classList.remove("carrying");
        putInCage(cage, bot.cargo);
        bot.dest = null;
        botWait(bot, rand(200, 800), think);
      }), rand(0.82, 0.97));
    }
    if (lvlOf("energy") > 0 && Math.random() < 0.1) {
      return botGo(bot, fridgeX() + rand(-1.2, 1.2), () => {
        el.classList.add("drinking");
        botWait(bot, 1500, () => { el.classList.remove("drinking"); think(); });
      }, 0.97);
    }
    const spot = Math.random() < 0.5 ? rand(20, 37) : rand(54, 72);   // у твоего сканера (≈42–52%) не толпятся
    botGo(bot, spot, () => botBend(bot, () => {
      bot.cargo = takeFromBelt(bot);
      bot.dest = pick(CAGES);
      el.style.setProperty("--tag", bot.dest.color);
      el.classList.add("carrying");
      botWait(bot, 120, think);
    }), rand(0, 0.2));
  }
  function crewMembers() { return [crew.player, crew.foreman, ...crew.bots.map(b => b.el), ...crew.extras.map(e => e.el)].filter(Boolean); }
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
    const list = () => box.querySelectorAll(".forklift:not(.mine)");
    while (list().length < want) {
      const f = document.createElement("div");
      f.className = "forklift" + (list().length ? " second" : "");
      f.innerHTML = `<div class="fk-inner">${forkliftSVG()}</div>`;
      box.insertBefore(f, $("myTruck"));
    }
    while (list().length > want) { const l = list(); l[l.length - 1].remove(); }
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
      forklift: $("forklifts").querySelector(".forklift:not(.mine):last-of-type"), brigadier: crew.foreman, robot: $("robot")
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
    const reward = Math.max(25, Math.round((D.auto * eventMult() * 25 + D.clickPower * 30) * PAY));
    earn(reward);
    addXP(15);
    state.rushCaught++;
    taskEvent("rush");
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
      const bonus = Math.round(state.level * 25 * PAY);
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

  const clickReward = () => currentParcel.pay * D.clickPower * PAY * eventMult() * comboMult() * (state.energyBuff ? ENERGY_MULT : 1);

  /* ---- 1.32: защита от автокликера ----
     • нажатия, сделанные скриптом (не человеком), не считаются;
     • больше 15 нажатий в секунду не считается;
     • если нажатия идут как у машины (одинаковые промежутки, точка в точку на экране) или без передышки 7 минут,
       Norbid устраивает проверку: нажать посылку со звёздочкой. Пока проверка не пройдена — сканер не платит,
       а линия работает как без тебя (5%). Автокликер её не пройдёт: посылки каждый раз в другом месте. */
  const AC = { recent: [], hist: [], streakStart: 0, lastAt: 0, check: null, lockUntil: 0, fastToastAt: 0, px: null, same: 0 };
  const AC_CPS = 15, AC_STREAK = 7 * 60 * 1000, AC_GAP = 20000, AC_TIME = 10000;
  const acBlocked = () => !!AC.check || performance.now() < AC.lockUntil;

  /* ---- 1.33: руки забиваются ----
     Каждый засчитанный клик (скан, Пробел, удар по боссу) тратит 1 силу рук из 100. Силы возвращаются:
     4 в секунду, пока жмёшь, и 12 в секунду, если 1,5 с не жать. Кончились — руки забились:
     8 секунд нажать нельзя, потом половина сил. Обычный темп (до ~4–5 кликов в секунду) руки не забивает,
     а автокликер упирается в ту же скорость, что и быстрый человек. */
  const HANDS_MAX = 100, HANDS_REGEN = 4, HANDS_REST = 12, HANDS_LOCK = 8000;
  const HANDS = { v: HANDS_MAX, at: performance.now(), click: 0, until: 0, warned: false, shown: -1, toastAt: 0 };
  const handsTired = () => performance.now() < HANDS.until;
  function handsTick(now) {
    if (HANDS.until) {
      if (now < HANDS.until) { HANDS.at = now; return; }
      HANDS.until = 0; HANDS.v = HANDS_MAX / 2; HANDS.at = now; HANDS.warned = false;
      requestRender();
      return;
    }
    const dt = Math.max(0, now - HANDS.at) / 1000;
    HANDS.at = now;
    HANDS.v = Math.min(HANDS_MAX, HANDS.v + dt * (now - HANDS.click > 1500 ? HANDS_REST : HANDS_REGEN));
    if (HANDS.v > 40) HANDS.warned = false;
  }
  function handsSpend(now) {
    HANDS.v -= 1;
    HANDS.click = now;
    if (HANDS.v <= 0) {
      HANDS.v = 0;
      HANDS.until = now + HANDS_LOCK;
      HANDS.toastAt = now;                                       // «ещё забиты» не перебивает это сообщение
      toast(t("hands_tired"));
      sfx("fail");
      requestRender();
    } else if (HANDS.v < 25 && !HANDS.warned) {
      HANDS.warned = true;
      toast(t("hands_low"));
    }
  }
  // Полоска сил на кнопке: во время «забились» показывает, сколько осталось ждать.
  function handsShow(now) {
    const k = HANDS.until ? 0.5 * (1 - (HANDS.until - now) / HANDS_LOCK) : HANDS.v / HANDS_MAX;
    const v = Math.round(clamp(k, 0, 1) * 100);
    if (v === HANDS.shown) return;
    HANDS.shown = v;
    for (const id of ["workBtn", "mbScan"]) {
      const b = $(id);
      b.style.setProperty("--hands", (v / 100).toFixed(2));
      b.classList.toggle("hands-low", !HANDS.until && v < 30);
    }
  }
  function acRegular(h) {
    const iv = [];
    for (let i = 1; i < h.length; i++) { const d = h[i].t - h[i - 1].t; if (d < 1500) iv.push(d); }
    if (iv.length < 25) return false;
    const mean = iv.reduce((a, b) => a + b, 0) / iv.length;
    const sd = Math.sqrt(iv.reduce((a, b) => a + (b - mean) * (b - mean), 0) / iv.length);
    return mean < 600 && sd / mean < 0.06;                       // человек так ровно не жмёт
  }
  // Точка в точку: пальцем так 40 раз подряд не попасть; мышкой можно, но не 150 раз подряд.
  function acSameSpot(e, touch) {
    if (!e || e.clientX == null || (e.clientX === 0 && e.clientY === 0)) { AC.px = null; AC.same = 0; return false; }   // клавиатура
    const p = AC.px;
    AC.same = p && Math.abs(e.clientX - p.x) < 1.5 && Math.abs(e.clientY - p.y) < 1.5 ? AC.same + 1 : 0;
    AC.px = { x: e.clientX, y: e.clientY };
    return AC.same >= (touch ? 40 : 150);
  }
  function acGate(e) {
    if (e && e.isTrusted === false) return false;
    const now = performance.now();
    if (AC.check) { restartClass(AC.check.el, "nudge"); return false; }
    if (now < AC.lockUntil) { if (now - AC.fastToastAt > 4000) { AC.fastToastAt = now; toast(t("ac_locked", { n: Math.ceil((AC.lockUntil - now) / 1000) })); } return false; }
    if (AC.lockUntil) { AC.lockUntil = 0; acStart(); return false; }  // после штрафа — снова проверка
    handsTick(now);
    if (HANDS.until) {                                          // руки забились — нажатие не проходит
      restartClass($("workBtn"), "nudge"); restartClass($("mbScan"), "nudge");
      if (now - HANDS.toastAt > 3000) { HANDS.toastAt = now; toast(t("hands_wait", { n: Math.ceil((HANDS.until - now) / 1000) })); }
      return false;
    }
    AC.recent = AC.recent.filter(x => now - x < 1000);
    if (AC.recent.length >= AC_CPS) {
      if (now - AC.fastToastAt > 8000) { AC.fastToastAt = now; toast(t("ac_fast")); }
      return false;
    }
    AC.recent.push(now);
    if (now - AC.lastAt > AC_GAP) AC.streakStart = now;
    AC.lastAt = now;
    const touch = e && (e.pointerType === "touch" || e.pointerType === "pen");
    AC.hist.push({ t: now });
    if (AC.hist.length > 30) AC.hist.shift();
    const same = acSameSpot(e, touch);
    if (same || acRegular(AC.hist) || now - AC.streakStart > AC_STREAK) { acStart(); return false; }
    handsSpend(now);
    return true;
  }
  const AC_MARKS = ["★", "●", "▲", "■"];
  function acStart() {
    if (AC.check) return;
    const order = AC_MARKS.slice().sort(() => Math.random() - 0.5);
    const el = document.createElement("div");
    el.className = "ac-check";
    el.setAttribute("role", "dialog");
    el.innerHTML = `<b>${t("ac_title")}</b><p>${t("ac_text")}</p>
      <div class="ac-row">${order.map((m, i) => `<button type="button" data-m="${m}" aria-label="${i + 1}"><i>${m}</i><small>${i + 1}</small></button>`).join("")}</div>
      <i class="ac-time"><span></span></i>`;
    document.body.appendChild(el);   // поверх экрана, в случайном месте видимой части (каждый раз в другом)
    const w = el.offsetWidth, h = el.offsetHeight, vw = innerWidth, vh = innerHeight;
    el.style.left = `${Math.round(rand(8, Math.max(8, vw - w - 8)))}px`;
    el.style.top = `${Math.round(rand(Math.min(vh * 0.1, 70), Math.max(70, vh - h - 70)))}px`;
    const done = ok => {
      if (!AC.check || AC.check.el !== el) return;
      clearTimeout(AC.check.timer);
      AC.check = null;
      el.remove();
      document.body.classList.remove("ac-on");
      AC.hist = []; AC.recent = []; AC.same = 0; AC.streakStart = performance.now(); AC.lastAt = AC.streakStart;
      if (ok) { toast(t("ac_ok")); sfx("level"); }
      else { AC.lockUntil = performance.now() + 30000; toast(t("ac_fail")); sfx("fail"); log(t("ac_fail"), "FAIL"); }
      requestRender();
    };
    const bot = AC.px;   // где стоял кликер: нажатие точно в ту же точку — не ответ, а тот же автокликер
    el.querySelectorAll("button").forEach(b => b.addEventListener("click", ev => {
      if (ev.isTrusted === false) return;
      if (bot && ev.detail && Math.abs(ev.clientX - bot.x) < 3 && Math.abs(ev.clientY - bot.y) < 3) return;
      done(b.dataset.m === "★");
    }));
    AC.check = { el, timer: setTimeout(() => done(false), AC_TIME), keys: order, answer: m => done(m === "★") };
    document.body.classList.add("ac-on");
    sfx("event");
    requestRender();
  }
  // С клавиатуры проверку можно пройти цифрами 1–4.
  function acKey(e) {
    if (!AC.check || e.repeat || e.isTrusted === false) return false;
    const n = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code.replace("Numpad", "Digit"));
    if (n < 0) return false;
    AC.check.answer(AC.check.keys[n]);      // настоящая клавиша (скриптовые нажатия сюда не доходят)
    return true;
  }

  function scan(e) {
    if (outro) return;
    if (rolePick) { chooseRole(state.role); return; }          // «Остаться на своём участке»
    if (briefing) return;                                       // планёрку не пропустить: Norbid говорит
    if (brk) { restartClass($("breakSkip"), "nudge"); return; }   // на перерыве сканер лежит; вернуться можно кнопкой
    if (!acGate(e)) return;                                     // автокликер, скрипт или проверка Норбида
    if (boss.active) { if (state.role === "scan" || office.on) attackBoss(); else if (roleGame) restartClass(roleGame.root, "nudge"); return; }
    if (boss.exiting) return;
    if (state.role !== "scan") { if (roleGame) restartClass(roleGame.root, "nudge"); return; }   // руки заняты на другом участке
    const now = performance.now();
    combo = (now - lastClickAt < comboWindow()) ? combo + 1 : 1;
    lastClickAt = now;
    if (combo > state.bestCombo) state.bestCombo = combo;

    const p = currentParcel;
    const reward = scanReward();
    earn(reward);
    roleXpAdd("scan", 0.25);
    state.parcels++;
    state.shiftParcels++;
    state.clicks++;
    state.record = Math.max(state.record, state.parcels);
    addXP(p.xp);
    if (p.pay >= 10) log(t("log_parcel", { p: p.name, m: money(reward) }));
    taskEvent("scan");
    taskEvent("scan_" + p.id);
    if (combo >= 10) taskEvent("combo", combo);

    spawnBox(p.id, true);
    flashScanner();
    playerSwing();
    floatText(`+${money(reward)}`, mobileBarOn ? $("mbScan") : $("workBtn"), p.pay >= 10);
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
    taskEvent("buy", plan.n);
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
    const key = `${info.id}:${Math.min(info.cycle, 2)}`;
    if (actorBossId !== key) { $("bossBody").innerHTML = bossSVG(info.id, false, info.cycle); actorBossId = key; }
    actor.dataset.boss = info.id;
    $("actorName").textContent = info.fullName;
    $("bossBubble").hidden = true;
    actor.classList.remove("leaving", "shielding", "hit", "weak", "stop", "rage");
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
    if (boss.active || boss.exiting || now < boss.cooldownUntil || brk || outro || !bossOpen()) return;
    const info = bossInfo();
    boss = { ...newBossRun(), active: true, calling: true, endsAt: Infinity, nextMechAt: Infinity, nextTalkAt: Infinity, nextAccuseAt: Infinity };
    boss.maxHp = bossMaxHp();
    state.bossHp = boss.maxHp;
    if (rush.visible) hideRush(now);
    goFloor();
    scene.classList.add("boss-mode");
    showActor(info);
    // приходит на линию и зовёт к себе в бюро; бой начинается там
    office.timers.push(setTimeout(() => { if (boss.active) bossSay(pick(t("of_call").split("|")), 2200); }, 650));
    office.timers.push(setTimeout(openOffice, reduceMotion ? 400 : 2500));
    log(t("log_boss_start", { b: info.fullName }), "EVENT");
    sfx("alarm");
    const r = sceneRect();
    if (r.bottom < 80 || r.top > window.innerHeight - 140) scene.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    requestRender();
  }

  function throwReport(onHit) {
    const fx = $("sceneFx");
    const src = office.on ? officeSrc() : (state.role === "truck" && $("myTruck")) || crew.player;
    if (reduceMotion || !src || fx.querySelectorAll(".fx-report").length > 10) { onHit(); return; }
    const from = scenePoint(src, 0.4), to = scenePoint($("bossBody"), 0.35);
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
  function hitFx(dmg, kind = "") {
    restartClass(actor, "hit");
    const h = scenePoint($("bossBody"), 0.12);
    sceneNum(`−${fmt(dmg)}`, h.x, h.y - 14, kind);
  }
  const WEAK_TIME = 2600, STOP_TIME = 1900, STOP_GRACE = 350, ORDER_TIME = 5600, EXCEL_TIME = 7000;
  const weakOn = (now = performance.now()) => now < boss.weakUntil;
  const stopOn = (now = performance.now()) => now < boss.stopUntil;
  // Отчёт не проходит (кофе или СТОП). Под знаком СТОП после первых 0,35 с отчёт ещё и лечит начальника.
  function hitBlocked(now) {
    if (stopOn(now) && now - boss.stopFrom > STOP_GRACE) { bossHeal(1.5, "stopped"); sfx("block"); return true; }
    if (now < boss.shieldUntil || stopOn(now)) {
      const h = scenePoint($("bossBody"), 0.12);
      sceneNum(t("not_counted"), h.x, h.y - 14, "block");
      sfx("block");
      return true;
    }
    return false;
  }
  function attackBoss() {
    if (!boss.active || boss.exiting || boss.calling) return;
    if (office.dlg) { restartClass($("ofDlg"), "nudge"); return; }   // сначала ответь
    playerSwing();
    const now = performance.now();
    if (hitBlocked(now)) return;
    const weak = weakOn(now), dmg = bossDamage() * (weak ? 3 : 1);
    throwReport(() => hitFx(dmg, weak ? "good" : ""));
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
    bossSay(bossLine(info, "task"), 1600);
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
      bossSay(bossLine(info, "miss"), 1500);
      sfx("fail");
    }, TASK_LIFETIME);
  }
  // У каждого начальника свои реплики; если для приёма их нет (Norbid II кидает задания) — общие.
  function bossLine(info, kind) {
    const own = info.lines && info.lines[kind];
    return own && own.length ? pick(own) : pick(t("gen_" + kind).split("|"));
  }
  function bossShield(info) {
    boss.shieldUntil = performance.now() + SHIELD_TIME;
    actor.classList.add("shielding");
    setMood("smug");
    bossSay(bossLine(info, "shield"), SHIELD_TIME);
    sfx("event");
    requestRender();
  }
  // Звонок сверху: начальник отвлёкся на телефон — отчёты бьют втрое.
  function bossWeak(info) {
    boss.weakUntil = performance.now() + WEAK_TIME;
    actor.classList.add("weak");
    setMood("worried");
    bossSay(bossLine(info, "weak"), WEAK_TIME);
    sfx("event");
    requestRender();
  }
  // СТОП: поднял руку со знаком. Кто продолжает жать (в том числе автокликер) — возвращает ему терпение.
  function bossStop(info) {
    const now = performance.now();
    boss.stopFrom = now;
    boss.stopUntil = now + STOP_TIME + (boss.raged ? 400 : 0);
    actor.classList.add("stop");
    setMood("angry");
    bossSay(bossLine(info, "stop"), STOP_TIME);
    sfx("alarm");
    requestRender();
  }
  // Пересчёт: коробки с номерами в разных местах сцены, жать строго по порядку.
  function bossOrder(info) {
    const s = sceneRect(), n = info.cycle >= 2 ? 4 : 3;
    const cells = [];
    for (let cx = 0; cx < 4; cx++) for (let cy = 0; cy < 2; cy++) cells.push([cx, cy]);
    cells.sort(() => Math.random() - 0.5);
    const o = { next: 1, n, els: [], until: performance.now() + ORDER_TIME - (boss.raged ? 900 : 0) };
    for (let k = 1; k <= n; k++) {
      const [cx, cy] = cells[k - 1];
      const x = (0.43 + cx * 0.135 + rand(-0.02, 0.02)) * s.width, y = (0.2 + cy * 0.25 + rand(-0.03, 0.03)) * s.height;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "order-box";
      el.innerHTML = `<b>${k}</b>`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.setAttribute("aria-label", t("order_aria", { n: k }));
      el.addEventListener("click", e => { e.stopPropagation(); if (e.isTrusted !== false) orderPick(k, el, x, y); });
      if (!reduceMotion) el.animate([{ transform: "scale(.3)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220, delay: k * 60, easing: "ease-out", fill: "backwards" });
      scene.appendChild(el);
      o.els.push(el);
    }
    boss.order = o;
    bossSay(bossLine(info, "order"), 1800);
    sfx("event");
  }
  function clearOrder() { if (boss.order) { boss.order.els.forEach(e => e.remove()); boss.order = null; } }
  function orderPick(k, el, x, y) {
    const o = boss.order;
    if (!o || !boss.active) return;
    if (k !== o.next) { orderFail(true, x, y); return; }
    el.classList.add("done");
    el.disabled = true;
    sfx("scan");
    if (++o.next <= o.n) return;
    clearOrder();
    boss.endsAt += 3000;
    sceneNum(t("plus3"), x, y - 22, "good");
    const dmg = bossDamage() * 2.5 * o.n;
    throwReport(() => hitFx(dmg, "good"));
    damageBoss(dmg);
    sfx("rush");
  }
  function orderFail(wrong, x, y) {
    if (!boss.order) return;
    const el = boss.order.els.find(e => !e.disabled) || boss.order.els[0];
    const s = sceneRect(), r = el.getBoundingClientRect();
    if (x == null) { x = r.left - s.left + r.width / 2; y = r.top - s.top; }
    clearOrder();
    if (!boss.active) return;
    if (wrong) { bossHeal(3, "order_bad"); return; }
    boss.endsAt -= 2000;
    sceneNum(t("minus2"), x, y - 22, "bad");
    bossSay(bossLine(bossInfo(), "miss"), 1500);
    sfx("fail");
  }
  // Открытый Excel: пока ноутбук открыт, терпение растёт. Закрыть — три нажатия.
  function bossExcel(info) {
    const s = sceneRect(), p = scenePoint($("bossBody"), 0.62);
    const x = clamp(p.x + 52, 40, s.width - 40), y = clamp(p.y, 40, s.height - 30);
    const el = document.createElement("button");
    el.type = "button";
    el.className = "boss-excel";
    el.setAttribute("aria-label", t("excel_aria"));
    el.innerHTML = `<svg viewBox="0 0 48 34" aria-hidden="true"><g stroke="#1d1a18" stroke-width="1" stroke-linejoin="round">
      <path d="M8 3h32v22H8z" fill="#2b3134"/><path d="M10.5 5.5h27v17h-27z" fill="#eef3ee"/>
      <path d="M10.5 9.5h27M10.5 13.5h27M10.5 17.5h27M17 5.5v17M24 5.5v17M31 5.5v17" stroke="#9db8a2" stroke-width=".6"/>
      <path d="M10.5 5.5h27v4h-27z" fill="#2f7d4f" stroke="none"/><path d="M2 25h44l-3 6H5z" fill="#3a4246"/></g></svg><b>3</b>`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.addEventListener("click", e => { e.stopPropagation(); if (e.isTrusted !== false) excelHit(); });
    scene.appendChild(el);
    boss.excel = { el, left: 3, until: performance.now() + EXCEL_TIME, x, y, shown: 0 };
    bossSay(bossLine(info, "excel"), 2000);
    sfx("event");
  }
  function clearExcel() { if (boss.excel) { boss.excel.el.remove(); boss.excel = null; } }
  function excelHit() {
    const e = boss.excel;
    if (!e || !boss.active) return;
    e.left--;
    restartClass(e.el, "nudge");
    sfx("scan");
    if (e.left > 0) { e.el.querySelector("b").textContent = e.left; return; }
    sceneNum(t("excel_closed"), e.x, e.y - 30, "good");
    clearExcel();
    sfx("buy");
  }
  function excelTick(now, dt) {
    const e = boss.excel;
    if (now >= e.until) { clearExcel(); return; }
    const heal = fightMax() * (boss.raged ? 0.03 : 0.018) * dt;
    state.bossHp = Math.min(fightMax(), state.bossHp + heal);
    e.shown += heal;
    if (e.shown >= fightMax() * 0.02) { sceneNum(`+${fmt(e.shown)}`, e.x, e.y - 30, "bad"); e.shown = 0; }
    updateActorHud();
  }
  // Злость: на своей доле терпения начальник краснеет, и приёмы идут чаще.
  function bossRage(info, now) {
    boss.raged = true;
    actor.classList.add("rage");
    bossSay(bossLine(info, "rage"), 2400);
    sfx("alarm");
    boss.nextMechAt = Math.min(boss.nextMechAt, now + 1500);
    requestRender();
  }
  function nextMech(info) {
    const pool = info.mechs.length > 1 ? info.mechs.filter(m => m !== boss.lastMech) : info.mechs;
    const m = pick(pool);
    boss.lastMech = m;
    return m;
  }
  function runMech(m, info) {
    if (m === "tasks") {
      bossTask(info);
      if (boss.raged && info.cycle >= 2) setTimeout(() => { if (boss.active) bossTask(info); }, 700);
    } else if (m === "shield") bossShield(info);
    else if (m === "weak") bossWeak(info);
    else if (m === "stop") bossStop(info);
    else if (m === "order") bossOrder(info);
    else if (m === "excel") bossExcel(info);
  }
  function bossTick(now) {
    if (!boss.active || boss.calling) return;
    const raw = boss.lastTick ? now - boss.lastTick : 0;
    const dt = Math.min(0.25, raw / 1000);
    boss.lastTick = now;
    if (office.dlg) {                                   // пока идёт разбор записи, часы боя стоят
      boss.endsAt += raw; boss.nextMechAt += raw; boss.nextTalkAt += raw;
      return;
    }
    if (now >= boss.endsAt) { failBoss(); return; }
    if (actor.classList.contains("shielding") && now >= boss.shieldUntil) { actor.classList.remove("shielding"); updateActorHud(); requestRender(); }
    if (boss.weakUntil && now >= boss.weakUntil) { boss.weakUntil = 0; actor.classList.remove("weak"); updateActorHud(); requestRender(); }
    if (boss.stopUntil && now >= boss.stopUntil) { boss.stopUntil = 0; actor.classList.remove("stop"); updateActorHud(); requestRender(); }
    if (boss.excel) excelTick(now, dt);
    if (boss.order && now >= boss.order.until) orderFail(false);
    if (!boss.active) return;
    const info = bossInfo();
    if (info.rageAt && !boss.raged && state.bossHp / fightMax() <= info.rageAt) bossRage(info, now);
    const busy = now < boss.shieldUntil || boss.weakUntil || boss.stopUntil || boss.order || boss.excel;
    if (busy) boss.nextMechAt = Math.max(boss.nextMechAt, now + 1100);      // приёмы не наслаиваются
    else if (office.on && office.accused < accuseCount(info) && now >= boss.nextAccuseAt && boss.endsAt - now > 4000) {
      startAccuse(info);
      return;
    } else if (info.mechs.length && now >= boss.nextMechAt) {
      boss.nextMechAt = now + (boss.raged ? rand(3000, 4200) : info.cycle >= 2 ? rand(4400, 6000) : rand(5200, 7200));
      runMech(nextMech(info), info);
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
    boss.weakUntil = 0;
    boss.stopUntil = 0;
    clearOrder();
    clearExcel();
    closeDialog();
    $("ofScreen").hidden = true;
    actor.classList.remove("shielding", "weak", "stop", "rage");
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
    taskEvent("boss");
    state.bossLevel++;
    state.bossHp = bossMaxHp(state.bossLevel);
    boss.cooldownUntil = performance.now() + 10000;
    crewCheer();
    const p = scenePoint($("bossBody"), 0);
    sceneNum(`+${money(reward)}`, p.x, p.y - 24, "good");
    toast(t("toast_boss_win", { b: info.fullName, m: money(reward) }));
    log(t("log_boss_win", { b: info.fullName, m: money(reward) }), "DONE");
    sfx("win");
    leaveFight(2000);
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
    leaveFight(2000);
    requestRender();
  }
  // После финальной реплики: из бюро — назад на линию, иначе начальник просто уходит.
  function leaveFight(delay) {
    if (office.on) office.timers.push(setTimeout(() => closeOffice(), delay));
    else hideActor(delay);
  }
  function cancelFight() {
    if (boss.active || boss.exiting) endFightCommon();
    closeOffice(true);
    boss = newBossRun();
    actor.hidden = true;
    actor.classList.remove("walking", "leaving", "shielding", "weak", "stop", "rage");
    document.querySelectorAll(".order-box, .boss-excel").forEach(e => e.remove());
    $("bossBubble").hidden = true;
  }

  /* ======================================================================
   * 1.35: бюро смены. Начальник вызывает к себе: камеры, придирки к пачкам и оправдания на время.
   * ==================================================================== */
  function tl(pair) { return window.I18N && window.I18N.lang === "pl" ? pair[1] : pair[0]; }
  // Что кому нравится: sorry — признать и исправить, fact — процедура и бумаги, data — цифры,
  // blame — свалить на других, deny — «это не я» при живой записи, joke — шутка, alibi — запись тебя оправдывает.
  const EXCUSE_SCORE = {
    norbid: { sorry: 2, data: 1, fact: 0, joke: -1, blame: -1, deny: -2, alibi: 3 },
    kacper: { fact: 2, sorry: 1, data: 0, joke: -1, blame: -1, deny: -2, alibi: 3 },
    marcin: { data: 2, fact: 1, sorry: 0, joke: -1, blame: -1, deny: -2, alibi: 3 }
  };
  const A = (type, label, line, s) => ({ type, label, line, s });
  const ACCUSE = [
    { id: "throw", kind: "cam", cam: 3, clip: "throw", cap: ["Бросок посылки в клетку", "Rzut paczką do klatki"], q: ["Это что, баскетбол, {name}?", "To koszykówka, {name}?"], ans: [
      A("sorry", ["Виноват", "Moja wina"], ["Виноват. Больше кидать не буду.", "Moja wina. Więcej nie będę rzucać."]),
      A("fact", ["Мягкая упаковка", "Miękka paczka"], ["Это была мягкая упаковка, такие можно класть сверху.", "To była miękka paczka, takie można kłaść na górę."]),
      A("data", ["0 повреждений", "0 uszkodzeń"], ["За месяц у меня ноль повреждённых посылок.", "W tym miesiącu mam zero uszkodzonych paczek."]),
      A("deny", ["Это не я", "To nie ja"], ["Это не я, это кто-то другой.", "To nie ja, to ktoś inny."])] },
    { id: "sit", kind: "cam", cam: 1, clip: "sit", cap: ["Сидит на паллете", "Siedzi na palecie"], q: ["Отдыхаем, {name}?", "Odpoczywamy, {name}?"], ans: [
      A("sorry", ["Признаю", "Przyznaję"], ["Да, присел на минуту. Уже догоняю.", "Tak, usiadłem na minutę. Już nadrabiam."]),
      A("fact", ["Лента стояла", "Taśma stała"], ["Лента стояла, я ждал, пока её запустят.", "Taśma stała, czekałem, aż ją uruchomią."]),
      A("data", ["План на час сделан", "Plan na godzinę zrobiony"], ["Мой план на этот час уже выполнен.", "Mój plan na tę godzinę jest już zrobiony."]),
      A("joke", ["Тест паллеты", "Test palety"], ["Проверял паллету на прочность. Выдержала.", "Testowałem paletę na wytrzymałość. Wytrzymała."])] },
    { id: "phone", kind: "cam", cam: 4, clip: "phone", cap: ["Телефон на линии", "Telefon na linii"], q: ["Кому пишем, {name}?", "Do kogo piszemy, {name}?"], ans: [
      A("sorry", ["Уже убрал", "Już schowałem"], ["Извините, уже убрал.", "Przepraszam, już schowałem."]),
      A("fact", ["Писал бригадиру", "Pisałem do brygadzisty"], ["Писал бригадиру, что сканер зависает.", "Pisałem do brygadzisty, że skaner się zawiesza."]),
      A("data", ["Темп не упал", "Tempo nie spadło"], ["Посмотрите график: темп за это время не упал.", "Proszę spojrzeć na wykres: tempo nie spadło."]),
      A("joke", ["Это калькулятор", "To kalkulator"], ["Это не телефон, это калькулятор. Считал посылки.", "To nie telefon, to kalkulator. Liczyłem paczki."])] },
    { id: "cage", kind: "cam", cam: 2, clip: "cage", cap: ["Посылка во Вроцлав в клетке «Краков»", "Paczka do Wrocławia w klatce „Kraków”"], q: ["География не твоё, {name}?", "Geografia to nie twoje, {name}?"], ans: [
      A("sorry", ["Моя ошибка", "Mój błąd"], ["Моя ошибка, сейчас переложу.", "Mój błąd, zaraz przełożę."]),
      A("fact", ["Смазанная наклейка", "Rozmazana etykieta"], ["Наклейка была смазана, я сортировал по коду.", "Etykieta była rozmazana, sortowałem po kodzie."]),
      A("data", ["99% точность", "99% trafności"], ["У меня 99% правильной сортировки за смену.", "Mam 99% poprawnego sortowania na zmianie."]),
      A("blame", ["Сортер ошибся", "To sorter"], ["Это сортер ошибся, не я.", "To sorter się pomylił, nie ja."])] },
    { id: "label", kind: "box", clip: "label", cap: ["Порвана накладная", "Podarty list przewozowy"], q: ["Кто так клеил, {name}?", "Kto to tak nakleił, {name}?"], ans: [
      A("sorry", ["Переклею", "Przekleję"], ["Сейчас перепечатаю и переклею.", "Zaraz wydrukuję i przekleję."]),
      A("fact", ["Пришла такой", "Przyszła taka"], ["Она пришла уже порванной, есть отметка с выгрузки.", "Przyszła już podarta, jest adnotacja z rozładunku."]),
      A("data", ["1 из 3000", "1 na 3000"], ["Это одна пачка из трёх тысяч за смену.", "To jedna paczka na trzy tysiące na zmianie."]),
      A("blame", ["Курьер порвал", "Kurier podarł"], ["Это курьер порвал, я видел.", "To kurier podarł, widziałem."])] },
    { id: "crush", kind: "box", clip: "crush", cap: ["Смятый угол коробки", "Zgnieciony róg kartonu"], q: ["Ты на ней стоял, {name}?", "Stałeś na niej, {name}?"], ans: [
      A("sorry", ["Не досмотрел", "Przeoczyłem"], ["Не досмотрел. Оформлю повреждение.", "Przeoczyłem. Zgłoszę uszkodzenie."]),
      A("fact", ["Протокол есть", "Jest protokół"], ["Я уже составил протокол повреждения.", "Już spisałem protokół szkody."]),
      A("data", ["Меньше всех брака", "Najmniej szkód"], ["Повреждений у меня меньше всех в смене.", "Mam najmniej uszkodzeń na zmianie."]),
      A("deny", ["Она нормальная", "Jest w porządku"], ["Нормальная коробка, так и было.", "Normalny karton, tak było."])] },
    { id: "tape", kind: "box", clip: "tape", cap: ["Отклеился скотч", "Odkleiła się taśma"], q: ["А это что торчит, {name}?", "A co tu wystaje, {name}?"], ans: [
      A("sorry", ["Заклею", "Zakleję"], ["Сейчас заклею как положено.", "Zaraz zakleję jak należy."]),
      A("fact", ["Упаковка клиента", "Opakowanie klienta"], ["Это упаковка клиента, мы её не вскрываем.", "To opakowanie klienta, nie otwieramy go."]),
      A("data", ["Вес совпадает", "Waga się zgadza"], ["Вес на весах совпадает, ничего не пропало.", "Waga się zgadza, nic nie zginęło."]),
      A("joke", ["Это сюрприз", "To niespodzianka"], ["Это сюрприз для получателя.", "To niespodzianka dla odbiorcy."])] },
    // Записи, которые оправдывают: надо заметить время перерыва или чужую шапку.
    { id: "sleep", kind: "cam", cam: 3, clip: "sleep", time: "04:12:37", cap: ["Спит на паллете", "Śpi na palecie"], q: ["Спим на работе, {name}?", "Śpimy w pracy, {name}?"], ans: [
      A("alibi", ["На записи 04:12", "Nagranie z 04:12"], ["На записи 04:12, это перерыв. Имею право.", "Nagranie z 04:12, to przerwa. Mam prawo."]),
      A("sorry", ["Простите", "Przepraszam"], ["Простите, больше не буду.", "Przepraszam, więcej nie będę."], -1),
      A("joke", ["Медитация", "Medytacja"], ["Это не сон, это медитация.", "To nie sen, to medytacja."]),
      A("blame", ["Скучная смена", "Nudna zmiana"], ["Смена такая скучная, кто угодно уснёт.", "Zmiana taka nudna, każdy by zasnął."])] },
    { id: "beanie", kind: "cam", cam: 2, clip: "beanie", cap: ["Бросок посылки", "Rzut paczką"], q: ["Опять бросаешь, {name}?", "Znowu rzucasz, {name}?"], ans: [
      A("alibi", ["На нём шапка", "On ma czapkę"], ["Посмотрите: на нём шапка. Я хожу без шапки.", "Proszę spojrzeć: on ma czapkę. Ja chodzę bez czapki."]),
      A("sorry", ["Виноват", "Moja wina"], ["Виноват, больше не буду.", "Moja wina, więcej nie będę."], -1),
      A("data", ["0 повреждений", "0 uszkodzeń"], ["За месяц у меня ноль повреждённых посылок.", "W tym miesiącu mam zero uszkodzonych paczek."], 0),
      A("blame", ["Лента быстрая", "Taśma za szybka"], ["Это всё лента, она слишком быстрая.", "To przez taśmę, jest za szybka."])] }
  ];
  const VERDICT = { 3: [16, "good", "vd_3", "rx_3"], 2: [12, "good", "vd_2", "rx_2"], 1: [6, "good", "vd_1", "rx_1"], 0: [0, "", "vd_0", "rx_0"],
    "-1": [-5, "bad", "vd_m1", "rx_m1"], "-2": [-9, "bad", "vd_m2", "rx_m2"], to: [-6, "bad", "vd_to", "rx_to"] };
  function accuseCount(info) { return Math.min(4, info.cycle + 2); }            // 2 разбора на первом круге, до 4 дальше
  function answerTime(info) { return info.cycle === 0 ? 6500 : info.cycle === 1 ? 5200 : 4300; }

  // Записи с камер — в серых тонах; пачки — крупным планом в цвете.
  function clipFigure(look, x, y, k, extra = "") {
    const inner = workerSVG({ ...look, tool: "" }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    return `<g transform="translate(${x} ${y}) scale(${k})${extra}">${inner}</g>`;
  }
  function clipSVG(a) {
    const me = { ...PLAYER_LOOK }, other = { hair: "#1d1f22", style: "beanie", top: "#2b2e32", pants: "#1e2023", vest: "#f26a1f", beard: true };
    const hall = `<rect width="160" height="90" fill="#8d938c"/><path d="M0 58h160v32H0z" fill="#6d736c"/><path d="M0 58h160" stroke="#4d534c"/>
      <path d="M0 50h70v5H0z" fill="#3e4440"/><path d="M0 55h70" stroke="#2b302c" stroke-width="2" stroke-dasharray="3 2"/>`;
    const cage = (x, label) => `<g transform="translate(${x} 20)"><path d="M0 0h34v40H0z" fill="none" stroke="#3a3f3b" stroke-width="1.6"/><path d="M0 10h34M0 20h34M0 30h34M8.5 0v40M17 0v40M25.5 0v40" stroke="#555b56" stroke-width=".7"/><rect x="3" y="-8" width="28" height="7" fill="#e8ebe6" stroke="#3a3f3b" stroke-width=".6"/><text x="17" y="-2.6" font-size="5" font-weight="800" text-anchor="middle" fill="#1d1a18" font-family="Arial, sans-serif">${label}</text></g>`;
    const box = (x, y, w = 12, h = 9, extra = "") => `<g${extra}><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#b08a62" stroke="#3a2f24" stroke-width=".7"/><path d="M${x + w / 2} ${y}v${h}" stroke="#d3b48c" stroke-width="1.6"/></g>`;
    const pallet = (x, y) => `<path d="M${x} ${y}h40v3h-40zM${x} ${y + 5}h40v3h-40z" fill="#9c8462" stroke="#3a2f24" stroke-width=".6"/><path d="M${x + 2} ${y + 3}h4v2h-4zM${x + 18} ${y + 3}h4v2h-4zM${x + 34} ${y + 3}h4v2h-4z" fill="#7d6a4e"/>`;
    if (a.clip === "throw" || a.clip === "beanie") {
      const who = a.clip === "beanie" ? other : me;
      return `<svg viewBox="0 0 160 90">${hall}${cage(104, "KRAKÓW")}${clipFigure(who, 46, 12, 0.56)}${box(80, 30, 12, 9, ' class="clip-fly"')}${box(110, 50)}${box(122, 51)}</svg>`;
    }
    if (a.clip === "sit") {
      // видно только до пояса: сидит на паллете, ноги свесил за неё
      const inner = workerSVG({ ...me, tool: "" }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
      return `<svg viewBox="0 0 160 90">${hall}${cage(110, "WROCŁAW")}${box(28, 62, 14, 11)}
        <svg x="46" y="36.5" width="37.3" height="36.5" viewBox="-3.33 0 66.67 65">${inner}</svg>${pallet(42, 73)}<path d="M58 73q4 4 3 12M66 73q3 5 2 12" stroke="#2b302c" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>`;
    }
    if (a.clip === "phone") {
      return `<svg viewBox="0 0 160 90">${hall}${cage(112, "KATOWICE")}${clipFigure(me, 56, 12, 0.56)}<rect class="clip-glow" x="79.5" y="24" width="4" height="6.5" rx=".8" fill="#fff"/>${box(20, 42)}${box(36, 43)}</svg>`;
    }
    if (a.clip === "cage") {
      return `<svg viewBox="0 0 160 90">${hall}${cage(70, "KRAKÓW")}${cage(116, "WROCŁAW")}${clipFigure(me, 24, 12, 0.56)}
        <g class="clip-slide">${box(56, 36, 14, 10)}<rect x="58" y="38" width="10" height="4" fill="#f2f2ee" stroke="none"/><text x="63" y="41.3" font-size="3.2" font-weight="800" text-anchor="middle" fill="#1d1a18" font-family="Arial, sans-serif">WRO</text></g></svg>`;
    }
    if (a.clip === "sleep") {
      return `<svg viewBox="0 0 160 90">${hall}${cage(112, "KRAKÓW")}${pallet(40, 72)}${clipFigure(me, 104, 52, 0.48, " rotate(90)")}
        <g class="clip-z" font-family="Arial, sans-serif" font-weight="800" fill="#f2f2ee"><text x="64" y="46" font-size="7">Z</text><text x="71" y="38" font-size="9">Z</text></g></svg>`;
    }
    // крупный план пачки
    const base = `<rect width="160" height="90" fill="#e7e9e4"/><path d="M0 70h160v20H0z" fill="#c9ccc5"/>
      <path d="M44 28l36-12 38 12v40l-38 12-36-12z" fill="#c4935c" stroke="#1d1a18" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M44 28l36 12 38-12M80 40v40" fill="none" stroke="#1d1a18" stroke-width="1.2"/><path d="M80 40l38-12v40l-38 12z" fill="#a97b4a"/>
      <path d="M62 22l36 12" stroke="#d8b07c" stroke-width="4"/>`;
    const ring = (x, y, r) => `<circle class="clip-ring" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#c51e2d" stroke-width="2.2"/>`;
    if (a.clip === "label") return `<svg viewBox="0 0 160 90">${base}<path d="M50 44l22 7v16l-22-7z" fill="#f4f4ef" stroke="#1d1a18" stroke-width=".7"/>
      <path d="M53 49l15 5M53 53l10 3" stroke="#7d8285" stroke-width="1"/><path d="M58 58l3-4 2 5 3-4 2 4 2-3 2 4v6l-14-4.5z" fill="#c4935c" stroke="#1d1a18" stroke-width=".6"/>${ring(62, 58, 13)}</svg>`;
    if (a.clip === "crush") return `<svg viewBox="0 0 160 90">${base}<path d="M108 25l10 3v12l-7-2-4-7z" fill="#8a6338" stroke="#1d1a18" stroke-width=".8"/>
      <path d="M104 30l5 6M110 31l-1 7M113 30l2 8" stroke="#5a3f22" stroke-width=".8"/>${ring(111, 32, 12)}</svg>`;
    return `<svg viewBox="0 0 160 90">${base}<path d="M62 22l36 12-4 6-30-10z" fill="#d8b07c" stroke="#1d1a18" stroke-width=".6"/>
      <path d="M78 30q4-9 12-8l2 7q-6 0-9 5z" fill="#c51e2d" stroke="#1d1a18" stroke-width=".6"/><path d="M80 27l9-2M81 30l8-2" stroke="#f2f2ee" stroke-width="1.2"/>${ring(84, 28, 13)}</svg>`;
  }
  function camTime() {
    let m = (SHIFT_START + Math.max(3, state.shiftSeconds - Math.floor(rand(3, 40)))) % 1440;
    if (m >= 238 && m <= 272) m = 233;                       // запись не должна попасть в перерыв (кроме «алиби»)
    return `${pad(Math.floor(m / 60))}:${pad(m % 60)}:${pad(Math.floor(rand(0, 60)))}`;
  }

  function officeSrc() { return $("ofPlayer"); }
  function openOffice() {
    if (!boss.active || boss.exiting) return;
    const info = bossInfo(), now = performance.now();
    office.on = true;
    office.used = [];
    office.accused = 0;
    $("ofPlayer").innerHTML = workerSVG({ ...PLAYER_LOOK, tool: "" });
    $("ofScreen").hidden = true;
    $("ofSay").hidden = true;
    $("ofVerdict").hidden = true;
    actor.classList.remove("walking", "leaving");
    actor.style.transition = "none";
    actor.style.left = "";
    $("ofBossSlot").appendChild(actor);
    actor.classList.add("in-office");
    $("office").appendChild($("bossBubble"));
    const o = $("office");
    o.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("show")));
    scene.classList.add("office-on");
    document.body.classList.add("in-office");
    boss.calling = false;
    boss.endsAt = now + BOSS_TIME * 1000;
    boss.lastTick = now;
    boss.nextAccuseAt = now + 2600;
    boss.nextMechAt = now + 6800;
    boss.nextTalkAt = now + 9000;
    log(t("log_office", { b: info.fullName }), "EVENT");
    sfx("door");
    requestRender();
  }
  // Убрать бюро: сразу (сброс, конец смены) или после финальной реплики начальника.
  function closeOffice(instant) {
    office.timers.forEach(clearTimeout);
    office.timers = [];
    closeDialog();
    const o = $("office");
    const finish = () => {
      if (office.on) return;
      o.hidden = true;
      o.classList.remove("show");
      $("ofScreen").hidden = true;
      $("ofSay").hidden = true;
      $("ofVerdict").hidden = true;
      if (actor.parentNode !== scene) scene.insertBefore(actor, $("kitchen"));
      if ($("bossBubble").parentNode !== actor) actor.insertBefore($("bossBubble"), $("bossBody"));
      actor.classList.remove("in-office");
      actor.hidden = true;
      $("bossBubble").hidden = true;
      boss.exiting = false;
      requestRender();
    };
    office.on = false;
    scene.classList.remove("office-on");
    document.body.classList.remove("in-office");
    if (instant || o.hidden) { finish(); return; }
    o.classList.remove("show");
    setTimeout(finish, 450);
  }
  function playerSay(text, ms = 1700) {
    const el = $("ofSay");
    el.textContent = text;
    el.hidden = false;
    restartClass(el, "pop");
    clearTimeout(office.sayTimer);
    office.sayTimer = setTimeout(() => { el.hidden = true; }, ms);
  }
  function startAccuse(info) {
    const pool = ACCUSE.filter(a => !office.used.includes(a.id));
    const a = pick(pool.length ? pool : ACCUSE);
    office.used.push(a.id);
    office.accused++;
    let answers = a.ans.map(x => ({ ...x, score: x.s ?? (EXCUSE_SCORE[info.id] || EXCUSE_SCORE.norbid)[x.type] ?? 0 }));
    if (info.cycle === 0) {                                     // на первом круге три варианта: убираем самый слабый
      const worst = answers.reduce((w, x) => (x.score < w.score ? x : w), answers[0]);
      answers = answers.filter(x => x !== worst);
    }
    answers.sort(() => Math.random() - 0.5);
    boss.tasks.forEach(tk => { clearTimeout(tk.timer); tk.el.remove(); });   // разговор важнее: задания убираем без штрафа
    boss.tasks = [];
    office.dlg = { a, answers, time: answerTime(info), phase: "show" };
    const s = $("ofScreen");
    $("ofsTitle").textContent = a.kind === "cam" ? `● REC  CAM 0${a.cam}` : t("ofs_qc");
    $("ofsTime").textContent = a.kind === "cam" ? (a.time || camTime()) : `#${Math.floor(rand(1e8, 9e8))}`;
    $("ofsView").innerHTML = clipSVG(a);
    $("ofsCap").textContent = tl(a.cap);
    s.className = `of-screen k-${a.kind}`;
    s.hidden = false;
    restartClass(s, "pop");
    setMood("angry");
    bossSay(fillName(tl(a.q)), 2400);
    sfx("alarm");
    office.timers.push(setTimeout(openChoices, reduceMotion ? 300 : 1300));
    requestRender();
  }
  const DLG_SLOTS = ["t", "l", "r", "b"];
  function openChoices() {
    const d = office.dlg;
    if (!d || !boss.active) return;
    const box = $("ofDlg");
    box.innerHTML = `<div class="dl-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="dl-track"/><circle cx="20" cy="20" r="16" class="dl-arc"/></svg><b>${escapeHtml(t("dl_why"))}</b></div>` +
      d.answers.map((x, i) => `<button type="button" class="dl-opt s-${DLG_SLOTS[i]}" data-i="${i}"><kbd>${i + 1}</kbd><b>${escapeHtml(tl(x.label))}</b></button>`).join("");
    box.style.setProperty("--dl-time", `${d.time}ms`);
    box.querySelectorAll(".dl-opt").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); if (e.isTrusted !== false) answerPick(+b.dataset.i); }));
    box.hidden = false;
    restartClass(box, "show");
    d.phase = "choose";
    d.timer = setTimeout(() => answerPick(-1), d.time);
    requestRender();
  }
  function closeDialog() {
    const d = office.dlg;
    if (d) clearTimeout(d.timer);
    office.dlg = null;
    $("ofDlg").hidden = true;
    $("ofDlg").innerHTML = "";
  }
  function answerPick(i) {
    const d = office.dlg;
    if (!d || d.phase !== "choose" || !boss.active) return;
    clearTimeout(d.timer);
    d.phase = "said";
    const box = $("ofDlg");
    box.querySelectorAll(".dl-opt").forEach((b, k) => { b.disabled = true; b.classList.add(k === i ? "picked" : "gone"); });
    box.classList.add("done");
    office.timers.push(setTimeout(() => { box.hidden = true; }, 380));
    const ans = i >= 0 ? d.answers[i] : null;
    if (ans) { playerSay(fillName(tl(ans.line)), 1900); sfx("scan"); }
    office.timers.push(setTimeout(() => verdict(ans), ans ? (reduceMotion ? 400 : 1500) : 250));
  }
  function verdict(ans) {
    if (!boss.active || !office.dlg) return;
    const key = ans ? String(clamp(ans.score, -2, 3)) : "to";
    const [k, kind, vd, rx] = VERDICT[key];
    const u = bossDamage();
    const v = $("ofVerdict");
    v.textContent = t(vd);
    v.className = `of-verdict ${kind}`;
    v.hidden = false;
    restartClass(v, "pop");
    office.timers.push(setTimeout(() => { v.hidden = true; }, 1300));
    bossSay(fillName(pick(t(rx).split("|"))), 1800);
    if (k > 0) {
      setMood("worried");
      throwReport(() => hitFx(k * u, "good"));
      sfx(k >= 12 ? "win" : "rush");
      damageBoss(k * u);
    } else if (k < 0) {
      setMood("smug");
      state.bossHp = Math.min(fightMax(), state.bossHp - k * u);
      boss.endsAt -= key === "-2" ? 3000 : 2000;
      updateActorHud();
      const h = scenePoint($("bossBody"), 0.12);
      sceneNum(t("boss_heal", { n: fmt(-k * u) }), h.x, h.y - 14, "bad");
      sceneNum(t(key === "-2" ? "minus3" : "minus2"), h.x, h.y + 26, "bad");
      sfx("fail");
    } else sfx("block");
    if (!boss.active) return;
    office.timers.push(setTimeout(() => {
      if (!boss.active) return;
      $("ofScreen").hidden = true;
      closeDialog();
      boss.nextMechAt = Math.max(boss.nextMechAt, performance.now() + 1800);
      boss.nextAccuseAt = performance.now() + rand(7000, 9500) * (boss.raged ? 0.75 : 1);
      requestRender();
    }, 1500));
    requestRender();
  }
  function officeKey(e) {
    const d = office.dlg;
    if (!d || d.phase !== "choose" || e.repeat) return false;
    let i = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code.replace("Numpad", "Digit"));
    if (i < 0) i = DLG_SLOTS.indexOf({ ArrowUp: "t", ArrowLeft: "l", ArrowRight: "r", ArrowDown: "b" }[e.key] || "");
    if (i < 0 || i >= d.answers.length) return false;
    answerPick(i);
    return true;
  }

  /* ---- Shift ---- */
  function endShift() {
    xsfx("buzzer");
    const bonus = Math.round(state.shiftEarned * SHIFT_BONUS);
    const planMet = state.shiftPlan > 0 && state.shiftParcels >= state.shiftPlan;
    const planBonus = planMet ? Math.round(state.shiftEarned * PLAN_BONUS) : 0;
    const report = { no: state.shiftsDone + 1, parcels: state.shiftParcels, earned: state.shiftEarned, bonus, plan: state.shiftPlan, planMet, planBonus };
    const sortAll = state.shiftSort + state.shiftSortBad;
    report.roles = [
      state.shiftSort ? t("rep_sort", { n: fmt(state.shiftSort), a: Math.round(state.shiftSort / Math.max(1, sortAll) * 100) }) : "",
      state.shiftTrailers ? t("rep_unload", { n: fmt(state.shiftTrailers) }) : "",
      state.shiftTrips ? t("rep_truck", { n: fmt(state.shiftTrips), b: state.bumps }) : ""
    ].filter(Boolean).join(" · ");
    earn(bonus + planBonus);
    if (planMet) { state.plansMet++; log(t("log_plan_ok", { m: money(planBonus) }), "DONE"); }
    state.bestShift = Math.max(state.bestShift, Math.floor(state.shiftParcels));
    state.shiftsDone++;
    if (state.tut < TUT_FULL) { state.tut++; state.tutNew = state.tut; }
    setTimeout(() => lbSend(true), 1500);
    state.safeShifts++;
    state.shiftSeconds = 0;
    state.breakDone = false;
    state.rested = false;
    state.energyBuff = false;
    state.bunBuff = false;
    state.giftDone = false;
    state.bumps = 0;
    state.shiftSort = 0; state.shiftSortBad = 0; state.shiftTrailers = 0; state.shiftTrips = 0;
    clearCouriers();
    state.couriersSent = 0;
    state.shiftParcels = 0;
    state.shiftEarned = 0;
    state.shiftPlan = computePlan();
    renderSceneInfo();
    log(t("log_shift_closed", { n: pad(report.no), m: money(bonus) }), "DONE");
    log(t("log_shift_start", { n: pad(report.no + 1) }));
    sfx("win");
    checkAchievements();
    save(false);
    const planText = report.plan ? `${fmt(report.parcels)} / ${fmt(report.plan)} · ${planMet ? t("plan_ok", { m: money(planBonus) }) : t("plan_fail")}` : "—";
    const showReport = () => openModal({
      icon: "moon", eyebrow: t("report_eyebrow", { n: pad(report.no) }), title: t("report_title", { name: nm() }),
      html: `<p>${t("report_intro")}</p>
        <div class="report">
          <div><small>${t("lbl_parcels")}</small><b>${fmt(report.parcels)}</b></div>
          <div><small>${t("lbl_earned")}</small><b>${money(report.earned)}</b></div>
          <div class="accent"><small>${t("lbl_bonus")}</small><b>+${money(report.bonus)}</b></div>
          <div><small>${t("lbl_best")}</small><b>${fmt(state.bestShift)}</b></div>
          <div class="wide ${planMet ? "ok" : "bad"}"><small>${t("lbl_plan")}</small><b>${planText}</b></div>
          ${report.roles ? `<div class="wide"><small>${t("lbl_roles")}</small><b>${report.roles}</b></div>` : ""}
        </div>
        <p>${t("report_next")}</p>`,
      actions: [
        { label: t("btn_share"), onClick: () => { shareShift(report); return false; } },
        { label: t("btn_new_shift"), primary: true, onClick: () => { setTimeout(startBriefing, 350); } }
      ]
    });
    if (!document.hidden && !reduceMotion && !introActive) runOutro(showReport);
    else showReport();
  }

  /* ---- Shift briefing: the crew gathers, Norbid announces the plan and safety rules ---- */
  const PLAN_BONUS = 0.15;
  function computePlan() {
    const raw = Math.max(80, (D.auto * SHIFT_LEN + 160) * 0.85);
    const step = Math.pow(10, Math.max(1, Math.floor(Math.log10(raw)) - 1));
    return Math.round(raw / step) * step;
  }
  let briefing = null;
  const BRIEF_X = 24;                                   // планёрка у зоны приёма, а не у сканера
  const BRIEF_SPOTS = [13, 36, 18, 41, 8, 46];
  // Места вокруг Norbid: задний ряд у клеток, по бокам и спереди у ленты.
  const BRIEF_RING = [[18, 0.86], [28, 0.9], [13, 0.8], [33, 0.84], [23, 0.97], [8, 0.7], [38, 0.74], [43, 0.58], [5, 0.46], [12, 0.22], [37, 0.2],
    [42, 0.38], [16, 0.06], [46, 0.12], [3, 0.9], [48, 0.88]];
  const BRIEF_DEPTH = [0.12, 0.18, 0.88, 0.82, 0.5, 0.5];
  function startBriefing() {
    if (briefing || introActive || document.hidden) return;
    cancelFight();
    setZone("line");
    state.shortRole = pick(openRoles().filter(r => r !== state.shortRole && r !== "scan")) || "";   // сегодня здесь не хватает людей
    if (!state.shiftPlan) state.shiftPlan = computePlan();
  if (!state.tasks || !state.tasks.length) newTasks();
    briefing = { timers: [], el: null };
    scene.classList.add("briefing");
    dropIncident();
    goFloor();
    $("briefPlan").textContent = t("brief_board", { plan: fmt(state.shiftPlan) });
    $("briefBoard").querySelectorAll("li").forEach(li => li.classList.remove("done"));
    $("briefBoard").hidden = false;
    $("briefSkip").hidden = true;
    // На планёрку собирается вся ночная смена, а не только твоя бригада.
    const listeners = [...crew.bots, ...crew.extras];
    crew.crowd = [];
    const need = Math.max(0, (isLite() ? 7 : CROWD_TARGET) - listeners.length);   // на телефоне толпа поменьше
    for (let k = 0; k < need; k++) {
      const c = makeColleague("crowd", -6 - k * 2, rand(0.3, 0.7));         // приходят из раздевалки слева
      crew.crowd.push(c);
      listeners.push(c);
    }
    listeners.forEach((b, i) => {
      clearTimeout(b.timer);
      b.repairing = false;
      b.el.classList.remove("carrying", "drinking", "repair", "bend");
      const [x, d] = BRIEF_RING[i % BRIEF_RING.length];
      const face = () => b.el.classList.toggle("face-left", x > BRIEF_X);
      if (reduceMotion) { stopMove(b); b.el.style.transition = "none"; b.x = x; b.el.style.left = `${x}%`; setDepth(b, d); face(); return; }
      if (b.el.classList.contains("crowd")) b.timer = setTimeout(() => botGo(b, x, face, d), 100 + i * 90);   // подходят по одному
      else botGo(b, x, face, d);
    });
    if (crew.player) {
      const pl = crew.player;
      pl.classList.add("at-briefing", "face-left", "walking");
      setTimeout(() => pl.classList.remove("walking"), 1250);
    }
    // Norbid выходит в центр
    const el = document.createElement("div");
    el.className = "crew-member briefer walking";
    el.innerHTML = `<div class="cm-inner">${bossSVG("norbid")}</div>`;
    el.style.left = "-8%";
    $("crew").appendChild(el);
    briefing.el = el;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.left = `${BRIEF_X}%`; }));
    const later = (ms, fn) => briefing.timers.push(setTimeout(fn, reduceMotion ? Math.min(ms, 300) : ms));
    later(1100, () => el.classList.remove("walking"));
    // Первая смена — полная планёрка; дальше Norbid говорит коротко, все и так всё знают.
    const lines = state.shiftsDone < 1 ? [
      ["brief_1"], ["brief_2", { plan: fmt(state.shiftPlan) }], ["brief_3", null, 0], ["brief_4", null, 1],
      ["brief_5", null, 2], ["brief_6", null, 3], ["brief_8"], ["brief_7", { name: nm() }]
    ] : [
      ["brief_1"], ["brief_2", { plan: fmt(state.shiftPlan) }], ["brief_short", null, "all"], ["brief_7", { name: nm() }]
    ];
    lines.forEach(([key, vars, tick], i) => later(1600 + i * 2700, () => {
      const b = $("briefBubble");
      b.textContent = t(key, vars || undefined);
      b.hidden = false;
      restartClass(b, "pop");
      restartClass(el, "talking");
      if (tick !== undefined) {
        const items = [...$("briefBoard").querySelectorAll("li")];
        (tick === "all" ? items : [items[tick]]).forEach(li => li.classList.add("done"));
        sfx("scan");
      }
    }));
    later(1600 + lines.length * 2700, endBriefing);
    sfx("event");
    requestRender();
  }
  // Конец речи или «Пропустить»: Norbid раздаёт участки, смена начнётся после выбора.
  function endBriefing() {
    if (!briefing || rolePick) return;
    briefing.timers.forEach(clearTimeout);
    briefing.timers = [];
    $("briefSkip").hidden = true;
    $("briefBubble").hidden = true;
    if (state.tutNew) tutCard(() => { if (briefing && !rolePick) showRolePick("shift"); });
    else showRolePick("shift");
  }
  function finishBriefing() {
    if (!briefing) return;
    const b = briefing;
    briefing = null;
    b.timers.forEach(clearTimeout);
    scene.classList.remove("briefing");
    $("briefBubble").hidden = true;
    $("briefBoard").hidden = true;
    $("briefSkip").hidden = true;
    if (crew.player) {
      const pl = crew.player;
      pl.classList.remove("at-briefing", "face-left");
      pl.classList.add("walking");
      setTimeout(() => { pl.classList.remove("walking"); pl.classList.add("face-left"); }, 1250);
    }
    if (b.el) {
      b.el.classList.add("walking");
      b.el.style.left = "-10%";
      setTimeout(() => b.el.remove(), 1600);
    }
    crew.bots.forEach(bot => { clearTimeout(bot.timer); bot.el.classList.remove("walking"); botWait(bot, rand(100, 700), () => botThink(bot)); });
    crew.extras.forEach(e => { clearTimeout(e.timer); e.el.classList.remove("walking"); botWait(e, rand(300, 1500), () => extraThink(e)); });
    crew.crowd.forEach(c => {                 // остальные расходятся по своим линиям
      clearTimeout(c.timer);
      const out = c.x < 30 ? -8 : 108;
      c.timer = setTimeout(() => botGo(c, out, () => { c.dead = true; c.el.remove(); }, c.d), rand(0, 1200));
    });
    crew.crowd = [];
    lastWall = Date.now();
    acc = 0;
    newTasks();
    log(t("log_plan", { plan: fmt(state.shiftPlan) }), "EVENT");
    toast(t("toast_plan", { plan: fmt(state.shiftPlan) }));
    scheduleRush(performance.now());
    save(false);
    requestRender();
  }

  /* ---- 04:00 break: everyone goes to the kitchen ---- */
  let brk = null;
  const breakLeft = () => Math.max(1, BREAK_AT + BREAK_LEN - state.shiftSeconds);
  function startBreak() {
    if (brk || briefing) return;
    state.breakDone = true;
    brk = { timers: [] };
    dropIncident();
    if (rush.visible) hideRush(performance.now());
    scene.classList.add("on-break");
    goFloor();
    crew.bots.forEach(b => {
      clearTimeout(b.timer);
      b.repairing = false;
      b.el.classList.remove("carrying", "drinking", "repair", "bend", "cheer");
      if (!reduceMotion) botGo(b, -8, () => {});
    });
    crew.extras.forEach(e => { clearTimeout(e.timer); e.el.classList.remove("bend"); if (!reduceMotion) botGo(e, -8, () => {}); });
    if (crew.player) crew.player.classList.add("to-kitchen", "walking");
    if (crew.foreman) crew.foreman.classList.add("to-kitchen");
    brk.timers.push(setTimeout(showKitchen, reduceMotion ? 50 : 1400));
    log(t("log_break"), "EVENT");
    toast(t("toast_break"));
    xsfx("buzzer");
    requestRender();
  }
  // Кухня: стол, микроволновка, чайник. Кто-то греет еду, остальные сидят за столом.
  function showKitchen() {
    if (!brk) return;
    if (crew.player) crew.player.classList.remove("walking");
    const people = $("kPeople");
    people.innerHTML = "";
    const list = [];
    if (crew.foreman) list.push({ look: FOREMAN_LOOK });
    crew.bots.forEach(b => list.push({ look: b.look }));
    crew.extras.forEach(e => list.push({ look: e.look }));
    // один стоит у микроволновки, остальные за столом
    const standing = list.length > 1 ? list.splice(list.length > 2 ? 1 : 0, 1)[0] : null;
    const seats = [44, 50, 56, 62, 68, 74];
    list.slice(0, seats.length).forEach((p, i) => {
      const el = document.createElement("div");
      const faceRight = i % 2 === 0;          // сидят парами, лицом друг к другу
      el.className = `k-person${faceRight ? "" : " face-left"}${p.me ? " me" : ""}`;
      el.style.left = `${seats[i]}%`;
      el.innerHTML = workerSVG(p.look);
      if (p.me) { const tag = document.createElement("b"); tag.className = "you-tag"; tag.textContent = nm(); el.appendChild(tag); }
      people.appendChild(el);
    });
    if (standing) {
      const el = document.createElement("div");
      el.className = "k-person standing face-left";
      el.innerHTML = workerSVG(standing.look);
      people.appendChild(el);
    }
    const k = $("kitchen");
    k.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => k.classList.add("show")));
    $("breakSkip").hidden = false;
    nextKChatAt = performance.now() + 900;
    setKitchenClock();
    buildGarland();
    spawnWalker();
    requestRender();
  }
  function setKitchenClock() {
    const m = (SHIFT_START + state.shiftSeconds) % 1440;
    $("kHour").style.transform = `rotate(${((m / 60) % 12) * 30}deg)`;
    $("kMin").style.transform = `rotate(${(m % 60) * 6}deg)`;
    $("kMicro").textContent = `0:${pad(59 - (state.shiftSeconds * 7) % 60)}`;
  }
  let nextKChatAt = 0;
  function kitchenChat(now) {
    if (now < nextKChatAt || document.hidden) return;
    nextKChatAt = now + rand(2600, 4200);
    const people = [...document.querySelectorAll("#kPeople .k-person")];
    if (!people.length) return;
    const p = pick(people);
    p.querySelectorAll(".chat").forEach(c => c.remove());
    const el = document.createElement("span");
    el.className = "chat";
    el.textContent = pick(t("k_chat").split("|"));
    p.appendChild(el);
    setTimeout(() => el.remove(), 2800);
    const sip = pick(people);
    if (!sip.classList.contains("standing")) { sip.classList.add("drinking"); setTimeout(() => sip.classList.remove("drinking"), 1500); }
  }
  // Убрать кухню без последствий (загрузка сохранения, сброс).
  function dropBreak() {
    if (!brk) return;
    brk.timers.forEach(clearTimeout);
    brk = null;
    stopWalker();
    $("kitchen").classList.remove("show");
    $("kitchen").hidden = true;
    $("kPeople").innerHTML = "";
    $("breakSkip").hidden = true;
    scene.classList.remove("on-break");
  }
  function endBreak(skipped) {
    if (!brk) return;
    const b = brk;
    brk = null;
    b.timers.forEach(clearTimeout);
    stopWalker();
    state.rested = !skipped;
    const k = $("kitchen");
    k.classList.remove("show");
    setTimeout(() => { if (!brk) { k.hidden = true; $("kPeople").innerHTML = ""; } }, 450);
    $("breakSkip").hidden = true;
    scene.classList.remove("on-break");
    if (crew.player) {
      const pl = crew.player;
      pl.classList.remove("to-kitchen", "face-left");
      pl.classList.add("walking");
      setTimeout(() => { pl.classList.remove("walking"); pl.classList.add("face-left"); }, 1250);
    }
    if (crew.foreman) crew.foreman.classList.remove("to-kitchen");
    crew.bots.forEach(bot => {
      clearTimeout(bot.timer);
      bot.el.classList.remove("walking");
      stopMove(bot);
      bot.el.style.transition = "none";
      bot.x = -8;
      bot.el.style.left = "-8%";
      botWait(bot, rand(150, 900), () => botThink(bot));
    });
    crew.extras.forEach(e => {
      clearTimeout(e.timer);
      e.el.classList.remove("walking");
      stopMove(e);
      e.el.style.transition = "none";
      e.x = -8;
      e.el.style.left = "-8%";
      botWait(e, rand(600, 2200), () => extraThink(e));
    });
    log(t("log_break_end"), "OK");
    toast(t(skipped ? "toast_break_short" : "toast_rested"));
    if (!skipped) crewCheer();
    scheduleRush(performance.now());
    save(false);
    requestRender();
    if (!introActive && !document.hidden) setTimeout(() => { if (!brk && !briefing && !outro) showRolePick("break"); }, reduceMotion ? 50 : 700);
  }

  /* ======================================================================
   * Roles: scanner, sorter at the cages, trailer unloading, pallet truck.
   * The role is picked at the briefing and can be changed after the break.
   * ==================================================================== */
  const ROLE_IDS = ["scan", "sort", "unload", "truck"];
  /* ---- 1.27: постепенное обучение. Смена 1 — только сканер; 2 — фасовщик и отгрузка; 3 — выгрузка; 4 — вузек и отчёты Norbid. ---- */
  const TUT_ROLE = { scan: 0, sort: 1, unload: 2, truck: 3 };
  const TUT_ZONE = { line: 0, out: 1, unload: 2 };
  const TUT_BOSS = 3;
  const tutNow = () => (state.tutNew ? state.tutNew - 1 : state.tut || 0);   // новое открывается, когда о нём рассказали
  const roleOpen = id => tutNow() >= (TUT_ROLE[id] || 0);
  const zoneOpen = z => true;   // 1.38: смотреть любую зону можно с самого начала (роли по-прежнему открываются по сменам)
  const bossOpen = () => tutNow() >= TUT_BOSS;
  const openRoles = () => ROLE_IDS.filter(roleOpen);
  function tutSync() {
    const tabs = $("zoneTabs");
    if (!tabs) return;
    tabs.querySelectorAll("[data-zone]").forEach(b => { b.hidden = !zoneOpen(b.dataset.zone); });
    tabs.hidden = !zoneOpen("out");
    document.body.classList.toggle("tut-boss-locked", !bossOpen());
    if (!zoneOpen(zone)) setZone("line");
  }
  // В начале смены, где что-то открылось: короткая карточка, потом выбор участка.
  function tutCard(then) {
    const n = state.tutNew;
    state.tutNew = 0;
    tutSync();
    requestRender();
    save(false);
    openModal({
      icon: ["box", "cage", "truck", "forklift"][n] || "box", eyebrow: t("tut_eyebrow"), title: t(`tut_t${n}`), kind: "tut",
      html: `<p>${t(`tut_x${n}`)}</p>${n < TUT_FULL ? `<p class="tut-next">${t("tut_next", { n: state.shiftsDone + 2 })}</p>` : `<p class="tut-next">${t("tut_all")}</p>`}`,
      actions: [{ label: t("tut_ok"), primary: true }],
      onClose: then
    });
  }
  const ROLE_ICON = { scan: "scanner", sort: "cage", unload: "truck", truck: "forklift" };
  const SHORT_MULT = 1.5;                         // где не хватает людей, там платят больше
  const ROLE_XP_STEP = 25;
  const roleLevel = id => Math.min(10, 1 + Math.floor(Math.sqrt((state.roleXp[id] || 0) / ROLE_XP_STEP)));
  const roleLevelXp = l => (l - 1) * (l - 1) * ROLE_XP_STEP;
  const roleProgress = id => {
    const l = roleLevel(id);
    if (l >= 10) return 1;
    return clamp(((state.roleXp[id] || 0) - roleLevelXp(l)) / (roleLevelXp(l + 1) - roleLevelXp(l)), 0, 1);
  };
  // Бонусы участка открываются на 3, 5 и 8 уровне.
  const PERKS = { sort: [3, 5, 8], unload: [3, 5, 8], truck: [3, 5, 8] };
  const perk = (id, n) => !!PERKS[id] && roleLevel(id) >= PERKS[id][n];
  const roleMult = (id = state.role) => (1 + (roleLevel(id) - 1) * 0.05) * (state.shortRole === id ? SHORT_MULT : 1);
  const basePay = () => D.clickPower * PAY * eventMult() * (state.energyBuff ? ENERGY_MULT : 1);
  const scanReward = () => clickReward() * roleMult("scan");
  let rolePick = null;          // открыт выбор участка: { reason: "shift" | "break" | "new" }
  let roleGame = null;          // мини-игра текущей роли
  let roleHelp = false;         // открыта карточка «как работать»
  let roleRaf = 0, roleLast = 0;
  const roleKeys = new Set();

  const rolePlaying = () => state.role !== "scan" && !rolePick && !briefing && !brk && !outro && !introActive && !office.on;
  const roleLive = () => rolePlaying() && !roleHelp && !document.hidden && !modal.open && !(mobileTabs() && document.body.dataset.tab !== "floor");

  function roleXpAdd(id, n) {
    const before = roleLevel(id);
    state.roleXp[id] = (state.roleXp[id] || 0) + n;
    const after = roleLevel(id);
    if (after > before) {
      const k = PERKS[id] ? PERKS[id].indexOf(after) : -1;
      const msg = k >= 0 ? t("toast_role_perk", { r: t("role_" + id), l: after, p: t(`perk_${id}_${k}`) }) : t("toast_role_lvl", { r: t("role_" + id), l: after, p: (after - 1) * 5 });
      toast(msg);
      log(msg, "LVL");
      sfx("level");
      if (roleGame && roleGame.id === id) { renderRoleHead(); refreshHelp(); }
    }
  }
  // Посылка, обработанная руками на любом участке, считается в план, задания и опыт.
  function roleCredit(type, reward, xp, anchor, big, count = 1) {
    earn(reward);
    state.parcels += count;
    state.shiftParcels += count;
    state.record = Math.max(state.record, state.parcels);
    addXP(xp);
    taskEvent("scan", count);
    if (type) taskEvent("scan_" + type);
    if (anchor) floatText(`+${money(reward)}`, anchor, big);
    checkAchievements();
    requestRender();
  }
  function playerBend() { if (crew.player) restartClass(crew.player, "bend"); if (ul.me) restartClass(ul.me.el, "bend"); }
  // Проверка начальника на любом участке: верная работа бьёт по отчёту, ошибки его «лечат».
  function roleHit(mult) {
    if (!boss.active || boss.exiting) return;
    const now = performance.now();
    if (now < boss.shieldUntil || stopOn(now)) {               // на участках СТОП не лечит: там жмут не ради урона
      const h = scenePoint($("bossBody"), 0.12);
      sceneNum(t("not_counted"), h.x, h.y - 14, "block");
      return;
    }
    const weak = weakOn(now), dmg = bossDamage() * mult * (weak ? 3 : 1);
    throwReport(() => hitFx(dmg, weak ? "good" : ""));
    sfx("throw");
    damageBoss(dmg);
  }
  function bossHeal(mult, line = "miss") {
    if (!boss.active || boss.exiting) return;
    const n = bossDamage() * mult;
    state.bossHp = Math.min(fightMax(), state.bossHp + n);
    updateActorHud();
    const h = scenePoint($("bossBody"), 0.12);
    sceneNum(t(line === "stopped" ? "boss_heal_stop" : "boss_heal", { n: fmt(n) }), h.x, h.y - 14, "bad");
    if (performance.now() >= boss.bubbleUntil) bossSay(bossLine(bossInfo(), line), 1400);
    requestRender();
  }
  function renderRoleFight() {
    const el = roleGame && roleGame.root.querySelector(".rs-fight");
    if (!el) return;
    const on = boss.active;
    if (el.hidden === on) {
      el.hidden = !on;
      if (on && roleGame.id === "truck") setTimeout(fitStage, 60);   // полоса боя не должна сталкивать джойстик под меню
    }
    if (!on) return;
    const info = bossInfo();
    const name = t("rf_title", { b: info.fullName });
    const ne = el.querySelector(".rf-name");
    if (ne.textContent !== name) ne.textContent = name;
    el.querySelector(".rf-bar span").style.width = `${clamp(state.bossHp / fightMax() * 100, 0, 100).toFixed(1)}%`;
    const sec = `${Math.max(0, Math.ceil((boss.endsAt - performance.now()) / 1000))} ${t("sec_short")}`;
    const te = el.querySelector(".rf-time");
    if (te.textContent !== sec) te.textContent = sec;
    el.classList.toggle("shield", performance.now() < boss.shieldUntil);
    el.classList.toggle("stop", stopOn());
    el.classList.toggle("weak", weakOn());
  }

  /* ---- where the player stands in the hall ---- */
  function placePlayer() {
    const pl = crew.player;
    if (pl) {
      ROLE_IDS.forEach(id => pl.classList.toggle("r-" + id, state.role === id));
      const tool = state.role === "scan" ? "scanner" : "";
      if (pl.dataset.tool !== tool) {
        pl.dataset.tool = tool;
        pl.querySelector(".cm-inner").innerHTML = workerSVG({ ...PLAYER_LOOK, tool });
      }
    }
    let el = $("myTruck");
    if (state.role === "truck" && !el) {
      el = document.createElement("div");
      el.id = "myTruck";
      el.className = "forklift mine";
      el.innerHTML = `<div class="fk-inner">${forkliftSVG(true)}</div><b class="you-tag"></b>`;
      $("forklifts").appendChild(el);
    } else if (state.role !== "truck" && el) el.remove();
    if (el) el.querySelector(".you-tag").textContent = nm();
  }

  /* ---- picking a role ---- */
  function nextPerk(id) {
    if (!PERKS[id]) return "";
    const n = PERKS[id].findIndex(lv => roleLevel(id) < lv);
    return n < 0 ? t("rp_all_perks") : t("rp_next", { l: PERKS[id][n], p: t(`perk_${id}_${n}`) });
  }
  function showRolePick(reason) {
    if (rolePick || introActive) return;
    if (openRoles().length < 2) {                     // первая смена: выбирать пока не из чего
      if (reason === "shift") finishBriefing();
      return;
    }
    if (!state.shortRole || !roleOpen(state.shortRole)) state.shortRole = pick(openRoles().filter(r => r !== "scan")) || "";
    rolePick = { reason };
    goFloor();
    $("rpTitle").textContent = t(reason === "break" ? "rp_title_break" : reason === "new" ? "rp_title_new" : "rp_title");
    $("rpSub").textContent = t(reason === "new" || !state.shortRole ? "rp_sub_new" : "rp_sub", { r: t("role_" + (state.shortRole || "scan")) });
    $("rpCards").innerHTML = ROLE_IDS.map((id, i) => {
      const lvl = roleLevel(id);
      const np = nextPerk(id);
      if (!roleOpen(id)) return `
      <button type="button" class="rp-card locked" data-role="${id}" disabled aria-disabled="true">
        <span class="rp-num">${i + 1}</span>
        <span class="rp-top"><span class="rp-ic">${icon("lock")}</span><b>${t("role_" + id)}</b></span>
        <p>${t("tut_role_locked", { n: state.shiftsDone + 1 + (TUT_ROLE[id] - tutNow()) })}</p>
      </button>`;
      return `
      <button type="button" class="rp-card${id === state.role ? " cur" : ""}${id === state.shortRole ? " short" : ""}" data-role="${id}">
        <span class="rp-num">${i + 1}</span>
        <span class="rp-top"><span class="rp-ic">${icon(ROLE_ICON[id])}</span><b>${t("role_" + id)}</b></span>
        <p>${t("role_" + id + "_d")}</p>
        ${np ? `<small class="rp-perk">${np}</small>` : ""}
        <span class="rp-foot"><span class="rp-lvl">${t("rp_lvl", { n: lvl })}${lvl > 1 ? ` · +${(lvl - 1) * 5}%` : ""}</span>${id === state.role ? `<em class="rp-now">${t("rp_now")}</em>` : ""}</span>
        <i class="rp-xp" title="${t("rp_xp")}"><span style="width:${(roleProgress(id) * 100).toFixed(0)}%"></span></i>
        ${id === state.shortRole ? `<em class="rp-short">${t("rp_short")}</em>` : ""}
      </button>`;
    }).join("");
    $("rolePick").hidden = false;
    scene.classList.add("picking");
    restartClass($("rolePick"), "pop");
    sfx("event");
    requestRender();
  }
  function closeRolePick() {
    rolePick = null;
    $("rolePick").hidden = true;
    scene.classList.remove("picking");
  }
  function chooseRole(id) {
    if (!rolePick || !ROLE_IDS.includes(id) || !roleOpen(id)) return;
    const reason = rolePick.reason;
    closeRolePick();
    state.rolesSeen = true;
    const changed = id !== state.role;
    setRole(id);
    if (changed || reason !== "break") {
      const r = t("role_" + id);
      log(t("log_role", { r }), "EVENT");
      toast(t(state.shortRole === id ? "toast_role_short" : "toast_role", { r }));
    }
    if (roleGame && !state.roleHelp[roleGame.id]) openHelp();
    setTimeout(fitStage, 450);
    if (reason === "shift") finishBriefing();
    else {
      if (changed) retargetTasks();
      lastWall = Date.now(); acc = 0;
    }
    save(false);
    requestRender();
  }
  function setRole(id) {
    if (!ROLE_IDS.includes(id)) id = "scan";
    if (roleGame && roleGame.id !== id) stopRoleGame();
    state.role = id;
    document.body.dataset.role = id;
    placePlayer();
    unloadPlayer();
    setZone(ROLE_ZONE[id] || "line");
    if (id !== "scan" && !roleGame) startRoleGame(id);
    requestRender();
  }
  function startRoleGame(id) {
    const root = $("roleStage");
    root.innerHTML = "";
    roleKeys.clear();
    roleHelp = false;
    roleGame = ({ sort: makeSorter, unload: makeUnloader, truck: makeTruck })[id](root);
    roleGame.id = id;
    roleGame.root = root;
    root.querySelector(".rs-q").addEventListener("click", () => openHelp());
    root.querySelector(".rh-ok").addEventListener("click", () => closeHelp());
    renderRoleHead();
    if (!state.roleHelp[id] && !rolePick) openHelp();
    roleLast = performance.now();
    cancelAnimationFrame(roleRaf);
    roleRaf = requestAnimationFrame(roleFrame);
  }
  // На телефоне участок должен целиком влезать между шапкой и нижним меню.
  function fitStage() {
    if (!roleGame || !window.matchMedia("(max-width: 800px)").matches) return;
    const r = roleGame.root.getBoundingClientRect();
    if (!r.height) return;
    const head = document.querySelector(".topbar"), tab = document.querySelector(".tabbar");
    const top = (head ? head.getBoundingClientRect().bottom : 0) + 6;
    const tr = tab ? tab.getBoundingClientRect() : null;
    const bottom = (tr && tr.height && tr.top < window.innerHeight ? tr.top : window.innerHeight) - 6;
    let dy = r.bottom > bottom ? r.bottom - bottom : 0;
    if (r.top - dy < top) dy = r.top - top;          // шапка участка не уезжает под верхнюю панель
    if (Math.abs(dy) > 4) window.scrollBy({ top: dy, behavior: reduceMotion ? "auto" : "smooth" });
  }
  function stopRoleGame() {
    cancelAnimationFrame(roleRaf);
    roleHelp = false;
    if (!roleGame) return;
    try { if (roleGame.stop) roleGame.stop(); } catch (e) { /* ignore */ }
    roleGame = null;
    roleKeys.clear();
    $("roleStage").innerHTML = "";
    $("roleStage").className = "role-stage";
  }
  function roleFrame(ts) {
    if (!roleGame) return;
    const dt = Math.min(0.05, Math.max(0, (ts - roleLast) / 1000));
    roleLast = ts;
    const live = roleLive();
    roleGame.root.classList.toggle("paused", !live && !roleHelp);
    try { roleGame.frame(live ? dt : 0, live); renderRoleFight(); } catch (e) { if (loopErrors++ < 3) console.error(e); }
    roleRaf = requestAnimationFrame(roleFrame);
  }

  /* ---- «Как работать»: правила участка и бонусы уровней ---- */
  function helpBody(id) {
    const perks = PERKS[id].map((lv, n) => `<li class="${roleLevel(id) >= lv ? "on" : ""}"><b>${t("rp_lvl", { n: lv })}</b><span>${t(`perk_${id}_${n}`)}</span></li>`).join("");
    return `<b class="rh-title">${t("rh_title", { r: t("role_" + id) })}</b>
      <ul class="rh-rules">${t("rh_" + id).split("|").map(x => `<li>${x}</li>`).join("")}<li>${t("rh_boss")}</li></ul>
      <b class="rh-sub">${t("rh_perks")}</b>
      <ul class="rh-perks">${perks}</ul>`;
  }
  function stageHead(id) {
    return `<div class="rs-head"><span class="rs-ic">${icon(ROLE_ICON[id])}</span><b class="rs-name">${t("role_" + id)}</b><small class="rs-lvl"></small><i class="rs-xp"><span></span></i><em class="rs-short" hidden>×1,5</em><span class="rs-info"></span><button type="button" class="rs-q" title="${t("rh_btn")}" aria-label="${t("rh_btn")}">?</button></div>
      <div class="rs-fight" hidden><b class="rf-name"></b><i class="rf-bar"><span></span></i><span class="rf-time"></span><small>${t("rf_hint_" + id)}</small></div>
      <div class="rs-help" hidden><div class="rh-body">${helpBody(id)}</div><button type="button" class="btn btn-primary rh-ok">${t("rh_ok")}</button></div>`;
  }
  function refreshHelp() {
    const b = roleGame && roleGame.root.querySelector(".rh-body");
    if (b) b.innerHTML = helpBody(roleGame.id);
  }
  function openHelp() {
    if (!roleGame) return;
    refreshHelp();
    roleGame.root.querySelector(".rs-help").hidden = false;
    roleGame.root.classList.add("helping");
    roleHelp = true;
    roleKeys.clear();
  }
  function closeHelp() {
    if (!roleGame) return;
    roleGame.root.querySelector(".rs-help").hidden = true;
    roleGame.root.classList.remove("helping");
    roleHelp = false;
    if (!state.roleHelp[roleGame.id]) { state.roleHelp[roleGame.id] = true; save(false); }
    setTimeout(fitStage, 60);
  }
  function renderRoleHead() {
    if (!roleGame) return;
    const r = roleGame.root;
    const l = r.querySelector(".rs-lvl");
    if (l) l.textContent = t("rp_lvl", { n: roleLevel(roleGame.id) });
    const x = r.querySelector(".rs-xp span");
    if (x) x.style.width = `${(roleProgress(roleGame.id) * 100).toFixed(1)}%`;
    const s = r.querySelector(".rs-short");
    if (s) { s.hidden = state.shortRole !== roleGame.id; s.title = t("rp_short"); }
  }
  function roleInfo(text) {
    const el = $("roleStage").querySelector(".rs-info");
    if (el && el.textContent !== text) el.textContent = text;
  }
  function roleSay(el, text, kind) {
    el.textContent = text;
    el.className = `rg-msg show ${kind || ""}`;
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.className = "rg-msg"; }, 1400);
  }
  const ratio = m => m.toFixed(2).replace(".", ",");
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  /* ---- Sorter: parcels slide down the chute, swipe each one into its city's cage ---- */
  const POSTCODES = [["30", "31"], ["40"], ["50", "51", "52", "53", "54"]];
  const STREETS = ["ul. Długa", "ul. Krótka", "ul. Polna", "ul. Leśna", "ul. Słoneczna", "ul. Kwiatowa", "ul. Ogrodowa", "ul. Szkolna", "ul. Lipowa", "ul. Brzozowa", "ul. Mickiewicza", "ul. Kościuszki"];
  const SORT_TYPES = ["standard", "standard", "standard", "standard", "fragile", "fragile", "heavy", "heavy", "express"];
  const WAVE_FROM = ["Katowice", "Kraków", "Wrocław", "Gliwice", "Tychy", "Opole"];
  // Какая пачка на вид: фолиопак (мягкий пакет, бывает чёрный), маленькая коробка, огромная или обычная.
  function sgForm(p) {
    if (!p.form) {
      const r = Math.random();
      p.form = p.type === "heavy" ? (r < 0.4 ? "f-huge" : "f-box")
        : p.type !== "standard" ? (r < 0.2 ? "f-sm" : "f-box")
        : r < 0.3 ? (Math.random() < 0.3 ? "f-fp k" : "f-fp") : r < 0.46 ? "f-sm" : r < 0.54 ? "f-huge" : "f-box";
    }
    return p.form;
  }
  function makeSorter(root) {
    root.className = "role-stage rg-sort";
    const range = p => (p.length > 1 ? `${p[0]}–${p[p.length - 1]}` : p[0]);
    root.innerHTML = `${stageHead("sort")}
      <div class="sg-wrap">
        <div class="sg-field">
          <i class="sg-chute"></i>
          <div class="sg-side sg-next"><small>${t("sg_next")}</small><div class="sg-q"></div></div>
          <div class="sg-side sg-stats"><small>${t("sg_acc")}</small><b class="sg-acc">—</b><small>${t("sg_done")}</small><b class="sg-cnt">0</b><b class="sg-wave" hidden>${t("sg_wave_chip")}</b></div>
          <div class="sg-parcel" hidden></div>
          <span class="rg-msg"></span>
        </div>
        <div class="sg-bins">
          ${CAGES.map((c, i) => `<button type="button" class="sg-bin" data-bin="${i}" style="--c:${c.color}"><span class="sg-key">${["←", "↑", "→"][i]}</span><b>${c.city}</b><small>${range(POSTCODES[i])}<span class="sg-x">-xxx</span></small></button>`).join("")}
          <button type="button" class="sg-bin prob" data-bin="3"><span class="sg-key">↓</span><b>${t("sg_problem")}</b><small>???</small></button>
        </div>
      </div>`;
    const field = root.querySelector(".sg-field"), pEl = root.querySelector(".sg-parcel"), msg = root.querySelector(".rg-msg");
    const qEl = root.querySelector(".sg-q"), waveEl = root.querySelector(".sg-wave");
    const g = { cur: null, queue: [], streak: 0, wait: 0.6, ptr: null, wave: 0, waveIn: rand(35, 55) };
    const mult = () => 1 + Math.min(g.streak, 30) * 0.02;
    const fallTime = () => Math.max(1.25, 3.4 - g.streak * 0.05 - (roleLevel("sort") - 1) * 0.1);
    function info() {
      roleInfo(t("sg_streak", { n: g.streak, m: ratio(mult()) }));
      const all = state.shiftSort + state.shiftSortBad;
      root.querySelector(".sg-acc").textContent = all ? `${Math.round(state.shiftSort / all * 100)}%` : "—";
      root.querySelector(".sg-cnt").textContent = fmt(state.shiftSort);
    }
    function makeSpec() {
      const lvl = roleLevel("sort");
      const lost = Math.random() < 0.07;
      const type = lost ? "lost" : pick(SORT_TYPES);
      const bin = lost ? 3 : Math.floor(Math.random() * 3);
      // с 3-го уровня часть этикеток без названия города — только индекс
      const hard = !lost && lvl >= 3 && Math.random() < Math.min(0.6, 0.15 + (lvl - 3) * 0.07 + g.streak * 0.01);
      const code = `${pick(POSTCODES[bin] || ["00"])}-${String(Math.floor(rand(0, 999))).padStart(3, "0")}`;
      return { type, bin, hard, lost, code, street: `${pick(STREETS)} ${Math.floor(rand(1, 120))}` };
    }
    function labelHtml(p) {
      return p.lost
        ? `<i class="sg-lbl"><b>???</b><small>${t("sg_lost_lbl")}</small></i>`
        : `<i class="sg-lbl">${p.hard ? "" : `<b>${CAGES[p.bin].city}</b>`}<span>${p.code}</span><small>${p.street}</small></i>`;
    }
    const color = p => (p.lost || p.hard ? "#9aa0a2" : CAGES[p.bin].color);
    function renderQueue() {
      const n = perk("sort", 2) ? 2 : 1;
      qEl.innerHTML = g.queue.slice(0, n).map(p => `<div class="sg-mini t-${p.type}${p.lost ? " lost" : ""}${p.hard ? " hard" : ""} ${sgForm(p)}" style="--c:${color(p)}">${labelHtml(p)}</div>`).join("");
    }
    function spawn() {
      while (g.queue.length < 3) g.queue.push(makeSpec());
      const p = g.queue.shift();
      const wave = g.wave > 0;
      if (wave) g.wave--;
      g.cur = { ...p, y: 0, wave, dur: fallTime() * (p.type === "express" ? 0.72 : 1) * (wave ? 0.65 : 1) };
      pEl.className = `sg-parcel t-${p.type}${p.lost ? " lost" : ""}${p.hard ? " hard" : ""}${p.again ? " again" : ""} ${sgForm(p)}`;
      pEl.style.setProperty("--c", color(p));
      pEl.style.setProperty("--y", "0");
      const tag = { fragile: '<em class="sg-tag">FRAGILE</em>', heavy: '<em class="sg-tag dark">25 kg</em>', express: '<em class="sg-tag ex">EXPRESS</em>' }[p.type] || "";
      pEl.innerHTML = labelHtml(p) + tag;
      pEl.getAnimations().forEach(a => a.cancel());
      pEl.hidden = false;
      renderQueue();
      if (!g.wave && !wave) { waveEl.hidden = true; field.classList.remove("wave"); }
    }
    function streakLoss() { g.streak = perk("sort", 1) ? Math.floor(g.streak / 2) : 0; }
    function choose(bin) {
      const p = g.cur;
      if (!p || p.flying || !roleLive()) return;
      p.flying = true;
      const ok = bin === p.bin;
      const target = root.querySelector(`.sg-bin[data-bin="${bin}"]`);
      const pr = pEl.getBoundingClientRect(), tr = target.getBoundingClientRect();
      const dx = tr.left + tr.width / 2 - (pr.left + pr.width / 2), dy = tr.top + tr.height / 2 - (pr.top + pr.height / 2);
      const a = pEl.animate([{ translate: "0 0", scale: 1, opacity: 1 }, { translate: `${dx.toFixed(0)}px ${dy.toFixed(0)}px`, scale: 0.35, opacity: 0.2 }], { duration: reduceMotion ? 1 : 200, easing: "ease-in", fill: "forwards" });
      a.onfinish = () => { if (g.cur === null || g.cur === p) pEl.hidden = true; };
      restartClass(target, ok ? "hit" : "bad");
      xsfx("whoosh");
      if (ok) {
        g.streak++;
        state.shiftSort++;
        state.sortDone++;
        state.bestStreak = Math.max(state.bestStreak, g.streak);
        const pp = PARCELS.find(x => x.id === p.type) || PARCELS[0];
        const reward = pp.pay * basePay() * 4 * mult() * (p.wave ? 1.5 : 1) * (p.hard && perk("sort", 0) ? 1.5 : 1) * roleMult("sort");
        roleCredit(p.type, reward, pp.xp, target, pp.pay >= 10 || p.wave);
        roleXpAdd("sort", 1);
        taskEvent("r_sort");
        taskEvent("r_streak", g.streak);
        roleHit(3);
        if (bin < 3) putInCage(CAGES[bin], p.type);   // посылка правда оказывается в клетке на складе
        else { state.fixes++; taskEvent("fix"); }
        playerBend();
        if (g.streak >= 10) taskEvent("combo", g.streak);
        if (g.streak > 0 && g.streak % 10 === 0) roleSay(msg, t("sg_series", { n: g.streak }), "ok");
      } else {
        streakLoss();
        state.complaints++;
        state.shiftSortBad++;
        roleSay(msg, p.bin === 3 ? t("sg_wrong_lost") : t("sg_wrong", { c: CAGES[p.bin].city }), "bad");
        sfx("block");
        bossHeal(2);
      }
      g.cur = null;
      g.wait = g.wave > 0 ? 0.12 : 0.22;
      info();
    }
    // Не успел — посылка не пропадает, а уходит на круг и вернётся чуть позже.
    function miss() {
      const p = g.cur;
      g.cur = null;
      pEl.hidden = true;
      streakLoss();
      state.shiftSortBad++;
      g.queue.splice(1, 0, { type: p.type, bin: p.bin, hard: p.hard, lost: p.lost, code: p.code, street: p.street, again: true });
      g.wait = 0.45;
      roleSay(msg, t("sg_missed"), "warn");
      sfx("block");
      renderQueue();
      info();
    }
    function startWave() {
      g.wave = 8;
      waveEl.hidden = false;
      field.classList.add("wave");
      restartClass(waveEl, "pop");
      roleSay(msg, t("sg_wave", { c: pick(WAVE_FROM) }), "warn");
      sfx("event");
    }
    field.addEventListener("pointerdown", e => {
      g.ptr = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try { field.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
    });
    field.addEventListener("pointerup", e => {
      if (!g.ptr || e.pointerId !== g.ptr.id) return;
      const dx = e.clientX - g.ptr.x, dy = e.clientY - g.ptr.y;
      g.ptr = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      choose(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3));
    });
    field.addEventListener("pointercancel", () => { g.ptr = null; });
    root.querySelectorAll(".sg-bin").forEach(b => b.addEventListener("click", () => choose(+b.dataset.bin)));
    while (g.queue.length < 3) g.queue.push(makeSpec());
    renderQueue();
    info();
    return {
      g,
      frame(dt, live) {
        if (!live) return;
        if (g.wave <= 0 && (g.waveIn -= dt) <= 0) { g.waveIn = rand(45, 75); startWave(); }
        if (g.wave <= 0 && !waveEl.hidden && !(g.cur && g.cur.wave)) { waveEl.hidden = true; field.classList.remove("wave"); }
        if (!g.cur) { if ((g.wait -= dt) <= 0) spawn(); return; }
        if (g.cur.flying) return;
        g.cur.y += dt / g.cur.dur;
        if (g.cur.y >= 1) { miss(); return; }
        pEl.style.setProperty("--y", g.cur.y.toFixed(3));
      },
      key(e, down) {
        const bin = { ArrowLeft: 0, KeyA: 0, Digit1: 0, ArrowUp: 1, KeyW: 1, Digit2: 1, ArrowRight: 2, KeyD: 2, Digit3: 2, ArrowDown: 3, KeyS: 3, Digit4: 3 }[e.code];
        if (bin === undefined) return false;
        if (down && !e.repeat) choose(bin);
        return true;
      }
    };
  }

  /* ---- Unloading: the trailer is several walls deep; take from the top, hold the heavy ones ---- */
  const UL_COLS = 5;
  function makeUnloader(root) {
    root.className = "role-stage rg-unload";
    root.innerHTML = `${stageHead("unload")}
      <div class="ul-wrap">
        <div class="ul-bar"><b class="ul-no"></b><span class="ul-walls"></span><span class="ul-wob" title="${t("ul_wob")}"><small>${t("ul_wob")}</small><i></i><i></i><i></i></span></div>
        <div class="ul-time"><i class="ul-tbar"><span></span></i><span class="ul-ttext"></span></div>
        <div class="ul-dock"><i class="ul-door"><b>57</b></i><i class="dock-post l"></i><i class="dock-post r"></i><div class="ul-trailer"><i class="ul-back"></i><div class="ul-wall"></div><div class="ul-dust"></div><span class="rg-msg"></span><b class="ul-banner" hidden></b></div></div>
      </div>`;
    const trailer = root.querySelector(".ul-trailer"), wall = root.querySelector(".ul-wall"), msg = root.querySelector(".rg-msg"), banner = root.querySelector(".ul-banner");
    const back = root.querySelector(".ul-back"), dust = root.querySelector(".ul-dust");
    trailer.addEventListener("contextmenu", e => e.preventDefault());
    const g = { boxes: [], rows: 5, walls: 2, wall: 1, total: 0, time: 0, par: 0, streak: 0, wob: 0, wobT: 0, hold: null, next: 0, no: state.trailers + 1, between: 0 };
    const mult = () => 1 + Math.min(g.streak, 20) * 0.025;
    const holdTime = () => (perk("unload", 0) ? 0.3 : 0.5);
    const wobDecay = () => (perk("unload", 1) ? 1.75 : 3.5);
    const free = b => !g.boxes.some(o => o !== b && o.row > b.row && o.col < b.col + b.span && b.col < o.col + o.span);
    function boxType(wide) {
      const r = Math.random();
      if (wide) return r < 0.35 ? "heavy" : "standard";
      return r < 0.15 ? "heavy" : r < 0.27 ? "fragile" : r < 0.33 ? "express" : "standard";
    }
    function buildWall() {
      wall.innerHTML = "";
      g.boxes = [];
      // прицеп загружен неровно: у каждой колонки своя высота
      const heights = Array.from({ length: UL_COLS }, () => g.rows - (Math.random() < 0.45 ? Math.floor(rand(1, 3)) : 0));
      for (let row = 0; row < g.rows; row++) {
        for (let col = 0; col < UL_COLS; col++) {
          if (row >= heights[col] || g.boxes.some(b => b.row === row && b.col + b.span > col && b.col <= col)) continue;
          const wide = col < UL_COLS - 1 && row < heights[col + 1] && Math.random() < 0.22 && !g.boxes.some(b => b.row === row && b.col === col + 1);
          g.boxes.push({ row, col, span: wide ? 2 : 1, type: boxType(wide) });
        }
      }
      g.boxes.forEach(b => {
        const el = document.createElement("button");
        el.type = "button";
        const skin = b.type === "standard" ? (Math.random() < 0.2 ? " foil" : Math.random() < 0.08 ? " pink" : "") : "";
        el.className = `ul-box t-${b.type}${b.span > 1 ? " wide" : ""}${skin}`;
        el.style.left = `${b.col / UL_COLS * 100}%`;
        el.style.width = `${b.span / UL_COLS * 100}%`;
        el.style.bottom = `${b.row / g.rows * 100}%`;
        el.style.height = `${100 / g.rows}%`;
        el.innerHTML = b.type === "heavy" ? "<i>25 kg</i>" : b.type === "fragile" ? "<i>FRAGILE</i>" : b.type === "express" ? "<i>EXPRESS</i>" : "<i></i>";
        el.addEventListener("pointerdown", e => press(b, e));
        b.el = el;
        wall.appendChild(el);
      });
      g.total += g.boxes.length;
      g.par += g.boxes.length * 0.7 + 2;          // «золотое» время растёт вместе с прицепом
      back.hidden = g.wall >= g.walls;
      info();
    }
    function newTrailer() {
      g.rows = roleLevel("unload") >= 4 ? 6 : 5;
      g.walls = roleLevel("unload") >= 4 ? 3 : 2;
      g.wall = 1;
      g.total = 0;
      g.par = 0;
      g.time = 0;
      g.no = state.trailers + 1;
      banner.hidden = true;
      buildWall();
      trailer.classList.remove("leaving");
      if (!reduceMotion) restartClass(trailer, "arriving");
      dock57("arrive");
    }
    function info() {
      root.querySelector(".ul-no").textContent = t("ul_trailer", { n: g.no });
      root.querySelector(".ul-walls").textContent = t("ul_wall", { n: g.wall, m: g.walls, b: g.boxes.length });
      root.querySelectorAll(".ul-wob i").forEach((i, k) => i.classList.toggle("on", k < g.wob));
      const gold = g.time <= g.par;
      const bar = root.querySelector(".ul-tbar span");
      bar.style.width = `${clamp(g.time / Math.max(1, g.par), 0, 1) * 100}%`;
      root.querySelector(".ul-time").classList.toggle("over", !gold);
      root.querySelector(".ul-ttext").textContent = gold ? t("ul_gold", { t: mmss(g.time), g: mmss(g.par) }) : t("ul_over", { t: mmss(g.time) });
      roleInfo(t("sg_streak", { n: g.streak, m: ratio(mult()) }));
    }
    function press(b, e) {
      if (!roleLive() || g.next > 0 || g.between > 0 || !g.boxes.includes(b)) return;
      e.preventDefault();
      if (!free(b)) return wobble(b);
      if (b.type === "heavy") {          // тяжёлую надо придержать
        g.hold = { b, t: 0, id: e.pointerId };
        try { b.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        b.el.classList.add("holding");
        b.el.style.setProperty("--p", "0");
        const end = ev => {
          if (!g.hold || g.hold.b !== b || ev.pointerId !== g.hold.id) return;
          g.hold = null;
          b.el.classList.remove("holding");
          roleSay(msg, t("ul_heavy"), "warn");
        };
        b.el.onpointerup = end;
        b.el.onpointercancel = end;
        return;
      }
      take(b);
    }
    function take(b) {
      const i = g.boxes.indexOf(b);
      if (i < 0) return;
      g.boxes.splice(i, 1);
      g.hold = null;
      g.streak++;
      const pp = PARCELS.find(x => x.id === b.type) || PARCELS[0];
      const reward = pp.pay * basePay() * 2.6 * (b.span > 1 ? 1.7 : 1) * mult() * roleMult("unload");
      roleCredit(b.type, reward, pp.xp, b.el, pp.pay >= 10);
      roleXpAdd("unload", 1);
      roleHit(b.span > 1 ? 3 : 2);
      spawnBox(b.type);                 // коробка уезжает по ленте на складе
      inclineBox("i57", b.type);        // и съезжает по наклонной ленте из твоего прицепа
      playerBend();
      dropSound();
      const el = b.el;
      el.classList.remove("holding");
      el.disabled = true;
      const a = el.animate([{ translate: "0 0", opacity: 1 }, { translate: "0 40px", scale: 0.7, opacity: 0 }], { duration: reduceMotion ? 1 : 260, easing: "ease-in", fill: "forwards" });
      a.onfinish = () => el.remove();
      if (!g.boxes.length) wallDone();
      info();
    }
    function wobble(b) {
      g.streak = 0;
      g.wob = Math.min(3, g.wob + 1);
      g.wobT = wobDecay();
      restartClass(wall, "shake");
      restartClass(b.el, "nope");
      sfx("block");
      if (g.wob >= 3) collapse();
      else roleSay(msg, t("ul_blocked"), "bad");
      info();
    }
    function puff(x, y) {
      if (reduceMotion) return;
      for (let k = 0; k < 5; k++) {
        const d = document.createElement("i");
        d.style.left = `${x + rand(-6, 6)}%`;
        d.style.bottom = `${y}%`;
        d.style.setProperty("--dx", `${rand(-28, 28).toFixed(0)}px`);
        d.style.setProperty("--s", rand(0.7, 1.4).toFixed(2));
        dust.appendChild(d);
        setTimeout(() => d.remove(), 900);
      }
    }
    function collapse() {
      g.wob = 0;
      const n = perk("unload", 2) ? 1 : 2;
      const tops = [];
      for (let k = 0; k < n; k++) {
        const cand = g.boxes.filter(o => free(o) && !tops.includes(o));
        if (cand.length) tops.push(pick(cand));
      }
      let broken = 0;
      tops.forEach(b => {
        g.boxes.splice(g.boxes.indexOf(b), 1);
        if (b.type === "fragile") broken++;
        const el = b.el;
        el.disabled = true;
        const a = el.animate([{ translate: "0 0", rotate: "0deg", opacity: 1 }, { translate: `${rand(-30, 30).toFixed(0)}px 160px`, rotate: `${rand(-50, 50).toFixed(0)}deg`, opacity: 0 }], { duration: reduceMotion ? 1 : 600, easing: "ease-in", fill: "forwards" });
        a.onfinish = () => el.remove();
        setTimeout(() => puff((b.col + b.span / 2) / UL_COLS * 100, 0), reduceMotion ? 0 : 420);
      });
      state.complaints += broken;
      roleSay(msg, broken ? t("ul_collapse_glass", { n: tops.length }) : t("ul_collapse", { n: tops.length }), "bad");
      log(t("ul_collapse", { n: tops.length }), "EVENT");
      xsfx("slam");
      setTimeout(() => xsfx("crunch"), 380);
      bossHeal(3);
      if (!g.boxes.length) wallDone();
    }
    // Стена кончилась: дальше следующая (она стояла за ней) или прицеп пуст.
    function wallDone() {
      if (g.wall < g.walls) {
        g.wall++;
        g.between = reduceMotion ? 0.05 : 0.6;
        banner.textContent = t("ul_next_wall", { n: g.wall, m: g.walls });
        banner.hidden = false;
        xsfx("rattle");
        return;
      }
      done();
    }
    function done() {
      const gold = g.time <= g.par;
      const bonus = basePay() * 8 * g.total * (gold ? 1 : 0.5) * roleMult("unload");
      earn(bonus);
      state.trailers++;
      state.shiftTrailers++;
      taskEvent("r_trailer");
      if (gold) { state.goldTrailers++; taskEvent("r_gold"); }
      roleXpAdd("unload", 4 + g.walls);
      const text = t(gold ? "ul_done_gold" : "ul_done", { m: money(bonus), s: mmss(g.time) });
      banner.textContent = text;
      banner.hidden = false;
      banner.classList.toggle("gold", gold);
      log(text, "DONE");
      floatText(`+${money(bonus)}`, trailer, true);
      sfx("achieve");
      checkAchievements();
      g.next = reduceMotion ? 0.3 : 1.8;
      setTimeout(() => { if (roleGame && roleGame.g === g && !reduceMotion) trailer.classList.add("leaving"); }, 1100);
      setTimeout(() => dock57("leave"), 900);
      requestRender();
    }
    newTrailer();
    return {
      g,
      frame(dt, live) {
        if (!live) return;
        if (g.next > 0) { if ((g.next -= dt) <= 0) { g.next = 0; banner.classList.remove("gold"); newTrailer(); } return; }
        if (g.between > 0) {
          if ((g.between -= dt) <= 0) {
            g.between = 0;
            banner.hidden = true;
            buildWall();
            if (!reduceMotion) restartClass(wall, "forward");
          }
          return;
        }
        g.time += dt;
        if (g.wob > 0 && (g.wobT -= dt) <= 0) { g.wob--; g.wobT = wobDecay(); }
        if (g.hold) {
          g.hold.t += dt;
          g.hold.b.el.style.setProperty("--p", Math.min(1, g.hold.t / holdTime()).toFixed(2));
          if (g.hold.t >= holdTime()) take(g.hold.b);
        }
        info();
      }
    };
  }

  /* ---- Pallet truck: top view of the same hall. Top = back wall with the docks, bottom = the front lane.
     Everyone you see on the map really is in the hall: your brigade, colleagues, the foreman and the forklifts. ---- */
  // Схема вузека — весь склад: выгрузка (x 0–100), линия (100–200), отгрузка (200–300). На экране видно 100 единиц.
  const TK = {
    W: 300, H: 60, VIEW: 100,
    rects: [
      { x: 106, y: 30, w: 82, h: 6, kind: "belt" },
      { x: 101.5, y: 10, w: 5, h: 26, kind: "curve" },
      { x: 155.8, y: 28.6, w: 6.4, h: 8.8, kind: "sorter" },
      { x: 192, y: 3, w: 7, h: 8, kind: "fridge" },
      { x: 133, y: 3, w: 12, h: 5, kind: "office" },
      { x: 33.5, y: 3, w: 5, h: 7, kind: "incline" },
      { x: 55.5, y: 3, w: 5, h: 7, kind: "incline" },
      { x: 33.5, y: 10, w: 68, h: 3, kind: "feeder" },
      { x: 203, y: 37, w: 8, h: 3.5, kind: "trolley" },
      { x: 221, y: 9.5, w: 4, h: 3.5, kind: "boxes" }
    ],
    robot: { x: 184, y: 41, r: 2.6 },
    // ворота: выгрузка 55–58, отгрузка 22–26
    udocks: [{ x: 14, n: 55 }, { x: 36, n: 56 }, { x: 58, n: 57 }, { x: 80, n: 58 }],
    docks: [{ x: 212, n: 22 }, { x: 230, n: 23 }, { x: 248, n: 24 }, { x: 266, n: 25 }, { x: 284, n: 26 }],
    cages: [{ x: 126, y: 11 }, { x: 152.5, y: 11 }, { x: 171, y: 11 }],
    // палеты на полу выгрузки: обычные (к ленте) и габарит (в бус)
    inbound: [{ x: 12, y: 37, p: 0 }, { x: 74, y: 35.5, p: 2 }],
    big: { x: 34, y: 32.5, p: 1 },
    beltDrop: { x: 104, y: 40 },
    robotPallet: { x: 192, y: 45 },
    laneY: 51,                 // по этой полосе ездят вузеки склада
    crewFront: 28, crewBack: 14 // люди между лентой (спереди) и клетками (сзади)
  };
  function makeTruck(root) {
    root.className = "role-stage rg-truck";
    root.innerHTML = `${stageHead("truck")}
      <div class="tk-wrap">
        <div class="tk-job"><span class="tk-step"></span><b class="tk-text"></b><span class="tk-time"></span>
          <button type="button" class="tk-horn" title="${t("tr_horn")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h3l7-5v14l-7-5H4z" fill="currentColor"/><path d="M17 9.5q2 2.5 0 5M19.4 7.5q3.6 4.5 0 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>${t("tr_horn")}</span></button></div>
        <div class="tk-box"><canvas class="tk-map"></canvas><span class="rg-msg"></span></div>
        <div class="tk-under"><canvas class="tk-mini" aria-hidden="true"></canvas><button type="button" class="tk-zoom"></button></div>
        <div class="tk-pad">
          <div class="tk-joy"><svg class="tk-arrows" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 7l7 8H43zM50 93l7-8H43zM7 50l8-7v14zM93 50l-8-7v14z"/></svg><i class="tk-knob"></i></div>
          <div class="tk-pad-mid"><b class="tk-fork">${t("tr_fork_empty")}</b><small>${t("tr_pad_hint")}</small></div>
          <button type="button" class="tk-bighorn" aria-label="${t("tr_horn")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h3l7-5v14l-7-5H4z" fill="currentColor"/><path d="M17 9.5q2 2.5 0 5M19.4 7.5q3.6 4.5 0 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>${t("tr_horn")}</span></button>
        </div>
      </div>`;
    const cv = root.querySelector(".tk-map"), ctx = cv.getContext("2d"), mini = root.querySelector(".tk-mini"), mctx = mini.getContext("2d"), msg = root.querySelector(".rg-msg"), hornBtn = root.querySelector(".tk-horn");
    const pad = root.querySelector(".tk-pad"), pj = root.querySelector(".tk-joy"), pk = root.querySelector(".tk-knob"), bigHorn = root.querySelector(".tk-bighorn"), forkEl = root.querySelector(".tk-fork");
    const g = {
      x: 130, y: 48, a: 0, vx: 0, vy: 0, stun: 0, load: null, lift: 0, job: null, joy: null, cam: 80,
      cw: 0, ch: 0, s: 1, bg: null, bumpCool: 0, t: 0, run: 0, horn: 0, hornRing: 0,
      people: [], forks: [], marks: new WeakMap()
    };
    // Масштаб карты: ближе / шире / весь склад. На телефоне по умолчанию «шире».
    const ZOOMS = window.matchMedia("(max-width: 600px)").matches ? [90, 130, 300] : [100, 160, 300];
    const ZNAMES = window.I18N && window.I18N.lang === "pl" ? ["Blisko", "Szerzej", "Cała hala"] : ["Ближе", "Шире", "Весь склад"];
    const zoomBtn = root.querySelector(".tk-zoom");
    let zi = 0;
    try { const sv = parseInt(localStorage.getItem("dpdTkZoom"), 10); zi = sv >= 0 && sv < ZOOMS.length ? sv : (window.innerWidth <= 600 ? 1 : 0); } catch (err) { zi = window.innerWidth <= 600 ? 1 : 0; }
    const applyZoom = () => {
      TK.VIEW = ZOOMS[zi];
      cv.style.aspectRatio = `${TK.VIEW} / ${TK.H}`;
      g.cw = 0; g.ch = 0;   // заставляем карту пересчитать размер и перерисовать фон
      g.cam = clamp(g.x - TK.VIEW / 2, 0, TK.W - TK.VIEW);
      zoomBtn.textContent = ZNAMES[zi];
    };
    zoomBtn.addEventListener("click", () => {
      zi = (zi + 1) % ZOOMS.length;
      try { localStorage.setItem("dpdTkZoom", String(zi)); } catch (err) { /* ignore */ }
      applyZoom();
    });
    applyZoom();
    const dockPt = i => ({ x: TK.docks[i].x, y: 5.5 });
    const dockNo = n => TK.docks.findIndex(d => d.n === n);
    const runMult = () => 1 + Math.min(g.run, 10) * 0.05;
    const mark = el => { let m = g.marks.get(el); if (!m) { m = { say: 0, sayText: "", face: 0, px: null, py: null }; g.marks.set(el, m); } return m; };

    // Где сейчас люди и вузеки на складе — переводим их место в координаты схемы.
    function readHall() {
      const sr = scene.getBoundingClientRect();
      if (!sr.width) { g.people = []; g.forks = []; return; }
      const [front, back] = depthRange();
      const toX = r => clamp(((r.left + r.width / 2) - sr.left) / sr.width * 100, 1, 99);
      const list = [...crew.bots, ...crew.extras].filter(m => !m.dead && m.el.isConnected);
      const people = list.map(m => {
        const r = m.el.getBoundingClientRect();
        if (!r.width) return null;
        const x = toX(r);
        if (x <= 1 || x >= 99) return null;
        const d = clamp(((sr.bottom - r.bottom) / sr.height * 100 - front) / (back - front), 0, 1);
        return { m, el: m.el, look: m.look, x: 100 + x, y: TK.crewFront - d * (TK.crewFront - TK.crewBack) };
      }).filter(Boolean);
      if (crew.foreman && crew.foreman.isConnected) {
        const r = crew.foreman.getBoundingClientRect();
        if (r.width) people.push({ m: null, el: crew.foreman, look: FOREMAN_LOOK, x: 100 + toX(r), y: TK.crewFront - 0.3 * (TK.crewFront - TK.crewBack) });
      }
      // на выгрузке и отгрузке место считаем по ходу человека: зона может быть не на экране
      const zoneMen = [...ul.crew.map(m => [m, 0]), ...(ul.me ? [[ul.me, 0]] : []), ...outCrew.map(m => [m, 200]), ...docks.filter(d => d.busy && !d.busy.dead).map(d => [d.busy, 200])];
      zoneMen.forEach(([m, off]) => {
        if (m.dead || !m.el.isConnected) return;
        const lp = livePos(m);
        people.push({ m: m === ul.me ? null : m, el: m.el, look: m.look || PLAYER_LOOK, x: off + lp.x, y: TK.crewFront - lp.d * (TK.crewFront - TK.crewBack) });
      });
      people.forEach(p => {
        const k = mark(p.el);
        if (k.px !== null && Math.hypot(p.x - k.px, p.y - k.py) > 0.05) k.face = Math.atan2(p.y - k.py, p.x - k.px);
        k.px = p.x; k.py = p.y;
        p.k = k;
      });
      g.people = people;
      g.forks = [...document.querySelectorAll("#forklifts .forklift:not(.mine)")].map(el => {
        const r = el.getBoundingClientRect();
        const k = mark(el);
        const x = 100 + toX(r);
        if (k.px !== null && Math.abs(x - k.px) > 0.02) k.face = x < k.px ? Math.PI : 0;
        k.px = x;
        // чужой вузек рядом с твоим в зале становится полупрозрачным, чтобы не было каши из двух машин
        el.classList.toggle("near-mine", Math.abs(x - g.x) < 15 && Math.abs(TK.laneY - g.y) < 14);
        return { el, x, y: TK.laneY, k };
      });
    }
    function newJob(force) {
      const full = CAGES.map((c, i) => ({ c, i })).filter(o => !o.c.busy && o.c.count >= 2);
      const kind = force || pick(["in", "in", "out", "big", ...(full.length ? ["cage", "cage", "cage"] : [])]);
      let job;
      if (kind === "cage") {          // полная клетка с линии — в отгрузку, к воротам своего города
        const o = full.length ? pick(full) : { i: Math.floor(Math.random() * 3) };
        const i = o.i, di = dockNo(24 + i);
        job = { kind, from: { x: TK.cages[i].x, y: TK.cages[i].y }, to: dockPt(di), text: t("tr_job_cage", { c: CAGES[i].city, d: TK.docks[di].n }), load: "cage", color: CAGES[i].color, dock: di, cage: i };
      } else if (kind === "out") {
        const di = dockNo(22);
        job = { kind, from: TK.robotPallet, to: dockPt(di), text: t("tr_job_out", { d: 22 }), load: "pallet", dock: di };
      } else if (kind === "big") {    // габарит: на ленту не влезает, везём с выгрузки прямо в бус
        const di = dockNo(23);
        job = { kind, from: TK.big, to: dockPt(di), text: t("tr_job_big", { d: 23 }), load: "big", dock: di };
      } else job = { kind: "in", from: pick(TK.inbound), to: TK.beltDrop, text: t("tr_job_in"), load: "pallet" };
      // путь почти всегда идёт в объезд ленты линии
      const around = (a, b) => (a.x > 100 && b.x > 100 && a.x < 190 && b.x < 190 && (a.y < 37) !== (b.y < 37) ? 1 : 0) * Math.min(Math.abs(a.x - 100) + Math.abs(b.x - 100), Math.abs(a.x - 192) + Math.abs(b.x - 192));
      const dist = (a, b) => Math.max(Math.abs(a.x - b.x), around(a, b)) + Math.abs(a.y - b.y) * 1.3;
      job.par = (dist(g, job.from) + dist(job.from, job.to)) / 9 + 5 + (perk("truck", 2) ? 3 : 0);
      job.left = job.par;
      job.phase = "pick";
      job.clean = true;
      g.job = job;
      root.querySelector(".tk-text").textContent = job.text;
      info();
    }
    function info() {
      const j = g.job;
      roleInfo(g.run > 1 ? t("tr_count_run", { n: state.shiftTrips, r: g.run }) : t("tr_count", { n: state.shiftTrips }));
      if (!j) return;
      root.querySelector(".tk-step").textContent = t(j.phase === "pick" ? "tr_pick" : "tr_drop");
      const te = root.querySelector(".tk-time");
      te.textContent = j.left > 0 ? `${Math.ceil(j.left)} ${t("sec_short")}` : t("tr_late");
      te.classList.toggle("late", j.left <= 0);
    }
    function hits(x, y, r) {
      if (x < 1 + r || x > TK.W - 1 - r || y < 3 + r || y > TK.H - 1 - r) return true;
      if (Math.hypot(x - TK.robot.x, y - TK.robot.y) < r + TK.robot.r) return true;
      return TK.rects.some(o => x + r > o.x && x - r < o.x + o.w && y + r > o.y && y - r < o.y + o.h);
    }
    function input() {
      let x = 0, y = 0;
      if (g.joy) { x = g.joy.x; y = g.joy.y; }
      if (roleKeys.has("ArrowLeft") || roleKeys.has("KeyA")) x -= 1;
      if (roleKeys.has("ArrowRight") || roleKeys.has("KeyD")) x += 1;
      if (roleKeys.has("ArrowUp") || roleKeys.has("KeyW")) y -= 1;
      if (roleKeys.has("ArrowDown") || roleKeys.has("KeyS")) y += 1;
      const len = Math.hypot(x, y);
      return len > 1 ? { x: x / len, y: y / len } : { x, y };
    }
    const forks = () => ({ x: g.x + Math.cos(g.a) * 3, y: g.y + Math.sin(g.a) * 3 });
    // Клаксон: кто рядом на складе, отходит в сторону и ждёт, пока проедешь.
    function honk() {
      if (!roleLive() || g.horn > 0) return;
      g.horn = 1.1;
      g.hornRing = 0.5;
      restartClass(hornBtn, "on");
      restartClass(bigHorn, "on");
      xsfx("horn");
      const rad = perk("truck", 1) ? 22 : 14;
      g.people.forEach(p => {
        if (Math.hypot(p.x - g.x, p.y - g.y) > rad) return;
        const text = pick(["OK!", "Już!", "Jadę…"]);
        p.k.say = 1.1; p.k.sayText = text;
        hallSay(p.el, text);
        if (p.m) hallPause(p.m, 1400, p.x >= g.x ? 5 : -5);
      });
    }
    function deliver() {
      const j = g.job;
      state.deliveries++;
      state.shiftTrips++;
      const onTime = j.left > 0;
      g.run = onTime ? g.run + 1 : 0;
      if (j.clean) { state.cleanRun++; state.bestClean = Math.max(state.bestClean, state.cleanRun); }
      const reward = basePay() * 8 * 24 * (onTime ? 1.35 : 1) * (j.clean ? 1.1 : 1) * runMult() * roleMult("truck");
      roleCredit(null, reward, 30, cv, true, 8);
      taskEvent("pallet");
      taskEvent("r_trip");
      taskEvent("r_ontime", g.run);
      roleXpAdd("truck", 5);
      roleHit(12);
      roleSay(msg, onTime ? (g.run > 1 ? t("tr_done_run", { m: money(reward), r: g.run }) : t("tr_done", { m: money(reward) })) : t("tr_done_late", { m: money(reward) }), onTime ? "ok" : "warn");
      // То, что ты привёз, видно на складе.
      if (j.kind === "in" && !reduceMotion) for (let k = 0; k < 4; k++) setTimeout(() => spawnBox(pick(["standard", "standard", "fragile", "heavy"])), k * 420);
      if (j.kind === "out" || j.kind === "big") { state.palletsShipped++; renderSceneInfo(); }
      if (j.kind === "cage") addParked(j.cage, j.count || 0);   // клетка встала у своих ворот в отгрузке
      if (j.from && j.from.p !== undefined) setTimeout(() => zonePallet(j.from.p, true), 5000);
      if (j.dock !== undefined) openOutDock(TK.docks[j.dock].n);   // ворота в отгрузке на секунду открываются
      sfx("buy");
      checkAchievements();
      g.load = null;
      setTimeout(() => { if (roleGame && roleGame.g === g) newJob(); }, 500);
      g.job = null;
    }
    // Груз забрали — на складе его больше нет на старом месте.
    function picked(j) {
      if (j.kind === "cage") { j.count = CAGES[j.cage].count; rollCage(CAGES[j.cage], true); }
      if (j.kind === "out") shipPalletNow();
      if (j.from && j.from.p !== undefined) zonePallet(j.from.p, false);   // палету забрали с пола выгрузки
    }
    function bump(text, p) {
      g.vx = -g.vx * 0.4; g.vy = -g.vy * 0.4;
      g.stun = 0.8;
      g.bumpCool = 1.2;
      if (p) {
        p.k.say = 1.3; p.k.sayText = text;
        hallSay(p.el, text);
        if (p.m) hallPause(p.m, 1300);
      }
      if (g.job) g.job.clean = false;
      state.bumps++;
      if (window.DPDVibe) window.DPDVibe.buzz(80);
      state.cleanRun = 0;
      sfx("block");
      bossHeal(4);
      if (state.bumps === 3) {
        state.safeShifts = 0;
        renderSceneInfo();
        roleSay(msg, t("tr_crash"), "bad");
        toast(t("tr_crash"));
        log(t("tr_crash"), "EVENT");
        sfx("alarm");
      } else roleSay(msg, state.bumps < 3 ? t("tr_bump", { n: 3 - state.bumps }) : t("tr_bump_more"), "bad");
    }
    function step(dt) {
      g.t += dt;
      if (g.bumpCool > 0) g.bumpCool -= dt;
      if (g.horn > 0) g.horn -= dt;
      if (g.hornRing > 0) g.hornRing -= dt;
      g.people.forEach(p => { if (p.k.say > 0) p.k.say -= dt; });
      g.forks.forEach(f => { if (f.k.say > 0) f.k.say -= dt; });
      const v = input();
      const max = (g.load ? 15 : 20) * (perk("truck", 0) ? 1.1 : 1);
      const k = g.stun > 0 ? 0 : 1;
      if (g.stun > 0) g.stun -= dt;
      const ax = v.x * max * k, ay = v.y * max * k;
      const blend = Math.min(1, dt * 7);
      g.vx += (ax - g.vx) * blend;
      g.vy += (ay - g.vy) * blend;
      const r = 2.3;
      const nx = g.x + g.vx * dt;
      if (!hits(nx, g.y, r)) g.x = nx; else g.vx = 0;
      const ny = g.y + g.vy * dt;
      if (!hits(g.x, ny, r)) g.y = ny; else g.vy = 0;
      const sp = Math.hypot(g.vx, g.vy);
      if (sp > 1.5) {                       // кабина плавно поворачивается по ходу
        const want = Math.atan2(g.vy, g.vx);
        let da = want - g.a;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        g.a += da * Math.min(1, dt * 9);
      }
      if (g.bumpCool <= 0 && sp > 3) {
        const f = forks();
        const p = g.people.find(q => Math.hypot(q.x - g.x, q.y - g.y) < 3.4 || Math.hypot(q.x - f.x, q.y - f.y) < 2.4);
        if (p) bump("Ej!", p);
        else {
          const fk = g.forks.find(q => Math.abs(q.x - g.x) < 6 && Math.abs(q.y - g.y) < 3.4);
          if (fk) { fk.k.say = 1.3; fk.k.sayText = "Uważaj!"; bump("Uważaj!", null); }
        }
      }
      const j = g.job;
      if (j) {
        j.left -= dt;
        const target = j.phase === "pick" ? j.from : j.to;
        const f = forks();
        const inside = Math.hypot(f.x - target.x, f.y - target.y) < 4.2 && sp < 10;
        g.lift = inside ? g.lift + dt : Math.max(0, g.lift - dt * 2);
        if (g.lift >= 0.35) {
          g.lift = 0;
          xsfx("hiss");
          if (j.phase === "pick") { j.phase = "drop"; g.load = { kind: j.load, color: j.color }; xsfx("clang"); roleHit(6); picked(j); }
          else deliver();
        }
      }
      syncSceneTruck(sp);
      info();
    }
    // Твой вузек на складе там же, где на схеме: спереди на полосе или за лентой среди людей.
    function syncSceneTruck(sp) {
      const el = $("myTruck");
      if (!el) return;
      const zn = zoneOfX(g.x);
      const behind = g.y < 30;
      const box = zn === "line" ? $(behind ? "crew" : "forklifts") : zn === "unload" ? $(behind ? "crewUnload" : "laneUnload") : $(behind ? "crewOut" : "laneOut");
      if (el.parentNode !== box) box.appendChild(el);
      el.style.left = `${(g.x - ZONE_OFF[zn]).toFixed(2)}%`;
      if (g.zn !== zn) { g.zn = zn; zoneTabs(); }
      if (zn !== zone && !briefing && !brk && performance.now() - zoneManualAt > 5000) setZone(zn);
      if (behind) {
        const [front, back] = depthRange();
        const d = clamp((TK.crewFront - g.y) / (TK.crewFront - TK.crewBack), 0, 1);
        el.style.bottom = `${(front + (back - front) * d).toFixed(2)}%`;
        el.style.scale = (1 - d * 0.17).toFixed(3);
        el.style.zIndex = String(60 - Math.round(d * 40));
      } else { el.style.bottom = ""; el.style.scale = ""; el.style.zIndex = ""; }
      if (Math.abs(g.vx) > 1) el.classList.toggle("left", g.vx < 0);
      el.classList.toggle("loaded", !!g.load);
      el.classList.toggle("moving", sp > 1.5);
    }
    function resize() {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h || (w === g.cw && h === g.ch)) return;
      g.cw = w; g.ch = h;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      g.s = w / TK.VIEW;
      g.dpr = dpr;
      g.bg = drawStatic();
    }
    // Весь склад рисуется один раз; на экране — окно шириной TK.VIEW, оно едет за вузеком.
    function drawStatic() {
      const c = document.createElement("canvas");
      const s = g.s * g.dpr;
      c.width = Math.ceil(TK.W * s); c.height = cv.height;
      const x = c.getContext("2d");
      x.scale(s, s);
      x.lineJoin = "round";
      x.textAlign = "center"; x.textBaseline = "middle";
      const font = n => `700 ${n}px Archivo, Arial, sans-serif`;
      const ink = "#161715";
      // пол
      x.fillStyle = "#8d918b"; x.fillRect(0, 0, TK.W, TK.H);
      x.fillStyle = "#979b95"; x.fillRect(101, 12.5, 98, 17);
      x.fillStyle = "#858983"; x.fillRect(1, 38, TK.W - 2, 21);
      x.strokeStyle = "#81857f"; x.lineWidth = 0.25;
      for (let i = 10; i < TK.W; i += 10) { x.beginPath(); x.moveTo(i, 3); x.lineTo(i, TK.H); x.stroke(); }
      // названия зон на полу
      x.fillStyle = "#00000026"; x.font = `800 6px Archivo, Arial, sans-serif`;
      x.fillText(t("zone_unload").toUpperCase(), 50, 24); x.fillText(t("zone_out").toUpperCase(), 250, 27);
      // жёлтые линии: проходы и полоса вузеков через весь склад
      x.strokeStyle = "#e3c23a"; x.lineWidth = 0.6;
      x.beginPath(); x.moveTo(101, 12.5); x.lineTo(199, 12.5); x.stroke();
      x.beginPath(); x.moveTo(1, 38); x.lineTo(TK.W - 1, 38); x.stroke();
      x.beginPath(); x.moveTo(201, 16); x.lineTo(TK.W - 1, 16); x.stroke();
      x.setLineDash([2, 1.6]); x.lineWidth = 0.4;
      x.beginPath(); x.moveTo(4, TK.laneY + 3.6); x.lineTo(TK.W - 4, TK.laneY + 3.6); x.stroke();
      x.beginPath(); x.moveTo(4, TK.laneY - 3.6); x.lineTo(TK.W - 4, TK.laneY - 3.6); x.stroke();
      x.setLineDash([]);
      // граница зон — тонкий пунктир, это один зал
      x.strokeStyle = "#ffffff59"; x.lineWidth = 0.3; x.setLineDash([1, 1.4]);
      [100, 200].forEach(zx => { x.beginPath(); x.moveTo(zx, 3); x.lineTo(zx, TK.H - 1); x.stroke(); });
      x.setLineDash([]);
      // стены
      x.fillStyle = "#3a3d3b"; x.fillRect(0, 0, TK.W, 3); x.fillRect(0, 0, 1, TK.H); x.fillRect(TK.W - 1, 0, 1, TK.H); x.fillRect(0, TK.H - 1, TK.W, 1);
      const door = (d, code) => {
        x.fillStyle = "#d9dcd6"; x.fillRect(d.x - 6, 0.6, 12, 2.6);
        x.fillStyle = "#24408a"; x.fillRect(d.x - 6, 2.9, 12, 0.5);
        x.fillStyle = ink; x.font = font(3); x.fillText(String(d.n), d.x, 2);
        x.strokeStyle = "#1616154d"; x.lineWidth = 0.3; x.strokeRect(d.x - 6, 3.2, 12, 5);
        [d.x - 7.1, d.x + 6.3].forEach(px => { x.fillStyle = "#f2cd1d"; x.fillRect(px, 3.3, 0.8, 0.8); x.strokeStyle = ink; x.lineWidth = 0.15; x.strokeRect(px, 3.3, 0.8, 0.8); });
        if (code) { x.fillStyle = "#e3c23acc"; x.font = font(1.5); x.fillText(code, d.x, 9.4); }
      };
      const CODES = { 22: "A0542", 23: "A0543", 24: "A0545", 25: "A0546", 26: "A0647" };
      TK.udocks.forEach(d => door(d, ""));
      TK.docks.forEach(d => door(d, CODES[d.n]));
      const roller = (r, vertical) => {
        x.fillStyle = "#c8252f"; x.fillRect(r.x, r.y, r.w, r.h);
        x.fillStyle = "#c3c7c9"; x.fillRect(r.x + 0.6, r.y + 0.6, r.w - 1.2, r.h - 1.2);
        x.strokeStyle = "#9da3a5"; x.lineWidth = 0.3;
        if (vertical) for (let i = r.y + 1.5; i < r.y + r.h - 0.6; i += 1.5) { x.beginPath(); x.moveTo(r.x + 0.6, i); x.lineTo(r.x + r.w - 0.6, i); x.stroke(); }
        else for (let i = r.x + 1.5; i < r.x + r.w - 0.6; i += 1.5) { x.beginPath(); x.moveTo(i, r.y + 0.6); x.lineTo(i, r.y + r.h - 0.6); x.stroke(); }
      };
      const box = (r, fill, label) => {
        x.fillStyle = fill; x.fillRect(r.x, r.y, r.w, r.h); x.strokeStyle = ink; x.lineWidth = 0.35; x.strokeRect(r.x, r.y, r.w, r.h);
        if (label) { x.fillStyle = "#fff"; x.font = font(1.5); x.fillText(label, r.x + r.w / 2, r.y + r.h / 2); }
      };
      const R = k => TK.rects.filter(o => o.kind === k);
      // выгрузка: наклонные ленты из прицепов и сборная лента на линию
      R("incline").forEach(r => { x.fillStyle = "#2c3134"; x.fillRect(r.x, r.y, r.w, r.h); x.fillStyle = "#c8252f"; x.fillRect(r.x, r.y, 0.6, r.h); x.fillRect(r.x + r.w - 0.6, r.y, 0.6, r.h); });
      R("feeder").forEach(r => roller(r));
      R("curve").forEach(r => roller(r, true));
      // линия: лента, скан в начале, сортер, бюро, автомат
      const b = R("belt")[0];
      roller(b);
      x.fillStyle = ink; x.fillRect(108, 29, 3.2, 8);
      x.fillStyle = "#f3d23b"; for (let i = 0; i < 4; i++) x.fillRect(108, 29 + i * 2, 3.2, 1);
      const so = R("sorter")[0];
      x.fillStyle = "#b5262f"; x.fillRect(so.x, so.y, so.w, so.h); x.strokeStyle = ink; x.lineWidth = 0.4; x.strokeRect(so.x, so.y, so.w, so.h);
      x.fillStyle = ink; x.font = font(2.2);
      x.fillText("SCAN", 109.6, 39.6); x.fillText("SORT", so.x + so.w / 2, 39.6);
      box(R("office")[0], "#e9ecea"); x.fillStyle = "#3a3d3b"; x.font = font(1.4); x.fillText("BIURO", 139, 5.5);
      box(R("fridge")[0], "#c8252f", "ENERGY");
      // робот-паллетайзер
      x.fillStyle = "#3a4248"; x.beginPath(); x.arc(TK.robot.x, TK.robot.y, TK.robot.r, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#e07b2a"; x.lineWidth = 1.3; x.beginPath(); x.moveTo(TK.robot.x, TK.robot.y); x.lineTo(TK.robot.x + 3.2, TK.robot.y + 2.4); x.stroke();
      // отгрузка: тележка и коробки, коды мест на полу
      box(R("trolley")[0], "#2f5fb4"); box(R("boxes")[0], "#c4935c");
      x.fillStyle = "#e3c23a99"; x.font = font(3.2);
      x.fillText("A0542", 222, 31); x.fillText("546", 250, 31); x.fillText("A0647", 278, 31);
      return c;
    }
    function drawPallet(x, cx, cy, kind, color, fill) {
      x.save(); x.translate(cx, cy);
      x.lineWidth = 0.3; x.strokeStyle = "#161715";
      if (kind === "cage") {
        x.fillStyle = "#e3e5e2"; x.fillRect(-2.6, -2.6, 5.2, 5.2);
        x.strokeStyle = "#7d8285";
        for (let i = -2; i <= 2; i += 1.3) { x.beginPath(); x.moveTo(i, -2.6); x.lineTo(i, 2.6); x.stroke(); x.beginPath(); x.moveTo(-2.6, i); x.lineTo(2.6, i); x.stroke(); }
        const f = fill === undefined ? 0.7 : fill;
        if (f > 0) { x.fillStyle = "#c4935c"; x.fillRect(-2.2, 2.2 - 4.4 * f, 4.4, 4.4 * f); }
        x.fillStyle = color || "#e52b3c"; x.fillRect(-2.6, -2.9, 5.2, 0.8);
        x.strokeStyle = "#161715"; x.strokeRect(-2.6, -2.6, 5.2, 5.2);
      } else if (kind === "big") {
        x.fillStyle = "#a87645"; x.fillRect(-3.2, -3.2, 6.4, 6.4); x.strokeRect(-3.2, -3.2, 6.4, 6.4);
        x.fillStyle = "#d9c3a0"; x.fillRect(-2.8, -2.8, 5.6, 5.6); x.strokeRect(-2.8, -2.8, 5.6, 5.6);
        x.strokeStyle = "#ffffffaa"; x.lineWidth = 0.35; x.beginPath(); x.moveTo(-2.6, -1); x.lineTo(2.6, -2.2); x.moveTo(-2.6, 1.6); x.lineTo(2.6, 0.4); x.stroke();
        x.fillStyle = "#e5e8e9"; x.fillRect(-2, -0.4, 1.6, 1.1); x.strokeStyle = "#161715"; x.lineWidth = 0.2; x.strokeRect(-2, -0.4, 1.6, 1.1);
      } else {
        x.fillStyle = "#a87645"; x.fillRect(-2.5, -2.5, 5, 5); x.strokeRect(-2.5, -2.5, 5, 5);
        x.fillStyle = "#c4935c"; x.fillRect(-2.1, -2.1, 2, 2); x.fillRect(0.1, -2.1, 2, 2); x.fillRect(-2.1, 0.1, 4.2, 2);
        x.strokeRect(-2.1, -2.1, 2, 2); x.strokeRect(0.1, -2.1, 2, 2); x.strokeRect(-2.1, 0.1, 4.2, 2);
        x.fillStyle = "#e5e8e9"; x.fillRect(-1.6, 0.6, 1.1, 0.7);
      }
      x.restore();
    }
    function bubble(x, px, py, text) {
      const w = Math.max(6, text.length * 1.25 + 2);
      x.fillStyle = "#fff"; x.strokeStyle = "#161715"; x.lineWidth = 0.3;
      x.fillRect(px - w / 2, py - 6.4, w, 3); x.strokeRect(px - w / 2, py - 6.4, w, 3);
      x.fillStyle = text === "Ej!" || text === "Uważaj!" ? "#c8252f" : "#1f7a45";
      x.font = `800 2px Archivo, Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(text, px, py - 4.9);
    }
    function drawPerson(x, p) {
      x.save(); x.translate(p.x, p.y);
      x.fillStyle = "#00000030"; x.beginPath(); x.ellipse(0.3, 0.4, 1.7, 1.5, 0, 0, Math.PI * 2); x.fill();
      x.rotate((p.k.face || 0) + Math.PI / 2);
      x.fillStyle = (p.look && (p.look.vest || p.look.top)) || "#f26a1f"; x.strokeStyle = "#161715"; x.lineWidth = 0.3;
      x.beginPath(); x.ellipse(0, 0, 1.6, 1, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = (p.look && p.look.hair) || "#2b211b"; x.beginPath(); x.arc(0, 0, 0.75, 0, Math.PI * 2); x.fill(); x.stroke();
      x.restore();
      if (p.k.say > 0 && p.k.sayText) bubble(x, p.x, p.y, p.k.sayText);
    }
    function drawTruckAt(x, px, py, a, me, load) {
      x.save(); x.translate(px, py);
      x.fillStyle = "#00000033"; x.beginPath(); x.ellipse(0.6, 0.6, 4.2, 2.6, a, 0, Math.PI * 2); x.fill();
      x.rotate(a);
      x.lineWidth = 0.32; x.strokeStyle = "#161715";
      x.fillStyle = "#b9bec0"; x.fillRect(0.4, -1.6, 5.4, 0.9); x.fillRect(0.4, 0.7, 5.4, 0.9);
      x.strokeRect(0.4, -1.6, 5.4, 0.9); x.strokeRect(0.4, 0.7, 5.4, 0.9);
      if (load) drawPallet(x, 3.2, 0, load.kind, load.color);
      x.fillStyle = "#f26a1f"; x.fillRect(-3.4, -1.9, 3.9, 3.8); x.strokeRect(-3.4, -1.9, 3.9, 3.8);
      x.fillStyle = "#232628"; x.fillRect(-3.4, -1.9, 1.3, 3.8);
      x.fillStyle = me ? "#e9c548" : "#f26a1f"; x.beginPath(); x.arc(-4.6, 0, 1.15, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = "#3a2a20"; x.beginPath(); x.arc(-4.6, 0, 0.6, 0, Math.PI * 2); x.fill();
      if (me) { x.fillStyle = "#e52b3c"; x.fillRect(-4.9, -1.05, 0.6, 0.45); x.fillRect(-4.9, 0.6, 0.6, 0.45); }
      x.restore();
    }
    // Стрелка у вузека показывает, куда ехать, если цель далеко.
    function drawArrow(x, tg) {
      const dx = tg.x - g.x, dy = tg.y - g.y, d = Math.hypot(dx, dy);
      if (d < 10) return;
      const a = Math.atan2(dy, dx);
      x.save(); x.translate(g.x + Math.cos(a) * 7.5, g.y + Math.sin(a) * 7.5); x.rotate(a);
      x.fillStyle = g.job.phase === "pick" ? "#f3d23b" : "#3fd06b"; x.strokeStyle = "#161715"; x.lineWidth = 0.3;
      x.beginPath(); x.moveTo(1.8, 0); x.lineTo(-1.1, -1.4); x.lineTo(-0.5, 0); x.lineTo(-1.1, 1.4); x.closePath(); x.fill(); x.stroke();
      x.restore();
    }
    function draw() {
      resize();
      if (!g.bg) return;
      const s = g.s * g.dpr;
      // окно едет за вузеком плавно и не выходит за стены
      const want = clamp(g.x - TK.VIEW / 2, 0, TK.W - TK.VIEW);
      g.cam += (want - g.cam) * Math.min(1, 0.18 + Math.abs(want - g.cam) / 60);
      if (Math.abs(want - g.cam) < 0.02) g.cam = want;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(g.bg, -Math.round(g.cam * s), 0);
      ctx.setTransform(s, 0, 0, s, -g.cam * s, 0);
      const j = g.job;
      // клетки линии стоят там же, где в зале, и так же заполнены
      TK.cages.forEach((p, i) => {
        const c = CAGES[i];
        if (c.busy || (j && j.kind === "cage" && j.cage === i && j.phase === "drop")) return;
        drawPallet(ctx, p.x, p.y, "cage", c.color, clamp((c.count || 0) / CAGE_SIZE, 0, 1));
      });
      // полные клетки в отгрузке, у ворот 24–26
      PARKED.forEach((P, i) => { if (P.count) drawPallet(ctx, TK.docks[dockNo(24 + i)].x, 12.5, "cage", P.color, clamp(P.count / (CAGE_SIZE * 2), 0.2, 1)); });
      // палеты на полу выгрузки
      TK.inbound.forEach(o => { if (zonePal[o.p] && !(j && j.phase === "drop" && j.from === o)) drawPallet(ctx, o.x, o.y, "pallet"); });
      if (zonePal[TK.big.p] && !(j && j.phase === "drop" && j.from === TK.big)) drawPallet(ctx, TK.big.x, TK.big.y, "big");
      if (j && j.phase === "pick" && j.kind === "out") drawPallet(ctx, j.from.x, j.from.y, j.load, j.color);
      if (j) {
        const tg = j.phase === "pick" ? j.from : j.to;
        const pulse = 4.4 + Math.sin(g.t * 6) * 0.6;
        ctx.strokeStyle = j.phase === "pick" ? "#f3d23b" : "#3fd06b"; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(tg.x, tg.y, pulse, 0, Math.PI * 2); ctx.stroke();
        if (g.lift > 0) {
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.arc(tg.x, tg.y, 2.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, g.lift / 0.35)); ctx.stroke();
        }
      }
      if (g.hornRing > 0) {
        const k = 1 - g.hornRing / 0.5, rad = (perk("truck", 1) ? 22 : 14) * k;
        ctx.globalAlpha = 0.6 * (1 - k);
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.arc(g.x, g.y, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const inView = px => px > g.cam - 8 && px < g.cam + TK.VIEW + 8;
      g.people.forEach(p => { if (inView(p.x)) drawPerson(ctx, p); });
      g.forks.forEach(f => { if (!inView(f.x)) return; drawTruckAt(ctx, f.x, f.y, f.k.face || 0, false, null); if (f.k.say > 0) bubble(ctx, f.x, f.y, f.k.sayText); });
      drawTruckAt(ctx, g.x, g.y, g.a, true, g.load);
      if (j) drawArrow(ctx, j.phase === "pick" ? j.from : j.to);
      if (g.joy && g.joy.o) {
        const o = { x: g.joy.o.x + g.cam, y: g.joy.o.y };
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.arc(o.x, o.y, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#f3d23b";
        ctx.beginPath(); ctx.arc(o.x + g.joy.x * 6, o.y + g.joy.y * 6, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      // цель за краем экрана — стрелка у края
      if (j) {
        const tg = j.phase === "pick" ? j.from : j.to;
        if (tg.x < g.cam + 2 || tg.x > g.cam + TK.VIEW - 2) {
          const left = tg.x < g.cam;
          const ex = left ? g.cam + 3.2 : g.cam + TK.VIEW - 3.2, ey = clamp(tg.y, 8, TK.H - 6);
          ctx.save(); ctx.translate(ex, ey); if (left) ctx.scale(-1, 1);
          ctx.fillStyle = j.phase === "pick" ? "#f3d23b" : "#3fd06b"; ctx.strokeStyle = "#161715"; ctx.lineWidth = 0.35;
          ctx.beginPath(); ctx.moveTo(2.4, 0); ctx.lineTo(-1.6, -2.6); ctx.lineTo(-1.6, 2.6); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
      drawMini(j);
    }
    // Мини-карта всего склада: три зоны, окно камеры, ты и цель. Отдельной полоской под схемой, чтобы не закрывать дорогу.
    function drawMini(j) {
      const w = mini.clientWidth, h = mini.clientHeight;
      if (!w || !h) return;
      const pw = Math.round(w * g.dpr), ph = Math.round(h * g.dpr);
      if (mini.width !== pw || mini.height !== ph) { mini.width = pw; mini.height = ph; }
      const x = mctx;
      x.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      x.clearRect(0, 0, w, h);
      const mx = 4, mw = w - mx * 2, my = 11, mh = h - my - 1;
      x.fillStyle = "#1d2022"; x.fillRect(mx - 2, my - 1, mw + 4, mh + 2);
      ["#4d524f", "#646965", "#4d524f"].forEach((col, i) => { x.fillStyle = col; x.fillRect(mx + i * mw / 3, my, mw / 3 - (i < 2 ? 1 : 0), mh); });
      x.strokeStyle = "#f1f1eacc"; x.lineWidth = 1; x.fillStyle = "#ffffff1c";
      const vx = mx + g.cam / TK.W * mw, vw = Math.min(1, TK.VIEW / TK.W) * mw;
      x.fillRect(vx, my, vw, mh); x.strokeRect(vx + 0.5, my + 0.5, vw - 1, mh - 1);
      x.fillStyle = "#f1f1ea"; x.font = "700 10px Inter, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      ["unload", "line", "out"].forEach((z, i) => x.fillText(t("zone_" + z), mx + (i + 0.5) * mw / 3, my + mh / 2 + 0.5));
      const dot = (wx, col, r) => { x.fillStyle = col; x.strokeStyle = "#161715"; x.lineWidth = 1.5; x.beginPath(); x.arc(mx + clamp(wx / TK.W, 0, 1) * mw, 6, r, 0, Math.PI * 2); x.fill(); x.stroke(); };
      if (j) { const tg = j.phase === "pick" ? j.from : j.to; dot(tg.x, j.phase === "pick" ? "#f3d23b" : "#3fd06b", 4.5); }
      dot(g.x, "#ffffff", 3.6);
    }
    const toMap = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * TK.VIEW, y: (e.clientY - r.top) / r.height * TK.H }; };
    const padOn = () => pad.offsetParent !== null;
    cv.addEventListener("pointerdown", e => {
      if (!roleLive()) return;
      if (e.pointerType !== "mouse" && padOn()) return;   // на телефоне рулим джойстиком под схемой
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      g.joy = { id: e.pointerId, o: toMap(e), x: 0, y: 0 };
    });
    cv.addEventListener("pointermove", e => {
      if (!g.joy || e.pointerId !== g.joy.id) return;
      const p = toMap(e);
      let dx = (p.x - g.joy.o.x) / 6, dy = (p.y - g.joy.o.y) / 6;
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      g.joy.x = dx; g.joy.y = dy;
    });
    const endJoy = e => { if (g.joy && !g.joy.pad && e.pointerId === g.joy.id) g.joy = null; };
    cv.addEventListener("pointerup", endJoy);
    cv.addEventListener("pointercancel", endJoy);
    hornBtn.addEventListener("click", honk);
    // Джойстик под схемой: палец не закрывает вузек. Чем дальше тянешь, тем быстрее едет.
    const padMove = e => {
      const r = pj.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * 0.33, len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      pk.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      let x = dx / max, y = dy / max;
      if (Math.hypot(x, y) < 0.14) { x = 0; y = 0; }   // мёртвая зона, чтобы вузек не полз сам
      g.joy = { id: e.pointerId, pad: true, x, y };
    };
    const padEnd = e => {
      if (e && g.joy && g.joy.pad && e.pointerId !== g.joy.id) return;
      if (g.joy && g.joy.pad) g.joy = null;
      pj.classList.remove("held");
      pk.style.transform = "";
    };
    pj.addEventListener("pointerdown", e => {
      if (!roleLive()) return;
      e.preventDefault();
      try { pj.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      pj.classList.add("held");
      padMove(e);
    });
    pj.addEventListener("pointermove", e => { if (g.joy && g.joy.pad && e.pointerId === g.joy.id) padMove(e); });
    pj.addEventListener("pointerup", padEnd);
    pj.addEventListener("pointercancel", padEnd);
    pj.addEventListener("contextmenu", e => e.preventDefault());
    bigHorn.addEventListener("pointerdown", e => { e.preventDefault(); honk(); });
    bigHorn.addEventListener("click", e => { if (e.detail === 0) honk(); });   // клавиатура / экранный диктор
    let forkShown = null;
    newJob();
    return {
      g,
      newJob,
      frame(dt, live) {
        readHall();
        if (live) step(dt);
        else { if (g.joy && g.joy.pad) padEnd(); g.joy = null; if (!roleKeys.size) { g.vx = 0; g.vy = 0; } syncSceneTruck(0); }
        if (forkShown !== !!g.load) { forkShown = !!g.load; forkEl.textContent = t(forkShown ? "tr_fork_full" : "tr_fork_empty"); forkEl.classList.toggle("full", forkShown); }
        draw();
      },
      key(e, down) {
        if (e.code === "Space" || e.code === "KeyH" || e.code === "KeyE") { if (down && !e.repeat) honk(); return true; }
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS"].includes(e.code)) return false;
        if (down) roleKeys.add(e.code); else roleKeys.delete(e.code);
        return true;
      },
      stop() { const el = $("myTruck"); if (el) el.classList.remove("moving"); }
    };
  }

  /* ---- 1.31: экономная графика. На телефонах (и если кадров мало) — без наклона, ролики стоят,
     ноги и колёса двигаются рывками в 3 кадра, полоски прогресса без плавной анимации. ---- */
  const LITE_AUTO = (window.matchMedia && matchMedia("(pointer: coarse)").matches) || (navigator.hardwareConcurrency || 8) <= 2;
  let liteSlow = false;                                  // «Авто» само включило экономную: кадров меньше 40
  const isLite = () => document.documentElement.classList.contains("lite");
  // Графика — настройка этого устройства, в сохранение и облако не попадает.
  const gfxPref = () => { try { const g = localStorage.getItem("dpd-gfx"); return ["auto", "lite", "full"].includes(g) ? g : "auto"; } catch (e) { return "auto"; } };
  function applyGfx() {
    const g = gfxPref();
    const lite = g === "lite" || (g === "auto" && (LITE_AUTO || liteSlow));
    document.documentElement.classList.toggle("lite", lite);
    if (lite) scene.style.setProperty("--par", "0");
  }
  // «Авто» на компьютере: первые полминуты считаем кадры, и если их мало — переходим на экономную.
  function gfxWatch() {
    if (reduceMotion || gfxPref() !== "auto" || isLite()) return;
    let n = 0, t0 = 0, slow = 0, rounds = 0;
    const tick = t => {
      if (document.hidden || !scene.offsetParent) { t0 = 0; n = 0; return requestAnimationFrame(tick); }
      if (!t0) t0 = t;
      n++;
      if (t - t0 >= 4000) {
        const fps = n * 1000 / (t - t0);
        slow = fps < 40 ? slow + 1 : 0;
        rounds++; n = 0; t0 = t;
        if (slow >= 2) { liteSlow = true; applyGfx(); return; }
        if (rounds >= 6) return;
      }
      requestAnimationFrame(tick);
    };
    setTimeout(() => requestAnimationFrame(tick), 6000);
  }
  // Сцену не видно (прокрутили вниз) — её анимации стоят и не грузят телефон.
  function watchSceneVisible() {
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver(([en]) => scene.classList.toggle("offscreen", !en.isIntersecting), { threshold: 0 }).observe(scene);
  }

  /* ---- Parallax: far layers move less than near ones (mouse on a computer, tilt on Android) ---- */
  function initParallax() {
    if (reduceMotion) return;
    let target = 0, cur = 0, raf = 0;
    const apply = () => {
      raf = 0;
      cur += (target - cur) * 0.16;
      scene.style.setProperty("--par", cur.toFixed(3));
      if (Math.abs(target - cur) > 0.003) raf = requestAnimationFrame(apply);
    };
    const set = v => { if (isLite()) return; target = clamp(v, -1, 1); if (!raf) raf = requestAnimationFrame(apply); };
    scene.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = scene.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width - 0.5) * 2);
    });
    scene.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") set(0); });
    // На iPhone наклон требует отдельного разрешения — не спрашиваем, там сцена просто стоит.
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") {
      window.addEventListener("deviceorientation", e => { if (typeof e.gamma === "number" && !document.hidden) set(e.gamma / 25); });
    }
  }

  /* ---- Kitchen: walk around with a joystick or the arrow keys, vending machine, tree ---- */
  const kw = { el: null, x: 50, y: 5, raf: 0, last: 0, joy: null, near: "", moved: false, treeSaid: false, sayTimer: 0 };
  const keysDown = new Set();
  const MOVE_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS"];
  function spawnWalker() {
    stopWalker();
    const el = document.createElement("div");
    el.className = "crew-member k-walker face-left";
    el.innerHTML = `<div class="cm-inner">${workerSVG(PLAYER_LOOK)}</div>`;
    const tag = document.createElement("b");
    tag.className = "you-tag";
    tag.textContent = nm();
    el.appendChild(tag);
    $("kRoom").appendChild(el);
    Object.assign(kw, { el, x: 50, y: 5, near: "", moved: false, treeSaid: false });
    placeWalker();
    $("kHint").hidden = false;
    $("kTree").classList.toggle("opened", state.giftDone);
    kw.last = performance.now();
    kw.raf = requestAnimationFrame(walkFrame);
  }
  function stopWalker() {
    cancelAnimationFrame(kw.raf);
    clearTimeout(kw.sayTimer);
    if (kw.el) kw.el.remove();
    kw.el = null;
    kw.joy = null;
    kw.near = "";
    keysDown.clear();
    $("kKnob").style.transform = "";
    $("kMenu").hidden = true;
    $("kGift").hidden = true;
  }
  function placeWalker() {
    const el = kw.el;
    el.style.left = `${kw.x}%`;
    el.style.bottom = `${kw.y}%`;
    el.style.scale = (1 - (kw.y - 2) / 12 * 0.1).toFixed(3);   // чуть дальше от зрителя — чуть меньше
  }
  function walkInput() {
    let x = 0, y = 0;
    if (kw.joy) { x = kw.joy.x; y = kw.joy.y; }
    if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) x -= 1;
    if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) x += 1;
    if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) y += 1;
    if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) y -= 1;
    const len = Math.hypot(x, y);
    return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }
  function walkFrame(ts) {
    if (!brk || !kw.el) return;
    const dt = Math.min(0.05, Math.max(0, (ts - kw.last) / 1000));
    kw.last = ts;
    const room = $("kitchen");
    const W = room.clientWidth || 600, H = room.clientHeight || 320;
    const v = walkInput();
    const moving = Math.hypot(v.x, v.y) > 0.15;
    if (moving) {
      kw.x = clamp(kw.x + v.x * 150 * dt / W * 100, 3, 97);
      kw.y = clamp(kw.y + v.y * 55 * dt / H * 100, 2, 14);
      if (Math.abs(v.x) > 0.15) kw.el.classList.toggle("face-left", v.x < 0);
      placeWalker();
      if (!kw.moved) { kw.moved = true; $("kHint").hidden = true; }
    }
    kw.el.classList.toggle("walking", moving);
    checkNear();
    kw.raf = requestAnimationFrame(walkFrame);
  }
  // Границы предмета в процентах ширины кухни.
  function roomSpan(el) {
    const k = $("kitchen").getBoundingClientRect(), r = el.getBoundingClientRect();
    return k.width ? [(r.left - k.left) / k.width * 100, (r.right - k.left) / k.width * 100] : [0, 0];
  }
  function checkNear() {
    const v = roomSpan($("kVend")), tr = roomSpan($("kTree"));
    const near = kw.x > v[0] - 3 && kw.x < v[1] + 3 ? "vend" : kw.x > tr[0] - 2 ? "tree" : "";
    if (near === kw.near) return;
    kw.near = near;
    $("kMenu").hidden = near !== "vend";
    if (near === "vend") renderVend();
    $("kGift").hidden = !(near === "tree" && !state.giftDone);
    if (near === "tree" && !kw.treeSaid) { kw.treeSaid = true; walkerSay(t("tree_say")); }
  }
  function walkerSay(text) {
    if (!kw.el) return;
    kw.el.querySelectorAll(".chat").forEach(c => c.remove());
    const el = document.createElement("span");
    el.className = "chat";
    el.textContent = text;
    kw.el.appendChild(el);
    clearTimeout(kw.sayTimer);
    kw.sayTimer = setTimeout(() => el.remove(), 2400);
  }
  // Гирлянда на стене: два провиса, лампочки мигают по очереди.
  function buildGarland() {
    const g = $("kGarland");
    if (g.childElementCount) return;
    g.innerHTML = '<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 0Q25 16 50 0Q75 16 100 0" fill="none" stroke="#1b1c1a" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>';
    const cols = ["#d8262f", "#f3d23b", "#3fa36b", "#4f8fd6"];
    let n = 0;
    [0, 50].forEach(x0 => {
      for (let i = 1; i <= 8; i++) {
        const tt = i / 9;
        const b = document.createElement("i");
        b.style.left = `${x0 + 50 * tt}%`;
        b.style.top = `${32 * tt * (1 - tt) - 1}px`;
        b.style.background = cols[n % cols.length];
        b.className = n % 2 ? "b" : "a";
        g.appendChild(b);
        n++;
      }
    });
  }
  const VEND = {
    energy: { price: 4.99, key: "energyBuff", say: "say_energy", no: "vend_enough", name: "vend_energy" },
    bun: { price: 3.5, key: "bunBuff", say: "say_bun", no: "vend_full", name: "vend_bun" }
  };
  function renderVend() {
    $("kMenu").querySelectorAll("[data-item]").forEach(b => {
      const v = VEND[b.dataset.item];
      b.classList.toggle("sold", !!state[v.key]);
      b.querySelector("small").textContent = state[v.key] ? t("vend_sold") : t(v.name + "_fx");
    });
  }
  function vendBuy(item) {
    const v = VEND[item];
    if (!v || !brk) return;
    if (state[v.key]) { walkerSay(t(v.no)); return; }
    if (state.money < v.price) { walkerSay(t("vend_nomoney")); sfx("block"); return; }
    state.money -= v.price;
    state[v.key] = true;
    const drop = document.createElement("i");
    drop.className = `kv-drop ${item}`;
    $("kTray").appendChild(drop);
    setTimeout(() => drop.remove(), 1700);
    if (kw.el && item === "energy") {
      const el = kw.el;
      setTimeout(() => { el.classList.add("drinking"); setTimeout(() => el.classList.remove("drinking"), 1500); }, 700);
    }
    walkerSay(t(v.say));
    log(t("log_vend", { item: t(v.name) }), "OK");
    xsfx("vend");
    renderVend();
    requestRender();
    save(false);
  }
  function openGift() {
    if (!brk || state.giftDone) return;
    state.giftDone = true;
    const g = pick(t("gift_items").split("|"));
    const m = Math.round(taskReward() * 0.6);
    earn(m);
    addXP(20);
    $("kTree").classList.add("opened");
    $("kGift").hidden = true;
    walkerSay(t("gift_say", { g }));
    xsfx("rustle");
    toast(t("gift_toast", { g, m: money(m) }));
    log(t("gift_toast", { g, m: money(m) }), "DONE");
    sfx("achieve");
    save(false);
    requestRender();
  }
  function initKitchenControls() {
    const joy = $("kJoy"), knob = $("kKnob");
    const moveJoy = e => {
      const r = joy.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * 0.32, len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      kw.joy.x = dx / max;
      kw.joy.y = -dy / max;
    };
    joy.addEventListener("pointerdown", e => {
      if (!brk) return;
      e.preventDefault();
      try { joy.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      kw.joy = { x: 0, y: 0, id: e.pointerId };
      joy.classList.add("held");
      moveJoy(e);
    });
    joy.addEventListener("pointermove", e => { if (kw.joy && e.pointerId === kw.joy.id) moveJoy(e); });
    const endJoy = e => {
      if (!kw.joy || e.pointerId !== kw.joy.id) return;
      kw.joy = null;
      joy.classList.remove("held");
      knob.style.transform = "";
    };
    joy.addEventListener("pointerup", endJoy);
    joy.addEventListener("pointercancel", endJoy);
    document.addEventListener("keydown", e => {
      if (!brk || !kw.el || modal.open || !MOVE_KEYS.includes(e.code)) return;
      e.preventDefault();
      keysDown.add(e.code);
    });
    document.addEventListener("keyup", e => keysDown.delete(e.code));
    window.addEventListener("blur", () => keysDown.clear());
    $("kMenu").addEventListener("click", e => { const b = e.target.closest("[data-item]"); if (b) vendBuy(b.dataset.item); });
    $("kGift").addEventListener("click", openGift);
  }

  /* ---- Buffs: rested crew, energy drink, bun ---- */
  let lastBuffs = null;
  function renderBuffs() {
    const list = [];
    if (state.rested && !brk) list.push(t("chip_rested"));
    if (state.energyBuff) list.push(t("buff_energy"));
    if (state.bunBuff) list.push(t("buff_bun"));
    const html = list.map(x => `<span>${escapeHtml(x)}</span>`).join("");
    if (html === lastBuffs) return;
    lastBuffs = html;
    $("buffRow").innerHTML = html;
    $("buffRow").hidden = !list.length;
  }

  /* ---- Phones: tabs at the bottom, balance and level in the top bar ---- */
  const tabsQuery = window.matchMedia ? matchMedia("(max-width: 800px)") : { matches: false };
  const mobileTabs = () => tabsQuery.matches;
  function renderMobileHud() {
    if (!mobileTabs()) return;
    $("tbMoney").textContent = money(state.money);
    $("tbRate").textContent = $("incomeRate").textContent;
    $("tbClock").textContent = gameClock();
    $("tbLvl").textContent = t("lvl_short", { n: state.level });
    $("tbXp").style.width = `${Math.min(100, state.xp / (state.level * 100) * 100)}%`;
    const badge = $("upgBadge"), tb = $("tabUpgBadge");
    tb.hidden = badge.hidden;
    tb.textContent = badge.textContent;
  }
  function setTab(name) {
    document.body.dataset.tab = name;
    document.querySelectorAll("[data-tab-btn]").forEach(b => {
      const on = b.dataset.tabBtn === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-current", on ? "page" : "false");
    });
    window.scrollTo({ top: 0, behavior: "instant" });
    requestRender();
  }
  function goFloor() { if (mobileTabs() && document.body.dataset.tab !== "floor") setTab("floor"); }
  function initTabs() {
    document.querySelectorAll("[data-tab-btn]").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tabBtn)));
    $("bossBtn").addEventListener("click", () => setTimeout(() => { if (boss.active) goFloor(); }, 0));
  }

  /* ======================================================================
   * Warehouse sound: one output with volume, ambience layers, sound effects
   * ==================================================================== */
  // Общий выход: громкость из настроек + мягкий компрессор, чтобы ничего не хрипело.
  let outGain = null;
  const vol = () => { const v = Number(state.volume); return Number.isFinite(v) ? clamp(v, 0, 1) : 0.8; };
  function out() {
    const a = audio();
    if (!a) return null;
    if (!outGain || outGain.context !== a) {
      const comp = a.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4;
      comp.attack.value = 0.004; comp.release.value = 0.25;
      outGain = a.createGain();
      outGain.gain.value = vol();
      outGain.connect(comp).connect(a.destination);
    }
    return outGain;
  }
  function setVolume(v) {
    state.volume = clamp(v, 0, 1);
    if (outGain) outGain.gain.setTargetAtTime(vol(), outGain.context.currentTime, 0.05);
  }
  let whiteBuf = null, brownBuf = null;
  function buffers(a) {
    if (whiteBuf && whiteBuf.sampleRate === a.sampleRate) return;
    const n = a.sampleRate * 2;
    whiteBuf = a.createBuffer(1, n, a.sampleRate);
    brownBuf = a.createBuffer(1, n * 2, a.sampleRate);
    const w = whiteBuf.getChannelData(0);
    for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    const b = brownBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < b.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
  }
  function noiseSrc(a, brown) {
    const s = a.createBufferSource();
    s.buffer = brown ? brownBuf : whiteBuf;
    s.loop = true;
    return s;
  }
  function panned(a, node, pan) {
    if (pan === undefined || !a.createStereoPanner) return node;
    const p = a.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    return node.connect(p);
  }
  // Короткий шумовой удар: картон, щелчок, хруст снега, шипение рации.
  function nb(start, dur, peak, type, freq, q = 1, o = {}) {
    const a = audio(), dst = out();
    if (!a || !dst) return;
    buffers(a);
    const t = a.currentTime + start;
    const s = noiseSrc(a, o.brown), f = a.createBiquadFilter(), g = a.createGain();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    panned(a, s.connect(f).connect(g), o.pan).connect(dst);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.05);
  }
  // Тон с панорамой (tone() из старой части игры звучит по центру).
  function pt(freq, start, dur, type, v, pan, slideTo) {
    const a = audio(), dst = out();
    if (!a || !dst) return;
    const t = a.currentTime + start;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    panned(a, o.connect(g), pan).connect(dst);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  // Что-то похожее на голос: пила через полосовой фильтр (водила ворчит, рация бубнит).
  function voice(start, f0, f1, dur, formant, v, pan) {
    const a = audio(), dst = out();
    if (!a || !dst) return;
    const t = a.currentTime + start;
    const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.type = "bandpass"; f.frequency.value = formant; f.Q.value = 4;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.03);
    g.gain.setValueAtTime(v, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    panned(a, o.connect(f).connect(g), pan).connect(dst);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  const side = () => rand(-0.75, 0.75);
  const SND = {
    drop: () => { nb(0, 0.08, 0.16, "lowpass", 380, 0.7, { pan: rand(-0.4, 0.4) }); },
    whoosh: () => nb(0, 0.16, 0.035, "bandpass", 700, 1.3, { to: 2600, pan: rand(-0.3, 0.3) }),
    horn: () => { [0, 0.36].forEach(t0 => { pt(392, t0, 0.28, "square", 0.02, 0); pt(494, t0, 0.28, "square", 0.015, 0); }); },
    hiss: () => { nb(0, 0.4, 0.016, "highpass", 3200, 0.7); pt(70, 0, 0.4, "sawtooth", 0.008, 0, 96); },
    rattle: () => {
      const p = rand(-0.3, 0.3);
      nb(0, 1.1, 0.035, "lowpass", 260, 0.8, { brown: true, pan: p });
      for (let i = 0; i < 14; i++) nb(i * 0.07 + rand(0, 0.02), 0.03, 0.032, "bandpass", rand(1900, 2700), 3, { pan: p });
    },
    shutterUp: () => {
      pt(62, 0, 0.95, "sawtooth", 0.018, 0, 84);
      for (let i = 0; i < 15; i++) nb(i * 0.058, 0.025, 0.02, "bandpass", 1700, 4);
    },
    shutterDown: () => {
      pt(84, 0, 0.8, "sawtooth", 0.016, 0, 60);
      for (let i = 0; i < 12; i++) nb(i * 0.06, 0.025, 0.018, "bandpass", 1500, 4);
      nb(0.78, 0.18, 0.06, "lowpass", 320, 0.8);
    },
    forklift: () => {
      const p = side(), n = 3 + Math.floor(rand(0, 3));
      for (let i = 0; i < n; i++) pt(1046, i * 0.5, 0.26, "square", 0.018, p);
    },
    radio: () => {
      const p = side();
      nb(0, 0.12, 0.018, "highpass", 2600, 0.7, { pan: p });
      let tt = 0.14;
      const n = 5 + Math.floor(rand(0, 5));
      for (let i = 0; i < n; i++) {
        const d = rand(0.07, 0.17);
        voice(tt, rand(150, 220), rand(130, 240), d, rand(1100, 1600), 0.022, p);
        nb(tt, d, 0.008, "bandpass", 1400, 1.5, { pan: p });
        tt += d + rand(0.01, 0.06);
      }
      nb(tt + 0.02, 0.2, 0.018, "highpass", 2600, 0.7, { pan: p });
    },
    clang: () => {
      const p = side();
      nb(0, 0.2, 0.05, "lowpass", 140, 0.7, { brown: true, pan: p });
      [523, 1347, 2210, 3170].forEach((f, i) => pt(f * rand(0.97, 1.03), 0.005, 1.2 - i * 0.2, "sine", 0.012 / (i + 1), p));
    },
    botScan: () => pt(1850, 0, 0.05, "square", 0.012, side()),
    buzzer: () => { pt(196, 0, 1.1, "square", 0.02, 0); pt(233, 0, 1.1, "square", 0.014, 0); },
    ding: () => { pt(1568, 0, 1.1, "sine", 0.03, -0.6); pt(2093, 0, 0.8, "sine", 0.012, -0.6); },
    chair: () => nb(0, 0.32, 0.12, "bandpass", 650, 5, { to: 1150, pan: side() }),
    kettle: () => { nb(0, 2.2, 0.012, "bandpass", 3200, 2, { attack: 1.2, pan: -0.7 }); pt(980, 1.9, 0.08, "square", 0.01, -0.7); },
    vend: () => {
      pt(2637, 0, 0.06, "square", 0.02); pt(3520, 0.05, 0.08, "triangle", 0.02);
      pt(84, 0.2, 0.75, "sawtooth", 0.022, 0, 96);
      nb(0.98, 0.1, 0.08, "lowpass", 320, 0.8);
      nb(1.0, 0.05, 0.03, "bandpass", 1600, 2);
    },
    rustle: () => { for (let i = 0; i < 6; i++) nb(i * 0.07 + rand(0, 0.03), 0.07, 0.02, "highpass", 2800, 0.8); },
    step: () => nb(0, 0.05, 0.14, "lowpass", 520, 0.8),
    crunch: () => { nb(0, 0.08, 0.09, "bandpass", rand(1500, 2100), 1.2, { pan: rand(-0.5, 0.5) }); nb(0.01, 0.06, 0.05, "lowpass", 420, 0.7); },
    car: () => {
      const a = audio(), dst = out();
      if (!a || !dst) return;
      buffers(a);
      const t = a.currentTime, dur = 3;
      const s = noiseSrc(a, true), f = a.createBiquadFilter(), g = a.createGain();
      f.type = "lowpass"; f.frequency.value = 420;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + dur / 2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let node = s.connect(f).connect(g);
      if (a.createStereoPanner) {
        const p = a.createStereoPanner();
        const dir = Math.random() < 0.5 ? -1 : 1;
        p.pan.setValueAtTime(-0.9 * dir, t);
        p.pan.linearRampToValueAtTime(0.9 * dir, t + dur);
        node = node.connect(p);
      }
      node.connect(dst);
      s.start(t); s.stop(t + dur + 0.05);
    },
    doorSlide: () => { nb(0, 0.45, 0.12, "bandpass", 420, 1.2, { to: 1200 }); nb(0.42, 0.08, 0.1, "lowpass", 600, 0.8); },
    slam: () => { pt(72, 0, 0.3, "sine", 0.14, 0, 42); nb(0, 0.14, 0.09, "lowpass", 900, 0.8); },
    grumble: () => {
      const base = rand(95, 120);
      let tt = 0;
      const n = 2 + Math.floor(rand(0, 3));
      for (let i = 0; i < n; i++) {
        const d = rand(0.1, 0.22);
        voice(tt, base * rand(1, 1.35), base * rand(0.8, 1.1), d, rand(550, 850), 0.08, -0.2);
        tt += d + 0.03;
      }
    }
  };
  // Звуки обстановки (фон) зависят ещё и от переключателя «Фон склада».
  function asfx(name) {
    if (!state.sound || !state.ambience || document.hidden) return;
    try { SND[name] && SND[name](); } catch (e) { /* audio is optional */ }
  }
  function xsfx(name) {
    if (!state.sound || document.hidden) return;
    try { SND[name] && SND[name](); } catch (e) { /* audio is optional */ }
  }
  let lastDropAt = 0;
  function dropSound() {
    const now = performance.now();
    if (now - lastDropAt < 220) return;
    lastDropAt = now;
    asfx("drop");
  }

  // Дизель буса: тихий холостой ход, газ при отъезде.
  let engine = null;
  function engineStart() {
    if (!state.sound || engine) return;
    const a = audio(), dst = out();
    if (!a || !dst) return;
    const t = a.currentTime;
    const o1 = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), knock = a.createOscillator(), kd = a.createGain(), am = a.createGain();
    o1.type = "sawtooth"; o1.frequency.setValueAtTime(58, t); o1.frequency.exponentialRampToValueAtTime(36, t + 2.6);
    o2.type = "square"; o2.frequency.setValueAtTime(116, t); o2.frequency.exponentialRampToValueAtTime(72, t + 2.6);
    f.type = "lowpass"; f.frequency.value = 260;
    knock.frequency.value = 12; kd.gain.value = 0.35; am.gain.value = 0.65;
    knock.connect(kd).connect(am.gain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.022, t + 0.8);
    o1.connect(f); o2.connect(f);
    f.connect(am).connect(g).connect(dst);
    [o1, o2, knock].forEach(o => o.start(t));
    engine = { o1, o2, knock, g, f };
  }
  function engineRev() {
    if (!engine) return;
    const a = engine.g.context, t = a.currentTime;
    engine.o1.frequency.cancelScheduledValues(t);
    engine.o2.frequency.cancelScheduledValues(t);
    engine.o1.frequency.setTargetAtTime(64, t, 0.5);
    engine.o2.frequency.setTargetAtTime(128, t, 0.5);
    engine.f.frequency.setTargetAtTime(520, t, 0.4);
    engine.g.gain.setTargetAtTime(0.034, t, 0.3);
  }
  function engineStop(fade = 1.2) {
    if (!engine) return;
    const e = engine;
    engine = null;
    const t = e.g.context.currentTime;
    e.g.gain.cancelScheduledValues(t);
    e.g.gain.setTargetAtTime(0.0001, t, fade / 4);
    [e.o1, e.o2, e.knock].forEach(o => { try { o.stop(t + fade + 0.1); } catch (err) { /* already stopped */ } });
  }

  // Фон: гул зала, лента, кухня, улица. Работает слоями, громкость каждого плавно меняется.
  const AMB = { hall: 0.025, belt: 0.017, kitchen: 0.03, outside: 0.035 };
  const amb = { a: null, L: null, t: 0, off: 0, next: {} };
  function ambBuild(a) {
    buffers(a);
    const dst = out();
    const L = { srcs: [] };
    const bus = () => { const g = a.createGain(); g.gain.value = 0.0001; g.connect(dst); return g; };
    const start = (...nodes) => nodes.forEach(n => { n.start(); L.srcs.push(n); });
    // зал: вентиляция и далёкий гул
    L.hall = bus();
    {
      const s = noiseSrc(a, true), f = a.createBiquadFilter();
      f.type = "lowpass"; f.frequency.value = 300;
      s.connect(f).connect(L.hall);
      start(s);
    }
    // лента: мотор + дребезг роликов
    L.belt = bus();
    {
      const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
      o.type = "sawtooth"; o.frequency.value = 49;
      f.type = "lowpass"; f.frequency.value = 150;
      g.gain.value = 0.5;
      o.connect(f).connect(g).connect(L.belt);
      const n = noiseSrc(a, false), bp = a.createBiquadFilter(), am = a.createGain(), lfo = a.createOscillator(), depth = a.createGain();
      bp.type = "bandpass"; bp.frequency.value = 1500; bp.Q.value = 1.4;
      am.gain.value = 0.35; lfo.frequency.value = 9; depth.gain.value = 0.3;
      lfo.connect(depth).connect(am.gain);
      n.connect(bp).connect(am).connect(L.belt);
      start(o, n, lfo);
    }
    // кухня: холодильник и бубнёж за столом
    L.kitchen = bus();
    {
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o.frequency.value = 100; g.gain.value = 0.18;
      o.connect(g).connect(L.kitchen);
      const n = noiseSrc(a, true), bp = a.createBiquadFilter(), mg = a.createGain();
      bp.type = "bandpass"; bp.frequency.value = 520; bp.Q.value = 0.9; mg.gain.value = 1;
      n.connect(bp).connect(mg).connect(L.kitchen);
      L.murmur = mg;
      start(o, n);
    }
    // улица: ветер
    L.outside = bus();
    {
      const n = noiseSrc(a, false), lp = a.createBiquadFilter(), lfo = a.createOscillator(), d = a.createGain();
      lp.type = "lowpass"; lp.frequency.value = 520; lp.Q.value = 1.5;
      lfo.frequency.value = 0.13; d.gain.value = 280;
      lfo.connect(d).connect(lp.frequency);
      n.connect(lp).connect(L.outside);
      start(n, lfo);
    }
    return L;
  }
  function ambDestroy() {
    if (!amb.L) return;
    const t = amb.a.currentTime;
    amb.L.srcs.forEach(s => { try { s.stop(t + 0.05); } catch (e) { /* ignore */ } });
    ["hall", "belt", "kitchen", "outside"].forEach(k => { try { amb.L[k].disconnect(); } catch (e) { /* ignore */ } });
    amb.L = null;
  }
  const ambSet = (g, v, tc = 0.6) => g.gain.setTargetAtTime(Math.max(0.0001, v), g.context.currentTime, tc);
  function due(key, now, min, max) {
    if (!amb.next[key]) amb.next[key] = now + rand(min, max) * 1000;
    if (now < amb.next[key]) return false;
    amb.next[key] = now + rand(min, max) * 1000;
    return true;
  }
  function ambTick(now) {
    if (now < amb.t) return;
    amb.t = now + 300;
    const want = state.sound && state.ambience && !document.hidden && !introActive;
    if (!want) {
      if (amb.L) {
        ["hall", "belt", "kitchen", "outside"].forEach(k => ambSet(amb.L[k], 0, 0.15));
        if (!amb.off) amb.off = now;
        else if (now - amb.off > 3000) ambDestroy();
      }
      if (engine && (!state.sound || document.hidden)) engineStop(0.3);
      return;
    }
    amb.off = 0;
    const a = audio();
    if (!a) return;
    if (!amb.L || amb.a !== a) { ambDestroy(); amb.a = a; amb.L = ambBuild(a); }
    const L = amb.L;
    const kitchenOn = brk && !$("kitchen").hidden;
    const place = outro ? "outside" : kitchenOn ? "kitchen" : "hall";
    const beltOn = place === "hall" && D.auto > 0 && !autoPaused() && !brk && !briefing;
    ambSet(L.hall, place === "hall" ? AMB.hall : place === "kitchen" ? AMB.hall * 0.25 : 0);
    ambSet(L.belt, beltOn ? AMB.belt * Math.min(1.3, 0.7 + lvlOf("belt") / 25) : 0);
    ambSet(L.kitchen, place === "kitchen" ? AMB.kitchen : 0);
    ambSet(L.outside, place === "outside" ? AMB.outside : 0);
    if (place === "kitchen") L.murmur.gain.setTargetAtTime(rand(0.35, 1.25), a.currentTime, 0.25);

    // Случайные звуки обстановки.
    if (place === "hall" && !briefing) {
      if (lvlOf("forklift") > 0 && due("fork", now, 20, 45)) asfx("forklift");
      if (due("radio", now, 28, 60)) asfx("radio");
      if (due("clang", now, 35, 75)) asfx("clang");
      if (crew.bots.length && due("bscan", now, 2.5, 6)) asfx("botScan");
    } else if (place === "kitchen") {
      if (due("ding", now, 14, 26)) asfx("ding");
      if (due("chair", now, 8, 16)) asfx("chair");
      if (due("kettle", now, 20, 35)) asfx("kettle");
      if (kw.el && kw.el.classList.contains("walking")) asfx("step");
    } else if (place === "outside") {
      if (due("car", now, 9, 18)) asfx("car");
      if (outro && outro.people.some(p => p.el.classList.contains("walking"))) asfx("crunch");
    }
  }

  /* ---- After the shift: outside, waiting for the bus, the driver ---- */
  let outro = null;
  const BUS_STOP = () => (narrow.matches ? 14 : 22);      // где останавливается бус, % слева
  const SKIN_HEADS = ["#d6a37c", "#c08a64", "#e3b48f", "#a8714e", "#e8bd98"];
  const HAIR_HEADS = ["#2b211b", "#c9a25a", "#17191b", "#5a3b26", "#8d9397", "#3a2a20"];
  function buildSnow() {
    const box = $("oSnow");
    if (box.childElementCount) return;
    for (let i = 0; i < 26; i++) {
      const f = document.createElement("i");
      const size = rand(2, 4);
      f.style.cssText = `left:${rand(0, 100).toFixed(1)}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;animation-duration:${rand(6, 11).toFixed(1)}s;animation-delay:${(-rand(0, 11)).toFixed(1)}s`;
      box.appendChild(f);
    }
  }
  function addHead(win, pressed) {
    const h = document.createElement("i");
    h.className = "ob-head" + (pressed ? " pressed" : "");
    h.style.left = `${rand(18, 82).toFixed(0)}%`;
    h.style.setProperty("--skin", pick(SKIN_HEADS));
    h.style.setProperty("--hair", pick(HAIR_HEADS));
    $(win).appendChild(h);
  }
  function resetHeads() {
    ["oWin2", "oWin3", "oWinD"].forEach(id => { $(id).innerHTML = ""; });
    addHead("oWin2"); addHead("oWin3"); addHead("oWin3");   // в бусе уже сидят люди с других складов
  }
  function busHeadIn() {
    const wins = ["oWin2", "oWin3"].map(id => ({ id, n: $(id).childElementCount })).sort((a, b) => a.n - b.n);
    if (wins[0].n < 3) addHead(wins[0].id);
  }
  function outroX(el) {
    const o = $("outro").getBoundingClientRect(), r = el.getBoundingClientRect();
    return o.width ? (r.left + r.width / 2 - o.left) / o.width * 100 : 50;
  }
  function oMove(p, x, y, sec) {
    const el = p.el;
    el.style.transition = `left ${sec}s linear, bottom ${sec}s linear, opacity .35s, scale ${sec}s linear`;
    if (Math.abs(x - p.x) > 0.5) el.classList.toggle("face-left", x < p.x);
    el.style.left = `${x}%`;
    el.style.bottom = `${y}%`;
    el.style.scale = (1 - y / 37 * 0.28).toFixed(3);   // дальше от зрителя — меньше
    el.classList.add("walking");
    p.x = x; p.y = y;
    clearTimeout(p.walkT);
    p.walkT = setTimeout(() => el.classList.remove("walking"), sec * 1000);
  }
  function oSay(el, text, ms = 2200) {
    el.querySelectorAll(".chat").forEach(c => c.remove());
    const b = document.createElement("span");
    b.className = "chat";
    b.textContent = text;
    el.appendChild(b);
    setTimeout(() => b.remove(), ms);
    return b;
  }
  function driverSay(key, big) {
    const b = $("oBubble");
    $("oSay").textContent = t(key);
    const sub = t(key + "_sub");
    $("oSub").textContent = sub === key + "_sub" ? "" : sub;
    b.classList.toggle("big", !!big);
    b.hidden = false;
    restartClass(b, "pop");
    const d = $("oDriver");
    d.classList.add("yell");
    xsfx("grumble");
    clearTimeout(driverSay.t);
    clearTimeout(driverSay.h);
    driverSay.t = setTimeout(() => d.classList.remove("yell"), 1300);
    driverSay.h = setTimeout(() => { b.hidden = true; }, 2700);
  }
  function busFx(cls) { restartClass($("oBus"), cls); }
  function runOutro(done) {
    if (outro) return;
    cancelFight();
    dropBreak();
    goFloor();
    const o = $("outro");
    outro = { timers: [], done, people: [] };
    dropIncident();
    const later = (ms, fn) => outro.timers.push(setTimeout(() => { if (outro) fn(); }, ms));
    buildSnow();
    resetHeads();
    const bus = $("oBus");
    bus.className = "o-bus";
    bus.style.transition = "none";
    bus.style.left = "112%";
    $("oDoor").className = "ob-door";
    $("oDriver").classList.remove("yell");
    $("oBubble").hidden = true;
    o.classList.remove("morning");
    $("oClock").textContent = t("outro_wait", { t: "08:00" });
    const black = $("oBlack");
    black.className = "o-black on";
    $("oBlackText").textContent = "";
    o.hidden = false;
    $("outroSkip").hidden = false;
    scene.classList.add("outro-on");
    requestAnimationFrame(() => requestAnimationFrame(() => black.classList.remove("on")));

    // Выходим из склада: сначала ты, потом бригадир и остальные.
    const box = $("oCrew");
    box.innerHTML = "";
    const list = [{ look: casualLook({ ...PLAYER_LOOK, top: "#2b2e32", coat: "zip" }, 0), me: true }];
    FRIEND_LOOKS.forEach(l => list.push({ look: casualLook(l, 0) }));
    if (crew.foreman) list.push({ look: casualLook(FOREMAN_LOOK, 1) });
    crew.bots.forEach((b, i) => list.push({ look: casualLook(b.look, i + 2) }));
    crew.extras.forEach((e, i) => list.push({ look: casualLook(e.look, i + 5) }));
    const DOOR_X = 11;
    // Места на остановке: все в ряд (два ряда вглубь), ты посередине, друзья рядом с тобой, никто никого не закрывает.
    const N = list.length, gap = Math.min(10, 82 / Math.max(1, N));
    const xs = Array.from({ length: N }, (_, k) => 50 + (k - (N - 1) / 2) * gap);
    const mid = Math.floor((N - 1) / 2), order = [mid];
    for (let d = 1; order.length < N; d++) { if (mid + d < N) order.push(mid + d); if (mid - d >= 0) order.push(mid - d); }
    const OUT_STEP = Math.min(380, Math.round(3000 / Math.max(1, list.length)));
    list.forEach((item, i) => {
      const el = document.createElement("div");
      el.className = "crew-member o-person face-left";
      el.innerHTML = `<div class="cm-inner">${workerSVG(item.look)}</div>`;
      if (item.me) {
        const tag = document.createElement("b");
        tag.className = "you-tag";
        tag.textContent = nm();
        el.appendChild(tag);
      }
      el.style.left = `${DOOR_X}%`;
      el.style.bottom = "37%";
      el.style.opacity = "0";
      el.style.scale = ".72";
      box.appendChild(el);
      const k = order[i];
      const p = { el, me: !!item.me, x: DOOR_X, y: 37, spot: { x: clamp(xs[k], 6, 94), y: 3 + (k % 2) * 4 } };
      outro.people.push(p);
      later(500 + i * OUT_STEP, () => { el.style.opacity = "1"; oMove(p, p.spot.x, p.spot.y, 2); });
    });
    const people = outro.people;
    const others = people.filter(p => !p.me);
    const me = people.find(p => p.me);

    // Ждём полчаса: часы бегут, светает, все ноют.
    const tWait = 500 + people.length * OUT_STEP + 2100, WAIT = 5600;
    // Чем больше народу, тем быстрее садятся: интро не должно растягиваться.
    const BOARD_GAP = Math.min(700, Math.round(4200 / Math.max(1, others.length)));
    later(tWait, () => {
      o.classList.add("morning");
      let m = 0;
      const tick = () => {
        if (!outro) return;
        m++;
        $("oClock").textContent = t("outro_wait", { t: `08:${pad(m)}` });
        if (m < 30) outro.timers.push(setTimeout(tick, WAIT / 30));
      };
      tick();
    });
    const lines = t("outro_lines").split("|");
    [600, 2100, 3600].forEach((ms, k) => later(tWait + ms, () => {
      const who = k === 1 || !others.length ? me : pick(others);
      oSay(who.el, lines[(k * 3 + Math.floor(rand(0, 3))) % lines.length], 1900);
    }));

    // Подъезжает белый бус.
    const tBus = tWait + WAIT;
    later(tBus, () => {
      bus.style.transition = "left 2.6s cubic-bezier(.15,.6,.25,1)";
      bus.classList.add("driving");
      bus.style.left = `${BUS_STOP()}%`;
      engineStart();
    });
    later(tBus + 2600, () => { bus.classList.remove("driving"); busFx("brake"); sfx("horn"); });
    const tDrv = tBus + 3000;
    later(tDrv, () => driverSay("drv_1"));
    later(tDrv + 500, () => { $("oDoor").classList.add("open"); xsfx("doorSlide"); });

    // Садимся по одному.
    const tBoard = tDrv + 1700;
    later(tBoard, () => driverSay("drv_2"));
    const board = p => {
      const doorX = outroX($("oDoor")) + rand(-1.5, 1.5);
      const sec = Math.max(0.35, Math.abs(p.x - doorX) / 38);
      oMove(p, doorX, 6, sec);
      outro.timers.push(setTimeout(() => {
        if (!outro) return;
        p.el.classList.remove("walking");
        p.el.style.transition = "bottom .4s ease-in, opacity .4s ease-in, scale .4s ease-in";
        p.el.style.bottom = "18%";
        p.el.style.opacity = "0";
        p.el.style.scale = ".78";
        busFx("sag");
        busHeadIn();
      }, sec * 1000));
      return sec;
    };
    others.forEach((p, k) => later(tBoard + k * BOARD_GAP, () => board(p)));

    // Ты последний — места нет.
    const tMe = tBoard + others.length * BOARD_GAP + 600;
    let meWalk = 1;
    later(tMe, () => {
      const doorX = outroX($("oDoor"));
      meWalk = Math.max(0.35, Math.abs(me.x - doorX) / 38);
      oMove(me, doorX, 6, meWalk);
    });
    const tFail = tMe + 1700;
    later(tFail, () => { restartClass(me.el, "o-push"); busFx("shake"); driverSay("drv_3"); });
    later(tFail + 2100, () => driverSay("drv_4", true));
    later(tFail + 3900, () => { me.el.classList.remove("face-left"); oSay(me.el, t("say_squeeze"), 1500); });
    later(tFail + 5300, () => {
      me.el.style.transition = "bottom .35s ease-in, opacity .35s ease-in, scale .35s ease-in";
      me.el.style.bottom = "18%";
      me.el.style.opacity = "0";
      me.el.style.scale = ".78";
    });
    later(tFail + 5650, () => {
      $("oDoor").classList.remove("open");
      xsfx("slam");
      bus.classList.add("packed");
      addHead("oWinD", true);
      addHead("oWinD", true);
      busFx("shake");
    });
    later(tFail + 6100, () => oSay(bus, t("say_ouch"), 1500).classList.add("ob-ouch"));
    later(tFail + 7000, () => driverSay("drv_5"));

    // Уезжаем, затемнение.
    const tGo = tFail + 8600;
    later(tGo, () => {
      $("oBubble").hidden = true;
      bus.style.transition = "left 2.8s cubic-bezier(.55,0,.9,.55)";
      bus.classList.add("driving");
      bus.style.left = "-75%";
      engineRev();
      for (let i = 0; i < 6; i++) {
        outro.timers.push(setTimeout(() => {
          if (!outro) return;
          const puff = document.createElement("i");
          puff.className = "ob-puff";
          bus.appendChild(puff);
          setTimeout(() => puff.remove(), 1100);
        }, i * 260));
      }
    });
    later(tGo + 1500, () => { $("oBlackText").textContent = t("outro_home"); black.classList.add("on"); });
    later(tGo + 3900, finishOutro);
    requestRender();
  }
  function finishOutro() {
    if (!outro) return;
    const o = outro;
    outro = null;
    o.timers.forEach(clearTimeout);
    o.people.forEach(p => clearTimeout(p.walkT));
    engineStop();
    $("outro").hidden = true;
    $("oCrew").innerHTML = "";
    $("outroSkip").hidden = true;
    scene.classList.remove("outro-on");
    lastWall = Date.now();
    acc = 0;
    requestRender();
    o.done();
  }
  function skipOutro() {
    if (!outro) return;
    outro.timers.forEach(clearTimeout);
    outro.timers = [];
    engineStop(0.3);
    $("oBlackText").textContent = t("outro_home");
    $("oBlack").classList.add("on", "fast");
    setTimeout(finishOutro, 350);
  }

  /* ---- Mistakes on the shift: a parcel in the wrong cage, a torn label ---- */
  const INC_TIME = 12000;
  let incident = null;
  let nextIncidentIn = 60;
  const fixReward = () => Math.max(20, Math.round(taskReward() * 0.35));
  function incidentTick() {                       // раз в игровую секунду из step()
    if (incident) return;
    if (boss.active || boss.exiting || brk || briefing || outro || introActive || rolePick || document.hidden || state.level < 2 || state.role !== "scan") return;
    if (state.shiftSeconds < 30 || state.shiftSeconds > SHIFT_LEN - 20) return;
    if (--nextIncidentIn > 0) return;
    nextIncidentIn = Math.round(rand(70, 120));
    const withBoxes = CAGES.filter(c => !c.busy && c.count > 0);
    if (withBoxes.length && Math.random() < 0.55) startWrongCage(pick(withBoxes));
    else startTornLabel();
  }
  function showIncCard(title, text, actions) {
    $("incTitle").textContent = title;
    $("incText").textContent = text;
    const box = $("incActions");
    box.innerHTML = "";
    actions.forEach(a => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "inc-btn" + (a.main ? " main" : "");
      b.innerHTML = `<span>${escapeHtml(a.label)}</span>${a.note ? `<small>${escapeHtml(a.note)}</small>` : ""}`;
      b.addEventListener("click", a.onClick);
      box.appendChild(b);
    });
    const card = $("incCard");
    card.hidden = false;
    card.parentElement.classList.add("has-inc");
    restartClass(card, "pop");
    const bar = $("incBar");
    bar.style.transition = "none";
    bar.style.width = "100%";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.style.transition = `width ${INC_TIME / 1000}s linear`;
      bar.style.width = "0%";
    }));
    sfx("event");
  }
  function endIncidentUi() {
    if (incident) clearTimeout(incident.timer);
    $("incCard").hidden = true;
    $("incCard").parentElement.classList.remove("has-inc");
    $("incSpot").hidden = true;
  }
  function startWrongCage(cage) {
    const box = cage.el.querySelector("i:last-of-type");
    if (!box) return startTornLabel();
    const dest = pick(CAGES.filter(c => c !== cage));
    box.classList.add("wrong");
    box.style.setProperty("--wc", dest.color);
    incident = { type: "cage", cage, dest, box, timer: setTimeout(incidentTimeout, INC_TIME) };
    const s = sceneRect(), r = cage.el.getBoundingClientRect();
    const spot = $("incSpot");
    spot.style.left = `${r.left - s.left - 7}px`;
    spot.style.top = `${r.top - s.top - 7}px`;
    spot.style.width = `${r.width + 14}px`;
    spot.style.height = `${r.height + 14}px`;
    spot.hidden = false;
    showIncCard(t("inc_cage_t"), t("inc_cage_x", { w: dest.city, c: cage.city }), [{ label: t("inc_cage_btn"), main: true, onClick: fixWrongCage }]);
  }
  function fixWrongCage() {
    const inc = incident;
    if (!inc || inc.type !== "cage") return;
    if (!inc.box.isConnected) { incidentTimeout(); return; }   // клетку уже увезли вместе с ней
    endIncidentUi();
    incident = null;
    const s = sceneRect(), a = inc.box.getBoundingClientRect(), d = inc.dest.el.getBoundingClientRect();
    const fly = document.createElement("i");
    fly.className = "inc-fly";
    fly.style.setProperty("--wc", inc.dest.color);
    fly.style.cssText += `;left:${a.left - s.left}px;top:${a.top - s.top}px;width:${a.width}px;height:${a.height}px`;
    scene.appendChild(fly);
    inc.box.remove();
    inc.cage.count = Math.max(0, inc.cage.count - 1);
    const dx = d.left + d.width / 2 - (a.left + a.width / 2), dy = d.top + d.height * 0.6 - (a.top + a.height / 2);
    const anim = fly.animate([
      { transform: "translate(0, 0)" },
      { transform: `translate(${dx / 2}px, ${dy / 2 - 46}px)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px)` }
    ], { duration: reduceMotion ? 10 : 650, easing: "ease-in-out" });
    anim.onfinish = () => {
      fly.remove();
      if (!inc.dest.busy) {
        const b = document.createElement("i");
        inc.dest.el.appendChild(b);
        inc.dest.count++;
      }
    };
    incidentWin(t("inc_cage_ok", { c: inc.dest.city }), fixReward());
  }
  function startTornLabel() {
    incident = { type: "label", timer: setTimeout(incidentTimeout, INC_TIME) };
    const r = fixReward();
    showIncCard(t("inc_label_t"), t("inc_label_x"), [
      { label: t("inc_label_safe"), note: `+${money(r * 0.6)}`, onClick: () => labelChoice(false) },
      { label: t("inc_label_risk"), note: t("inc_label_risk_note", { m: money(r * 2.2) }), main: true, onClick: () => labelChoice(true) }
    ]);
  }
  function labelChoice(risky) {
    const inc = incident;
    if (!inc || inc.type !== "label") return;
    endIncidentUi();
    incident = null;
    const r = fixReward();
    if (!risky) incidentWin(t("inc_label_ok_safe"), r * 0.6);
    else if (Math.random() < 0.55) incidentWin(t("inc_label_lucky"), r * 2.2);
    else incidentLose(t("inc_label_bad"), r * 0.8);
  }
  function incidentTimeout() {
    const inc = incident;
    if (!inc) return;
    endIncidentUi();
    incident = null;
    if (inc.type === "cage") {
      if (inc.box.isConnected) { inc.box.remove(); inc.cage.count = Math.max(0, inc.cage.count - 1); }
      incidentLose(t("inc_cage_fail", { w: inc.dest.city }), fixReward() * 0.5);
    } else {
      toast(t("inc_label_auto"));
      log(t("inc_label_auto"), "OK");
    }
  }
  function incidentWin(text, m) {
    m = Math.round(m);
    earn(m);
    addXP(15);
    state.fixes++;
    taskEvent("fix");
    toast(`${text} · +${money(m)}`);
    log(`${text} · +${money(m)}`, "DONE");
    sfx("achieve");
    checkAchievements();
    requestRender();
  }
  function incidentLose(text, penalty) {
    const p = Math.max(0, Math.min(Math.round(penalty), Math.floor(state.money)));
    state.money -= p;
    state.complaints++;
    toast(`${text} · −${money(p)}`);
    log(`${text} · −${money(p)}`, "EVENT");
    sfx("fail");
    requestRender();
  }
  // Убрать без последствий: перерыв, конец смены, загрузка сохранения.
  function dropIncident() {
    if (!incident) return;
    endIncidentUi();
    if (incident.box) { incident.box.classList.remove("wrong"); incident.box.style.removeProperty("--wc"); }
    incident = null;
  }

  /* ---- Share the shift result with friends ---- */
  function shareShift(r) {
    const url = location.origin + location.pathname;
    const plan = r.plan ? t(r.planMet ? "share_plan_ok" : "share_plan_no", { plan: fmt(r.plan) }) : "—";
    const text = t("share_text", { n: pad(r.no), name: nm(), p: fmt(r.parcels), plan, m: money(r.earned + r.bonus + r.planBonus), best: fmt(state.bestShift) });
    const copied = () => toast(t("share_copied"));
    if (navigator.share) {
      navigator.share({ text: `${text}\n${url}` }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(`${text}\n${url}`).then(copied, () => {});
    }
  }

  /* ---- 05:30 couriers: vans back up to the docks one by one and take the sorted parcels ---- */
  const couriersOn = () => state.shiftSeconds >= COURIER_AT;
  let docks = [];
  let courierPlan = null;
  const PLATE_L = "ABCEGKLMNPRSTWXY";
  const plate = () => `SB ${Math.floor(rand(1, 9.99))}${PLATE_L[Math.floor(rand(0, PLATE_L.length))]}${Math.floor(rand(100, 999))}`;
  const COURIER_LOOKS = [     // курьеры в красно-чёрных куртках
    { hair: "#1d1f22", style: "beanie", top: "#c42f2a", lower: "#17191b", pants: "#1d1f22", vest: null, tool: "scanner", build: "heavy", h: 0.95 },
    { hair: "#b98b54", style: "buzz", top: "#c42f2a", lower: "#17191b", pants: "#24282b", vest: null, build: "stocky", tool: "scanner", h: 1.05 },
    { hair: "#2c2f33", style: "hood", top: "#17191b", lower: "#c42f2a", pants: "#1d1f22", vest: null, tool: "scanner", build: "thin", h: 1.09 },
    { hair: "#3b2a1e", style: "short", top: "#c42f2a", lower: "#17191b", pants: "#2b2f33", vest: null, tool: "scanner", h: 0.9 }
  ];
  function initDocks() {
    docks = [...document.querySelectorAll("#zoneOut [data-courier]")].map((el, i) => ({ el, cage: PARKED[i], x: PARKED_X[i], queue: [], busy: null }));
  }
  // Убрать машины и курьеров со сцены (конец смены, загрузка).
  function clearCouriers() {
    docks.forEach(d => {
      if (d.busy) { d.busy.dead = true; clearTimeout(d.busy.timer); d.busy.el.remove(); }
      d.busy = null;
      d.queue = [];
      d.el.classList.remove("open", "has-queue");
      d.el.dataset.q = "";
      d.el.querySelector(".dock-light").classList.remove("on");
    });
    courierPlan = null;
  }
  function courierTick() {
    if (!couriersOn() || !docks.length) return;
    const now = state.shiftSeconds;
    if (!courierPlan) {
      // по очереди: Краков, Катовице, Вроцлав, снова Краков…
      courierPlan = Array.from({ length: COURIERS }, (_, k) => ({ d: k % docks.length, at: COURIER_AT + k * COURIER_GAP + Math.floor(rand(0, 3)), done: k < state.couriersSent }));
      if (now < COURIER_AT + 2) { toast(t("toast_couriers")); log(t("toast_couriers"), "EVENT"); sfx("event"); }
    }
    courierPlan.forEach(c => { if (!c.done && c.at <= now) { c.done = true; docks[c.d].queue.push(c); } });
    docks.forEach(d => {
      if (!d.busy && d.queue.length && !document.hidden) { d.queue.shift(); startCourier(d); }
      const q = d.queue.length;
      d.el.classList.toggle("has-queue", q > 0);
      d.el.dataset.q = q ? `+${q}` : "";
    });
  }
  const dockX = d => d.x;
  function startCourier(d) {
    const look = pick(COURIER_LOOKS);
    const x = dockX(d);
    d.el.querySelector(".plate").textContent = plate();
    d.el.classList.add("open");
    if (zone === "out") asfx("shutterUp");
    d.el.querySelector(".dock-light").classList.add("on");
    const el = makeMember("courier", workerSVG({ ...look, skin: pick(SKINS), h: look.h * rand(0.97, 1.03) }), $("crewOut"));
    el.style.left = `${x}%`;
    el.style.setProperty("--tag", d.cage.color);
    const c = { el, x, dead: false, timer: 0, taken: 0, trips: 0, waits: 0, dock: d, look };
    c.resume = () => courierThink(c);
    setDepth(c, 1);
    d.busy = c;
    c.timer = setTimeout(() => {
      if (c.dead) return;
      el.classList.add("out");
      c.timer = setTimeout(() => { if (!c.dead) courierThink(c); }, reduceMotion ? 20 : 650);
    }, reduceMotion ? 30 : 900);
  }
  function takeFromCage(cage, n) {
    if (cage.busy) return 0;
    const got = Math.min(n, cage.count);
    if (!got) return 0;
    cage.count -= got;
    if (cage.line) drawParked(cage);
    else [...cage.el.querySelectorAll("i")].slice(-got).forEach(i => i.remove());
    zoneBadges();
    return got;
  }
  function courierThink(c) {
    if (c.dead) return;
    const d = c.dock, el = c.el;
    if (document.hidden) return botWait(c, 1000, () => courierThink(c));
    if (el.classList.contains("carrying")) {
      return botGo(c, dockX(d), () => botBend(c, () => { el.classList.remove("carrying"); c.trips++; botWait(c, 200, () => courierThink(c)); }), 1);
    }
    if (c.trips >= 3 || c.waits >= 3) return courierLeave(c);
    botGo(c, cageX(d.cage) + rand(-2, 2), () => botBend(c, () => {
      const got = takeFromCage(d.cage, 3);
      if (!got) { c.waits++; return botWait(c, 1400, () => courierThink(c)); }
      c.taken += got;
      el.classList.add("carrying");
      botWait(c, 150, () => courierThink(c));
    }), 0.85);
  }
  function courierLeave(c) {
    const d = c.dock;
    botGo(c, dockX(d), () => {
      c.el.classList.add("leaving");
      c.timer = setTimeout(() => {
        c.dead = true;
        c.el.remove();
        d.el.classList.remove("open");
        if (zone === "out") asfx("shutterDown");
        d.el.querySelector(".dock-light").classList.remove("on");
        state.couriersSent++;
        taskEvent("courier");
        if (c.taken) {
          const pay = Math.round(c.taken * Math.max(3, clickReward() * 0.75));
          earn(pay);
          addXP(c.taken * 2);
          log(t("log_courier", { c: d.cage.city, n: c.taken, m: money(pay) }), "DONE");
          if (zone === "out") {
            const s = sceneRect(), r = d.el.getBoundingClientRect();
            sceneFx("fx-label", `${d.cage.city} · ${c.taken} · +${money(pay)}`, r.left - s.left + r.width / 2, Math.max(26, r.top - s.top + 10), 1800);
          }
          sfx("buy");
        } else {
          log(t("log_courier_empty", { c: d.cage.city }), "EVENT");
        }
        // следующей машине нужно пару секунд, чтобы подъехать
        setTimeout(() => { if (d.busy === c) d.busy = null; }, reduceMotion ? 50 : 1600);
        requestRender();
      }, reduceMotion ? 30 : 700);
    }, 1);
  }


  /* ======================================================================
   * 1.23: три зоны склада — Выгрузка → Линия → Отгрузка
   * Линия — это прежний зал. Выгрузка и отгрузка нарисованы поверх него, а зал под ними продолжает жить.
   * ==================================================================== */
  const ZONES = ["unload", "line", "out"];
  const ROLE_ZONE = { scan: "line", sort: "line", unload: "unload", truck: "line" };
  const ZONE_OFF = { unload: 0, line: 100, out: 200 };            // где зона начинается на схеме вузека
  const zoneOfX = x => (x < 100 ? "unload" : x < 200 ? "line" : "out");
  let zone = "line", zoneManualAt = -1e9;
  function myZone() {
    if (state.role === "truck" && roleGame && roleGame.g) return zoneOfX(roleGame.g.x);
    return ROLE_ZONE[state.role] || "line";
  }
  function setZone(z, manual) {
    if (!ZONES.includes(z) || !zoneOpen(z)) z = "line";
    if (briefing && z !== "line") return;
    if (manual) zoneManualAt = performance.now();
    const was = zone;
    zone = z;
    $("zoneUnload").hidden = z !== "unload";
    $("zoneOut").hidden = z !== "out";
    scene.dataset.zone = z;
    // заголовок панели — по зоне, которая на экране
    const tk = { unload: ["ze_unload", "zt_unload"], line: ["main_zone", "sort_line"], out: ["ze_out", "zt_out"] }[z];
    [["zoneEyebrow", tk[0]], ["zoneTitle", tk[1]]].forEach(([id, key]) => { const el = $(id); if (el && el.dataset.i18n !== key) { el.dataset.i18n = key; el.textContent = t(key); } });
    zoneTabs();
    zoneBadges();
    if (was !== z && z === "unload") resyncWalkers(ul.crew);
    if (was !== z && z === "out") resyncWalkers([...outCrew, ...docks.map(d => d.busy).filter(Boolean)]);
    if (was !== z && z === "unload") for (let k = 0; k < 3; k++) setTimeout(() => inclineBox(k % 2 ? "i56" : "i57"), k * 500);
  }
  // Зона была скрыта, а люди в ней «шли» — продолжаем их шаг с того места, где они сейчас по времени,
  // иначе они стоят на месте и перебирают ногами.
  function resyncWalkers(list) {
    if (MOVE_FLIP) return;            // сдвиг идёт по часам страницы и в скрытой зоне — ничего догонять не надо
    const now = performance.now(), [front, back] = depthRange();
    list.forEach(m => {
      const v = m && m.mv;
      if (!v || m.dead || !m.el.isConnected) return;
      const left = v.t0 + v.dur - now;
      if (left < 60) return;
      const lp = livePos(m), el = m.el;
      el.style.transition = "none";
      el.style.left = `${lp.x}%`;
      el.style.bottom = `${front + (back - front) * lp.d}%`;
      el.style.scale = (1 - lp.d * 0.17).toFixed(3);
      void el.offsetWidth;
      const sec = (left / 1000).toFixed(2);
      el.style.transition = `left ${sec}s linear, bottom ${sec}s linear, scale ${sec}s linear`;
      el.style.left = `${v.x1}%`;
      el.style.bottom = `${front + (back - front) * v.d1}%`;
      el.style.scale = (1 - v.d1 * 0.17).toFixed(3);
    });
  }
  function zoneTabs() {
    const mine = myZone();
    document.querySelectorAll("#zoneTabs [data-zone]").forEach(b => {
      b.setAttribute("aria-selected", String(b.dataset.zone === zone));
      b.classList.toggle("mine", b.dataset.zone === mine);
    });
  }
  function zoneBadges() {
    const el = document.querySelector('#zoneTabs [data-zone="out"] .zt-badge');
    if (!el) return;
    const n = PARKED.reduce((a, P) => a + P.count, 0);
    el.hidden = !n || zone === "out";
    el.textContent = n > 99 ? "99+" : String(n);
  }

  /* ---- Отгрузка: полные клетки ждут курьеров у ворот 24–26 ---- */
  const PARKED_X = [48, 66, 84];
  const PARKED_SHOW = 12;                  // столько посылок видно в клетке, остальное цифрой
  let PARKED = [];
  const sizeClass = () => { const r = Math.random(); return r < 0.22 ? "fp" : r < 0.36 ? "sm" : r < 0.42 ? "bg" : ""; };
  function initParked() {
    const box = $("pcages");
    if (!box) return;
    box.innerHTML = "";
    PARKED = CAGES.map((c, i) => {
      const el = document.createElement("div");
      el.className = "cage";
      el.style.setProperty("--x", `${PARKED_X[i]}%`);
      el.style.setProperty("--xm", `${PARKED_X[i]}%`);
      el.style.setProperty("--c", c.color);
      el.innerHTML = `<b>${c.city}</b><em></em>`;
      box.appendChild(el);
      return { city: c.city, color: c.color, x: PARKED_X[i], xm: PARKED_X[i], el, count: 0, busy: false, line: c };
    });
    docks.forEach((d, i) => { d.cage = PARKED[i]; });
    zoneBadges();
  }
  function drawParked(P) {
    const items = [...P.el.querySelectorAll("i")];
    const want = Math.min(P.count, PARKED_SHOW);
    for (let k = items.length; k < want; k++) {
      const b = document.createElement("i");
      b.className = sizeClass();
      P.el.insertBefore(b, P.el.querySelector("em"));
    }
    for (let k = items.length - 1; k >= want; k--) items[k].remove();
    P.el.querySelector("em").textContent = P.count > PARKED_SHOW ? String(P.count) : "";
  }
  function addParked(i, n) {
    const P = PARKED[i];
    if (!P || !n) return;
    P.count += n;
    drawParked(P);
    zoneBadges();
  }
  // Грузчики на отгрузке: ходят между клетками и бусами у ворот 22–23.
  const outCrew = [];
  function initOutCrew() {
    outCrew.forEach(m => { m.dead = true; clearTimeout(m.timer); m.el.remove(); });
    outCrew.length = 0;
    [[16, 0.6], [34, 0.3]].forEach(([x, d]) => {
      const m = makeColleague("", x, d, $("crewOut"));
      m.resume = () => loaderThink(m);
      outCrew.push(m);
      if (!reduceMotion) m.timer = setTimeout(() => loaderThink(m), rand(300, 2000));
    });
  }
  function loaderThink(m) {
    if (m.dead) return;
    const again = () => loaderThink(m);
    if (document.hidden || boss.active || briefing || brk || outro) return botWait(m, 1200, again);
    const dock = pick([12, 30]);
    botGo(m, rand(6, 40), () => botBend(m, () => {
      m.el.classList.add("carrying");
      botGo(m, dock + rand(-2, 2), () => botBend(m, () => { m.el.classList.remove("carrying"); botWait(m, rand(800, 2400), again); }), 1);
    }), rand(0.1, 0.5));
  }
  // Ворота 22 и 23: бусы подъезжают и уезжают сами по себе; вузек привозит туда палеты и габариты.
  const sideDocks = { next: 0 };
  function sideDockTick(now) {
    if (now < sideDocks.next) return;
    sideDocks.next = now + rand(14000, 26000);
    [...document.querySelectorAll("#zoneOut .dock:not([data-courier])")].forEach(el => {
      if (Math.random() < 0.5) return;
      const open = !el.classList.contains("open");
      if (open) el.querySelector(".plate").textContent = plate();
      el.classList.toggle("open", open);
      el.querySelector(".dock-light").classList.toggle("on", open);
      if (zone === "out") asfx(open ? "shutterUp" : "shutterDown");
    });
  }
  function openOutDock(n) {
    const el = [...document.querySelectorAll("#zoneOut .dock")].find(d => d.querySelector("span").textContent === String(n));
    if (!el || el.dataset.courier !== undefined && docks.some(d => d.el === el && d.busy)) return;
    if (el.classList.contains("open")) return;
    el.classList.add("open");
    if (zone === "out") asfx("shutterUp");
    setTimeout(() => { el.classList.remove("open"); if (zone === "out") asfx("shutterDown"); }, 1800);
  }

  /* ---- Выгрузка: прицепы 55–58, наклонные ленты, сборная лента уходит на линию ---- */
  const ul = { crew: [], me: null, boxes: 0, next: 0 };
  const tdocks = () => [...document.querySelectorAll("#zoneUnload .tdock")];
  function initUnload() {
    ul.crew.forEach(m => { m.dead = true; clearTimeout(m.timer); m.el.remove(); });
    ul.crew = [];
    tdocks().forEach(el => { el.classList.add("open"); el.querySelector(".dock-light").classList.add("on"); });
    // у 55 носят из прицепа на палету, у 56 ставят коробки на наклонную ленту, у 58 — прямо на сборную ленту (стоят за ней)
    [[14, 19.5], [36, null], [80, "belt"]].forEach(([dx, px]) => {
      const m = makeColleague("", dx, 1, $("crewUnload"));
      m.dock = dx; m.pal = px;
      m.resume = () => unloaderThink(m);
      ul.crew.push(m);
      if (!reduceMotion) m.timer = setTimeout(() => unloaderThink(m), rand(200, 1800));
    });
    unloadPlayer();
  }
  function unloaderThink(m) {
    if (m.dead) return;
    const again = () => unloaderThink(m);
    if (document.hidden || boss.active || briefing || brk || outro) return botWait(m, 1200, again);
    if (m.pal === null) return botWait(m, rand(1500, 2600), () => { restartClass(m.el, "bend"); inclineBox("i56"); botWait(m, 500, again); });
    if (m.pal === "belt") {
      return botGo(m, m.dock + rand(-1.5, 1.5), () => botBend(m, () => {
        m.el.classList.add("carrying");
        botGo(m, m.dock - rand(3, 6), () => botBend(m, () => { m.el.classList.remove("carrying"); feedBox(m.el); botWait(m, rand(500, 1200), again); }), 0.92);
      }), 1);
    }
    botGo(m, m.dock + rand(-2, 2), () => botBend(m, () => {
      m.el.classList.add("carrying");
      botGo(m, m.pal + rand(-1, 1), () => botBend(m, () => { m.el.classList.remove("carrying"); botWait(m, rand(300, 900), again); }), rand(0, 0.08));
    }), 1);
  }
  // Ты на выгрузке — стоишь в воротах 57.
  function unloadPlayer() {
    const want = state.role === "unload";
    if (want && !ul.me) {
      const el = makeMember("zv-me face-left", workerSVG({ ...PLAYER_LOOK, tool: "" }), $("crewUnload"));
      const tag = document.createElement("b");
      tag.className = "you-tag";
      el.appendChild(tag);
      ul.me = { el, x: 58, dead: false, timer: 0 };
      el.style.left = "58%";
      setDepth(ul.me, 1);
    } else if (!want && ul.me) { ul.me.el.remove(); ul.me = null; }
    if (ul.me) ul.me.el.querySelector(".you-tag").textContent = nm();
    const d57 = $("dock57");
    if (d57) d57.classList.toggle("mine", want);
  }
  // Коробка съезжает по наклонной ленте из прицепа и уезжает по сборной ленте на линию.
  function inclineBox(which, type) {
    if (reduceMotion || document.hidden || zone !== "unload" || ul.boxes > 12) return;
    const inc = document.querySelector(`#zoneUnload .zv-incline.${which}`), lane = $("feedLane");
    if (!inc || !lane) return;
    const ir = inc.getBoundingClientRect(), lr = lane.getBoundingClientRect();
    if (!ir.width || !lr.width) return;
    ul.boxes++;
    const el = document.createElement("i");
    el.className = `box box-${type || pick(["standard", "standard", "standard", "fragile", "heavy", "express"])} ${sizeClass()}`.trim();
    lane.appendChild(el);
    const bw = el.offsetWidth || 30;
    const x0 = ir.left + ir.width / 2 - lr.left - bw / 2;
    const y0 = ir.top - lr.bottom + 4;
    const endX = lr.width + 12;
    const t1 = 750, t2 = Math.max(400, (endX - x0) / 0.085);
    const a = el.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(.55)`, opacity: 0 },
      { transform: `translate(${x0}px, ${y0 + 4}px) scale(.6)`, opacity: 1, offset: 0.03 },
      { transform: `translate(${x0}px, 0px) scale(.85)`, offset: t1 / (t1 + t2) },
      { transform: `translate(${endX}px, 0px) scale(.85)` }], { duration: t1 + t2, easing: "linear", fill: "forwards" });
    a.onfinish = () => { el.remove(); ul.boxes--; };
  }
  // Коробка, которую поставили на сборную ленту руками (за лентой стоит грузчик): падает на ролики и едет на линию.
  function feedBox(who) {
    if (reduceMotion || document.hidden || zone !== "unload" || ul.boxes > 12) return;
    const lane = $("feedLane");
    if (!lane || !who) return;
    const wr = who.getBoundingClientRect(), lr = lane.getBoundingClientRect();
    if (!wr.width || !lr.width) return;
    ul.boxes++;
    const el = document.createElement("i");
    el.className = `box box-${pick(["standard", "standard", "standard", "fragile", "heavy", "express"])} ${sizeClass()}`.trim();
    lane.appendChild(el);
    const bw = el.offsetWidth || 30;
    const x0 = clamp(wr.left + wr.width / 2 - lr.left - bw / 2, 0, lr.width - bw);
    const endX = lr.width + 12, t2 = Math.max(400, (endX - x0) / 0.085);
    const a = el.animate([
      { transform: `translate(${x0}px, -16px) scale(.8)`, opacity: 0 },
      { transform: `translate(${x0}px, -10px) scale(.84)`, opacity: 1, offset: 0.04 },
      { transform: `translate(${x0 + 4}px, 0px) scale(.85)`, offset: 280 / (280 + t2) },
      { transform: `translate(${endX}px, 0px) scale(.85)` }], { duration: 280 + t2, easing: "linear", fill: "forwards" });
    a.onfinish = () => { el.remove(); ul.boxes--; };
  }
  // Прицепы у 55, 56 и 58 иногда уезжают пустыми и встают новые.
  function unloadTick(now) {
    if (now < ul.next) return;
    ul.next = now + rand(16000, 30000);
    const el = pick(tdocks().filter(d => d.id !== "dock57"));
    if (!el) return;
    el.classList.remove("open");
    el.querySelector(".dock-light").classList.remove("on");
    if (zone === "unload") asfx("shutterDown");
    setTimeout(() => {
      el.querySelector(".plate").textContent = plate();
      el.classList.add("open");
      el.querySelector(".dock-light").classList.add("on");
      if (zone === "unload") asfx("shutterUp");
    }, reduceMotion ? 50 : 4500);
  }
  // Палеты на полу выгрузки: 0 и 2 — обычные (вузек везёт к ленте), 1 — габарит (прямо в бус).
  const zonePal = [true, true, true];
  function zonePallet(i, on) {
    zonePal[i] = on;
    const el = document.querySelector(`#bigPallets .p${i + 1}`);
    if (el) el.classList.toggle("gone", !on);
  }
  // Твой прицеп в воротах 57 уезжает, когда он пуст, и встаёт следующий.
  function dock57(state57) {
    const el = $("dock57");
    if (!el) return;
    if (state57 === "leave") { el.classList.remove("open"); el.querySelector(".dock-light").classList.remove("on"); if (zone === "unload") asfx("shutterDown"); }
    else { el.querySelector(".plate").textContent = plate(); el.classList.add("open"); el.querySelector(".dock-light").classList.add("on"); if (zone === "unload") asfx("shutterUp"); }
  }
  function zoneTick(now) {
    sideDockTick(now);
    unloadTick(now);
    if (zone === "unload" && Math.random() < 0.08) inclineBox(Math.random() < 0.6 ? "i56" : "i57");
  }


  /* ======================================================================
   * Рейтинг 1.30: коллекция «score». Считается каждый заработанный злотый и каждая пачка
   * с момента, как ты попал в рейтинг; отправляется раз в минуту (и когда сворачиваешь игру).
   * Код сохранения на другом устройстве не размножает счёт: там рейтинг начинается с нуля.
   * Правила базы не дают счёту расти быстрее LB_RATE в секунду — честной игрой туда не упереться.
   * Аккаунт (логин + пароль) = тот же вход Firebase на всех устройствах + облачное сохранение.
   * ==================================================================== */
  const LB = {
    key: "AIzaSyAv6DrYSdMlfOFulK1Yyv-tJli8rRJmhDg",
    project: "dpd-warehouse-tycoon",
    auth: null, lastSent: 0, lastSig: "", sort: "money", cache: {}, open: -1, srv: null, skew: 0, busy: false
  };
  const LB_STORE = "dpd-lb-auth", LB_MARK = "dpd-lb-mark", CLOUD_STORE = "dpd-cloud";
  const LB_COL = "score";
  const LB_RATE = x => 50000 + 5 * Math.sqrt(Math.max(0, x));   // то же число, что в правилах базы (в секунду)
  const LB_WINDOW = 900, LB_CREATE = 3000000;
  const LOGIN_DOMAIN = "dpd-warehouse-tycoon.firebaseapp.com";
  const LB_LIVE = /^https?:$/.test(location.protocol);        // с диска (file://) счёт не отправляем
  const LB_DOCS = `projects/${LB.project}/databases/(default)/documents`;
  const LB_FS = `https://firestore.googleapis.com/v1/${LB_DOCS}`;
  const readJSON = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const writeJSON = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const fsNum = f => (f ? +(f.integerValue || f.doubleValue || 0) : 0);
  const fsInt = v => ({ integerValue: String(Math.max(0, Math.floor(v))) });
  const lbName = () => (state.playerName || "").replace(/\s+/g, " ").trim().slice(0, 16);
  const lbMyId = () => (LB.auth && LB.auth.uid) || (readJSON(LB_STORE) || {}).uid || null;
  const accLogin = () => (LB.auth ? LB.auth.login : (readJSON(LB_STORE) || {}).login) || "";
  function lbSetAuth(d, login) {
    LB.auth = { uid: d.uid, idToken: d.idToken, refresh: d.refresh, exp: Date.now() + (d.ttl || 3600) * 1000, login: login || "" };
    writeJSON(LB_STORE, { uid: d.uid, refresh: d.refresh, login: login || "" });
    return LB.auth;
  }
  async function lbAuth() {
    if (LB.auth && Date.now() < LB.auth.exp - 60000) return LB.auth;
    const saved = readJSON(LB_STORE);
    if (saved && saved.refresh) {
      const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(saved.refresh)}` });
      if (r.ok) { const d = await r.json(); return lbSetAuth({ uid: d.user_id, idToken: d.id_token, refresh: d.refresh_token, ttl: +d.expires_in }, saved.login); }
      if (r.status >= 500) throw new Error(`token ${r.status}`);
      if (saved.login) { writeJSON(CLOUD_STORE, null); toast(t("acc_lost")); }   // аккаунт удалён или пароль сменили — дальше как гость
    }
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
    if (!r.ok) throw new Error(`auth ${r.status}`);
    const d = await r.json();
    return lbSetAuth({ uid: d.localId, idToken: d.idToken, refresh: d.refreshToken, ttl: +d.expiresIn }, "");
  }
  // С какого места считать прибавку. Метка своя у каждого устройства и аккаунта и в код сохранения не попадает.
  function lbMark(uid) {
    let m = readJSON(LB_MARK);
    if (!m || m.uid !== uid) m = { uid, m: state.totalEarned, p: state.parcels };
    m.m = Math.min(m.m, state.totalEarned);     // прогресс откатился (сброс) — считаем от нового места
    m.p = Math.min(m.p, state.parcels);
    writeJSON(LB_MARK, m);
    return m;
  }
  // Прогресс заменили целиком (код сохранения, облако, сброс) — заработанное раньше в рейтинг не идёт.
  function lbRemark() {
    const uid = lbMyId();
    writeJSON(LB_MARK, uid ? { uid, m: state.totalEarned, p: state.parcels } : null);
  }
  async function lbSrv(a) {
    const r = await fetch(`${LB_FS}:batchGet?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${a.idToken}` }, body: JSON.stringify({ documents: [`${LB_DOCS}/${LB_COL}/${a.uid}`] }) });
    if (!r.ok) throw new Error(`get ${r.status}`);
    const x = (await r.json())[0] || {};
    const now = Date.parse(x.readTime);
    if (now) LB.skew = now - Date.now();
    if (!x.found) return { uid: a.uid, missing: true, money: 0, parcels: 0, atMs: 0 };
    const f = x.found.fields || {};
    return { uid: a.uid, missing: false, money: fsNum(f.money), parcels: fsNum(f.parcels), atMs: Date.parse(f.at && f.at.timestampValue) || Date.parse(x.found.updateTime) || 0 };
  }
  // Отправить прибавку: не чаще раза в минуту (база сама не пустит чаще 20 секунд и быстрее LB_RATE).
  async function lbSend(force) {
    if (!LB_LIVE || state.lbOff || !state.introDone || !lbName() || LB.busy) return false;
    const now = Date.now();
    if (now - LB.lastSent < (force ? 21000 : 60000)) return false;
    LB.lastSent = now;
    LB.busy = true;
    try {
      const a = await lbAuth();
      if (!LB.srv || LB.srv.uid !== a.uid) LB.srv = await lbSrv(a);
      const s = LB.srv, mk = lbMark(a.uid);
      let allowM = LB_CREATE * 0.95, allowP = LB_CREATE * 0.95;
      if (!s.missing) {
        const dt = Math.min(LB_WINDOW, (Date.now() + LB.skew - s.atMs) / 1000 - 2);
        if (dt < 21) return false;
        allowM = dt * LB_RATE(s.money) * 0.95;
        allowP = dt * LB_RATE(s.parcels) * 0.95;
      }
      const incM = Math.floor(Math.max(0, Math.min(state.totalEarned - mk.m, allowM)));
      const incP = Math.floor(Math.max(0, Math.min(state.parcels - mk.p, allowP)));
      const meta = { name: lbName(), level: Math.max(1, Math.min(999, Math.floor(state.level))), shifts: Math.min(1000000, Math.floor(state.shiftsDone)) };
      const sig = JSON.stringify(meta);
      if (!incM && !incP && (s.missing || sig === LB.lastSig)) return false;    // пустую строку не заводим: в рейтинг попадаешь, когда что-то заработал
      const body = { writes: [{
        update: { name: `${LB_DOCS}/${LB_COL}/${a.uid}`, fields: { name: { stringValue: meta.name }, level: fsInt(meta.level), shifts: fsInt(meta.shifts) } },
        updateMask: { fieldPaths: ["name", "level", "shifts"] },
        updateTransforms: [
          { fieldPath: "money", increment: { integerValue: String(incM) } },
          { fieldPath: "parcels", increment: { integerValue: String(incP) } },
          { fieldPath: "at", setToServerValue: "REQUEST_TIME" }]
      }] };
      const r = await fetch(`${LB_FS}:commit?key=${LB.key}`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", Authorization: `Bearer ${a.idToken}` }, body: JSON.stringify(body) });
      if (r.ok) {
        const j = await r.json();
        const ct = Date.parse(j.commitTime);
        if (ct) LB.skew = ct - Date.now();
        mk.m += incM; mk.p += incP;
        writeJSON(LB_MARK, mk);
        Object.assign(s, { missing: false, money: s.money + incM, parcels: s.parcels + incP, atMs: ct || Date.now() + LB.skew });
        LB.lastSig = sig; LB.cache = {};
        return true;
      }
      LB.srv = null;        // база не пустила (например, только что писало другое устройство) — перечитаем строку
    } catch (e) { /* нет сети — попробуем через минуту */ } finally { LB.busy = false; }
    return false;
  }
  function lbTick() { if (LB_LIVE && !document.hidden) { lbSend(false); cloudPush(false); } }
  async function lbHide() {
    try {
      const a = await lbAuth();
      await fetch(`${LB_FS}/${LB_COL}/${a.uid}?key=${LB.key}`, { method: "DELETE", headers: { Authorization: `Bearer ${a.idToken}` } });
      LB.cache = {}; LB.lastSig = ""; LB.srv = null;
    } catch (e) { /* ignore */ }
  }
  async function lbLoad(sort) {
    const c = LB.cache[sort];
    if (c && Date.now() - c.t < 30000) return c.rows;
    const body = { structuredQuery: { from: [{ collectionId: LB_COL }], orderBy: [{ field: { fieldPath: sort }, direction: "DESCENDING" }], limit: 50 } };
    const r = await fetch(`${LB_FS}:runQuery?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`query ${r.status}`);
    const j = await r.json();
    const rows = j.filter(x => x.document).map(x => {
      const f = x.document.fields || {};
      return { id: x.document.name.split("/").pop(), name: (f.name && f.name.stringValue) || "?", money: fsNum(f.money), parcels: fsNum(f.parcels), level: fsNum(f.level), shifts: fsNum(f.shifts), at: Date.parse(x.document.updateTime) || 0 };
    });
    LB.cache[sort] = { t: Date.now(), rows };
    return rows;
  }

  /* ---- 1.26: аккаунт (логин + пароль) и облачное сохранение ---- */
  const cloudOn = () => LB_LIVE && !!accLogin();
  const cloudMeta = () => { const c = readJSON(CLOUD_STORE); return c && c.uid === lbMyId() ? c : null; };
  const cloudSig = () => JSON.stringify([Math.floor(state.totalEarned), Math.floor(state.parcels), state.upgrades, state.level, state.shiftsDone, state.playerName, state.role]);
  const cloud = { busy: false, last: 0, sig: "" };
  async function cloudGet(a) {
    const r = await fetch(`${LB_FS}/saves/${a.uid}?key=${LB.key}`, { headers: { Authorization: `Bearer ${a.idToken}` } });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`cloud ${r.status}`);
    const d = await r.json(), f = d.fields || {};
    return { data: f.data && f.data.stringValue, money: fsNum(f.money), level: fsNum(f.level), atMs: Date.parse(f.at && f.at.timestampValue) || Date.parse(d.updateTime) || 0, updateTime: d.updateTime };
  }
  // mode: false — по таймеру (раз в минуту и только если что-то изменилось), true — сейчас, если изменилось, 2 — сейчас в любом случае
  async function cloudPush(mode) {
    if (!cloudOn() || cloud.busy || !state.introDone) return false;
    const now = Date.now(), sig = cloudSig();
    if (!mode && (now - cloud.last < 60000 || cloud.auto === false)) return false;
    if (mode !== 2 && sig === cloud.sig) return false;
    cloud.busy = true; cloud.last = now;
    try {
      const a = await lbAuth();
      if (!a.login) return false;
      const meta = cloudMeta();
      const body = JSON.stringify({ writes: [{
        update: { name: `${LB_DOCS}/saves/${a.uid}`, fields: { data: { stringValue: serialize() }, build: { stringValue: BUILD }, level: fsInt(state.level), money: fsInt(state.totalEarned) } },
        updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }],
        currentDocument: meta && meta.updateTime ? { updateTime: meta.updateTime } : { exists: false }
      }] });
      const r = await fetch(`${LB_FS}:commit?key=${LB.key}`, { method: "POST", keepalive: body.length < 60000, headers: { "Content-Type": "application/json", Authorization: `Bearer ${a.idToken}` }, body });
      if (r.ok) {
        const j = await r.json();
        writeJSON(CLOUD_STORE, { uid: a.uid, updateTime: j.writeResults[0].updateTime, at: Date.parse(j.commitTime) || Date.now() });
        cloud.sig = sig;
        return true;
      }
      const err = await r.json().catch(() => ({}));
      const st = ((Array.isArray(err) ? err[0] : err).error || {}).status;
      // Облако успели поменять с другого устройства — смотрим, чей прогресс оставить.
      if (st === "FAILED_PRECONDITION" || st === "ALREADY_EXISTS" || st === "NOT_FOUND") { cloud.sig = ""; setTimeout(() => cloudSync(), 50); }
    } catch (e) { /* нет сети — в следующий раз */ } finally { cloud.busy = false; }
    return false;
  }
  function decodeCloud(data) {
    const d = JSON.parse(data);
    if (!d || typeof d !== "object" || !Array.isArray(d.upgrades)) throw new Error("bad cloud save");
    return normalize(d);
  }
  function applyCloud(next, c, uid) {
    if (modal.open && modal.dataset.kind === "offline") modal.close();   // «пока тебя не было» уже не про этот прогресс
    next.lastSaved = Date.now();
    applyState(next);
    restartShift(state);
    requestRender();
    save(false);
    writeJSON(CLOUD_STORE, { uid, updateTime: c.updateTime, at: c.atMs });
    cloud.sig = cloudSig();
  }
  function askCloud(next, c, uid) {
    const sum = s => t("cl_sum", { l: Math.floor(s.level), m: money(s.totalEarned) });
    openModal({
      icon: "save", eyebrow: t("cl_eyebrow"), title: t("cl_title"), kind: "cloud",
      html: `<p>${t("cl_text")}</p>
        <div class="cl-cmp"><div><small>${t("cl_cloud")}</small><b>${sum(next)}</b><small>${lbAgo(c.atMs).replace(/^\S+\s/, "")}</small></div>
        <div><small>${t("cl_here")}</small><b>${sum(state)}</b><small>${t("cl_now")}</small></div></div>`,
      actions: [
        { label: t("cl_take"), onClick: () => applyCloud(next, c, uid) },
        { label: t("cl_keep"), primary: true, onClick: () => { writeJSON(CLOUD_STORE, { uid, updateTime: c.updateTime, at: c.atMs }); cloud.sig = ""; setTimeout(() => cloudPush(2), 5200); } }]
    });
  }
  // При входе в игру и когда облако поменялось с другого устройства.
  async function cloudSync() {
    if (!cloudOn()) return;
    try {
      const a = await lbAuth();
      if (!a.login) return;
      const c = await cloudGet(a);
      const meta = cloudMeta();
      if (!c || !c.data) { writeJSON(CLOUD_STORE, null); await cloudPush(2); return; }
      if (meta && meta.updateTime === c.updateTime) { await cloudPush(true); return; }
      let next;
      try { next = decodeCloud(c.data); } catch (e) { writeJSON(CLOUD_STORE, { uid: a.uid, updateTime: c.updateTime }); await cloudPush(2); return; }
      if (next.totalEarned >= state.totalEarned - 1) { applyCloud(next, c, a.uid); toast(t("toast_cloud_loaded")); }
      else askCloud(next, c, a.uid);
    } catch (e) { /* нет сети — играем локально */ }
  }
  const cleanLogin = v => String(v || "").trim().toLowerCase();
  const loginOk = l => /^[a-z0-9_.-]{3,20}$/.test(l);
  async function idt(path, body) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${path}?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || `HTTP ${r.status}`);
    return j;
  }
  function accErr(e) {
    const m = String((e && e.message) || "");
    if (/EMAIL_EXISTS/.test(m)) return t("acc_err_taken");
    if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|USER_NOT_FOUND|INVALID_EMAIL/.test(m)) return t("acc_err_wrong");
    if (/WEAK_PASSWORD/.test(m)) return t("acc_err_pass");
    if (/OPERATION_NOT_ALLOWED|ADMIN_ONLY/.test(m)) return t("acc_err_off");
    if (/TOO_MANY_ATTEMPTS/.test(m)) return t("acc_err_many");
    return t("acc_err_net");
  }
  // Гостя превращаем в аккаунт: тот же вход Firebase, место в рейтинге сохраняется.
  async function accCreate(login, pass) {
    const a = await lbAuth();
    if (a.login) return "same";
    // signUp с idToken гостя = привязать логин к тому же входу (accounts:update в новых проектах Firebase запрещён)
    const d = await idt("signUp", { idToken: a.idToken, email: `${login}@${LOGIN_DOMAIN}`, password: pass, returnSecureToken: true });
    lbSetAuth({ uid: d.localId || a.uid, idToken: d.idToken || a.idToken, refresh: d.refreshToken || a.refresh, ttl: +d.expiresIn || 3600 }, login);
    writeJSON(CLOUD_STORE, null);
    await cloudPush(2);
    return "created";
  }
  async function accSignIn(login, pass) {
    const d = await idt("signInWithPassword", { email: `${login}@${LOGIN_DOMAIN}`, password: pass, returnSecureToken: true });
    const old = readJSON(LB_STORE);
    if (old && old.uid === d.localId) { lbSetAuth({ uid: d.localId, idToken: d.idToken, refresh: d.refreshToken, ttl: +d.expiresIn }, login); return "same"; }
    // Прогресс гостя на этом устройстве заменится прогрессом аккаунта — его строка в рейтинге больше не нужна.
    if (old && old.refresh && !old.login && !state.lbOff) await lbHide();
    lbSetAuth({ uid: d.localId, idToken: d.idToken, refresh: d.refreshToken, ttl: +d.expiresIn }, login);
    LB.srv = null; LB.lastSig = ""; LB.cache = {};
    writeJSON(CLOUD_STORE, null);
    const c = await cloudGet(LB.auth);
    if (c && c.data) {
      let next = null;
      try { next = decodeCloud(c.data); } catch (e) { /* битое облако — перезапишем */ }
      if (next) { applyCloud(next, c, d.localId); return "loaded"; }
      writeJSON(CLOUD_STORE, { uid: d.localId, updateTime: c.updateTime });
    }
    lbRemark();
    await cloudPush(2);
    return "pushed";
  }
  function accOut() {
    writeJSON(LB_STORE, null); writeJSON(CLOUD_STORE, null); writeJSON(LB_MARK, null);
    LB.auth = null; LB.srv = null; LB.lastSig = ""; LB.cache = {};
    cloud.sig = "";
  }
  function accRender(box) {
    if (!box || !box.isConnected) return;
    if (!LB_LIVE) { box.innerHTML = `<p class="set-note">${t("acc_web_only")}</p>`; return; }
    const login = accLogin();
    if (login) {
      const meta = cloudMeta();
      box.innerHTML = `<p>${t("acc_in", { l: escapeHtml(login) })} ${meta && meta.at ? t("acc_cloud_at", { a: lbAgo(meta.at).replace(/^\S+\s/, "") }) : t("acc_cloud_never")}</p>
        <div class="row"><button type="button" class="btn" data-acc="sync">${t("acc_sync")}</button><button type="button" class="btn" data-acc="out">${t("acc_out")}</button></div>
        <p class="acc-msg" aria-live="polite"></p><small class="acc-small">${t("acc_out_note")}</small>`;
    } else {
      box.innerHTML = `<p class="set-note">${t("acc_guest")}</p>
        <div class="acc-form">
          <input class="name-input" data-acc-in="login" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="${t("acc_login_ph")}">
          <input class="name-input" data-acc-in="pass" type="password" maxlength="64" autocomplete="current-password" placeholder="${t("acc_pass_ph")}">
          <div class="row"><button type="button" class="btn btn-primary" data-acc="create">${t("acc_create")}</button><button type="button" class="btn" data-acc="signin">${t("acc_signin")}</button></div>
        </div>
        <p class="acc-msg" aria-live="polite"></p><small class="acc-small">${t("acc_warn")}</small>`;
    }
    const msg = box.querySelector(".acc-msg");
    const say = (text, bad) => { msg.textContent = text; msg.classList.toggle("bad", !!bad); };
    const lock = on => box.querySelectorAll("button, input").forEach(el => { el.disabled = on; });
    box.querySelectorAll("[data-acc]").forEach(b => b.addEventListener("click", async () => {
      const act = b.dataset.acc;
      if (act === "out") { accOut(); accRender(box); box.querySelector(".acc-msg").textContent = t("acc_ok_out"); return; }
      if (act === "sync") {
        lock(true); say(t("acc_busy"));
        const ok = await cloudPush(2);
        accRender(box); box.querySelector(".acc-msg").textContent = ok ? t("acc_ok_synced") : t("acc_err_net");
        return;
      }
      const login = cleanLogin(box.querySelector('[data-acc-in="login"]').value);
      const pass = box.querySelector('[data-acc-in="pass"]').value;
      if (!loginOk(login)) { say(t("acc_err_login"), true); return; }
      if (pass.length < 6) { say(t("acc_err_pass"), true); return; }
      lock(true); say(t("acc_busy"));
      try {
        const res = act === "create" ? await accCreate(login, pass) : await accSignIn(login, pass);
        accRender(box);
        const done = { created: t("acc_ok_created", { l: login }), loaded: t("acc_ok_loaded", { l: login }), pushed: t("acc_ok_pushed"), same: t("acc_ok_pushed") }[res];
        box.querySelector(".acc-msg").textContent = done;
        LB.lastSent = 0; lbSend(true);
      } catch (e) {
        lock(false); say(accErr(e), true);
      }
    }));
  }
  function lbAgo(ts) {
    const m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return t("lb_ago_now");
    if (m < 60) return t("lb_ago_min", { n: m });
    const h = Math.floor(m / 60);
    return h < 24 ? t("lb_ago_h", { n: h }) : t("lb_ago_d", { n: Math.floor(h / 24) });
  }
  function openLeaderboard() {
    LB.open = -1;
    openModal({
      icon: "trophy", eyebrow: t("lb_eyebrow"), title: t("lb_title"), noAutofocus: true,
      html: `<div class="lb">
        <div class="lb-tabs" role="tablist"><button type="button" role="tab" data-sort="money">${t("lb_money")}</button><button type="button" role="tab" data-sort="parcels">${t("lb_parcels")}</button></div>
        <div class="lb-me"></div>
        <ol class="lb-list" aria-live="polite"></ol>
        <label class="lb-opt"><input type="checkbox" class="lb-show"${state.lbOff ? "" : " checked"}> ${t("lb_show_me")}</label>
        <p class="lb-note">${t("lb_note")}</p>
      </div>`,
      onOpen: body => {
        const root = body.querySelector(".lb");
        root.querySelectorAll("[data-sort]").forEach(b => b.addEventListener("click", () => { LB.sort = b.dataset.sort; LB.open = -1; lbRender(root); }));
        root.querySelector(".lb-show").addEventListener("change", async e => {
          state.lbOff = !e.target.checked;
          save(false);
          if (state.lbOff) await lbHide(); else { LB.lastSent = 0; await lbSend(true); }
          LB.cache = {};
          lbRender(root);
        });
        lbRender(root);
        lbSend(true).then(sent => { if (sent) lbRender(root); });
      }
    });
  }
  function lbMe(root, rows) {
    const me = root.querySelector(".lb-me");
    const id = lbMyId();
    const pos = rows ? rows.findIndex(r => r.id === id) : -1;
    const where = state.lbOff ? t("lb_me_off") : !rows ? "" : pos >= 0 ? t("lb_me_rank", { n: pos + 1 }) : t("lb_me_out");
    const mine = LB.srv && LB.srv.uid === id && !LB.srv.missing ? `<small class="lb-next">${t("lb_mine", { m: money(LB.srv.money), p: fmt(LB.srv.parcels) })}</small>` : "";
    me.innerHTML = `<span>${t("lb_you")}</span><b>${escapeHtml(lbName() || "—")}</b><small>${where}</small><button type="button" class="lb-edit">${t("lb_edit")}</button>${state.lbOff ? "" : mine}`;
    me.querySelector(".lb-edit").addEventListener("click", () => {
      me.innerHTML = `<input class="lb-name" maxlength="16" spellcheck="false" value="${escapeHtml(lbName())}" placeholder="${t("name_ph")}"><button type="button" class="lb-edit lb-ok">${t("lb_save")}</button>`;
      const inp = me.querySelector(".lb-name");
      inp.focus(); inp.select();
      const ok = async () => {
        const v = inp.value.replace(/\s+/g, " ").trim().slice(0, 16);
        if (v && v !== state.playerName) { state.playerName = v; save(false); requestRender(); LB.lastSent = 0; await lbSend(true); LB.cache = {}; }
        lbRender(root);
      };
      me.querySelector(".lb-ok").addEventListener("click", ok);
      inp.addEventListener("keydown", e => { if (e.key === "Enter") ok(); });
    });
  }
  async function lbRender(root) {
    if (!root.isConnected) return;
    root.querySelectorAll("[data-sort]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.sort === LB.sort)));
    const list = root.querySelector(".lb-list");
    if (!LB.cache[LB.sort]) list.innerHTML = `<li class="lb-msg">${t("lb_loading")}</li>`;
    lbMe(root, null);
    let rows;
    try { rows = await lbLoad(LB.sort); } catch (e) { list.innerHTML = `<li class="lb-msg">${t("lb_error")}</li>`; return; }
    if (!root.isConnected) return;
    lbMe(root, rows);
    if (!rows.length) { list.innerHTML = `<li class="lb-msg">${t("lb_empty")}</li>`; return; }
    const id = lbMyId();
    list.innerHTML = rows.map((r, i) => `<li class="${r.id === id ? "me" : ""}${i === LB.open ? " open" : ""}">
        <button type="button" class="lb-row" data-i="${i}" aria-expanded="${i === LB.open}"><em class="p${i < 3 ? i + 1 : ""}">${i + 1}</em><b>${escapeHtml(r.name)}${r.id === id ? ` <i>${t("lb_you_tag")}</i>` : ""}</b><span>${LB.sort === "money" ? money(r.money) : fmt(r.parcels)}</span></button>
        <div class="lb-more"${i === LB.open ? "" : " hidden"}>${t("lb_details", { p: fmt(r.parcels), m: money(r.money), l: r.level, s: r.shifts })}<small>${lbAgo(r.at)}</small></div>
      </li>`).join("");
    list.querySelectorAll(".lb-row").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i;
      LB.open = LB.open === i ? -1 : i;
      list.querySelectorAll("li").forEach((li, k) => {
        li.classList.toggle("open", k === LB.open);
        const more = li.querySelector(".lb-more");
        if (more) more.hidden = k !== LB.open;
        const btn = li.querySelector(".lb-row");
        if (btn) btn.setAttribute("aria-expanded", String(k === LB.open));
      });
    }));
  }

  /* ---- Shift tasks: three small goals per shift ---- */
  const TASK_POOL = [
    { id: "fragile", kind: "scan_fragile", goals: [10, 15, 20], roles: ["scan", "sort", "unload"] },
    { id: "express", kind: "scan_express", goals: [5, 8, 10], roles: ["scan", "sort", "unload"] },
    { id: "lost", kind: "scan_lost", goals: [3, 5], roles: ["scan", "sort"] },
    { id: "manual", kind: "scan", goals: [80, 120, 160] },
    { id: "combo", kind: "combo", goals: [25, 35, 50], max: true, roles: ["scan", "sort"] },
    { id: "rush", kind: "rush", goals: [1, 2] },
    { id: "boss", kind: "boss", goals: [1] },
    { id: "buy", kind: "buy", goals: [3, 5] },
    { id: "pallets", kind: "pallet", goals: [3, 5, 8] },
    { id: "sort", kind: "sorted", goals: [30, 50, 80], workers: true },
    { id: "courier", kind: "courier", goals: [4, 6, 8] },
    { id: "fix", kind: "fix", goals: [2, 3], roles: ["scan", "sort"] },
    { id: "r_sort", kind: "r_sort", goals: [40, 60, 90], roles: ["sort"] },
    { id: "r_streak", kind: "r_streak", goals: [15, 20, 30], max: true, roles: ["sort"] },
    { id: "r_trailer", kind: "r_trailer", goals: [2, 3, 4], roles: ["unload"] },
    { id: "r_gold", kind: "r_gold", goals: [1, 2], roles: ["unload"] },
    { id: "r_trip", kind: "r_trip", goals: [4, 6, 8], roles: ["truck"] },
    { id: "r_ontime", kind: "r_ontime", goals: [3, 4, 5], max: true, roles: ["truck"] }
  ];
  const taskDef = id => TASK_POOL.find(x => x.id === id);
  const taskReward = () => Math.max(50, Math.round((D.auto * 50 + D.clickPower * 40) * PAY));
  const taskFits = d => (!d.workers || D.workers > 0) && (!d.roles || d.roles.includes(state.role)) && (d.kind !== "boss" || bossOpen());
  const ownTask = d => !!d.roles && d.roles.length === 1;
  function newTasks() {
    const pool = TASK_POOL.filter(taskFits);
    const out = [];
    const own = pool.filter(ownTask);                 // хотя бы одно задание своего участка
    if (own.length) {
      const d = pick(own);
      pool.splice(pool.indexOf(d), 1);
      out.push({ id: d.id, goal: pick(d.goals), prog: 0, done: false });
    }
    while (out.length < 3 && pool.length) {
      const d = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      out.push({ id: d.id, goal: pick(d.goals), prog: 0, done: false });
    }
    state.tasks = out;
    lastTasksHtml = "";
  }
  // Поменял участок после перерыва — задания, которые теперь не сделать, меняются на подходящие.
  function retargetTasks() {
    const have = new Set((state.tasks || []).map(x => x.id));
    state.tasks = (state.tasks || []).map(task => {
      const d = taskDef(task.id);
      if (task.done || !d || taskFits(d)) return task;
      const pool = TASK_POOL.filter(x => taskFits(x) && !have.has(x.id));
      if (!pool.length) return task;
      const own = pool.filter(ownTask);
      const nd = pick(own.length ? own : pool);
      have.add(nd.id);
      return { id: nd.id, goal: pick(nd.goals), prog: 0, done: false };
    });
    lastTasksHtml = "";
  }
  function taskEvent(kind, amount = 1) {
    let changed = false;
    (state.tasks || []).forEach(task => {
      const d = taskDef(task.id);
      if (!d || task.done || d.kind !== kind) return;
      const before = task.prog;
      task.prog = Math.min(task.goal, d.max ? Math.max(task.prog, amount) : task.prog + amount);
      if (task.prog !== before) changed = true;
      if (task.prog >= task.goal) {
        task.done = true;
        state.tasksDone++;
        const reward = taskReward();
        earn(reward);
        addXP(30);
        toast(t("task_done_toast", { m: money(reward) }));
        log(t("task_done_log", { m: money(reward) }), "DONE");
        sfx("achieve");
        if (state.tasks.every(x => x.done)) {
          const bonus = reward * 2;
          earn(bonus);
          log(t("task_all", { m: money(bonus) }), "DONE");
          setTimeout(() => toast(t("task_all", { m: money(bonus) })), 1400);
          crewCheer();
        }
        checkAchievements();
      }
    });
    if (changed) requestRender();
  }
  let lastTasksHtml = "";
  function renderTasks() {
    const html = (state.tasks || []).map(task => {
      const d = taskDef(task.id);
      if (!d) return "";
      const text = t("task_" + d.kind, { n: fmt(task.goal) });
      return `<div class="st-row${task.done ? " done" : ""}"><span class="st-check"></span><div><b>${escapeHtml(text)}</b><small>${task.done ? "✓" : `${fmt(task.prog)} / ${fmt(task.goal)}`} · +${money(taskReward())}</small><i class="st-bar"><span style="width:${task.prog / task.goal * 100}%"></span></i></div></div>`;
    }).join("");
    if (html !== lastTasksHtml) { $("taskList").innerHTML = html; lastTasksHtml = html; }
  }

  /* ---- Crew chatter ---- */
  let nextChatAt = performance.now() + 8000;
  function chatter(now) {
    if (now < nextChatAt) return;
    nextChatAt = now + rand(9000, 16000);
    const pool = [...crew.bots, ...crew.extras];
    if (boss.active || briefing || !pool.length || document.hidden) return;
    const bot = pick(pool);
    const el = document.createElement("span");
    el.className = "chat";
    el.textContent = pick(t("chat").split("|"));
    bot.el.appendChild(el);
    setTimeout(() => el.remove(), 3200);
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
      chip.textContent = boss.calling ? `${bossInfo().fullName.toUpperCase()} · ${t("of_chip_call")}` : t("chip_boss", { b: bossInfo().fullName.toUpperCase(), n: Math.max(0, Math.ceil((boss.endsAt - performance.now()) / 1000)) });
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
      return `<div class="${st}"><span class="face">${bossSVG(b.id, true, cycle)}</span><div><b>${b.name}${ROMAN[cycle] ?? ""}</b><small>${label}</small></div></div>`;
    }).join("");
  }
  function renderBoss() {
    const now = performance.now();
    const info = bossInfo();
    const maxHp = boss.active || boss.exiting ? fightMax() : bossMaxHp();
    const hpNow = boss.active ? state.bossHp : maxHp;
    const key = `${info.id}:${state.bossLevel}`;
    if (portraitKey !== key) {
      $("bossPortrait").innerHTML = bossSVG(info.id, true, info.cycle);
      $("bossName").textContent = info.fullName;
      $("bossTitle").textContent = info.title;
      $("bossTrait").innerHTML = bossTraitHtml(info);
      $("bossLevelTag").textContent = t("boss_tag", { n: state.bossLevel });
      renderRoster();
      portraitKey = key;
    }
    $("bossHp").textContent = `${fmt(hpNow)} / ${fmt(maxHp)}`;
    $("bossBar").style.width = `${clamp(hpNow / maxHp * 100, 0, 100)}%`;
    const btn = $("bossBtn"), hint = $("bossHint"), panel = $("bossPanel"), ready = $("bossReady");
    panel.classList.toggle("fighting", boss.active);
    $("bossTimeWrap").hidden = !boss.active;
    const canStart = bossOpen() && !boss.active && !boss.exiting && !briefing && !brk && now >= boss.cooldownUntil;
    if (boss.active) {
      const left = Math.max(0, (boss.endsAt - now) / 1000);
      $("bossTimeBar").style.width = `${clamp(left / BOSS_TIME * 100, 0, 100)}%`;
      btn.disabled = false;
      btn.textContent = office.dlg ? t("of_answer_btn") : stopOn(now) ? t("boss_stop_btn") : now < boss.shieldUntil ? t("boss_coffee_btn") : weakOn(now) ? t("boss_weak_btn", { d: fmt(bossDamage() * 3) }) : t("boss_btn_hit", { d: fmt(bossDamage()) });
      btn.classList.toggle("boss-stop-on", stopOn(now));
      hint.textContent = boss.calling ? t("of_going") : t("boss_hint_active", { n: Math.ceil(left) });
    } else if (!bossOpen()) {
      btn.disabled = true;
      btn.textContent = t("tut_boss_btn");
      hint.textContent = t("tut_boss_hint", { n: state.shiftsDone + 1 + (TUT_BOSS - tutNow()) });
    } else if (boss.exiting) {
      btn.disabled = true;
      btn.textContent = t("boss_over");
    } else if (!canStart) {
      btn.disabled = true;
      btn.textContent = t("boss_cd", { n: Math.ceil((boss.cooldownUntil - now) / 1000) });
      hint.textContent = t("boss_cd_hint");
    } else {
      btn.disabled = false;
      btn.textContent = t("boss_call", { b: info.name, n: BOSS_TIME });
      hint.textContent = t("boss_reward_hint", { m: money(bossReward()) });
    }
    ready.hidden = !canStart;
    if (canStart && readyKey !== key) {
      ready.innerHTML = `<span class="mini-face">${bossSVG(info.id, true, info.cycle)}</span>${escapeHtml(t("boss_ready", { b: info.fullName }))}`;
      readyKey = key;
    }
  }
  function render() {
    renderQueued = false;
    const mult = eventMult();
    const rate = autoPaused() ? 0 : D.auto * mult * PAY;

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
    $("ledClock").textContent = gameClock();
    $("shiftNo").textContent = t("nav_shift", { n: pad(state.shiftsDone + 1) });
    $("shiftParcels").textContent = fmt(state.shiftParcels);
    $("shiftPlanText").textContent = state.shiftPlan ? t("of_plan", { p: fmt(state.shiftPlan) }) : t("parcels_word");
    $("planBar").style.width = `${state.shiftPlan ? clamp(state.shiftParcels / state.shiftPlan * 100, 0, 100) : 0}%`;
    $("planBar").parentElement.classList.toggle("met", state.shiftPlan > 0 && state.shiftParcels >= state.shiftPlan);
    const affordable = UPGRADES.filter((u, i) => !isLocked(i) && state.money >= unitCost(i, state.upgrades[i])).length;
    const badge = $("upgBadge");
    badge.hidden = affordable === 0;
    badge.textContent = affordable;
    badge.title = t("upg_ready", { n: affordable });
    $("mbMoney").textContent = money(state.money);
    const youTag = crew.player && crew.player.querySelector(".you-tag");
    if (youTag && youTag.textContent !== nm()) youTag.textContent = nm();
    renderTasks();
    scene.style.setProperty("--dawn", clamp((state.shiftSeconds / SHIFT_LEN - 0.72) / 0.28, 0, 1).toFixed(2));
    $("shiftEarned").textContent = money(state.shiftEarned);
    $("shiftBonus").textContent = money(state.shiftEarned * SHIFT_BONUS);
    $("bestShift").textContent = fmt(Math.max(state.bestShift, state.shiftParcels));

    const wb = $("workBtn");
    wb.classList.toggle("attack", boss.active);
    const tired = !outro && !rolePick && !brk && !briefing && handsTired();
    $("workLabel").textContent = outro ? t("outro_home") : rolePick ? t("rp_keep", { r: t("role_" + state.role) }) : brk ? t("break_btn", { n: breakLeft() }) : tired ? t("hands_btn", { n: Math.max(1, Math.ceil((HANDS.until - performance.now()) / 1000)) }) : t(briefing ? "brief_listen" : boss.active ? bossBtnKey() : "scan_btn");
    wb.classList.toggle("boss-stop-on", boss.active && stopOn());
    wb.classList.toggle("boss-weak-on", boss.active && weakOn());
    $("mbScan").classList.toggle("boss-stop-on", boss.active && stopOn());
    $("mbScan").classList.toggle("boss-weak-on", boss.active && weakOn());
    wb.classList.toggle("tired", tired);
    $("mobileBar").classList.toggle("tired", tired);
    wb.classList.toggle("resting", !!brk || !!outro);
    if (brk) { $("kLeft").textContent = t("break_left", { n: breakLeft() }); $("kBar").style.width = `${clamp((state.shiftSeconds - BREAK_AT) / BREAK_LEN * 100, 0, 100)}%`; setKitchenClock(); }
    wb.classList.toggle("go", !!rolePick);
    wb.classList.toggle("listen", !!briefing);
    $("mbLabel").textContent = $("workLabel").textContent;
    $("mobileBar").classList.toggle("go", !!rolePick);
    $("mobileBar").classList.toggle("listen", !!briefing);
    document.body.classList.toggle("role-on", state.role !== "scan");
    document.body.classList.toggle("role-play", rolePlaying());
    renderRoleHead();
    $("mobileBar").classList.toggle("resting", !!brk || !!outro);
    renderBuffs();
    renderMobileHud();
    $("mobileBar").classList.toggle("attack", boss.active);
    $("clickReward").textContent = outro ? "08:00" : rolePick ? t("rp_hint") : brk ? t("break_hint") : briefing ? t("brief_board", { plan: fmt(state.shiftPlan) }) : tired ? t("hands_hint") : boss.active ? `−${fmt(bossDamage() * (weakOn() ? 3 : 1))} HP` : `+${money(scanReward())}`;
    $("mbReward").textContent = $("clickReward").textContent;
    $("mobileBar").classList.toggle("long", $("clickReward").textContent.length > 14);   // длинная подсказка вместо суммы — мельче и в две строки
    $("gateScreen").textContent = `+${fmt(currentParcel.pay * D.clickPower * eventMult() * (state.energyBuff ? ENERGY_MULT : 1) * roleMult("scan"))} zł`;
    $("record").textContent = fmt(Math.max(state.record, state.parcels));
    $("totalEarned").textContent = money(state.totalEarned);
    $("upgradeCount").textContent = fmt(state.upgrades.reduce((a, b) => a + b, 0));
    $("shiftsDone").textContent = fmt(state.shiftsDone);
    $("bossWins").textContent = fmt(state.bossWins);
    $("bestCombo").textContent = fmt(state.bestCombo);
    $("sortedCount").textContent = fmt(state.sorted);
    $("fixCount").textContent = fmt(state.fixes);
    $("complaintCount").textContent = fmt(state.complaints);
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
    const active = combo >= 3 && performance.now() - lastClickAt < comboWindow();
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
      "bestShift", "clicks", "bestCombo", "rushCaught", "playSeconds", "eventSeconds", "repairLeft", "palletsShipped", "safeShifts", "sorted", "shiftPlan", "plansMet", "tasksDone", "fixes", "complaints", "trailers", "deliveries", "bumps", "sortDone", "bestStreak", "goldTrailers", "cleanRun", "bestClean", "shiftSort", "shiftSortBad", "shiftTrailers", "shiftTrips"]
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
    if (Array.isArray(saved.tasks)) s.tasks = saved.tasks.filter(x => x && TASK_POOL.some(p => p.id === x.id) && x.goal > 0)
      .slice(0, 3).map(x => ({ id: x.id, goal: Math.floor(x.goal), prog: Math.min(num(x.prog, 0), x.goal), done: x.done === true }));
    s.breakDone = saved.breakDone === true || s.shiftSeconds >= BREAK_AT + BREAK_LEN;
    s.rested = saved.rested === true;
    s.energyBuff = saved.energyBuff === true;
    s.bunBuff = saved.bunBuff === true;
    s.giftDone = saved.giftDone === true;
    s.ambience = saved.ambience !== false;
    s.volume = clamp(num(saved.volume, 0.8), 0, 1);
    s.couriersSent = Math.floor(num(saved.couriersSent, 0));
    const roles = ["scan", "sort", "unload", "truck"];
    s.role = roles.includes(saved.role) ? saved.role : "scan";
    s.shortRole = roles.includes(saved.shortRole) ? saved.shortRole : "";
    s.rolesSeen = saved.rolesSeen === true;
    const rx = saved.roleXp && typeof saved.roleXp === "object" ? saved.roleXp : {};
    s.roleXp = { scan: num(rx.scan, 0), sort: num(rx.sort, 0), unload: num(rx.unload, 0), truck: num(rx.truck, 0) };
    const rh = saved.roleHelp && typeof saved.roleHelp === "object" ? saved.roleHelp : {};
    s.roleHelp = { sort: rh.sort === true, unload: rh.unload === true, truck: rh.truck === true };
    s.playerName = typeof saved.playerName === "string" ? saved.playerName.replace(/\s+/g, " ").trim().slice(0, 20) : "";
    s.lbOff = saved.lbOff === true;
    // У тех, кто уже играл до 1.4, вступление не показываем принудительно (его можно открыть в настройках).
    s.introDone = saved.introDone === true || (saved.introDone === undefined && (s.parcels > 0 || s.totalEarned > 0));
    // 1.27: новичку склад открывается по смене за раз. Кто уже играл до этого — всё открыто сразу.
    s.tut = typeof saved.tut === "number" ? clamp(Math.floor(saved.tut), 0, TUT_FULL)
      : (s.introDone && ((saved.shiftsDone || 0) >= 1 || saved.rolesSeen === true)) ? TUT_FULL : 0;
    s.tutNew = typeof saved.tutNew === "number" ? clamp(Math.floor(saved.tutNew), 0, s.tut) : 0;
    return s;
  }

  function serialize() {
    state.record = Math.max(state.record, state.parcels);
    state.lastSaved = hiddenAt || Date.now();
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

  // Новая смена с 00:00 (каждый заход в игру и загрузка облака): недоделанная смена не засчитывается.
  function restartShift(st) {
    st.shiftSeconds = 0;
    st.breakDone = false;
    st.rested = false;
    st.energyBuff = false;
    st.bunBuff = false;
    st.giftDone = false;
    st.bumps = 0;
    st.shiftSort = 0; st.shiftSortBad = 0; st.shiftTrailers = 0; st.shiftTrips = 0;
    st.couriersSent = 0;
    st.shiftParcels = 0;
    st.shiftEarned = 0;
    st.shiftPlan = computePlan();
  }
  function applyState(next) {
    if (rolePick) closeRolePick();
    if (briefing) finishBriefing();
    cancelFight();
    stopRoleGame();
    state = next;
    combo = 0;
    recompute();
    if (!state.tasks || !state.tasks.length) newTasks();
    lastTasksHtml = "";
    setBeltPaused(autoPaused());
    clearPallet();
    dropBreak();
    dropIncident();
    clearCouriers();
    initCages();
    initCrew();
    initUnload();
    initOutCrew();
    syncScene(false);
    setRole(state.role);
    upgradeRows.forEach(r => { r.lockedShown = null; });
    achRows.forEach(r => { r.done = null; });
    portraitKey = null; readyKey = null;
    checkAchievements(true);
    lbRemark();
    requestRender();
  }

  // Доход, пока тебя нет (игра закрыта, вкладка свёрнута, комп уснул): максимум 1 час и только 5% скорости.
  const awayPay = sec => (D.auto > 0 && !autoPaused()) ? D.auto * Math.min(sec, OFFLINE_CAP) * OFFLINE_RATE : 0;
  function applyOffline() {
    const away = (Date.now() - state.lastSaved) / 1000;
    if (away < 60 || D.auto <= 0) return null;
    const sec = Math.min(away, OFFLINE_CAP);
    const produced = awayPay(away);
    if (produced <= 0) return null;
    state.parcels += produced;
    state.money += produced * PAY;
    state.totalEarned += produced * PAY;
    state.record = Math.max(state.record, state.parcels);
    return { away, sec, produced, earned: produced * PAY };
  }

  function catchUp(sec) {
    const produced = awayPay(sec);
    if (produced <= 0) return;
    state.parcels += produced;
    earn(produced * PAY);
    state.record = Math.max(state.record, state.parcels);
    if (sec >= 60) toast(t("toast_catchup", { d: fmtDuration(sec), m: money(produced * PAY) }));
  }

  /* ======================================================================
   * Settings & reset
   * ==================================================================== */
  function openSettings() {
    openModal({
      icon: "sliders", eyebrow: t("set_eyebrow"), title: t("set_title"), noAutofocus: true,
      html: `<h4>${t("acc_h")}</h4>
        <div class="acc" id="accBox"></div>
        <h4>${t("set_sound")}</h4>
        ${state.sound ? "" : `<p class="set-note">${t("set_sound_off")}</p>`}
        <label class="set-check"><input type="checkbox" id="ambToggle" ${state.ambience ? "checked" : ""}><span>${t("set_amb")}</span></label>
        <div class="row set-vol"><span>${t("set_vol")}</span><input type="range" id="volRange" min="0" max="100" step="5" value="${Math.round(vol() * 100)}"><b id="volVal">${Math.round(vol() * 100)}%</b></div>
        ${window.DPDVibe ? `<label class="set-check"><input type="checkbox" id="vibeToggle" ${window.DPDVibe.on() ? "checked" : ""}><span>${t("set_vibe")}</span></label>` : ""}
        <p>${t("set_text")}</p>
        <h4>${t("set_lang")}</h4>
        <div class="row lang-switch big" role="group"><button type="button" data-lang="ru" class="${window.I18N && I18N.lang === "ru" ? "active" : ""}">Русский</button><button type="button" data-lang="pl" class="${window.I18N && I18N.lang === "pl" ? "active" : ""}">Polski</button></div>
        <h4>${t("set_gfx")}</h4>
        <div class="row lang-switch big gfx-switch" role="group">${["auto", "lite", "full"].map(g => `<button type="button" data-gfx="${g}" class="${gfxPref() === g ? "active" : ""}">${t("gfx_" + g)}</button>`).join("")}</div>
        <p class="set-note gfx-note">${t("set_gfx_note")}${isLite() ? " " + t("gfx_now_lite") : ""}</p>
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
        accRender(body.querySelector("#accBox"));
        body.querySelectorAll("[data-gfx]").forEach(b => b.addEventListener("click", () => {
          try { localStorage.setItem("dpd-gfx", b.dataset.gfx); } catch (e) { /* ignore */ }
          if (b.dataset.gfx !== "auto") liteSlow = false;
          applyGfx();
          body.querySelectorAll("[data-gfx]").forEach(x => x.classList.toggle("active", x === b));
          const note = body.querySelector(".gfx-note");
          if (note) note.textContent = t("set_gfx_note") + (isLite() ? " " + t("gfx_now_lite") : "");
        }));
        body.querySelector("#ambToggle").addEventListener("change", e => {
          state.ambience = e.target.checked;
          save(false);
          if (state.ambience) asfx("radio");
        });
        const vt = body.querySelector("#vibeToggle");
        if (vt) vt.addEventListener("change", () => window.DPDVibe.set(vt.checked));
        const vr = body.querySelector("#volRange");
        vr.addEventListener("input", () => {
          setVolume(vr.value / 100);
          body.querySelector("#volVal").textContent = `${vr.value}%`;
        });
        vr.addEventListener("change", () => { save(false); sfx("scan"); });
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

    syncAfk();
    if (D.auto > 0 && !autoPaused() && !brk) {
      const produced = D.auto * (state.rested ? RESTED_MULT : 1) * (isAfk() || acBlocked() ? OFFLINE_RATE : 1);
      state.parcels += produced;
      state.shiftParcels += produced;
      state.record = Math.max(state.record, state.parcels);
      earn(produced * eventMult() * PAY);
      addXP(produced);
    }

    if (state.eventId) {
      state.eventSeconds--;
      if (state.eventSeconds <= 0) endEvent();
    } else if (!boss.active && !brk && --state.nextEventIn <= 0) {   // во время проверки и перерыва события ждут
      triggerEvent();
    }

    if (brk && state.shiftSeconds >= BREAK_AT + BREAK_LEN) endBreak(false);
    else if (!brk && !state.breakDone && state.shiftSeconds >= BREAK_AT && !boss.active && !boss.exiting && !introActive) startBreak();
    courierTick();
    incidentTick();
    if (state.shiftSeconds >= SHIFT_LEN) endShift();
    if (state.playSeconds % 15 === 0) save(false);
    checkAchievements();
    $("clock").textContent = new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
    requestRender();
  }

  let lastWall = Date.now();
  let acc = 0;
  let hiddenAt = 0;
  let lastInput = Date.now();
  const isAfk = () => Date.now() - lastInput > AFK_AFTER * 1000;
  function markInput() {
    const was = isAfk();
    lastInput = Date.now();
    if (was) { syncAfk(); toast(t("toast_afk_back")); }
  }
  function syncAfk() {
    const on = isAfk() && D.auto > 0;
    const n = $("afkNote");
    if (n && n.hidden === on) n.hidden = !on;
  }
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(ev => window.addEventListener(ev, markInput, { passive: true, capture: true }));
  let lastMove = 0;
  window.addEventListener("pointermove", () => { const n = Date.now(); if (n - lastMove > 1000) { lastMove = n; markInput(); } }, { passive: true });
  let introActive = false;
  let loopErrors = 0;
  function loop() {
    try { loopBody(); } catch (e) { if (loopErrors++ < 3) console.error(e); }
    try { ambTick(performance.now()); } catch (e) { /* звук не обязателен */ }
  }
  function loopBody() {
    if (document.hidden) { lastWall = Date.now(); acc = 0; return; }     // свёрнутая вкладка = пауза, а не ферма
    if (introActive || briefing || outro || rolePick) { lastWall = Date.now(); acc = 0; if (briefing) renderCombo(); return; }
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
    zoneTick(now);
    lbTick();
    const bubble = $("bossBubble");
    if (!bubble.hidden && now >= boss.bubbleUntil) bubble.hidden = true;
    if (boss.active || boss.exiting || now < boss.cooldownUntil + 300) renderBoss();

    if (rush.visible) {
      const left = (rush.endsAt - now) / RUSH_LIFETIME;
      $("rushBar").style.width = `${clamp(left * 100, 0, 100)}%`;
      if (left <= 0) hideRush(now);
    } else if (now >= rush.nextAt && !document.hidden && !boss.active && !boss.exiting && !brk) {
      showRush(now);
    }
    if (D.auto > 0 && !autoPaused() && !brk && now >= nextAutoBoxAt) {
      spawnBox(randomBoxType());
      nextAutoBoxAt = now + clamp(2600 / Math.sqrt(D.auto), 380, 2600) * rand(0.7, 1.3);
    }
    if (brk) kitchenChat(now); else chatter(now);
    if (combo > 0 && now - lastClickAt >= comboWindow()) { combo = 0; renderCombo(); }
    else if (combo >= 3) renderCombo();
    const wasTired = !!HANDS.until;
    handsTick(now);
    handsShow(now);
    if (HANDS.until && Math.ceil((HANDS.until - now) / 1000) !== HANDS.sec) { HANDS.sec = Math.ceil((HANDS.until - now) / 1000); requestRender(); }
    else if (wasTired && !HANDS.until) requestRender();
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
      lastTasksHtml = "";
      if (roleGame) { const id = roleGame.id; stopRoleGame(); startRoleGame(id); }
      if (rolePick) { const r = rolePick.reason; closeRolePick(); showRolePick(r); }
      $("parcelName").textContent = currentParcel.name;
      $("parcelInfo").textContent = currentParcel.info;
      renderSceneInfo();
      render();
      toast(t("toast_lang"));
      if (modal.open && $("modalEyebrow").textContent === (window.I18N.lang === "pl" ? "НАСТРОЙКИ" : "USTAWIENIA")) { modal.close(); setTimeout(openSettings, 120); }
    });
  }

  $("workBtn").addEventListener("click", scan);
  $("mbScan").addEventListener("click", scan);
  $("briefSkip").addEventListener("click", endBriefing);
  $("rpCards").addEventListener("click", e => { const c = e.target.closest("[data-role]"); if (c) chooseRole(c.dataset.role); });
  $("breakSkip").addEventListener("click", () => endBreak(true));
  $("outroSkip").addEventListener("click", skipOutro);
  $("incSpot").addEventListener("click", fixWrongCage);
  if (DEV_HOST && /[?&]rtest/.test(location.search)) window.__rt = { get game() { return roleGame; }, get state() { return state; }, chooseRole, showRolePick, startBriefing, startBoss, fitStage, addParked, setZone, get parked() { return PARKED; }, get docks() { return docks; }, get auto() { return D.auto; }, lbSend, cloudPush, cloudSync, openSettings, endShift, get LB() { return LB; }, get cloud() { return cloud; }, get hands() { return HANDS; }, get boss() { return boss; }, get office() { return office; }, openOffice, startAccuse: () => startAccuse(bossInfo()), ACCUSE, runMech: m => runMech(m, bossInfo()), bossInfo, bossDamage, workerSVG, CREW_LOOKS, COURIER_LOOKS };
  if (/[?&]sndtest/.test(location.search)) window.__snd = { SND, SFX, out, state, ambBuild, AMB, engineStart, engineStop, amb };
  initKitchenControls();
  // Если экран сенсорный, а браузер этого не сообщает, включаем телефонное управление после первого касания.
  document.addEventListener("pointerdown", e => { if (e.pointerType === "touch") document.body.classList.add("touch-ui"); }, { capture: true, passive: true });
  applyGfx();
  initParallax();
  gfxWatch();
  watchSceneVisible();
  initTabs();
  // Нижняя панель на телефоне видна, только когда большая кнопка ушла с экрана.
  let mobileBarOn = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => {
      mobileBarOn = !en.isIntersecting && window.matchMedia("(max-width: 800px)").matches;
      document.body.classList.toggle("mb-on", mobileBarOn);
    }).observe($("workBtn"));
  }
  $("bossBtn").addEventListener("click", e => boss.active ? (state.role === "scan" ? (acGate(e) && attackBoss()) : goFloor()) : startBoss());
  $("bossReady").addEventListener("click", startBoss);
  $("bossBody").addEventListener("click", e => { if (acGate(e)) attackBoss(); });
  $("ofReport").addEventListener("click", e => { if (boss.active && acGate(e)) attackBoss(); });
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
    if (introActive || modal.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName || "").toLowerCase();
    if (["input", "textarea", "select", "button", "a"].includes(tag)) return;
    if (rolePick && !e.repeat) {
      const n = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code.replace("Numpad", "Digit"));
      if (n >= 0) { e.preventDefault(); chooseRole(ROLE_IDS[n]); return; }
    }
    if (roleGame && roleGame.key && roleLive() && roleGame.key(e, true)) { e.preventDefault(); return; }
    if (e.repeat) return;
    if (officeKey(e) || acKey(e)) { e.preventDefault(); return; }
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      const btn = $("workBtn");
      btn.classList.add("pressed");
      setTimeout(() => btn.classList.remove("pressed"), 90);
      scan(e);
    }
  });

  document.addEventListener("keyup", e => { if (roleGame && roleGame.key) roleGame.key(e, false); });
  window.addEventListener("blur", () => roleKeys.clear());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { hiddenAt = Date.now(); save(false); lbSend(true); cloudPush(true); return; }
    checkUpdate(false);
    if (!hiddenAt) return;
    const away = (Date.now() - hiddenAt) / 1000;
    hiddenAt = 0;
    lastWall = Date.now(); acc = 0; lastInput = Date.now();
    if (away >= 60) { catchUp(away); requestRender(); }
  });
  $("lbBtn").addEventListener("click", openLeaderboard);

  /* ---- Auto-update: a page left open on a phone (or a home-screen icon) reloads itself when a new version is out ---- */
  let lastUpdateCheck = 0;
  function checkUpdate(force) {
    const now = Date.now();
    if (!force && now - lastUpdateCheck < 3 * 60 * 1000) return;
    lastUpdateCheck = now;
    if (!window.fetch || location.protocol === "file:") return;
    fetch(`version.json?t=${now}`, { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(v => {
        if (!v || typeof v.build !== "string" || v.build === BUILD) return;
        if (introActive || boss.active || modal.open || outro) { lastUpdateCheck = 0; return; }   // не мешаем бою и окнам, проверим позже
        let tried = "";
        try { tried = sessionStorage.getItem("dpd-upd") || ""; } catch (e) { /* ignore */ }
        if (tried === v.build) return;                       // уже перезагружались ради этой версии — без циклов
        try { sessionStorage.setItem("dpd-upd", v.build); } catch (e) { /* ignore */ }
        save(false);
        location.replace(`${location.pathname}?v=${encodeURIComponent(v.build)}`);
      })
      .catch(() => { /* нет сети — не страшно */ });
  }
  setTimeout(() => checkUpdate(true), 4000);
  setInterval(() => checkUpdate(false), 60 * 1000);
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
  // Каждый заход — новая смена с 00:00: недоделанная смена не засчитывается (и её нельзя «дофармить» перезаходом).
  const KEEP_SHIFT = DEV_HOST && /[?&]rtest/.test(location.search) && /[?&]keepshift/.test(location.search);
  const shiftWasOn = state.introDone && state.shiftSeconds >= 20;
  if (!KEEP_SHIFT) restartShift(state);
  buildUpgrades();
  buildAchievements();
  checkAchievements(true);
  chooseParcel();
  if (!state.shiftPlan) state.shiftPlan = computePlan();
  if (!state.tasks || !state.tasks.length) newTasks();
  initCages();
  initDocks();
  initParked();
  initCrew();
  initUnload();
  initOutCrew();
  $("zoneTabs").addEventListener("click", e => {
    const b = e.target.closest("[data-zone]");
    if (!b || briefing || brk || !zoneOpen(b.dataset.zone)) return;
    setZone(b.dataset.zone, true);
  });
  syncScene(false);
  if (!roleOpen(state.role)) state.role = "scan";
  setRole(state.role);
  tutSync();
  fitCurve();
  requestAnimationFrame(fitCurve);
  window.addEventListener("resize", fitCurve);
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
      if (first) setTimeout(startBriefing, 900);
    });
  }

  if (state.introDone && !state.rolesSeen && !brk && openRoles().length > 1) setTimeout(() => { if (!briefing && !brk && !outro && !introActive) showRolePick("new"); }, 1200);
  // каждый новый заход — новая смена, значит участок можно выбрать заново (если открыто больше одного)
  if (state.introDone && state.rolesSeen && !state.tutNew && !KEEP_SHIFT) setTimeout(() => { if (!brk && !briefing && !outro && !introActive) showRolePick("visit"); }, 900);
  if (!state.introDone) runIntro();
  else if (offline) {
    log(t("log_offline", { m: money(offline.earned) }), "DONE");
    openModal({
      icon: "clock", eyebrow: t("off_eyebrow"), title: t("off_title"), kind: "offline",
      html: `<p>${t("off_text", { d: fmtDuration(offline.away), r: Math.round(OFFLINE_RATE * 100), cap: offline.away > OFFLINE_CAP ? t("off_cap") : "" })}</p>
        <div class="report">
          <div><small>${t("lbl_parcels")}</small><b>${fmt(offline.produced)}</b></div>
          <div class="accent"><small>${t("lbl_earned")}</small><b>+${money(offline.earned)}</b></div>
        </div>
        ${KEEP_SHIFT ? "" : `<p>${t("off_shift")}</p>`}`,
      actions: [{ label: t("btn_collect"), primary: true }]
    });
  } else if (shiftWasOn && !KEEP_SHIFT) {
    log(t("log_shift_restart", { n: pad(state.shiftsDone + 1) }));
    setTimeout(() => toast(t("toast_shift_restart")), 900);
  }
  save(false);
  if (cloudOn()) setTimeout(cloudSync, 400);
  if (LB_LIVE && state.introDone && !state.lbOff) setTimeout(() => lbSend(true), 2500);   // узнать свою строку рейтинга
  if (state.introDone && state.tutNew) setTimeout(() => { if (!briefing && !introActive && state.tutNew) tutCard(() => { if (!briefing && !rolePick && openRoles().length > 1) showRolePick("new"); }); }, 1600);
})();
