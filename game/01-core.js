/* DPD Warehouse Tycoon — game/01-core.js (1/10): основа: константы, иконки, пиксельные человечки, данные игры, state, помощники, звук-канал, toast/лог/окно.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";
/* Fan-made, unofficial. No dependencies. До 1.53 весь код был одним файлом game.js.
 * Save key is unchanged since 1.0, old saves are migrated automatically.
 */

/* ======================================================================
 * Constants
 * ==================================================================== */
const $ = id => document.getElementById(id);
const t = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
const SAVE_KEY = "dpd-warehouse-tycoon-v1";
const SAVE_VERSION = 4;
const BUILD = "1.71.1";         // должен совпадать с version.json — по нему открытая старая вкладка понимает, что вышло обновление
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
  warehouse: '<path d="M3 10l9-6 9 6v10H3z"/><rect x="7" y="13" width="10" height="7"/><path d="M7 16h10"/>',
  trend: '<path d="M4 20V15M9 20V12M14 20V9M19 20V6"/><path d="M4 11l5-4 4 2 7-6"/><path d="M16 3h4v4"/>',
  people: '<circle cx="12" cy="8" r="3"/><path d="M6.5 20c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5"/><circle cx="5" cy="10" r="2.2"/><path d="M1.5 19c0-2.4 1.6-4.2 3.8-4.2"/><circle cx="19" cy="10" r="2.2"/><path d="M22.5 19c0-2.4-1.6-4.2-3.8-4.2"/>',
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
/* ---- 1.42: пиксельные человечки (как на макете): спрайт 15×23 «пикселей», два кадра ходьбы ---- */
// 1.45: стройнее — голова меньше, ноги длиннее; чёрная футболка с красным воротником и значком
const PX_BODY = [
  ".....kkkkk.....",
  "....khhhhhk....",
  "....khhhhhk....",
  "....khssshk....",
  "....ksesesk....",
  "....ksssssk....",
  ".....ksSsk.....",
  "...kkRRsRRkk...",
  "..kttRttttttk..",
  "..ktttttttttk..",
  "..ktttttttttk..",
  ".kstttttttttsk.",
  ".kstttttttttsk.",
  ".ksLLLLLLLLLsk.",
  ".kskpppppppksk.",
  "...kpppppppk..."
];
const PX_LEGS_A = ["...kpppkpppk...", "...kpppkpppk...", "...kpppkpppk...", "...kpppkpppk...", "...kpppkpppk...", "...kpppkpppk...", "...kpppkpppk...", "...kpppkpppk...", "...kbbbkbbbk...", "..kbbbbkbbbbk.."];
const PX_LEGS_B = ["...kpppkpppk...", "...kpppkpppk...", "..kpppk.kpppk..", "..kpppk.kpppk..", ".kpppk...kpppk.", ".kpppk...kpppk.", ".kpppk...kpppk.", ".kpppk...kpppk.", ".kbbbk...kbbbk.", "kbbbbk...kbbbbk"];
const isDark = c => { const n = parseInt(String(c).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 90; };
function pxRows(rows, pal, y0, PW, PH) {
  let out = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x];
      if (c === "." || !pal[c]) { x++; continue; }
      let x2 = x; while (x2 < row.length && row[x2] === c) x2++;
      out += `<rect x="${(x * PW - 3.33).toFixed(2)}" y="${((y0 + y) * PH + 3).toFixed(2)}" width="${((x2 - x) * PW + 0.05).toFixed(2)}" height="${(PH + 0.05).toFixed(2)}" fill="${pal[c]}"/>`;
      x = x2;
    }
  });
  return out;
}
function pixelWorker({ hair = "#3a2a20", style = "short", phones = "", top = "#3a414a", pants = "#262a2f", vest = "#e9c548", skin = "#d6a37c", tool = "", lower = "", beard = false, build = "", broad = false, h = 1 } = {}) {
  if (!build && broad) build = "stocky";
  const PW = 66.67 / 15, PH = 115 / 26;
  const body = PX_BODY.slice();
  const pal = { k: "#0b0c0e", h: hair, s: skin, S: tint(skin, -0.18), e: "#1a1a1a", p: pants, b: "#2a2420", L: lower || top };
  if (vest) { pal.t = vest; pal.R = vest; pal.W = "#e8ecea"; pal.L = vest; body[7] = "...kkttsttkk..."; body[8] = "..ktttttttttk.."; body[10] = "..kWWWWWWWWWk.."; body[11] = ".kRtttttttttRk."; body[12] = ".kRtttttttttRk."; pal.R = top; body[13] = ".kRLLLLLLLLLRk."; }
  else { pal.t = top; pal.R = isDark(top) ? "#c42f2a" : tint(top, -0.25); }
  if (style === "beanie") { pal.n = "#2b2e32"; pal.N = "#454a52"; body[1] = "....knnnnnk...."; body[2] = "....knnnnnk...."; body[3] = "....kNNNNNk...."; }
  else if (style === "bald") { body[1] = "....ksssssk...."; body[2] = "....ksssssk...."; body[3] = "....ksssssk...."; }
  else if (style === "hood") { pal.n = top; body[1] = "...knnnnnnnk..."; body[2] = "...knnnnnnnk..."; body[3] = "...knhssshnk..."; }
  else if (style === "bun" || style === "curly") { body[0] = "....kkkkkkk...."; body[1] = "...khhhhhhhk..."; }
  if (beard) { body[5] = "....khssshk...."; body[6] = ".....khhhk....."; }
  if (phones) { pal.r = phones; body[3] = "...rkhssshkr..."; body[4] = "...rksesesk" + "r..."; }
  let g = pxRows(body, pal, 0, PW, PH);
  if (tool === "scanner") g += `<rect x="${(12 * PW - 3.33).toFixed(2)}" y="${(13 * PH + 3).toFixed(2)}" width="${(2 * PW).toFixed(2)}" height="${(PH * 1.6).toFixed(2)}" fill="#25292c"/><rect x="${(13.4 * PW - 3.33).toFixed(2)}" y="${(13 * PH + 3).toFixed(2)}" width="${(0.6 * PW).toFixed(2)}" height="${(PH * 0.5).toFixed(2)}" fill="#ff3b4d"/>`;
  const legA = pxRows(PX_LEGS_A, pal, 16, PW, PH), legB = pxRows(PX_LEGS_B, pal, 16, PW, PH);
  const k = build === "heavy" ? 1.12 : build === "stocky" ? 1.06 : build === "thin" ? 0.9 : 1;
  const wrap = k === 1 ? "" : ` transform="matrix(${k} 0 0 1 ${(30 * (1 - k)).toFixed(2)} 0)"`;
  const hs = h && Math.abs(h - 1) > 0.005 ? ` style="scale:${(+h).toFixed(3)};transform-origin:50% 100%"` : "";
  return `<svg viewBox="${W_VB}" aria-hidden="true" shape-rendering="crispEdges" class="px-man"${hs}><g${wrap}>${g}<g class="px-legs-a">${legA}</g><g class="px-legs-b">${legB}</g></g></svg>`;
}
const PIXEL_PEOPLE = true;
// 1.50: люди в зале — картинки с макета (5 поз). Волосы, кожа и верх перекрашиваются под внешность человека.
const HM_POSES = ["p1", "p2", "p3", "p4", "p5"], HM_BACK = { p3: 1, p4: 1 };
const HM = { img: {}, url: new Map(), wait: false };
HM_POSES.forEach(n => { const i = new Image(); i.src = `sprites/${n}.png`; HM.img[n] = i; });
const hx = c => { c = String(c || "").replace("#", ""); if (c.length === 3) c = c.replace(/./g, "$&$&"); const n = parseInt(c, 16); return isNaN(n) ? null : [n >> 16 & 255, n >> 8 & 255, n & 255]; };
// ---- 1.66: люди нарисованы заново по фото со склада: свои кофты и пуховики, оранжевый жилет с двумя серыми полосами,
// у курьеров — красно-чёрная куртка, после смены — своя одежда без жилета. Каждая буква — точка рисунка (обводка K;
// волосы H/h/g, кожа S/s/z, кофта C/c/x, рукава R/r/q, штаны P/p/o, обувь B/b — свет/основной/тень; глаз e, рот m).
// Лист 66×47: три кадра по 22 точки (стоит, шаг, шаг), браузер увеличивает его без сглаживания. Не нужен сервер:
// всё рисуется в коде. Образцы и то же самое на Python — tools/people_art.py и tools/people_render.py.
// 1.71: старые точечные рисунки PP заменены «скелетом» ниже (rgFrame); от 1.66 остался выбор одежды ppOpts.
const PP_ORANGE = "#f07a1f", PP_FW = 22, PP_FH = 47;
const ppSh = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
const ppHash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const ppLum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
// внешность из игры → одежда нового человечка
function ppOpts(L, pose) {
  const h = ppHash(`${L.hair}${L.top}${L.skin}${L.pants}${L.style}`);
  const courier = L.kind === "courier", casual = !!L.casual;
  const top = L.top || "#3b3d42";
  const o = { hair: L.hair || "#3a2a20", skin: L.skin || "#d6a37c", pants: L.pants || "#1e2023", shoe: "#17181c", style: L.style || "", beard: !!L.beard };
  if (courier) Object.assign(o, { top: "jacket", shirt: "#1b1b1f", sleeve: "#c8302b" });
  else Object.assign(o, { top: L.coat === "puffer" || (!casual && h % 4 === 1) ? "puffer" : "hoodie", shirt: top, sleeve: top });
  o.vest = courier || casual ? null : PP_ORANGE;                         // на складе жилет у всех, кроме курьеров
  const pl = hx(o.pants) || [30, 32, 35];
  o.stripe = !casual && !courier && ppLum(pl) < 60 && h % 3 !== 0;       // чёрные спортивные штаны с белой полосой
  o.gloves = !casual && !courier && h % 3 === 1;
  if (L.phones) o.muffs = L.phones; else if (!casual && h % 5 === 2) o.muffs = h % 2 ? "#2a2a30" : "#e8e8e4";
  o.scanner = pose === "p1" && !casual;
  return o;
}
// ---- 1.71: люди на «скелете». Кадр по-прежнему 22×47 точек (та же плотность, что у фона), но человек собирается
// из костей: таз, корпус, голова, руки и ноги с суставами. Три вида — ¾ спереди, боком, со спины (строки листа),
// 19 поз (столбцы): стоит ×2 (дыхание), шаг ×4, наклон ×2, несёт коробку, шаг с коробкой ×4, ставит, радость,
// пьёт, чинит ×2, сканирует. Рисуется один раз на внешность и кешируется (hmURL), в игре — только смена кадров в CSS.
const RG = { W: 22, H: 47, PSI: [30, 90, 150] };
const RG_POSES = (() => {
  const base = { pitch: 0, br: 0, lh: 0, lk: 0, rh: 0, rk: 0, la: 4, le: 8, ra: -3, re: 8, sp: 0, box: 0, hold: "" };
  const walk = [
    { lh: 24, lk: 6, rh: -20, rk: 16, la: -20, le: 10, ra: 22, re: 14 },
    { lh: 4, lk: 2, rh: 6, rk: 46, la: 2, le: 8, ra: 2, re: 8 },
    { rh: 24, rk: 6, lh: -20, lk: 16, ra: -20, re: 10, la: 22, le: 14 },
    { rh: 4, rk: 2, lh: 6, lk: 46, la: 2, le: 8, ra: 2, re: 8 }];
  const carry = { la: 24, le: 62, ra: 24, re: 62, box: 1, pitch: -4 };
  const list = [
    {}, { br: 1, la: 6, ra: -1 },                                                     // 0–1 стоит, дышит
    ...walk,                                                                          // 2–5 шаг
    { lh: 38, lk: 58, rh: 30, rk: 50, pitch: 24, la: 30, le: 14, ra: 24, re: 18 },    // 6 тянется вниз
    { lh: 72, lk: 112, rh: 64, rk: 104, pitch: 32, la: 20, le: 12, ra: 14, re: 14 },  // 7 присел у ленты
    { ...carry },                                                                     // 8 стоит с коробкой
    ...walk.map(w => ({ ...w, ...carry, pitch: -3 })),                                // 9–12 идёт с коробкой
    { ...carry, lh: 70, lk: 108, rh: 62, rk: 100, pitch: 26, la: 50, le: 40, ra: 50, re: 40 },   // 13 ставит
    { la: 150, le: 14, ra: 150, re: 14, sp: 26 },                                     // 14 радость
    { la: 38, le: 118, hold: "can" },                                                 // 15 пьёт
    { lh: 26, lk: 40, rh: 18, rk: 32, pitch: 22, la: 58, le: 30, ra: 48, re: 24, hold: "tool" },  // 16 чинит
    { lh: 26, lk: 40, rh: 18, rk: 32, pitch: 22, la: 40, le: 46, ra: 70, re: 6, hold: "tool" },   // 17
    { la: 66, le: 12, hold: "scan" }];                                                // 18 сканирует
  return list.map(p => ({ ...base, ...p }));
})();
const RG_N = RG_POSES.length;
// головы 8×8: h волосы (H свет, g тень), S/s/z кожа, e глаз, m рот, a ухо
const RG_HEAD = {
  30: ["..hhhh..", ".hHHhhh.", "hHhhhhhh", "hSSSsshh", "SeSesahh", "SSSszahh", ".mSsszh.", "..zsz..."],
  90: ["..hhhh..", ".hHHhhh.", ".hhhhhhh", ".SSshhhh", ".eSszahh", "SSsszahh", ".mSszhh.", "..zsz..."],
  150: ["..hhhh..", ".hHHhhh.", "hHhhhhhh", "hhhhhhhh", "ahhhhhha", "zhhhhhhz", ".hhhhhh.", "..zssz.."]
};
function rgHead(psi, o) {
  const g = RG_HEAD[psi].map(r => r.split("")), st = o.style, back = psi === 150;
  const each = f => g.forEach((r, y) => r.forEach((ch, x) => { const n = f(ch, x, y); if (n) r[x] = n; }));
  const top = [["........"], ...g];   // запасная строка сверху для пучка и шапки
  if (st === "bald") each((ch, x, y) => "hHg".includes(ch) && (y < 3 || x < 5 || back && y < 4) ? (y < 2 ? "S" : "s") : 0);
  if (st === "buzz") each((ch, x, y) => "hH".includes(ch) ? (y === 0 ? "." : "g") : 0);
  if (st === "long" || st === "neck" || st === "mid") { g[6][back ? 1 : 5] = "h"; g[6][6] = "h"; g[7][back ? 1 : 5] = "h"; g[7][6] = "g"; if (back) g[7] = ".hhhhhh.".split(""); }
  if (st === "curly") each((ch, x, y) => ch === "h" && (x + y) % 2 ? "H" : 0);
  if (st === "beanie") each((ch, x, y) => y < 3 && ch !== "." ? (y === 2 ? "O" : x < 3 ? "N" : "n") : 0);
  if (st === "hood") each((ch, x, y) => "hHg".includes(ch) ? ({ h: "c", H: "C", g: "x" })[ch] : (y > 2 && y < 7 && (back ? false : x === 6) ? "x" : 0));
  if (o.beard && !back) each((ch, x, y) => y >= 5 && "sSzm".includes(ch) && x < 5 ? "g" : 0);
  if (o.muffs) each((ch, x, y) => ch === "a" ? "E" : (y === 0 && ch !== "." && (back || x === 5) ? "E" : 0));
  const rows = g.map(r => r.join(""));
  if (st === "bun") rows.unshift(back ? "...hh..." : ".....hh.");
  else rows.unshift(top[0][0]);
  return rows;
}
const rgLerp = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * (t - a) / (b - a); } return pts[pts.length - 1][1]; };
const RG_TW = [[-0.1, 3], [0.1, 3.2], [0.35, 3.1], [0.7, 3.6], [0.86, 3.9], [0.95, 3.4], [1.02, 2]], RG_TD = [[-0.1, 2.4], [0.5, 2.6], [0.8, 2.9], [1.02, 1.8]];
function rgFrame(psi, P, o, pal, out, ox, oy, stride) {
  const W = RG.W, H = RG.H, R = Math.PI / 180, cs = Math.cos(psi * R), sn = Math.sin(psi * R), CX = 11;
  const dir = (a, sp, side) => [side * Math.sin(sp * R), Math.sin(a * R) * Math.cos(sp * R), Math.cos(a * R) * Math.cos(sp * R)];
  const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  // кости в координатах тела: [вправо, вперёд, вниз], ноль — таз
  const pitch = P.pitch * R, L = 13.2;
  const spine = t => [0, t * L * Math.sin(pitch), -t * L * Math.cos(pitch) - (t > 0.55 ? P.br * (t - 0.55) / 0.45 : 0)];
  const legs = [-1, 1].map(side => {
    const a = (side < 0 ? P.lh : P.rh), k = (side < 0 ? P.lk : P.rk), spl = side * 0.8 * Math.sin(Math.min(k, 90) * R);
    const hip = [side * 1.9, 0, 0.6], knee = add(hip, [spl, Math.sin(a * R), Math.cos(a * R)], 9.2), ank = add(knee, [-spl * 0.4, Math.sin((a - k) * R), Math.cos((a - k) * R)], 8.6);
    return { side, hip, knee, ank, toe: add(ank, [0, 1, 0], 2.6) };
  });
  const shift = 44.2 - Math.max(...legs.map(l => l.ank[2] + 0.7));     // ноги стоят на полу: тело само опускается и поднимается
  const arms = [-1, 1].map(side => {
    const a = side < 0 ? P.la : P.ra, e = side < 0 ? P.le : P.re, s = spine(0.9);
    const sh = [side * 4.4, s[1], s[2] + 0.6], el = add(sh, dir(a, P.sp, side), 7), hand = add(el, dir(a + e, P.sp * 0.5, side), 6.1);
    return { side, sh, el, hand };
  });
  const pj = p => [CX - p[0] * cs - p[1] * sn, p[2] + shift], dp = p => -p[0] * sn + p[1] * cs;
  // кусок рисунка: маска + цвета; потом свет слева-сверху, тень справа-снизу и тёмная обводка вокруг
  const frame = new Uint8ClampedArray(W * H * 4);
  const part = () => ({ m: new Uint8Array(W * H), c: new Array(W * H), f: new Uint8Array(W * H) });
  const put = (pt, x, y, col, flat) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; pt.m[i] = 1; pt.c[i] = col; pt.f[i] = flat ? 1 : 0; };
  const cap = (pt, a, b, r, col) => {
    const x0 = Math.floor(Math.min(a[0], b[0]) - r), x1 = Math.ceil(Math.max(a[0], b[0]) + r), y0 = Math.floor(Math.min(a[1], b[1]) - r), y1 = Math.ceil(Math.max(a[1], b[1]) + r);
    const dx = b[0] - a[0], dy = b[1] - a[1], ll = dx * dx + dy * dy || 1e-6;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / ll));
      if (Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t) <= r) put(pt, x, y, col);
    }
  };
  const blit = pt => {
    const inM = (x, y) => x >= 0 && y >= 0 && x < W && y < H && pt.m[y * W + x];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (pt.m[i]) {
        let c = pt.c[i];
        if (!pt.f[i]) { const lit = !inM(x - 1, y) || !inM(x, y - 1), dk = !inM(x + 1, y) || !inM(x, y + 1); if (lit && !dk) c = ppSh(c, 1.2); else if (dk && !lit) c = ppSh(c, 0.76); }
        frame.set([c[0], c[1], c[2], 255], i * 4);
      } else if (inM(x - 1, y) || inM(x + 1, y) || inM(x, y - 1) || inM(x, y + 1)) frame.set([19, 18, 24, 255], i * 4);
    }
  };
  // тень на полу
  const fx = (pj(legs[0].ank)[0] + pj(legs[1].ank)[0]) / 2;
  for (let x = Math.round(fx - 6); x <= Math.round(fx + 5); x++) for (const y of [45, 46]) if (x >= 0 && x < W && (y === 46 || Math.abs(x + 0.5 - fx) < 4.5)) frame.set([12, 10, 16, 70], (y * W + x) * 4);
  const parts = [];
  // ноги
  legs.forEach(l => {
    const far = dp(l.hip) < 0 && Math.abs(sn) > 0.5, pt = part(), k = far ? 0.8 : 1;
    const pc = ppSh(pal.pants, k), A = pj(l.hip), Kn = pj(l.knee), An = pj(l.ank);
    cap(pt, A, Kn, 1.8, pc); cap(pt, Kn, An, 1.6, pc);
    cap(pt, [Kn[0] - 0.2, Kn[1] - 0.6], [Kn[0], Kn[1] + 0.8], 0.7, ppSh(pal.pants, k * 0.85));       // складка на колене
    if (o.stripe && !far) { const off = Math.abs(sn) > 0.5 ? 0 : l.side * -cs * 1.1; cap(pt, [A[0] + off, A[1] + 1], [An[0] + off, An[1] - 1], 0.35, pal.refl); }
    const b1 = pj(add(l.ank, [0, 0, 1], 0.7)), b2 = pj(add(l.toe, [0, 0, 1], 0.7));
    cap(pt, b1, b2, 1.3, ppSh(pal.boot, k)); cap(pt, [b1[0], b1[1] + 1.1], [b2[0], b2[1] + 1.1], 0.4, ppSh(pal.boot, 1.9));   // подошва
    parts.push({ d: -100 + dp(l.knee), pt });
  });
  // корпус: обходим позвоночник снизу вверх и закрашиваем ширину видимых граней
  const torso = part(), tv = o.vest, jacket = o.top === "jacket", puffer = o.top === "puffer";
  const tcol = (t, face, loc, y) => {
    const side = face === "S" ? 0.84 : 1;
    if (t < 0.06) return ppSh(pal.pants, side);
    let c = pal.shirt, flat = false;
    if (jacket) c = t > 0.48 ? pal.sleeve : pal.shirt;
    if (puffer && y % 3 === 0) c = ppSh(c, 0.82);
    if (!tv && face === "F" && o.top === "hoodie") {
      if (t > 0.14 && t < 0.36 && Math.abs(loc) < 2.2) c = ppSh(c, t < 0.17 ? 0.7 : 0.88);
      if (t > 0.66 && t < 0.88 && Math.abs(Math.abs(loc) - 0.9) < 0.45) c = ppSh(c, 1.5);
    }
    if (jacket && face === "F" && Math.abs(loc) < 0.45 && t < 0.9) c = [150, 152, 150];
    const vest = tv && (face === "F" ? t < 0.86 && !(t > 0.6 && Math.abs(loc) < (t - 0.6) * 7) : face === "B" ? t < 0.9 : t < 0.8);
    if (vest) {
      c = pal.vest;
      if (Math.abs(t - 0.27) < 0.04 || Math.abs(t - 0.5) < 0.04) c = pal.refl;
      else if (face === "F" && Math.abs(loc) < 0.5) { c = ppSh(pal.vest, 0.78); flat = true; }
    }
    if (o.top !== "jacket" && face === "B" && t > 0.74 && Math.abs(loc) < 2.3) c = ppSh(pal.shirt, 0.9);    // капюшон на спине
    if (face === "F" && t > 0.92) c = ppSh(pal.shirt, 0.8);                                                   // ворот
    return [ppSh(c, side), flat];
  };
  const tpx = new Float32Array(W * H).fill(-1);
  for (let t = -0.1; t <= 1.02; t += 0.02) {
    const p = spine(t), [sx, sy] = pj(p), w = rgLerp(RG_TW, t), d = rgLerp(RG_TD, t), y = Math.floor(sy);
    const fA = sx - w * cs - d * sn, fB = sx + w * cs - d * sn;          // перед: r = ±w, f = +d
    const bA = sx - w * cs + d * sn, bB = sx + w * cs + d * sn;          // спина: f = −d
    const lo = Math.min(fA, fB, bA, bB), hi = Math.max(fA, fB, bA, bB);
    for (let x = Math.floor(lo); x <= Math.ceil(hi); x++) {
      const px = x + 0.5; if (px < lo || px > hi) continue;
      let face = "S", loc = 0;
      if (cs > 0.2 && px >= Math.min(fA, fB) && px <= Math.max(fA, fB)) { face = "F"; loc = (sx - d * sn - px) / cs; }
      else if (cs < -0.2 && px >= Math.min(bA, bB) && px <= Math.max(bA, bB)) { face = "B"; loc = (sx + d * sn - px) / cs; }
      if (y < 0 || y >= H || x < 0 || x >= W) continue;
      tpx[y * W + x] = t;
      const [c, flat] = tcol(t, face, loc, y);
      put(torso, x, y, c, flat);
    }
  }
  parts.push({ d: 0, pt: torso });
  // голова
  const head = part(), nk = pj(spine(1.0)), hr = rgHead(psi, o), hx0 = Math.round(nk[0]) - (psi === 150 ? 4 : psi === 90 ? 5 : 4), hy0 = Math.round(nk[1]) - hr.length + 1;
  const hpal = { h: pal.hair, H: ppSh(pal.hair, 1.45), g: ppSh(pal.hair, 0.72), S: ppSh(pal.skin, 1.12), s: pal.skin, z: ppSh(pal.skin, 0.82), a: ppSh(pal.skin, 0.8),
    e: [26, 20, 22], m: ppSh(pal.skin, 0.66), E: pal.muff, N: ppSh(pal.beanie, 1.35), n: pal.beanie, O: ppSh(pal.beanie, 0.75), C: ppSh(pal.shirt, 1.2), c: pal.shirt, x: ppSh(pal.shirt, 0.75) };
  put(head, Math.round(nk[0]) - 1, Math.round(nk[1]) + 1, ppSh(pal.skin, 0.78), true); put(head, Math.round(nk[0]), Math.round(nk[1]) + 1, ppSh(pal.skin, 0.78), true);
  hr.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (hpal[r[i]]) put(head, hx0 + i, hy0 + j, hpal[r[i]], true); });
  parts.push({ d: 0.1, pt: head });
  // коробка в руках
  if (P.box) {
    const bx = part(), f0 = 2.8 + Math.max(0, Math.sin(pitch)) * 6, f1 = f0 + 6.2, hw = 4.7, by = spine(0.62)[2] + shift - 3.6, bh = 7;
    const xs = [[-hw, f0], [hw, f0], [-hw, f1], [hw, f1]].map(([r, f]) => CX - r * cs - f * sn), lo = Math.min(...xs), hi = Math.max(...xs);
    const near = cs > 0.2 ? Math.min(xs[2], xs[3]) : Math.max(xs[0], xs[1]);                         // ребро между гранями
    const corner = sn > 0.2 ? Math.max(xs[2], xs[3]) : Math.min(xs[2], xs[3]);
    for (let y = Math.floor(by); y < by + bh; y++) for (let x = Math.floor(lo); x <= Math.ceil(hi); x++) {
      const px = x + 0.5; if (px < lo || px > hi) continue;
      const top = y < by + 1.5, sideFace = Math.abs(sn) > 0.3 && (sn > 0 ? px > corner : px < corner);
      let c = top ? ppSh(pal.box, 1.18) : sideFace ? ppSh(pal.box, 0.82) : pal.box;
      if (top && Math.abs(px - (lo + hi) / 2) < 0.8) c = [214, 186, 140];                             // скотч
      if (!top && !sideFace && y >= by + 3 && y < by + 5 && Math.abs(px - (lo + (sn > 0.3 ? corner : hi)) / 2) < 1.2) c = [232, 230, 222];   // наклейка
      put(bx, x, y, c, true);
    }
    void near;
    parts.push({ d: dp([0, (f0 + f1) / 2, 0]) + 0.2, pt: bx });
  }
  // руки
  const sleeve = pal.sleeve;
  arms.forEach(a => {
    const far = dp(a.sh) < -1, k = far ? 0.8 : 1, pt = part(), S = pj(a.sh), E = pj(a.el), Hn = pj(a.hand);
    cap(pt, S, E, 1.45, ppSh(sleeve, k)); cap(pt, E, Hn, 1.3, ppSh(sleeve, k));
    if (puffer) cap(pt, [E[0], E[1] - 0.5], [E[0], E[1] + 0.5], 1.2, ppSh(sleeve, k * 0.8));
    const hc = ppSh(o.gloves ? pal.glove : pal.skin, k), tip = add(a.hand, dir((a.side < 0 ? P.la + P.le : P.ra + P.re), P.sp * 0.5, a.side), 1.4);
    cap(pt, Hn, pj(tip), 1.15, hc);
    const T = pj(tip);
    if (a.side < 0 && P.hold === "can") { for (let j = -2; j <= 1; j++) { put(pt, T[0] - 1, T[1] + j, [58, 123, 213], true); put(pt, T[0], T[1] + j, [42, 92, 170], true); } put(pt, T[0] - 1, T[1] - 2, [207, 224, 247], true); }
    if (a.side < 0 && (P.hold === "scan" || (o.scanner && !P.box && !P.hold))) { put(pt, T[0] - 1, T[1], [37, 41, 44], true); put(pt, T[0] - 2, T[1], [37, 41, 44], true); put(pt, T[0] - 1, T[1] + 1, [37, 41, 44], true); put(pt, T[0] - 2, T[1] - 1, [229, 43, 60], true); }
    if (a.side > 0 && P.hold === "tool") { put(pt, T[0] - 1, T[1] - 1, [160, 166, 170], true); put(pt, T[0] - 2, T[1] - 2, [200, 205, 208], true); put(pt, T[0] - 2, T[1] - 3, [160, 166, 170], true); }
    parts.push({ d: dp(a.sh) + (a.side < 0 && P.hold ? 3 : 0) + (P.box ? dp([0, 6, 0]) : 0) + (far ? -0.5 : 0.5) + 0.05 * (a.side < 0 ? 1 : 0), pt });
  });
  parts.sort((a, b) => a.d - b.d).forEach(p => blit(p.pt));
  for (let y = 0; y < H; y++) out.set(frame.subarray(y * W * 4, (y + 1) * W * 4), ((oy + y) * stride + ox) * 4);
}
function rgPalette(o) {
  const c = (k, d) => hx(k) || d;
  return { hair: c(o.hair, [58, 42, 32]), skin: c(o.skin, [214, 163, 124]), shirt: c(o.shirt, [59, 61, 66]), sleeve: c(o.sleeve, [59, 61, 66]), pants: c(o.pants, [30, 32, 35]),
    vest: o.vest ? c(o.vest, [240, 122, 31]) : null, refl: [198, 201, 196], boot: [29, 30, 34], glove: [168, 171, 164], muff: c(o.muffs || "#2a2a30", [42, 42, 48]),
    beanie: [36, 38, 44], box: [170, 126, 88] };
}
// лист: столбцы — позы, строки — вид ¾ спереди, боком (смотрит влево), со спины
function ppSheet(pose, L) {
  const o = ppOpts(L, pose), pal = rgPalette(o), W = RG.W * RG_N, H = RG.H * 3;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), d = x.createImageData(W, H);
  RG.PSI.forEach((psi, row) => RG_POSES.forEach((P, col) => rgFrame(psi, P, o, pal, d.data, col * RG.W, row * RG.H, W)));
  x.putImageData(d, 0, 0);
  return c.toDataURL();
}
function hmKey(pose, L) { return pose + JSON.stringify(L); }
function hmURL(pose, L) {
  const key = hmKey(pose, L);
  if (!HM.url.has(key)) HM.url.set(key, ppSheet(pose, L));
  return HM.url.get(key);
}
function hmWaitLoad() {
  if (!HM.wait) { HM.wait = true; Promise.all(HM_POSES.map(n => HM.img[n].decode().catch(() => {}))).then(() => { HM.wait = false; hmRefresh(); }); }
}
function hmRefresh() {
  document.querySelectorAll(".hm[data-k]").forEach(el => { const L = JSON.parse(el.dataset.k); el.style.backgroundImage = `url('${hmURL(el.dataset.p, L)}')`; });
  document.querySelectorAll("image[data-boss]").forEach(el => el.setAttribute("href", bossURL(el.dataset.boss)));   // 1.54: начальники
}
function hmPose(L) {
  if (L.pose && HM.img[L.pose]) return L.pose;
  let h = 0; const s = `${L.hair}${L.top}${L.skin}${L.h}${L.w}`; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return HM_POSES[h % HM_POSES.length];
}
// 1.71: лист людей и pixel.css должны быть одной версии. Если браузер взял pixel.css из старого кеша (старая index.html
// с прежним ?v=, сервер отдаёт файлы без учёта ?v=), --rig-sheet не совпадёт — подгружаем свежий pixel.css этой сборки.
const RG_SHEET = "2";
function rgCheckCss() {
  if (rgCheckCss.done) return;
  rgCheckCss.done = true;
  if (getComputedStyle(document.documentElement).getPropertyValue("--rig-sheet").trim() === RG_SHEET) return;
  const old = document.querySelector('link[rel="stylesheet"][href*="pixel.css"]');
  const ln = document.createElement("link");
  ln.rel = "stylesheet"; ln.href = `pixel.css?v=${BUILD}&r=${Date.now()}`;
  ln.onload = () => { if (old) old.remove(); };
  if (old) old.after(ln); else document.head.appendChild(ln);
}
function hallMan(look = {}) {
  const L = { hair: look.hair, skin: look.skin || "#d6a37c", top: look.top || "", style: look.style || "", pants: look.pants || "" };
  if (look.casual) L.casual = 1;                       // после смены — своя одежда без жилета
  if (look.coat) L.coat = look.coat;
  if (look.phones) L.phones = look.phones;
  if (look.beard) L.beard = 1;
  if (look.kind) L.kind = look.kind;                   // "courier" — красно-чёрная куртка
  const pose = look.pose || hmPose(look);
  const sx = clamp((look.w || 38) / 38, 0.9, 1.12), sy = clamp(look.h || 1, 0.9, 1.1);
  // три кадра в ряд: стоит, левая нога, правая нога (идёт — кадры меняются)
  rgCheckCss();
  // 1.71: .rg — лист «скелета» (19×3 кадра); размер листа задаёт сам JS, чтобы CSS другой версии не растянул его в полоску
  return `<i class="hm rg ${pose}${HM_BACK[pose] ? " back" : ""}" data-p="${pose}" data-k='${JSON.stringify(L)}' style="background-image:url('${hmURL(pose, L)}');background-size:${RG_N * 100}% 300%;transform:scale(${sx.toFixed(3)},${sy.toFixed(3)})"></i><i class="hm-box"></i>`;
}
function workerSVG({ hair = "#3a2a20", style = "short", phones = "", top = "#3a414a", pants = "#262a2f", vest = "#e9c548", broad = false, skin = "#d6a37c", tool = "", lower = "", stripe = false, beard = false, glove = W_GLOVE, pose = "", eye = "", nose = "", freckles = false, coat = "", build = "", h = 1 } = {}) {
  if (PIXEL_PEOPLE) return pixelWorker(arguments[0] || {});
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
// 1.54: начальники собраны из человечка с макета (sprites/p2.png, первый кадр): костюм своего цвета, рубашка,
// галстук или шнурок с пропуском. Перекраска — на холсте, как у людей в зале (hmURL); с file:// — в исходных цветах.
// kx — ширина (Norbid худощавый, Marcin плотнее), tall — насколько выше остальных (Kacper).
const BOSS_LOOKS = {
  norbid: { skin: "#f2d3bb", hair: "#7d5f3e", suit: "#434c55", pants: "#2c3237", shirt: "#eef0ee", lanyard: "#c62535", kx: 0.9, tall: 0 },
  kacper: { skin: "#ecc3a2", hair: "#ad883f", suit: "#30507a", pants: "#233149", shirt: "#d3e3ef", tie: "#e0832a", mouth: "braces", hold: "clipboard", kx: 1, tall: 10 },   // 1.54: волосы ещё чуть темнее
  marcin: { skin: "#d9a47e", hair: "#5b4b40", suit: "#614a39", pants: "#382c23", shirt: "#f1eee6", tie: "#8f2430", bald: true, mustache: "#3e2c22", hold: "mug", kx: 1.08, tall: 0 }
};
const BOSS_POSE = "p2";
// Перекрашенный лист p2 (все три кадра): костюм вместо формы, длинные рукава, брюки; Marcin — лысый.
function bossURL(id) {
  const key = "boss|" + id;
  if (HM.url.has(key)) return HM.url.get(key);
  const im = HM.img[BOSS_POSE];
  if (!im.complete || !im.naturalWidth) { hmWaitLoad(); return im.src; }
  const L = BOSS_LOOKS[id] || BOSS_LOOKS.norbid;
  let url = im.src;
  try {
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width;
    const suit = hx(L.suit), pants = hx(L.pants), shirt = hx(L.shirt), hair = hx(L.hair), skin = hx(L.skin);
    const set = (i, t, k) => { p[i] = Math.min(255, t[0] * k); p[i + 1] = Math.min(255, t[1] * k); p[i + 2] = Math.min(255, t[2] * k); };
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    const A = i => p[i + 3] >= 10, ink = new Set();
    if (L.bald) {
      // лысина: купол меньше пышной причёски (сверху и с затылка), по краю — контур; волосы остаются только на затылке
      const erode = (y0, y1, x0, dirs, x1 = 64) => {
        const cut = [];
        for (let y = y0; y < y1; y++) for (let xx = 0; xx < W; xx++) {
          const i = (y * W + xx) * 4; if (!A(i) || xx % 64 < x0 || xx % 64 >= x1) continue;
          if (dirs.some(([dx, dy]) => { const X = xx + dx, Y = y + dy; return X < 0 || X >= W || Y < 0 || !A((Y * W + X) * 4); })) cut.push(i);
        }
        cut.forEach(i => { p[i + 3] = 0; });
      };
      erode(8, 24, 14, [[0, -1], [1, 0]]); erode(8, 24, 14, [[0, -1], [1, 0]]);
      erode(8, 34, 33, [[1, 0]]); erode(8, 34, 33, [[1, 0]]);
      erode(8, 22, 14, [[-1, 0]], 24);   // чёлка над лбом
      for (let y = 8; y < 36; y++) for (let xx = 0; xx < W; xx++) {
        const i = (y * W + xx) * 4; if (!A(i) || xx % 64 < 14) continue;
        if ([[1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => !A(((y + dy) * W + xx + dx) * 4))) { p[i] = 0x2a; p[i + 1] = 0x1d; p[i + 2] = 0x18; ink.add(i); }
      }
    }
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 10 || ink.has(i)) continue;
      const n = i >> 2, sx = (n % W) % 64, sy = Math.floor(n / W);
      const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const lum = 0.3 * r + 0.59 * g + 0.11 * b, sat = mx ? (mx - mn) / mx : 0;
      const warm = r >= g && g >= b - 4 && r - b > 18;
      const isSkin = warm && mx >= 140 && sat > 0.16 && sat < 0.62;
      const isRed = r > 100 && r > g * 1.7 && r > b * 1.7;
      const arm = sx <= 16 || sx >= 36;
      const face = sx >= 17 && sx <= 28 && sy >= 22;             // лицо: глаза и тени не трогаем
      if (sy < 38) {                                           // голова
        const back = sx >= 30 && sy >= 26, eye = sx >= 20 && sx <= 23 && sy >= 25 && sy <= 28;   // затылок, глаз
        if (L.bald && !isSkin && lum >= 18 && !back && !eye && !(sx >= 27 && sy >= 27)) set(i, skin, lim(0.62 + lum / 240, 0.62, 0.95));
        else if (isSkin) set(i, skin, lum / 178);
        else if (warm && mx < 150 && sat > 0.22) set(i, hair, Math.max(0.35, lum / 80));
        else if (!face && lum >= 18) set(i, hair, lim(0.32 + lum / 110, 0.32, 0.8));   // тёмные пряди — тоже в цвет волос
      } else if (sy < 43 && sx >= 19 && sx <= 30) {            // воротник формы — воротник пиджака (рубашка — в вырезе)
        if (isSkin && sy < 40) set(i, skin, lum / 178);
        else if (lum >= 16) set(i, suit, lim(0.6 + lum / 160, 0.6, 1.05));
      } else if (sy <= 88) {                                   // пиджак, рукава до запястья, кисти
        if (isSkin && arm && sy >= 79) set(i, skin, lum / 178);
        else if (isSkin && arm && sy >= 77) set(i, shirt, 0.92);
        else if (lum < 16) { if (!arm && sy >= 49 && sy <= 58) set(i, suit, 0.55); continue; }   // контур букв на груди — в тон пиджака
        else if (isRed) set(i, suit, lim(0.55 + r / 420, 0.6, 1.12));
        else set(i, suit, lim(0.5 + lum / 95, 0.5, 1.15));
      } else if (sy < 129 && lum >= 16) set(i, pants, lim(0.55 + lum / 90, 0.5, 1.2));   // брюки (ботинки как есть)
    }
    x.putImageData(d, 0, 0); url = c.toDataURL();
  } catch (e) { /* открыто как файл — браузер не даёт перекрасить */ }
  HM.url.set(key, url);
  return url;
}
// Пиксели поверх спрайта, в координатах кадра 64×140: [x, y, w, h].
const bpx = (fill, list, cls = "") => `<g${cls ? ` class="${cls}"` : ""} fill="${fill}">${list.map(([x, y, w = 1, h = 1]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join("")}</g>`;
const BOSS_INK = "#241a16";
function bossFace(L) {
  const sweat = bpx("#8fd0ff", [[28, 21], [27, 22, 2, 2]], "m m-worried m-beaten");
  const brows = bpx(BOSS_INK, [[19, 23], [20, 23], [21, 24], [22, 24]], "m m-angry m-smug") + bpx(BOSS_INK, [[19, 24], [20, 24], [21, 23], [22, 23]], "m m-worried m-beaten");
  const mouth = L.mouth === "braces"
    // сжатые зубы с брекетами: белые зубы, серая проволока с замочками
    ? `${bpx("#fbfaf6", [[19, 33, 4, 1]], "m m-angry")}${bpx("#7d8a90", [[20, 33], [22, 33]], "m m-angry")}${bpx(BOSS_INK, [[19, 34, 4, 1]], "m m-angry")}
       <g class="m m-smug">${bpx("#5b2a26", [[19, 34, 4, 1]])}${bpx("#fbfaf6", [[19, 33, 4, 1]])}${bpx("#7d8a90", [[19, 33], [21, 33]])}${bpx(BOSS_INK, [[23, 33]])}</g>`
    : `${bpx(BOSS_INK, [[20, 34, 3, 1], [19, 35], [23, 35]], "m m-angry")}${bpx(BOSS_INK, [[19, 33], [20, 34, 3, 1], [23, 33]], "m m-smug")}`;
  const common = `${bpx(BOSS_INK, [[19, 34], [20, 33], [21, 34], [22, 33], [23, 34]], "m m-worried")}${bpx(BOSS_INK, [[20, 33, 2, 2]], "m m-beaten")}`;
  const stache = L.mustache ? bpx(L.mustache, [[19, 32, 4, 1], [20, 31, 2, 1]]) : "";
  return `<g shape-rendering="crispEdges">${stache}${brows}${mouth}${common}${sweat}</g>`;
}
let bossUid = 0;
// cycle: 0 — первая встреча, 1 — «II» (гарнитура), 2+ — «III» и дальше (ещё и красная повязка «контроль»).
// Слои и классы как раньше: b-body, b-leg-*, b-arm-* (с b-hold), b-rage, b-headset, b-phone и лица .m-* по data-mood —
// на них держатся движения и реакции в бюро и в бою (styles.css). Человечек смотрит вправо (кадр отзеркален).
function bossSVG(id, portrait = false, cycle = 0) {
  const L = BOSS_LOOKS[id] || BOSS_LOOKS.norbid;
  const tall = L.tall || 0, s = (88 + tall) / 129, a = s * (L.kx || 1);
  const P = (x, y) => [+(24 - (x - 28.5) * a).toFixed(2), +(4 + (y - 11) * s).toFixed(2)];
  const M = `matrix(${(-a).toFixed(4)} 0 0 ${s.toFixed(4)} ${(24 + 28.5 * a).toFixed(3)} ${(4 - 11 * s).toFixed(3)})`;
  const u = `bs${++bossUid}`, url = bossURL(id), sheet = 192;
  const o = 0.5;
  const crops = { head: [[13, 9, 45, 43]], torso: [[16 - o, 42, 37 + o, 88 + o], [7, 86, 49, 89]], armR: [[7, 43, 16 + o, 86]], armL: [[37 - o, 43, 49, 86]],
    legA: [[8, 86, 25 + o, 141]], legB: [[25 - o, 86, 48, 141]] };
  const defs = `<defs><image id="${u}i" data-boss="${id}" href="${url}" width="${sheet}" height="140" preserveAspectRatio="none"/>${Object.entries(crops).map(([k, rs]) =>
    `<clipPath id="${u}${k}" clipPathUnits="userSpaceOnUse">${rs.map(([x0, y0, x1, y1]) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/>`).join("")}</clipPath>`).join("")}</defs>`;
  const part = k => `<use href="#${u}i" clip-path="url(#${u}${k})"/>`;
  const layer = (cls, pivot, inner) => { const [ox, oy] = P(...pivot); return `<g class="${cls}" style="transform-origin:${ox}px ${oy}px"><g transform="${M}">${inner}</g></g>`; };
  const flat = inner => `<g transform="${M}">${inner}</g>`;
  // рубашка в вырезе пиджака, лацканы, галстук или шнурок с пропуском
  const lapel = tint(L.suit, -0.32);
  const vee = [[20, 42, 7, 1], [21, 43, 5, 2], [22, 45, 3, 2], [23, 47, 1, 3]];
  let front = bpx(L.shirt, vee) + bpx(lapel, [[19, 42], [27, 42], [20, 43, 1, 2], [26, 43, 1, 2], [21, 45, 1, 2], [25, 45, 1, 2], [22, 47, 1, 3], [24, 47, 1, 3], [23, 50]]);
  if (L.tie) front += bpx(L.tie, [[22, 42, 3, 2], [23, 44, 1, 7], [22, 46, 3, 5], [23, 51, 1, 1]]) + bpx(tint(L.tie, -0.35), [[22, 43, 3, 1], [24, 46, 1, 5]]);
  if (L.lanyard) front += bpx(L.lanyard, [[20, 42], [20, 43], [21, 44], [21, 45], [26, 42], [26, 43], [25, 44], [25, 45], [22, 46], [24, 46], [23, 47]])
    + bpx("#eef0ea", [[21, 48, 5, 6]]) + bpx(L.lanyard, [[21, 48, 5, 1]]) + bpx("#9aa1a3", [[22, 50, 3, 1], [22, 52, 2, 1]]);
  // бок пиджака под руками: виден, только когда рука поднята (щит, «стоп», бросок)
  const side = bpx(tint(L.suit, -0.12), [[36, 46, 5, 40], [11, 46, 6, 40]]) + bpx(BOSS_INK, [[40, 46, 1, 40], [11, 46, 1, 40]]);
  const torso = `<g shape-rendering="crispEdges">${side}</g>${part("torso")}<g shape-rendering="crispEdges">${front}</g>`;
  const band = cycle >= 2 ? bpx("#c62535", [[37, 52, 9, 3]]) + bpx("#f2f2ee", [[38, 53, 7, 1]]) : "";   // повязка «контроль»
  const mug = (cls = "b-hold") => `<g class="${cls}" shape-rendering="crispEdges">${bpx("#f1f1ec", [[3, 79, 6, 6], [2, 80], [2, 82], [1, 81]])}${bpx("#c62535", [[3, 81, 6, 1]])}${bpx(BOSS_INK, [[3, 85, 6, 1]])}${bpx("#c9ccc6", [[4, 76], [6, 75], [5, 77]])}</g>`;
  const hold = L.hold === "clipboard"
    ? `<g class="b-hold" shape-rendering="crispEdges">${bpx("#9a6f40", [[3, 73, 9, 13]])}${bpx("#f2f2ee", [[4, 75, 7, 10]])}${bpx("#9aa2a4", [[5, 77, 5, 1], [5, 79, 5, 1], [5, 81, 3, 1]])}${bpx("#8d9497", [[5, 72, 5, 2]])}${bpx(L.skin, [[10, 80, 2, 3]])}</g>`
    : L.hold === "mug" ? mug() : "";
  const extraMug = L.hold === "mug" ? "" : mug("b-mug-extra");
  const head = `${part("head")}${bossFace(L)}`;
  const rage = `<g class="b-rage" shape-rendering="crispEdges">${bpx("#e0533d", [[20, 31, 2, 1], [26, 31, 2, 1]])}${bpx("#d8293a", [[27, 15], [29, 15], [28, 16], [27, 17], [29, 17]])}</g>`;
  const headset = cycle >= 1 ? `<g class="b-headset" shape-rendering="crispEdges">${bpx("#25292c", [[31, 25, 3, 5], [30, 30], [29, 31], [28, 32], [27, 33], [25, 34, 2, 1]])}${bpx("#4fd37a", [[32, 26]])}</g>` : "";
  const phone = `<g class="b-phone" shape-rendering="crispEdges">${bpx("#1d2023", [[30, 21, 3, 10]])}${bpx("#6ec3ff", [[31, 22, 1, 7]])}${bpx(L.skin, [[29, 28, 4, 4]])}${bpx(BOSS_INK, [[29, 32, 4, 1]])}</g>`;
  // портрет: голова и плечи
  const [qx0, qy0] = P(45, 9), [qx1, qy1] = P(12, 47);
  const vb = portrait ? `${qx0.toFixed(1)} ${qy0.toFixed(1)} ${(qx1 - qx0).toFixed(1)} ${(qy1 - qy0).toFixed(1)}` : `0 0 48 ${96 + tall}`;
  const [fx, fy] = P(28.5, 140);
  return `<svg class="boss-svg" data-mood="angry" viewBox="${vb}" aria-hidden="true">${defs}<g class="b-body" style="transform-origin:${fx}px ${fy}px">
      ${layer("b-leg b-leg-l", [17, 88], part("legA"))}
      ${layer("b-leg b-leg-r", [33, 88], part("legB"))}
      ${flat(torso)}
      ${layer("b-arm b-arm-l", [40, 47], part("armL") + `<g shape-rendering="crispEdges">${band}</g>`)}
      ${flat(head + rage + headset)}
      ${layer("b-arm b-arm-r", [13, 47], part("armR") + hold + extraMug)}
      ${flat(phone)}
    </g></svg>`;
}

// Электротележка: батарейный отсек, наклонная рукоять с аварийной кнопкой, площадка с поручнем, маячок,
// ролики под вилами. Водитель стоит на площадке — та же модель, что у людей на складе.
// 1.44: вузек как на макете — человек толкает тележку с оранжевым ящиком dpd (пиксель-арт)
// 1.55: вузеки разные. Рабочий с тележки перекрашен, как люди в зале (волосы, кожа, верх или жилет), и стоит отдельным слоем:
// телосложение (w — шире/уже, h — выше/ниже) меняет только человека, тележка та же. У тебя в роли «Вузек» — жёлтый жилет.
// С file:// перекрасить нельзя — тогда картинка как на макете, одна на всех.
const JK = { img: new Image(), url: new Map(), wait: false };
JK.img.src = "sprites/jack.png";
const JACK_LOOKS = [
  { hair: "#e6d5a0", skin: "#e3b48f", top: "#17191b", w: 36, h: 0.95 },     // светлый, худой
  { hair: "#1d1f22", skin: "#a8714e", top: "#c42f2a", w: 41, h: 1.05 }      // тёмный, плотный, в красном
];
// Человек на картинке jack.png: всё левее тележки и выше палеты, плюс кисти на ручке.
const jackMan = (x, y, warm) => y < 98 && (x < 58 || (x < 73 && y < 58 && warm));
function jackParts(L) {
  const key = JSON.stringify([L.hair, L.skin, L.vest || "", L.top || ""]);
  if (JK.url.has(key)) return JK.url.get(key);
  const im = JK.img;
  if (!im.complete || !im.naturalWidth) {
    if (!JK.wait) { JK.wait = true; im.decode().catch(() => {}).then(() => { JK.wait = false; jackRefresh(); }); }
    return null;
  }
  let parts = null;
  try {
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const W = c.width, d = x.getImageData(0, 0, W, c.height), p = d.data, man = x.createImageData(W, c.height), q = man.data;
    const hair = hx(L.hair), skin = hx(L.skin), body = hx(L.vest || L.top);
    const set = (i, t, k) => { p[i] = Math.min(255, t[0] * k); p[i + 1] = Math.min(255, t[1] * k); p[i + 2] = Math.min(255, t[2] * k); };
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 10) continue;
      const n = i >> 2, px = n % W, py = Math.floor(n / W);
      const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const lum = 0.3 * r + 0.59 * g + 0.11 * b, sat = mx ? (mx - mn) / mx : 0;
      const warm = r >= g && g >= b - 4 && r - b > 18;
      if (!jackMan(px, py, warm)) continue;
      const face = px >= 44 && py >= 12 && py < 29;
      if (warm && mx >= 140 && sat > 0.16 && sat < 0.62) { if (skin) set(i, skin, lum / 178); }
      else if (py < 29 && warm && mx < 150 && sat > 0.22) { if (face) { if (skin) set(i, skin, Math.max(0.5, lum / 178)); } else if (hair) set(i, hair, Math.max(0.35, lum / 80)); }
      else if (py < 29 && !face && lum >= 18 && mx - mn < 40) { if (hair) set(i, hair, Math.min(0.8, 0.32 + lum / 110)); }
      else if (body && py >= 26 && py < 63 && mx < 80 && mx - mn < 34) set(i, body, 0.5 + lum / 90);
      q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2]; q[i + 3] = p[i + 3]; p[i + 3] = 0;   // человек — на свой слой
    }
    x.putImageData(d, 0, 0); const cart = c.toDataURL();
    x.clearRect(0, 0, W, c.height); x.putImageData(man, 0, 0);
    parts = { cart, man: c.toDataURL() };
  } catch (e) { /* открыто как файл — браузер не даёт перекрасить */ }
  JK.url.set(key, parts);
  return parts;
}
function forkliftSVG(mine = false, look = null) {
  const L = mine ? PLAYER_LOOK : (look || JACK_LOOKS[0]);
  const lbl = '<img class="fk-lbl" src="sprites/jack-lbl.png" alt="" draggable="false">';
  const parts = jackParts(L);
  if (!parts) return `<img class="fk-spr" data-jk='${JSON.stringify({ L, mine })}' src="sprites/jack.png" alt="" draggable="false">${lbl}`;
  const sx = clamp((L.w || 38) / 38, 0.9, 1.12), sy = clamp(L.h || 1, 0.94, 1.06);
  return `<img class="fk-spr" src="${parts.cart}" alt="" draggable="false"><img class="fk-man" src="${parts.man}" alt="" draggable="false" style="transform:scale(${sx.toFixed(3)},${sy.toFixed(3)})">${lbl}`;
}
function jackRefresh() {
  document.querySelectorAll(".fk-spr[data-jk]").forEach(el => { const { L, mine } = JSON.parse(el.dataset.jk); el.parentNode.innerHTML = forkliftSVG(mine, L); });
}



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
