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
const BUILD = "2.24.0";         // должен совпадать с version.json — по нему открытая старая вкладка понимает, что вышло обновление
const CODE_PREFIX = "DPDWT2:";
const SHIFT_LEN = 480;          // игровых минут в смене; 1 реальная секунда = 1 игровая минута
const SHIFT_START = 0;          // смена начинается в 00:00 и идёт до 08:00
const BREAK_AT = 240, BREAK_LEN = 30;   // перерыв 04:00–04:30 (игровые минуты от начала смены)
const TUT_FULL = 1;                     // сколько шагов обучения (после 3-й смены открыто всё)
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
const MAX_BOXES = 70;             // 1.75: посылок в системе линии (мост + спираль + кольцо + пол)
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
  // 2.1: рабочие штаны и ботинки разных цветов — чёрное сливалось в одно пятно; без лампасов — светоотражающая полоса на голени
  if (!casual && !courier && !o.stripe && ppLum(pl) < 60) { o.pants = ["#34405c", "#4a4f5c", "#4b443a", "#3a4a63", "#2f3d3a"][h % 5]; o.band = true; }
  o.boot = ["#5a4433", "#2a2a30", "#6b5236", "#33343c"][(h >> 3) % 4];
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
  30: ["...hhhhh..", ".hhHHhhhh.", ".hHhhhhhhh", "hhhhhhhhhh", "hShSShhhhh", "SSSSSSshah", "SeSSeSszah", "SSSSSSszzh", ".SmmSsszh.", "..sssszz.."],
  90: ["...hhhh...", "..hHHhhhh.", ".hHhhhhhhh", ".hhhhhhhhh", ".SShhhhhhh", ".SSSSshahh", ".SeSSszahh", "SSSSSszzhh", ".mmSsszzh.", "..ssszzz.."],
  150: ["...hhhhh..", ".hHHhhhhh.", ".hHhhhhhhh", "hhhhhhhhhh", "hhhhhhhhhh", "hhhhhhhhhh", "ahhhhhhhha", "zhhhhhhhhz", ".ghhhhhhg.", "...zssz..."],   // 2.1: головы 10×10 — лицо читается
  0: ["..hhhh..", ".hHHhhh.", "hhhhhhhh", "hSSssssh", "aSesseza", "aSsszsza", ".Ssmmsz.", "..zssz.."]   // 1.77: анфас (начальники)
};
// анфас: причёски и лица начальников (по рисунку до 1.54)
function rgHeadFront(o) {
  const st = o.style;
  let g = RG_HEAD[0].slice(), top = "........";
  if (st === "fringe") {                        // как Norbert до 1.54: каштановые до ушей, пряди чёлки на лоб, тёмные брови, голубые глаза
    top = "..hhhh.."; g = [".hHHhHh.", "hHhhhhhh", "hhShhShh", "hSDssDsh", "hSesseSh", "aSsszsza", ".Ssmmsz.", "..zssz.."];
  }
  if (st === "midpart") {                       // ровный пробор посередине, пряди на обе стороны до ушей, лоб «V»
    top = "..hhhh.."; g = [".hhPghh.", "hHhSShHh", "hhSssShh", "hSesseSh", "hSsszssh", ".Ssmmsz.", "..zssz.."]; g.unshift("..hPgh..");
  }
  if (st === "messy") { top = "h.hh.hh."; g[0] = ".hhhhhh."; g[3] = "hShsshSh"; }            // торчащий «ёжик» и чёлка
  if (st === "bald") { g[0] = "..SSSS.."; g[1] = ".SSSsss."; g[2] = "SSsssssz"; g[3] = "hSSssssh"; }   // лысина, волосы только у ушей
  if (o.stubble) { g[6] = ".uummuu."; g[7] = "..uuuu.."; }   // щетина
    if (o.beard) { g[6] = ".SDppDz."; g[7] = "..zDDz.."; }       // усы уголками, губы видны, бородка на подбородке
  if (o.mustache) g[6] = ".DDDDDD.";                            // пышные усы
  if (o.braces) g[6] = ".SttBtz.";                              // стиснутые зубы с брекетами
  return [top, ...g];
}
function rgHead(psi, o) {
  if (psi === 0) return rgHeadFront(o);
  const g = RG_HEAD[psi].map(r => r.split("")), st = o.style, back = psi === 150;
  const each = f => g.forEach((r, y) => r.forEach((ch, x) => { const n = f(ch, x, y); if (n) r[x] = n; }));
  if (st === "bald") each((ch, x, y) => "hHg".includes(ch) && (y < 5 && (x < 8 || back)) ? (y < 2 ? "S" : "s") : 0);
  if (st === "buzz") each((ch, x, y) => "hH".includes(ch) ? (y === 0 ? "." : "g") : 0);
  if (st === "long" || st === "neck" || st === "mid") { if (back) { g[8] = "hhhhhhhhhh".split(""); g[9] = ".hhhhhhhh.".split(""); } else { g[7][7] = "h"; g[7][8] = "h"; g[8][7] = "h"; g[8][8] = "h"; g[9][7] = "h"; g[9][8] = "g"; } }
  if (st === "curly") each((ch, x, y) => ch === "h" && (x + y) % 2 ? "H" : 0);
  if (st === "beanie") each((ch, x, y) => y < 4 && ch !== "." ? (y === 3 ? "O" : x < 4 ? "N" : "n") : 0);
  if (st === "hood") each((ch, x, y) => "hHg".includes(ch) ? ({ h: "c", H: "C", g: "x" })[ch] : (y > 3 && y < 9 && !back && x === 8 ? "x" : 0));
  if (o.beard && !back) each((ch, x, y) => y >= 7 && "sSzm".includes(ch) && x < 7 ? "g" : 0);
  if (o.muffs) { each((ch, x, y) => ch === "a" ? "E" : (y === 0 && ch !== "." ? "E" : 0)); if (!back) { const x = psi === 30 ? 8 : 7; g[5][x] = "E"; g[6][x] = "E"; g[7][x] = "E"; } }
  if (o.braces && !back) each(ch => ch === "m" ? "B" : 0);
  const rows = g.map(r => r.join(""));
  if (st === "bun") rows.unshift(back ? "....hhh..." : "......hhh."); else if (st === "messy") rows.unshift("..h.hh.h..");
  return rows;
}
const rgLerp = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * (t - a) / (b - a); } return pts[pts.length - 1][1]; };
const RG_TW = [[-0.1, 3], [0.1, 3.2], [0.35, 3.1], [0.7, 3.6], [0.86, 3.9], [0.95, 3.4], [1.02, 2]], RG_TD = [[-0.1, 2.4], [0.5, 2.6], [0.8, 2.9], [1.02, 1.8]];
function rgFrame(psi, P, o, pal, out, ox, oy, stride) {
  const W = RG.W, H = RG.H, R = Math.PI / 180, cs = Math.cos(psi * R), sn = Math.sin(psi * R), CX = 11;
  const dir = (a, sp, side) => [side * Math.sin(sp * R), Math.sin(a * R) * Math.cos(sp * R), Math.cos(a * R) * Math.cos(sp * R)];
  const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  // кости в координатах тела: [вправо, вперёд, вниз], ноль — таз
  const pitch = P.pitch * R, TL = o.tall || 0, L = 13.2 + TL * 0.8, WS = o.slim ? 0.88 : o.wide ? 1.12 : 1;   // 1.77: рост и худоба
  const spine = t => [0, t * L * Math.sin(pitch), -t * L * Math.cos(pitch) - (t > 0.55 ? P.br * (t - 0.55) / 0.45 : 0)];
  const legs = [-1, 1].map(side => {
    const a = (side < 0 ? P.lh : P.rh), k = (side < 0 ? P.lk : P.rk), spl = side * 0.8 * Math.sin(Math.min(k, 90) * R);
    const hip = [side * 1.9, 0, 0.6], knee = add(hip, [spl, Math.sin(a * R), Math.cos(a * R)], 8.1 + TL * 0.5), ank = add(knee, [-spl * 0.4, Math.sin((a - k) * R), Math.cos((a - k) * R)], 7.5 + TL * 0.5);
    return { side, hip, knee, ank, toe: add(ank, [0, 1, 0], 2.6) };
  });
  const shift = 44.2 - Math.max(...legs.map(l => l.ank[2] + 0.7));     // ноги стоят на полу: тело само опускается и поднимается
  const arms = [-1, 1].map(side => {
    const a = side < 0 ? P.la : P.ra, e = side < 0 ? P.le : P.re, s = spine(0.9);
    const sh = [side * (psi === 0 ? 4.6 : 4.4), s[1], s[2] + 0.6 + (psi === 0 ? 1.8 : 0)], el = add(sh, dir(a, P.sp, side), 7), hand = add(el, dir(a + e, P.sp * 0.5, side), 6.1);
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
  if (!P.only) for (let x = Math.round(fx - 6); x <= Math.round(fx + 5); x++) for (const y of [45, 46]) if (x >= 0 && x < W && (y === 46 || Math.abs(x + 0.5 - fx) < 4.5)) frame.set([12, 10, 16, 70], (y * W + x) * 4);
  const parts = [];
  // ноги
  legs.forEach(l => {
    const far = dp(l.hip) < 0 && Math.abs(sn) > 0.5, pt = part(), k = far ? 0.8 : 1;
    const pc = ppSh(pal.pants, k), A = pj(l.hip), Kn = pj(l.knee), An = pj(l.ank);
    cap(pt, A, Kn, 2.1, pc); cap(pt, Kn, An, 1.75, pc);
    if (o.band) { const q = [Kn[0] + (An[0] - Kn[0]) * 0.5, Kn[1] + (An[1] - Kn[1]) * 0.5]; cap(pt, [q[0] - 0.6, q[1]], [q[0] + 0.6, q[1]], 0.9, ppSh(pal.refl, k)); }
    cap(pt, [Kn[0] - 0.2, Kn[1] - 0.6], [Kn[0], Kn[1] + 0.8], 0.7, ppSh(pal.pants, k * 0.85));       // складка на колене
    if (o.stripe && !far) { const off = Math.abs(sn) > 0.5 ? 0 : l.side * -cs * 1.1; cap(pt, [A[0] + off, A[1] + 1], [An[0] + off, An[1] - 1], 0.35, pal.refl); }
    const b1 = pj(add(l.ank, [0, 0, 1], 0.7)), b2 = pj(add(l.toe, [0, 0, 1], 0.7));
    cap(pt, b1, b2, 1.3, ppSh(pal.boot, k)); cap(pt, [b1[0], b1[1] + 1.1], [b2[0], b2[1] + 1.1], 0.4, ppSh(pal.boot, 1.9));   // подошва
    parts.push({ d: -100 + dp(l.knee), pt, k: l.side < 0 ? "legL" : "legR" });
  });
  // корпус: обходим позвоночник снизу вверх и закрашиваем ширину видимых граней
  const torso = part(), tv = o.vest, jacket = o.top === "jacket", puffer = o.top === "puffer";
  const tcol = (t, face, loc, y) => {
    const side = face === "S" ? 0.84 : 1;
    if (o.belt && t >= 0.02 && t < 0.09) return [Math.abs(loc) < 0.6 && face === "F" ? [196, 200, 204] : [30, 30, 34], true];   // ремень с пряжкой
    if (t < 0.06 && !o.suit) return ppSh(pal.pants, side);   // у пиджака полы ниже пояса
    if (o.suit && face === "F") {                                                       // пиджак: белая рубашка у ворота, красный шнурок «V» к пропуску
      const a = Math.abs(loc), ly = 0.3 + (t - 0.62) / 0.32 * 2.3;
      if (t > 0.48 && t < 0.62 && a < 1.1) return [t > 0.59 ? hx(o.lanyard || "#c62535") : t < 0.51 ? [190, 196, 196] : [240, 242, 238], true];   // пропуск
      if (o.lanyard && t >= 0.6 && Math.abs(a - ly) < 0.6) return [hx(o.lanyard), true];                          // шнурок «V»
      if (t > 0.72 && a < ly - 0.6) return [hx(o.white || "#eef0ee"), true];                                      // белая рубашка
      if (t > 0.72 && a < ly + 1.3) return [ppSh(pal.shirt, 0.74), true];                                         // лацканы
      if (t > 0.3 && t < 0.33 && loc < -1.2 && loc > -2.8) return [ppSh(pal.shirt, 0.7), true];                       // карман
      if (a < 0.35 && t < 0.62) return [ppSh(pal.shirt, 0.86), true];                                                // борт
    }
    if (o.collar && face === "F" && t > 0.9) return [hx(o.collar), true];             // красный воротник
    if (o.pen && face === "F" && t > 0.7 && t < 0.79 && loc < -1.4 && loc > -2.2) return [t > 0.76 ? [230, 232, 228] : [63, 123, 216], true];   // ручка в кармане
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
    const p = spine(t), [sx, sy] = pj(p), w = rgLerp(RG_TW, t) * WS * 1.08, d = rgLerp(RG_TD, t), y = Math.floor(sy);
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
  parts.push({ d: 0, pt: torso, k: "torso" });
  // голова
  const head = part(), nk = pj(spine(1.0)), hr = P.look ? rgHead(30, o).map(r => r.split("").reverse().join("")) : rgHead(psi, o), hx0 = Math.round(nk[0]) - (P.look ? 5 : psi === 150 ? 5 : psi === 90 ? 6 : psi === 0 ? 4 : 5), hy0 = Math.round(nk[1]) - hr.length + 1 - (psi === 0 ? 1 : 0);   // анфас: видна шея
  const hpal = { h: pal.hair, H: ppSh(pal.hair, 1.45), g: ppSh(pal.hair, 0.72), S: ppSh(pal.skin, 1.12), s: pal.skin, z: ppSh(pal.skin, 0.82), a: ppSh(pal.skin, 0.8),
    e: o.eye || [26, 20, 22], m: ppSh(pal.skin, 0.66), B: [63, 123, 216], t: [251, 250, 246], P: ppSh(pal.skin, 0.92), D: ppSh(pal.hair, 0.62), p: [201, 138, 120], u: pal.skin.map((v, i) => Math.round(v * 0.68 + pal.hair[i] * 0.32)), E: pal.muff, N: ppSh(pal.beanie, 1.35), n: pal.beanie, O: ppSh(pal.beanie, 0.75), C: ppSh(pal.shirt, 1.2), c: pal.shirt, x: ppSh(pal.shirt, 0.75) };
  if (psi === 0) for (const dx of [-1, 0]) put(head, Math.round(nk[0]) + dx, Math.round(nk[1]), ppSh(pal.skin, 0.78), true);
  put(head, Math.round(nk[0]) - 1, Math.round(nk[1]) + 1, ppSh(pal.skin, 0.78), true); put(head, Math.round(nk[0]), Math.round(nk[1]) + 1, ppSh(pal.skin, 0.78), true);
  hr.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (hpal[r[i]]) put(head, hx0 + i, hy0 + j, hpal[r[i]], true); });
  parts.push({ d: 0.1, pt: head, k: "head" });
  if (P.out) P.out.head = [hx0, hy0, nk[0], nk[1]];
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
    if (o.suit) { const C = [E[0] + (Hn[0] - E[0]) * 0.8, E[1] + (Hn[1] - E[1]) * 0.8]; cap(pt, C, Hn, 1.3, ppSh(sleeve, k * 0.62)); }   // манжета
    if (puffer) cap(pt, [E[0], E[1] - 0.5], [E[0], E[1] + 0.5], 1.2, ppSh(sleeve, k * 0.8));
    const hc = ppSh(o.gloves ? pal.glove : pal.skin, k), tip = add(a.hand, dir((a.side < 0 ? P.la + P.le : P.ra + P.re), P.sp * 0.5, a.side), 1.4);
    cap(pt, Hn, pj(tip), 1.15, hc);
    const T = pj(tip);
    if (a.side < 0 && P.hold === "can") { for (let j = -2; j <= 1; j++) { put(pt, T[0] - 1, T[1] + j, [58, 123, 213], true); put(pt, T[0], T[1] + j, [42, 92, 170], true); } put(pt, T[0] - 1, T[1] - 2, [207, 224, 247], true); }
    if (a.side < 0 && (P.hold === "scan" || (o.scanner && !P.box && !P.hold))) { put(pt, T[0] - 1, T[1], [37, 41, 44], true); put(pt, T[0] - 2, T[1], [37, 41, 44], true); put(pt, T[0] - 1, T[1] + 1, [37, 41, 44], true); put(pt, T[0] - 2, T[1] - 1, [229, 43, 60], true); }
    if (a.side > 0 && P.hold === "tool") { put(pt, T[0] - 1, T[1] - 1, [160, 166, 170], true); put(pt, T[0] - 2, T[1] - 2, [200, 205, 208], true); put(pt, T[0] - 2, T[1] - 3, [160, 166, 170], true); }
    parts.push({ d: dp(a.sh) + (a.side < 0 && P.hold ? 3 : 0) + (P.box ? dp([0, 6, 0]) : 0) + (far ? -0.5 : 0.5) + 0.05 * (a.side < 0 ? 1 : 0), pt, k: a.side < 0 ? "armL" : "armR" });
    if (P.out) P.out[a.side < 0 ? "armL" : "armR"] = [S[0], S[1], T[0], T[1]];   // плечо и кончик руки на экране
  });
  parts.sort((a, b) => a.d - b.d).forEach(p => { if (!P.only || P.only.includes(p.k)) blit(p.pt); });   // 1.77: P.only — нарисовать только эти части (слои начальника)
  if (P.out) P.out.hips = legs.map(l => pj(l.hip));
  for (let y = 0; y < H; y++) out.set(frame.subarray(y * W * 4, (y + 1) * W * 4), ((oy + y) * stride + ox) * 4);
}
function rgPalette(o) {
  const c = (k, d) => hx(k) || d;
  return { hair: c(o.hair, [58, 42, 32]), skin: c(o.skin, [214, 163, 124]), shirt: c(o.shirt, [59, 61, 66]), sleeve: c(o.sleeve, [59, 61, 66]), pants: c(o.pants, [30, 32, 35]),
    vest: o.vest ? c(o.vest, [240, 122, 31]) : null, refl: [206, 210, 204], boot: c(o.boot, [29, 30, 34]), glove: [168, 171, 164], muff: c(o.muffs || "#2a2a30", [42, 42, 48]),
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
// kx — ширина (Norbert худощавый, Marcin плотнее), tall — насколько выше остальных (Kacper).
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
// 1.77: начальники на «скелете» (как люди склада, сетка 2×2) и подробный портрет 24×24 из game/00-boss-art.js.
// Внешность — по описанию: Kacper — высокий, худой, короткие взлохмаченные тёмно-русые, голубые глаза, синие брекеты;
// Norbert — среднего сложения, каштановые до ушей с пробором посередине, усы и густая бородка. Оба — начальники смены:
// лаймовый светоотражающий жилет (у работников оранжевый, у тебя жёлтый). Слои и классы прежние (b-body, b-leg-*, b-arm-*,
// b-hold, b-phone, b-rage, b-headset, m-*) — на них держатся движения в бою и на брифинге (styles.css).
// 1.77: по рисунку до 1.54 (анфас, по частям), улучшенному: Norbert — тёмный костюм, белая рубашка, красный шнурок с пропуском,
// пробор посередине, голубые глаза, усы с бородкой; Kacper — оранжевый жилет поверх серой куртки, планшет, стиснутые зубы
// с брекетами; Marcin — лысый, пышные усы, тёмная куртка с красным воротником, ручка в кармане, ремень, кружка.
const BOSS_RIG = {
  norbid: { style: "fringe", hair: "#6a4a2e", skin: "#f2d3bb", eye: [52, 104, 186], stubble: true, top: "suit", suit: true, lanyard: "#c62535",
    shirt: "#3a4549", sleeve: "#3a4549", pants: "#2b3134", vest: null, hold: null },
  kacper: { style: "messy", hair: "#4a3426", skin: "#ecc3a2", eye: [46, 98, 170], braces: true, tall: 1, slim: true, top: "hoodie",
    shirt: "#4a5058", sleeve: "#4a5058", pants: "#24282c", vest: "#f07a1f", hold: "clipboard" },
  marcin: { style: "bald", hair: "#3e2c22", skin: "#d9a47e", mustache: true, wide: true, top: "suit", collar: "#c62535", pen: true, belt: true,
    shirt: "#33373d", sleeve: "#33373d", pants: "#24282c", vest: null, hold: "mug" }
};
function bossRigParts(id) {
  const key = "bossrig|" + id;
  if (HM.url.has(key)) return HM.url.get(key);
  const o = { ...BOSS_RIG[id] }, pal = rgPalette(o), out = {}, img = {};
  for (const k of ["legL", "legR", "torso", "head", "armL", "armR"]) {
    const c = document.createElement("canvas"); c.width = 22; c.height = 47;
    const x = c.getContext("2d"), d = x.createImageData(22, 47);
    rgFrame(0, { ...RG_POSES[0], la: 2, ra: -2, le: 6, re: 6, only: [k], out }, o, pal, d.data, 0, 0, 22);   // анфас
    x.putImageData(d, 0, 0); img[k] = c.toDataURL();
  }
  const r = { img, out, o };
  HM.url.set(key, r);
  return r;
}
const bpix = (fill, list, cls = "") => `<g${cls ? ` class="${cls}"` : ""} fill="${fill}" shape-rendering="crispEdges">${list.map(([x, y, w = 1, h = 1]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join("")}</g>`;
function bossPortrait2(id, cycle) {
  const A = BOSS_ART[id], P = A.pal, run = (rows, cls = "") => {
    const by = {};
    rows.forEach((r, y) => { let x = 0; while (x < r.length) { const ch = r[x]; let n = 1; while (r[x + n] === ch) n++; if (ch !== ".") (by[ch] = by[ch] || []).push([x, y, n, 1]); x += n; } });
    return Object.entries(by).map(([ch, l]) => bpix(P[ch], l)).join("");
  };
  const moods = Object.entries(A.moods).map(([m, cells]) => {
    const by = {}; cells.forEach(([x, y, ch]) => (by[ch] = by[ch] || []).push([x, y]));
    return `<g class="m m-${m}">${Object.entries(by).map(([ch, l]) => bpix(P[ch], l)).join("")}</g>`;
  }).join("");
  const headset = cycle >= 1 ? bpix("#25292c", [[4, 6, 1, 6], [19, 6, 1, 6], [5, 3, 14, 1], [4, 4, 1, 2], [19, 4, 1, 2], [18, 12, 1, 3], [16, 15, 2, 1]]) + bpix("#4fd37a", [[19, 8]]) : "";
  return `<svg class="boss-svg boss2" data-mood="angry" viewBox="0 0 24 24" aria-hidden="true">${run(A.rows)}${moods}${headset}</svg>`;
}
function bossSVG2(id, portrait, cycle) {
  if (portrait) return bossPortrait2(id, cycle);
  const { img, out, o } = bossRigParts(id);
  // анфас: левая рука персонажа (armL) — справа на экране, в ней предмет; правая (armR) поднимается на «стоп» и с повязкой
  const MX = x => x, im = k => `<image href="${img[k]}" width="22" height="47" style="image-rendering:pixelated"/>`;
  const mir = inner => inner;
  const layer = (cls, px, py, inner) => `<g class="${cls}" style="transform-origin:${MX(px).toFixed(2)}px ${py.toFixed(2)}px">${mir(inner)}</g>`;
  const [nx, ny, tx, ty] = out.armL, [fx, fy] = out.armR, [hx, hy] = out.head, hips = out.hips;
  const X = Math.round(tx), Y = Math.round(ty);
  const mug = bpix("#241a16", [[X, Y - 3, 4, 4]]) + bpix("#f1f1ec", [[X, Y - 3, 3, 3]]) + bpix("#c62535", [[X, Y - 2, 3, 1]]) + bpix("#f1f1ec", [[X + 3, Y - 2]]);
  const held = o.hold === "clipboard"
    ? bpix("#241a16", [[X - 1, Y - 5, 6, 8]]) + bpix("#8a6136", [[X, Y - 4, 4, 6]]) + bpix("#f2f2ee", [[X + 1, Y - 3, 2, 4]]) + bpix("#9aa2a4", [[X + 1, Y - 2, 2, 1], [X + 1, Y, 2, 1]]) + bpix("#8d9497", [[X + 1, Y - 5, 2, 1]])
    : o.hold === "mug" ? mug + bpix("#d9dcd6", [[X + 1, Y - 5], [X + 2, Y - 6]]) : "";   // планшет / кружка с паром
  const band = cycle >= 2 ? bpix("#c62535", [[fx - 1, fy + 2, 3, 1]]) + bpix("#f2f2ee", [[fx, fy + 2]]) : "";
  const phone = bpix("#1d2023", [[hx + 8, hy + 3, 1, 4]]) + bpix("#6ec3ff", [[hx + 8, hy + 4, 1, 2]]);                       // телефон у уха
  const rage = bpix("#d8293a", [[hx + 7, hy], [hx + 8, hy + 1], [hx + 7, hy + 2], [hx + 9, hy - 1], [hx + 9, hy + 1]]);   // злость: красная «жилка»
  const headset = cycle >= 1 ? bpix("#25292c", [[hx + 1, hy + 1, 6, 1], [hx, hy + 2, 1, 4], [hx + 7, hy + 2, 1, 4], [hx + 7, hy + 6], [hx + 6, hy + 7], [hx + 5, hy + 7]]) + bpix("#4fd37a", [[hx + 7, hy + 3]]) : "";
  const [hlx, hly] = hips[0], [hrx, hry] = hips[1];
  return `<svg class="boss-svg boss2" data-mood="angry" viewBox="0 -2 22 49" aria-hidden="true"><g class="b-body" style="transform-origin:11px 46px">
      ${layer("b-leg b-leg-l", hlx, hly, im("legL"))}
      ${layer("b-leg b-leg-r", hrx, hry, im("legR"))}
      ${layer("b-arm b-arm-l", fx, fy, im("armR") + band)}
      ${mir(im("torso"))}
      ${mir(im("head") + `<g class="b-rage">${rage}</g>` + `<g class="b-headset">${headset}</g>`)}
      ${layer("b-arm b-arm-r", nx, ny, im("armL") + `<g class="b-hold">${held}</g><g class="b-mug-extra">${mug}</g>`)}
      ${mir(`<g class="b-phone">${phone}</g>`)}
    </g></svg>`;
}
let bossUid = 0;
// cycle: 0 — первая встреча, 1 — «II» (гарнитура), 2+ — «III» и дальше (ещё и красная повязка «контроль»).
// Слои и классы как раньше: b-body, b-leg-*, b-arm-* (с b-hold), b-rage, b-headset, b-phone и лица .m-* по data-mood —
// на них держатся движения и реакции в бюро и в бою (styles.css). Человечек смотрит вправо (кадр отзеркален).
function bossSVG(id, portrait = false, cycle = 0) {
  if (typeof BOSS_ART !== "undefined" && BOSS_ART[id] && BOSS_RIG[id]) return bossSVG2(id, portrait, cycle);   // 1.77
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
// 1.55: вузеки разные. Рабочий с тележки перекрашен, как люди в зале (волосы, кожа, верх или жилет), и стоит отдельным слоем:
// телосложение (w — шире/уже, h — выше/ниже) меняет только человека, тележка та же. У тебя в роли «Вузек» — жёлтый жилет.
const JACK_LOOKS = [
  { hair: "#e6d5a0", skin: "#e3b48f", top: "#17191b", w: 36, h: 0.95 },     // светлый, худой
  { hair: "#1d1f22", skin: "#a8714e", top: "#c42f2a", w: 41, h: 1.05 }      // тёмный, плотный, в красном
];
// 1.72: вузек нарисован в коде, в той же сетке, что люди (1 точка = 1/22 ширины человека), и собран как игровой спрайт.
// 1.73: лист 14 кадров × 6 строк по 60×56 точек. Кадры: 0–3 едет (колесо в 4 положениях), 4–5 стоит, 6–9 задний ход,
// 10 разворот (вид сзади), 11–13 пустые вилы подняты на 1–3 точки. Строки: 0 вправо пустой, 1 вправо с полной паллетой,
// 2 влево пустой, 3 влево с полной, 4 вправо с пустой паллетой, 5 влево с пустой. Вилы опущены — в карманах паллеты
// на полу (верх вил y 51), подняты — на 3 точки выше. Паллета на полу (fkCargo) рисуется теми же точками, что на вилах,
// поэтому подъём выглядит одним движением: паллета едет вверх вместе с вилами и только наверху становится частью кадра.
const FK = { W: 80, H: 56, COLS: 14, ROWS: 6,   // 1.76: 80 точек = 2.9 м с вилами под евро-паллету
  url: new Map(), list: [], raf: 0, last: 0, cargo: [] };
const FK_K = [19, 18, 24];
// паллета и n коробок (0–3), fy — верх вил: коробки A, B снизу и C сверху; координаты — для вида вправо
// 1.76: евро-паллета 1200 мм = 32 точки (x 40–72), на ней до 9 посылок по 40 см: три ряда по три, снизу вверх
const FK_FULL = 9, FK_CARDS = [[176, 128, 84], [166, 120, 80], [184, 136, 92]];
const FK_BOXES = [0, 1, 2].flatMap(k => [41, 52, 63].map((x0, i) => [x0, -12 - 9 * k, x0 + 9, -4 - 9 * k, FK_CARDS[(i + k) % 3], (i + k) % 2]));
function fkCargoDraw(part, rect, blit, fy, n) {
  const WOOD = [178, 124, 72], P = part();
  rect(P, 40, fy - 2, 72, fy - 1, WOOD); for (let x = 44; x < 72; x += 5) rect(P, x, fy - 1, x, fy - 1, ppSh(WOOD, 0.75), true);   // настил
  for (const x of [40, 55, 70]) rect(P, x, fy, x + 2, fy + 1, ppSh(WOOD, 0.85));                                               // бруски, между ними вилы
  rect(P, 40, fy + 2, 72, fy + 2, ppSh(WOOD, 0.9));                                                                             // нижняя доска
  blit(P);
  FK_BOXES.slice(0, n).forEach(([x0, t0, x1, b0, card, lbl]) => {
    const B = part(), y0 = fy + t0, y1 = fy + b0;
    rect(B, x0, y0, x1, y1, card); rect(B, x0, y0, x1, y0, ppSh(card, 1.22), true);
    rect(B, (x0 + x1) >> 1, y0, ((x0 + x1) >> 1) + 1, y0 + 2, [214, 186, 140], true);
    if (lbl) rect(B, x0 + 2, y1 - 4, x0 + 4, y1 - 3, [234, 232, 224], true);
    blit(B);
  });
}
function fkCanvas() {
  const W = FK.W, H = FK.H, buf = new Uint8ClampedArray(W * H * 4);
  const part = () => ({ m: new Uint8Array(W * H), c: new Array(W * H), f: new Uint8Array(W * H) });
  const put = (P, x, y, c, flat) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; P.m[i] = 1; P.c[i] = c; P.f[i] = flat ? 1 : 0; };
  const rect = (P, x0, y0, x1, y1, c, flat) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(P, x, y, c, flat); };
  const disc = (P, cx, cy, r, c, flat) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) put(P, x, y, c, flat); };
  const blit = P => {
    const inM = (x, y) => x >= 0 && y >= 0 && x < W && y < H && P.m[y * W + x];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (P.m[i]) {
        let c = P.c[i];
        if (!P.f[i]) { const lit = !inM(x - 1, y) || !inM(x, y - 1), dk = !inM(x + 1, y) || !inM(x, y + 1); if (lit && !dk) c = ppSh(c, 1.18); else if (dk && !lit) c = ppSh(c, 0.78); }
        buf.set([c[0], c[1], c[2], 255], i * 4);
      } else if (inM(x - 1, y) || inM(x + 1, y) || inM(x, y - 1) || inM(x, y + 1)) buf.set([...FK_K, 255], i * 4);
    }
  };
  return { W, H, buf, part, put, rect, disc, blit };
}
// cargo: null — пустые вилы, иначе число коробок на паллете; lift — на сколько точек подняты пустые вилы
function fkFrame(col, cargo, o, pal) {
  const { W, H, buf, part, put, rect, disc, blit } = fkCanvas();
  const mode = col < 4 ? "drive" : col < 6 ? "idle" : col < 10 ? "rev" : col === 10 ? "turn" : "lift", ph = col < 4 ? col : col >= 6 && col < 10 ? col - 6 : 0;
  const lift = mode === "lift" ? col - 10 : cargo === null ? 0 : 3;
  const ORANGE = [234, 112, 32], STEEL = [62, 64, 70], HOOD = [38, 40, 46];
  const driver = (psi, P, cx, mirror) => {
    const t = new Uint8ClampedArray(22 * 47 * 4); rgFrame(psi, P, o, pal, t, 0, 0, 22);
    for (let y = 0; y < 47; y++) for (let x = 0; x < 22; x++) {
      const k = (y * 22 + x) * 4; if (t[k + 3] < 255) continue;
      const tx = cx - 11 + (mirror ? 21 - x : x), ty = y + 3;
      if (tx >= 0 && tx < W && ty < H) buf.set(t.subarray(k, k + 4), (ty * W + tx) * 4);
    }
  };
  const blink = mode === "idle" || mode === "lift" ? col % 2 === 0 : ph < 2;
  if (mode === "turn") {
    for (let x = 28; x <= 52; x++) for (const y of [54, 55]) if (y === 55 || Math.abs(x - 40) < 10) buf.set([12, 10, 16, 70], (y * W + x) * 4);
    const tires = part(); rect(tires, 32, 49, 34, 54, [30, 31, 35]); rect(tires, 46, 49, 48, 54, [30, 31, 35]); blit(tires);
    const body = part(); rect(body, 30, 30, 50, 49, ORANGE); rect(body, 30, 46, 50, 49, [45, 47, 52]); rect(body, 32, 32, 34, 33, [150, 30, 30], true); rect(body, 46, 32, 48, 33, [150, 30, 30], true); blit(body);
    const hood = part(); rect(hood, 33, 26, 47, 29, HOOD); rect(hood, 35, 25, 45, 25, HOOD); blit(hood);
    const bc = part(); rect(bc, 39, 23, 40, 24, blink ? [255, 186, 48] : [120, 78, 22], true); blit(bc);
    const plat = part(); rect(plat, 28, 49, 52, 50, STEEL); rect(plat, 28, 49, 52, 49, [222, 176, 44], true); blit(plat);
    driver(150, { ...RG_POSES[0], la: 14, le: 40, ra: 14, re: 40 }, 40, false);
    return buf;
  }
  for (let x = 1; x <= 75; x++) for (const y of [54, 55]) if (y === 55 || (x > 3 && x < 73)) buf.set([12, 10, 16, 70], (y * W + x) * 4);
  const wheel = (cx, cy, r, big) => {
    const P = part(); disc(P, cx, cy, r, [30, 31, 35]);
    const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][ph];
    if (big) { disc(P, cx, cy, r - 1.4, [128, 132, 138], true); put(P, cx - 0.5, cy - 0.5, [70, 72, 78], true); put(P, cx - 0.5 + dx * 1.4, cy - 0.5 + dy * 1.4, [228, 230, 226], true); }
    else put(P, cx - 0.5 + dx * 0.7, cy - 0.5 + dy * 0.7, [110, 112, 118], true);
    blit(P);
  };
  wheel(7, 52.6, 2.2); wheel(27, 51, 3.6, true); wheel(64.5, 53.4, 1.5); wheel(69, 53.4, 1.5);   // ролики у концов вил
  // вилы (верх fy) и упор; паллета на вилах рисуется поверх — вилы видны в карманах между брусками
  const fy = 51 - lift, fork = part(); rect(fork, 38, fy, 73, fy + 1, STEEL); rect(fork, 38, fy, 73, fy, [104, 108, 116], true);   // вилы 1150 мм blit(fork);
  const rest = part(); for (const x of [37, 40]) rect(rest, x, 31, x, fy + 1, [40, 42, 48]); for (const y of [33, 38, 43]) rect(rest, 37, y, 40, y, [40, 42, 48]); blit(rest);
  const body = part();
  rect(body, 17, 30, 37, 49, ORANGE);
  for (let x = 17; x <= 37; x++) for (let y = 46; y <= 49; y++) put(body, x, y, [45, 47, 52]);
  rect(body, 33, 32, 33, 44, ppSh(ORANGE, 0.82), true); rect(body, 18, 31, 36, 31, ppSh(ORANGE, 1.15), true);
  for (const y of [41, 43]) rect(body, 19, y, 23, y, ppSh(ORANGE, 0.7), true);
  rect(body, 17, 39, 17, 40, mode === "rev" ? [246, 246, 230] : [160, 32, 32], true);
  rect(body, 37, 39, 37, 40, [250, 226, 140], true);
  body.m[30 * W + 17] = body.m[30 * W + 37] = 0; blit(body);
  const hood = part(); rect(hood, 19, 27, 35, 29, HOOD); rect(hood, 21, 26, 33, 26, HOOD); rect(hood, 23, 25, 31, 25, HOOD); rect(hood, 22, 26, 27, 26, [70, 74, 84], true); blit(hood);
  const bc = part(); rect(bc, 30, 23, 31, 24, blink ? [255, 186, 48] : [120, 78, 22], true); if (blink) put(bc, 30, 23, [255, 236, 160], true); blit(bc);
  const plat = part(); rect(plat, 1, 49, 17, 50, STEEL); rect(plat, 1, 49, 16, 49, [222, 176, 44], true); for (let x = 2; x < 16; x += 3) put(plat, x, 49, [40, 40, 44], true); blit(plat);
  const til = part(); for (let t = 0; t <= 1; t += 0.12) put(til, 23 - t * 2.4, 27 - t * 5.4, [34, 36, 40]); rect(til, 19, 20, 21, 22, [28, 30, 34]); put(til, 20, 19, [214, 40, 52], true); blit(til);
  const hold = { ...RG_POSES[0], la: 55, le: 25, ra: 50, re: 30 };
  const DP = mode === "drive" ? { ...hold, pitch: 6, br: ph === 2 ? 1 : 0 } : mode === "rev" ? { ...hold, pitch: -2, look: 1, la: 48, le: 32 }
    : mode === "lift" ? { ...hold, la: 62, le: 18 } : { ...hold, br: col === 5 ? 1 : 0 };
  driver(90, DP, 9, true);
  if (cargo !== null) fkCargoDraw(part, rect, blit, fy, cargo);
  return buf;
}
const FK_GLYPH = { d: ["..#", "###", "#.#", "###", "..."], p: ["...", "###", "#.#", "###", "#.."] };
function fkLabel(buf, x0, y0) {
  [..."dpd"].forEach((ch, i) => FK_GLYPH[ch].forEach((r, y) => [...r].forEach((c, x) => { if (c === "#") buf.set([248, 246, 240, 255], ((y0 + y) * FK.W + x0 + i * 4 + x) * 4); })));
}
const fkMirror = (f, W, H) => { const m = new Uint8ClampedArray(f.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m.set(f.subarray((y * W + x) * 4, (y * W + x) * 4 + 4), (y * W + W - 1 - x) * 4); return m; };
function fkSheetURL(L) {
  const key = JSON.stringify(L);
  if (FK.url.has(key)) return FK.url.get(key);
  const o = ppOpts(L, "p2"); o.scanner = false; if (L.vest) o.vest = L.vest;
  const pal = rgPalette(o), W = FK.W, H = FK.H, SW = W * FK.COLS;
  const c = document.createElement("canvas"); c.width = SW; c.height = H * FK.ROWS;
  const ctx = c.getContext("2d"), d = ctx.createImageData(SW, H * FK.ROWS);
  [[0, 2, null], [1, 3, FK_FULL], [4, 5, 0]].forEach(([rowR, rowL, cargo]) => {
    for (let col = 0; col < FK.COLS; col++) {
      if (cargo !== null && col > 10) continue;                      // подъём пустых вил — только без паллеты
      const f = fkFrame(col, cargo, o, pal), m = col === 10 ? f : fkMirror(f, W, H);
      if (col !== 10) { fkLabel(f, 22, 35); fkLabel(m, W - 1 - 22 - 10, 35); }
      for (let y = 0; y < H; y++) {
        d.data.set(f.subarray(y * W * 4, (y + 1) * W * 4), ((rowR * H + y) * SW + col * W) * 4);
        d.data.set(m.subarray(y * W * 4, (y + 1) * W * 4), ((rowL * H + y) * SW + col * W) * 4);
      }
    }
  });
  ctx.putImageData(d, 0, 0);
  const url = c.toDataURL();
  FK.url.set(key, url);
  return url;
}
// паллета на полу: те же точки, что на опущенных вилах (fy 51)
function fkCargoURL(n, face) {
  const key = `cargo${n}${face}`;
  if (FK.url.has(key)) return FK.url.get(key);
  const { W, H, buf, part, rect, blit } = fkCanvas();
  for (let x = 40; x <= 72; x++) buf.set([12, 10, 16, 60], (55 * W + x) * 4);
  fkCargoDraw(part, rect, blit, 51, n);
  const out = face > 0 ? buf : fkMirror(buf, W, H);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d"), d = ctx.createImageData(W, H); d.data.set(out); ctx.putImageData(d, 0, 0);
  const url = c.toDataURL();
  FK.url.set(key, url);
  return url;
}
function forkliftSVG(mine = false, look = null) {
  const L = mine ? PLAYER_LOOK : (look || JACK_LOOKS[0]);
  const sx = clamp((L.w || 38) / 38, 0.92, 1.08);
  return `<i class="fk-spr2" style="background-image:url('${fkSheetURL({ hair: L.hair, skin: L.skin, top: L.top, style: L.style || "short", pants: L.pants, vest: L.vest, phones: L.phones })}');background-size:${FK.COLS * 100}% ${FK.ROWS * 100}%;--fcn:${FK.COLS - 1};--frn:${FK.ROWS - 1};--fkx:${sx.toFixed(3)}"></i>`;   // сетку листа задаёт JS — CSS не может с ней разойтись
}
// кадр по состоянию: face 1 — вправо; mode drive | idle | rev | turn | lift; odo — путь в точках; cargo — null или число коробок
function fkShow(el, s) {
  const wheel = ((Math.floor(s.odo / 5.3) % 4) + 4) % 4;
  const has = s.cargo !== null && s.cargo !== undefined;
  const col = s.mode === "turn" ? 10 : s.mode === "lift" && !has ? 10 + Math.max(1, s.lift) : s.mode === "rev" ? 6 + wheel : s.mode === "drive" ? wheel : 4 + (Math.floor(performance.now() / 1700) % 2);
  const row = !has ? (s.face > 0 ? 0 : 2) : s.cargo === 0 ? (s.face > 0 ? 4 : 5) : (s.face > 0 ? 1 : 3);
  if (s.col !== col) { s.col = col; el.style.setProperty("--fc", col); }
  if (s.row !== row) { s.row = row; el.style.setProperty("--fr", row); }
}
// Твой вузек (роль «Вузек»): двигает схема в 06-truck-kitchen.js; здесь только кадры.
function fkTrack(el, x, face, loaded) {
  const s = el._fk || (el._fk = { x, face, odo: 0, cargo: null, turnT: 0 });
  const dx = x - s.x; s.x = x;
  if (face !== s.face) { s.face = face; s.turnT = performance.now() + 220; }
  s.odo += dx * face / FK_CELL; s.cargo = loaded ? FK_FULL : null;
  s.mode = performance.now() < s.turnT ? "turn" : Math.abs(dx) > 0.001 ? (dx * face > 0 ? "drive" : "rev") : "idle";
  fkShow(el, s);
}

/* ---- 1.73: работа вузеков. Склад — три зоны подряд (выгрузка, линия, отгрузка); у вузека одна координата wx на весь
   склад: зона = wx / FK_ZW, в зоне — left в % (от −16 до 100, полоса шире экрана на ширину машины). Глубина — b, «высота
   от низа сцены» в %: 3.4 — проезд у самого края, 20–30 — места паллет; чем дальше, тем выше и мельче. Паллеты — настоящие
   предметы на местах FK_SLOTS: их наполняют и разбирают люди, а вузеки возят. За левым краем выгрузки — двор (оттуда
   пустые паллеты и туда же их сдают), за правым краем отгрузки — рампа с бусами (туда уезжают полные). ---- */
const FK_CELL = 200 / 1086, FK_PCT = FK.W * FK_CELL, FK_ZW = 100 + FK_PCT, FK_LANES = ["laneUnload", "forklifts", "laneOut"];
// cx — центр паллеты в % ширины зоны, face — с какой стороны вилы (1 — вузек смотрит вправо)
const FK_SLOTS = [
  { id: "u1", z: 0, cx: 26, b: 27, face: -1, kind: "unload" }, { id: "u2", z: 0, cx: 54, b: 27, face: -1, kind: "unload" },
  { id: "l1", z: 1, cx: 88.58, b: 4.09, face: -1, kind: "line" },      // 1.76: ровно на евро-паллете линии в фоне (x 930–994, низ 652 px)
  { id: "o1", z: 2, cx: 46, b: 27, face: 1, kind: "out" }, { id: "o2", z: 2, cx: 66, b: 27, face: 1, kind: "out" }
];
const fkLeft = sl => sl.cx - (sl.face > 0 ? 56.5 : FK.W - 56.5) * FK_CELL;   // left машины/паллеты: центр паллеты — точка 56.5 рисунка
const fkWX = sl => sl.z * FK_ZW + fkLeft(sl);
// 1.90: на линии под кольцевой лентой места нет — вузеки там едут только по переднему проезду (не сквозь ролку снизу)
const FK_LINE_B = 4.1;
const fkZone = wx => clamp(Math.floor((wx + FK_PCT) / FK_ZW), 0, 2);
function fkPlace(el, wx, b, lift) {
  const z = fkZone(wx), x = wx - z * FK_ZW, lane = $(FK_LANES[z]);
  if (z === 1 && !el.classList.contains("fk-cargo")) b = Math.min(b, FK_LINE_B);
  if (lane && el.parentNode !== lane) lane.appendChild(el);
  el.style.left = `${x.toFixed(2)}%`;
  el.style.setProperty("--b", b.toFixed(2));
  if (lift !== undefined) el.style.setProperty("--lift", lift);
  el.style.zIndex = String(200 - Math.round(b * 4) - (el.classList.contains("fk-cargo") ? 1 : 0));
}
// паллета на месте: n коробок (0–3); res — кто её занял (вузек или человек)
function fkCargoSet(sl, n) {
  if (n === null) { if (sl.el) sl.el.remove(); sl.el = null; sl.n = null; return; }
  if (!sl.el) { sl.el = document.createElement("i"); sl.el.className = "fk-cargo"; fkPlace(sl.el, fkWX(sl), sl.b, 0); }
  sl.n = n;
  sl.el.style.backgroundImage = `url('${fkCargoURL(n, sl.face)}')`;
}
function fkInitCargo() {
  FK_SLOTS.forEach(q => { q.worker = null; });              // бригады зон пересоздаются — их заявки на паллеты снимаем
  if (FK.inited) return;
  FK.inited = true;
  const start = { u1: 4, u2: FK_FULL, o1: 6, o2: 0 };
  FK_SLOTS.forEach(sl => { sl.res = null; fkCargoSet(sl, start[sl.id] === undefined ? null : start[sl.id]); });
}
// прямоугольник верхней коробки паллеты на экране (для перелёта коробки в руки и обратно)
function fkBoxRect(sl, i) {
  const r = sl.el.getBoundingClientRect(), [x0, t0, x1, b0] = FK_BOXES[i], X = c => sl.face > 0 ? c : FK.W - 1 - c;
  const a = X(x0), b = X(x1), l = Math.min(a, b), rr = Math.max(a, b) + 1;
  return { left: r.left + r.width * l / FK.W, right: r.left + r.width * rr / FK.W, top: r.top + r.height * (51 + t0) / FK.H, bottom: r.top + r.height * (52 + b0) / FK.H,
    get width() { return this.right - this.left; }, get height() { return this.bottom - this.top; } };
}
function fkStart(el, n) {
  fkInitCargo();
  el.classList.add("fk-js");
  const s = { el, n, wx: n ? FK_ZW + 40 : FK_ZW + 4, b: n ? 10 : 3.4, travel: n ? 10 : 3.4, face: n ? -1 : 1, v: 0, odo: 0, cargo: null, mode: "idle", lift: 0, q: [], last: "" };
  fkPlace(el, s.wx, s.b); fkShow(el, s);
  if (reduceMotion) return;
  FK.list.push(s);
  if (!FK.raf) { FK.last = performance.now(); FK.raf = requestAnimationFrame(fkLoop); }
}
function fkLoop(now) {
  FK.list = FK.list.filter(s => { if (s.el.isConnected) return true; fkRelease(s); return false; });
  if (!FK.list.length) { FK.raf = 0; return; }
  const dt = Math.min(0.1, (now - FK.last) / 1000); FK.last = now;
  if (!(FK.shT > now)) { FK.shT = now + 1000; scene.style.setProperty("--sh", `${scene.clientHeight}px`); }
  if (!scene.classList.contains("boss-mode")) FK.list.forEach(s => fkStep(s, dt));
  FK.raf = requestAnimationFrame(fkLoop);
}
function fkRelease(s) { FK_SLOTS.forEach(sl => { if (sl.res === s) sl.res = null; }); }
// действия по очереди: go (едет к wx/b вперёд или задом), turn, lift / lower (паллета на месте), yard (взять/сдать во дворе), wait
function fkStep(s, dt) {
  if (!s.q.length) fkPlan(s);
  const a = s.q[0];
  if (!a) return;
  a.t = (a.t || 0) + dt;
  let done = false;
  if (a.k === "go") {
    const dir = Math.sign(a.wx - s.wx), dist = Math.abs(a.wx - s.wx);
    if (!a.rev && dir && dir !== s.face && dist > 0.5) { s.q.unshift({ k: "turn" }); return; }
    if (a.b0 === undefined) { a.b0 = s.b; a.d0 = Math.max(dist, 0.01); }
    const vmax = a.slow ? 3 : a.rev ? 3 : 15, acc = 9;
    // 1.90: впереди человек или другой вузек — притормозить и подождать (не дольше 3 с, чтобы никто не застрял)
    let brake = false;
    if (!a.slow && dist > 1 && !fkIsGhost(s, a) && fkBlocked(s, a.rev ? -s.face : s.face)) { a.wait = (a.wait || 0) + dt; brake = a.wait < 3; }
    else if (a.wait) a.wait = Math.max(0, a.wait - dt * 2);
    s.v = brake ? Math.max(0, s.v - acc * 2.5 * dt) : Math.min(vmax, s.v + acc * dt, Math.sqrt(2 * acc * dist) + 0.4);
    const dx = Math.min(dist, s.v * dt);
    s.wx += dir * dx; s.odo += (a.rev ? -1 : 1) * dx / FK_CELL;
    s.b = a.b0 + (a.b - a.b0) * (1 - Math.max(0, dist - dx) / a.d0);       // глубина меняется вместе с ходом — заезд под углом
    s.mode = dx > 0.0005 ? (a.rev ? "rev" : "drive") : "idle";
    if (dist - dx < 0.02) { s.wx = a.wx; s.b = a.b; s.v = 0; s.mode = "idle"; done = true; }
  } else if (a.k === "turn") {
    if (a.want !== undefined && !a.flip && s.face === a.want) { s.q.shift(); return; }   // уже смотрит вилами к паллете
    s.mode = a.t < 0.14 || a.t > 0.38 ? "idle" : "turn";
    if (a.t > 0.26 && !a.flip) { a.flip = true; s.face = -s.face; }
    done = a.t > 0.5;
  } else if (a.k === "lift" || a.k === "lower") {
    // три ступени по 0.16 с: вилы и паллета поднимаются (опускаются) вместе
    const sl = a.sl, step = Math.min(3, Math.floor(a.t / 0.16) + 1);
    s.mode = "lift";
    if (a.k === "lift") {
      s.lift = step; sl.el.style.setProperty("--lift", step);
      if (a.t > 0.55) { s.cargo = sl.n; fkCargoSet(sl, null); sl.res = null; s.lift = 0; done = true; }
    } else {
      if (!a.put) { a.put = true; fkCargoSet(sl, s.cargo); sl.el.style.setProperty("--lift", 3); s.cargo = null; s.lift = 3; }
      s.lift = 3 - Math.min(3, Math.floor(a.t / 0.16)); sl.el.style.setProperty("--lift", s.lift);
      if (a.t > 0.55) { sl.res = null; s.lift = 0; done = true; }
    }
  } else if (a.k === "yard") {
    s.mode = "idle";
    if (a.t > a.dur) { s.cargo = a.take ? 0 : null; done = true; }
  } else if (a.k === "wait") { s.mode = "idle"; done = a.t > a.dur; }
  fkPlace(s.el, s.wx, s.b); fkShow(s.el, s);
  fkGhost(s, a);
  if (done) s.q.shift();
}
// 1.90: кто стоит прямо по ходу. Глубину сравниваем там, где вузек нарисован (на линии — передний проезд).
const fkDrawB = s => fkZone(s.wx) === 1 ? Math.min(s.b, FK_LINE_B) : s.b;
function fkBlocked(s, dir) {
  const now = performance.now();
  if (s.chkT > now) return s.blocked;
  s.chkT = now + 180;
  const z = fkZone(s.wx), b = fkDrawB(s), front = s.wx + (dir > 0 ? FK_PCT : 0);
  let hit = null;
  // другой вузек в той же зоне впереди на той же глубине; уступает тот, кто «моложе», — встречные не стоят вечно
  for (const o of FK.list) {
    if (o === s || o.ghost || fkZone(o.wx) !== z || Math.abs(fkDrawB(o) - b) > 6) continue;
    const gap = dir > 0 ? o.wx - front : front - (o.wx + FK_PCT);
    if (gap > -2 && gap < 6 && !(o.blocked === s && o.n < s.n)) { hit = o; break; }
  }
  // люди видны только в открытой зоне — их и объезжаем (вузек ждёт, человек проходит)
  if (!hit && FK_LANES[z] && $(FK_LANES[z]).offsetParent) {
    const sr = scene.getBoundingClientRect();
    if (sr.width) for (const m of $(FK_LANES[z]).parentNode.querySelectorAll(".crew-member:not(.packer)")) {   // фасовщики у паллеты сами отступают (fkPackers)
      const r = m.getBoundingClientRect();
      if (!r.width || r.height > sr.height) continue;
      const px = (r.left + r.width / 2 - sr.left) / sr.width * 100 + z * FK_ZW, pb = (sr.bottom - r.bottom) / sr.height * 100;
      const gap = dir > 0 ? px - front : front - px;
      if (gap > -1 && gap < 5 && Math.abs(pb - b) < 5) { hit = m; break; }
    }
  }
  if (hit && !s.blocked && hit.nodeType && Math.random() < 0.5) hallSay(s.el, pick(["Uwaga!", "Przepraszam!", "Z drogi!"]));
  s.blocked = hit;
  return hit;
}
// подъехать к месту: напротив, развернуться вилами к паллете, заехать под углом, поднять/опустить, сдать назад
function fkVisit(s, sl, act) {
  const wx = fkWX(sl), pre = wx - sl.face * 13, l1 = sl.z === 1 ? 1 : 0;
  // 1.94: к паллете линии — только справа, с проезда у отгрузки; через линию (люди, спуск, ёлка) — «за кадром»
  if (l1 && s.wx < FK_ZW + 100) s.q.push({ k: "go", wx: FK_ZW + 101, b: s.travel });
  s.q.push({ k: "go", wx: pre, b: s.travel, l1 });
  s.q.push({ k: "turn", want: sl.face, l1 });
  s.q.push({ k: "go", wx, b: sl.b, slow: 1, l1 }, { k: act, sl, l1 }, { k: "go", wx: pre, b: s.travel, rev: 1, l1 }, { k: "wait", dur: rand(0.3, 0.8), l1 });
}
// 1.94: на линии под кольцом нет проезда — вузек там виден только у паллеты линии (действия с l1); всё остальное время
// он едет по заднему проезду за кадром (не сквозь фасовщиков, спуск и ёлку). На карте вузека такой тоже не рисуется.
const fkIsGhost = (s, a) => fkZone(s.wx) === 1 && !(a && a.l1);
function fkGhost(s, a) {
  const g = fkIsGhost(s, a);
  if (s.ghost !== g) { s.ghost = g; s.el.classList.toggle("fk-ghost", g); }
}
function fkYard(s, take) {
  s.q.push({ k: "go", wx: -34, b: s.travel }, { k: "yard", take, dur: rand(1.5, 3) });
}
const fkFree = sl => sl.n === null && !sl.res;
const fkHas = (sl, n) => sl.n === n && !sl.res && !sl.worker;
function fkPlan(s) {
  const S = id => FK_SLOTS.find(q => q.id === id), outs = FK_SLOTS.filter(q => q.kind === "out"), uns = FK_SLOTS.filter(q => q.kind === "unload");
  const jobs = [];
  const lineP = S("l1"), freeOut = outs.filter(fkFree), freeUn = uns.filter(fkFree);
  // готовая паллета линии — первая в очереди: на свободное место отгрузки или сразу в рампу за правым краем (в бус)
  if (lineP.n > 0 && !lineP.res && !lineP.worker) jobs.push({ id: "line", w: 1e6, src: lineP, dst: freeOut.length ? pick(freeOut) : "dock" });
  uns.filter(q => fkHas(q, FK_FULL)).forEach(q => jobs.push(freeOut.length ? { id: "un>out", w: 3, src: q, dst: pick(freeOut) } : { id: "un>dock", w: 0.6, src: q, dst: "dock" }));
  outs.filter(q => fkHas(q, 0)).forEach(q => {
    if (freeUn.length) jobs.push({ id: "empty>un", w: 2, src: q, dst: pick(freeUn) });
    jobs.push({ id: "empty>yard", w: 1, src: q, dst: "yard" });
  });
  if (freeUn.length && !outs.some(q => fkHas(q, 0))) jobs.push({ id: "yard>un", w: 1.5, src: "yard", dst: pick(freeUn) });
  // ближние задания вероятнее (не гоняет через весь склад без нужды), одно и то же подряд — реже
  const far = j => { const sl = j.src.id ? j.src : null; return sl ? Math.abs(fkWX(sl) - s.wx) : 200; };
  jobs.forEach(j => { if (j.w < 1e6) j.w /= 1 + far(j) / 120; });
  const pool = jobs.filter(j => j.id !== s.last || jobs.length === 1);
  let tot = pool.reduce((a, j) => a + j.w, 0), r = Math.random() * tot, job = null;
  for (const j of pool) { r -= j.w; if (r <= 0) { job = j; break; } }
  if (!job) {                                                       // работы нет — короткий перерыв на свободном месте склада
    const z = Math.random() < 0.5 ? 0 : 2, x = rand(0, 70);   // 1.94: на линии не отдыхают — там нет места
    s.q.push({ k: "go", wx: z * FK_ZW + x, b: s.travel }, { k: "wait", dur: rand(2.5, 5.5) });
    s.last = "rest";
    return;
  }
  s.last = job.id;
  if (job.src.id) job.src.res = s;
  if (job.dst.id) job.dst.res = s;
  if (job.src === "yard") fkYard(s, true); else fkVisit(s, job.src, "lift");
  if (job.dst === "yard") fkYard(s, false); else if (job.dst === "dock") s.q.push({ k: "go", wx: 2 * FK_ZW + 122, b: s.travel }, { k: "yard", take: false, dur: rand(1.5, 3) });
  else fkVisit(s, job.dst, "lower");
  s.q.push({ k: "wait", dur: rand(0.8, 2.2) });
}
// Готовая паллета линии: если есть вузеки и место l1 свободно, её не уносит анимация «улёта» — паллету выдвигают с места
// стопки (b 23.6) вперёд на место l1, откуда её забирает вузек; место стопки сразу пустое и снова наполняется.
function fkHandover(n = FK_FULL) {
  const sl = FK_SLOTS.find(q => q.id === "l1");
  if (!FK.list.length || sl.n !== null || sl.res) return false;
  fkCargoSet(sl, clamp(n, 1, FK_FULL));
  $("pallet").style.backgroundImage = "none";             // та же паллета теперь — предмет на месте l1 (её стопку очищает addPalletBox)
  return true;
}
// Люди и паллеты: ближайшая паллета, куда можно положить (выгрузка) или откуда взять (отгрузка); не занятая вузеком.
function fkSlotFor(kind, x, wantPut) {
  if (!FK.inited) return null;
  const ok = FK_SLOTS.filter(q => q.kind === kind && q.n !== null && !q.res && !q.worker && (wantPut ? q.n < FK_FULL : q.n > 0));
  ok.sort((a, b) => Math.abs(a.cx - x) - Math.abs(b.cx - x));
  return ok[0] || null;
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
  { id: "scanner", name: "Профессиональный сканер", desc: "Увеличивает оплату за ручную сортировку", icon: "scanner", base: 50, growth: 1.5, click: 1, effect: "+0,5 zł за клик", scene: "Табло на воротах сканера" },
  { id: "belt", name: "Конвейерная лента", desc: "Автоматически обрабатывает посылки", icon: "line", base: 130, growth: 1.5, auto: 1, effect: "+1 посылка / сек", scene: "Лента крутится быстрее" },
  { id: "worker", name: "Сотрудник на линии", desc: "Нанять ещё одного работника склада", icon: "helmet", base: 280, growth: 1.51, auto: 3, workers: 1, effect: "+3 посылки / сек", scene: "Новый человек на складе" },
  { id: "energy", name: "Энергетик XXL", desc: "Сомнительная, но эффективная мотивация", icon: "can", base: 520, growth: 1.52, click: 5, effect: "+2,5 zł за клик", scene: "Холодильник, бригада бегает быстрее" },
  { id: "sorter", name: "Автоматический сортировщик", desc: "Промышленная система сортировки", icon: "sorter", base: 1100, growth: 1.52, auto: 8, effect: "+8 посылок / сек", scene: "Машина на ленте" },
  { id: "forklift", name: "Погрузчик", desc: "Паллеты переезжают сами. Почти.", icon: "forklift", base: 4000, growth: 1.53, auto: 20, req: 5, effect: "+20 посылок / сек", scene: "Ездит по складу" },
  { id: "ring", name: "Кольцевой сканер", desc: "Сканер на пальце: руки свободны, темп выше", icon: "barcode", base: 5200, growth: 1.53, click: 20, req: 6, effect: "+10 zł за клик", scene: "Двойной луч сканера" },
  { id: "brigadier", name: "Опытный бригадир", desc: "Раздаёт задачи так, что линия не простаивает", icon: "clipboard", base: 9000, growth: 1.9, autoMult: 0.1, req: 8, effect: "+10% к автоматике", scene: "Командует сменой" },
  { id: "robot", name: "Робот-паллетайзер", desc: "Не устаёт, не опаздывает, не просит отпуск", icon: "robot", base: 25000, growth: 1.54, auto: 60, req: 12, effect: "+60 посылок / сек", scene: "Грузит паллеты" }
];
const upgradeIndex = id => UPGRADES.findIndex(u => u.id === id);
const lvlOf = id => state.upgrades[upgradeIndex(id)] || 0;

/* ---- 1.81: прокачка ----
   • Оборудование линии (EQUIP) покупается по порядку, с нуля: без первой грады посылки кладёшь на пол (½ оплаты),
     лента без «Включить ленту» стоит, ворота сканера и паллета появляются на складе только после покупки.
     Каждое улучшение открывается своим оборудованием (UPG_NEED).
   • Вехи (MILESTONES): на 10, 25, 50, 100… уровне улучшения его эффект удваивается (★ у названия).
   • Бонусы склада (SYNERGY): набор улучшений на нужном уровне умножает весь доход. */
const L2 = a => (window.I18N && I18N.lang === "pl" ? a[1] : a[0]);
const EQUIP = [
  { id: "cage1", icon: "cage", cost: 45, name: ["Града BIELSKO-BIAŁA", "Grada BIELSKO-BIAŁA"], desc: ["Первая града: посылки не лежат на полу — полная оплата за скан. Открывает сканер", "Pierwsza grada: paczki nie leżą na podłodze — pełna stawka za skan. Odblokowuje skaner"] },
  { id: "cage2", icon: "cage", cost: 700, name: ["Града CIESZYN", "Grada CIESZYN"], desc: ["Второе направление: +20% за скан. Открывает энергетики", "Drugi kierunek: +20% za skan. Odblokowuje energetyki"] },
  { id: "belt", icon: "line", cost: 6000, name: ["Включить ленту", "Włącz taśmę"], desc: ["Лента сама возит посылки: +1 посылка/сек. Открывает ленту, сотрудников и бригадира", "Taśma sama wozi paczki: +1 paczka/s. Odblokowuje taśmę, pracowników i brygadzistę"] },
  { id: "cage3", icon: "cage", cost: 70000, name: ["Града PSZCZYNA", "Grada PSZCZYNA"], desc: ["Третье направление: +20% за скан и +10% к автоматике", "Trzeci kierunek: +20% za skan i +10% do automatyki"] },
  { id: "gate", icon: "barcode", cost: 600000, name: ["Ворота сканера", "Bramka skanera"], desc: ["Сканируешь на ходу: ×1,25 за скан. Открывает сортировщик и кольцевой сканер", "Skanujesz w biegu: ×1,25 za skan. Odblokowuje sorter i skaner pierścieniowy"] },
  { id: "pallet", icon: "pallet", cost: 4000000, name: ["Паллета у линии", "Paleta przy linii"], desc: ["Крупные посылки — на паллету: +15% к автоматике. Открывает погрузчик и робота", "Duże paczki na paletę: +15% do automatyki. Odblokowuje wózek i robota"] }
];
const eqHas = id => !!(state.equip && state.equip.includes(id));
const eqNext = () => EQUIP.find(e => !eqHas(e.id)) || null;
const UPG_NEED = { scanner: "cage1", energy: "cage2", belt: "belt", worker: "belt", brigadier: "belt", sorter: "gate", ring: "gate", forklift: "pallet", robot: "pallet" };
const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400, 500];
const msCount = n => MILESTONES.filter(m => n >= m).length;
const msMult = n => 2 ** msCount(n);
const nextMs = n => MILESTONES.find(m => m > n) || null;
const SYNERGY = [
  { id: "team", ids: ["scanner", "belt", "worker", "energy", "sorter"], at: 10, mult: 1.5, name: ["Слаженная линия", "Zgrana linia"] },
  { id: "full", ids: null, at: 10, mult: 1.5, name: ["Полный цикл", "Pełny cykl"] },
  { id: "machine", ids: null, at: 25, mult: 2, name: ["Склад-машина", "Magazyn-maszyna"] },
  { id: "legend", ids: null, at: 50, mult: 3, name: ["Легенда DPD", "Legenda DPD"] }
];
const synIds = s => s.ids || UPGRADES.map(u => u.id);
const synHave = s => synIds(s).filter(id => lvlOf(id) >= s.at).length;
const synOn = s => synHave(s) >= synIds(s).length;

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
    id: "norbid", name: "Norbert", title: "Начальник смены",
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
    id: "kacper", name: "Kacper", title: "Начальник смены",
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
function bossTraitHtml(info) {                          // 2.1: коротко — что ценит в ответах и как дерётся
  return `<p>${escapeHtml(info.trait)}</p><ul class="boss-moves"><li class="accuse"><b>${escapeHtml(t("mech_accuse"))}</b> — ${escapeHtml(t("ft_taste", { taste: t("taste_" + info.id) }))}</li><li><b>${escapeHtml(t("ft_moves"))}</b> — ${escapeHtml(t("ft_vs_" + info.id))}</li></ul>`;
}

const ACHIEVEMENTS = [
  { id: "first", name: "Первая коробка", desc: "Обработать 1 посылку", icon: "box", goal: 1, value: s => s.parcels },
  { id: "p100", name: "Работник месяца", desc: "Обработать 100 посылок", icon: "medal", goal: 100, value: s => s.parcels },
  { id: "p1k", name: "Поток не остановить", desc: "Обработать 1 000 посылок", icon: "express", goal: 1000, value: s => s.parcels },
  { id: "m10k", name: "Маленький бизнес", desc: "Заработать 10 000 zł", icon: "coins", goal: 10000, value: s => s.totalEarned },
  { id: "shift1", name: "Первая смена", desc: "Отработать полную смену", icon: "moon", goal: 1, value: s => s.shiftsDone },
  { id: "boss1", name: "Norbert доволен", desc: "Пройти проверку Norbert", icon: "idcard", goal: 1, value: s => s.bossWins },
  { id: "spare", name: "Без драки", desc: "Пощадить начальника", icon: "idcard", goal: 1, value: s => s.bossSpares || 0 },
  { id: "boss3", name: "Вся верхушка", desc: "Победить Norbert, Kacper и Marcin", icon: "trophy", goal: 3, value: s => s.bossWins },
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
  upgrades: UPGRADES.map(() => 0), equip: [],
  bossLevel: 1, bossHp: 100, bossWins: 0, bossSpares: 0,
  eventId: null, eventSeconds: 0, repairLeft: 0, nextEventIn: 40,
  shiftSeconds: 0, shiftsDone: 0, shiftParcels: 0, shiftEarned: 0, bestShift: 0,
  clicks: 0, bestCombo: 0, rushCaught: 0, playSeconds: 0, palletsShipped: 0, safeShifts: 0, sorted: 0, shiftPlan: 0, plansMet: 0, tasksDone: 0, tasks: [],
  breakDone: false, rested: false, couriersSent: 0, energyBuff: false, bunBuff: false, giftDone: false, fixes: 0, complaints: 0, ambience: true, volume: 0.8,
  ach: [], sound: false, buyMode: "1", lastSaved: Date.now(),
  playerName: "", introDone: false, lbOff: false,
  role: "scan", shortRole: "", rolesSeen: false, scanSeen: [], demoDone: false, career: 0, careerShift: -1, stamps: 0, stampDay: "", walkParcels: 0, walkGradas: 0, walkBest: 0, tour: 0, fin: { on: false, line: 0, truck: 0, unload: 0, done: false }, hired: [], frTalk: {}, frAt: -1, selfie: false, crewV: 3, crew: [0, 1, 2, 3].map(() => ({ t: 0, l: 0, n: "" })), order: "", orderShift: -1, tut: 0, tutNew: 0, roleXp: { scan: 0, sort: 0, unload: 0, truck: 0 }, trailers: 0, deliveries: 0, bumps: 0,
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
const nm = () => state.playerName || (state.career ? rank() : t("intern_name"));
const fillName = text => String(text).replace(/\{name\}/g, nm());
const restartClass = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

const currentEvent = () => (state.eventId && state.eventSeconds > 0) ? EVENTS.find(e => e.id === state.eventId) || null : null;
const eventMult = () => currentEvent()?.multiplier || 1;
const autoPaused = () => !!currentEvent()?.paused;
const comboMult = () => 1 + Math.min(Math.max(combo - 1, 0), COMBO_CAP) / 100;
const ENERGY_MULT = 1.25, BUN_COMBO = 1.6;
const comboWindow = () => COMBO_WINDOW * (state.bunBuff ? BUN_COMBO : 1);   // булочка: комбо держится дольше
const rank = () => t("career_" + (state.career || 0));   // 2.3: должность — это карьера (16-career.js), а не уровень

function recompute() {
  let click = 1, auto = 0, workers = 0, mult = 1;
  UPGRADES.forEach((u, i) => {
    const n = state.upgrades[i] || 0, k = msMult(n);              // 1.81: вехи удваивают эффект
    click += (u.click || 0) * n * k;
    auto += (u.auto || 0) * n * k;
    workers += (u.workers || 0) * n;
    mult += (u.autoMult || 0) * n;                                // бригадир — без вех, он и так множитель
  });
  // оборудование линии
  let cm = eqHas("cage1") ? 1 : 0.5, am = 1;
  if (eqHas("cage2")) cm *= 1.2;
  if (eqHas("cage3")) { cm *= 1.2; am *= 1.1; }
  if (eqHas("gate")) cm *= 1.25;
  if (eqHas("pallet")) am *= 1.15;
  if (eqHas("belt")) auto += 1; else auto = 0;                  // лента не включена — автоматика стоит
  const syn = SYNERGY.reduce((g, s) => g * (synOn(s) ? s.mult : 1), 1);
  // 2.3: должность и приказ на смену
  const cr = state.career || 0, ord = cr >= 3 && state.orderShift === state.shiftsDone ? state.order : "";
  if (cr >= 1) cm *= 1.1;
  if (cr >= 2) am *= 1.15;
  if (cr >= 5) { cm *= 1.25; am *= 1.25; }
  const br = 1 + 0.1 * (state.crew || []).reduce((a, c) => a + c.l, 0); cm *= br; am *= br;      // 2.6: обученная бригада (20-crew.js)
  if (ord === "speed") { cm *= 1.3; am *= 0.9; } else if (ord === "belt") { cm *= 0.85; am *= 1.25; }
  D = { clickPower: click * cm * syn, auto: auto * mult * am * syn, autoMult: mult, workers, syn };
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
// 1.82: шум с фильтром — для шагов, свистка, шороха бумаги, удара, гула толпы
let noiseBuf = null;
function noise(start, dur, vol = 0.05, freq = 1200, q = 1, type = "bandpass", sweepTo) {
  const a = audio(); if (!a) return;
  if (!noiseBuf || noiseBuf.sampleRate !== a.sampleRate) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 1.5, a.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  }
  const t0 = a.currentTime + start, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf; src.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t0);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.012, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(out() || a.destination);
  src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
}
// колокол: основной тон и негармоничные обертоны, долгий спад
const bell = (f, at, vol = 0.05, len = 1.1) => { tone(f, at, len, "sine", vol); tone(f * 2.76, at, len * 0.5, "sine", vol * 0.35); tone(f * 5.4, at, len * 0.25, "sine", vol * 0.15); };
const jit = (f, k = 0.03) => f * (1 + (Math.random() - 0.5) * k);          // чуть разная высота — звук не надоедает
const SFX = {
  // ручной сканер: короткий чистый «бип», как у настоящего
  scan: () => { const f = jit(2650, 0.02); tone(f, 0, 0.065, "square", 0.018); tone(f * 2, 0, 0.05, "sine", 0.008); },
  // покупка: щелчок кассы и звон монет
  buy: () => { noise(0, 0.04, 0.05, 4200, 0.8, "highpass"); bell(1568, 0.03, 0.035, 0.45); bell(2093, 0.1, 0.03, 0.5); },
  level: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.075, 0.16, "triangle", 0.06)); bell(1047, 0.3, 0.04, 1); tone(1319, 0.3, 0.6, "sine", 0.025); },
  // громкая связь склада: «дин-дон»
  event: () => { bell(659, 0, 0.045, 0.9); bell(523, 0.38, 0.045, 1.1); },
  // сирена: волна вверх-вниз через «динамик»
  alarm: () => { [0, 0.42].forEach(at => { tone(520, at, 0.2, "sawtooth", 0.022, 880); tone(880, at + 0.2, 0.2, "sawtooth", 0.022, 520); }); noise(0, 0.84, 0.012, 1800, 4); },
  // удар: глухой «тук» с телом
  hit: () => { tone(150, 0, 0.12, "sine", 0.1, 55); noise(0, 0.07, 0.06, 900, 1.2); },
  win: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.2, "triangle", 0.06)); [523, 659, 784].forEach(f => tone(f, 0.4, 0.7, "triangle", 0.035)); bell(1568, 0.4, 0.03, 1.2); },
  fail: () => { tone(330, 0, 0.22, "sawtooth", 0.03, 300); tone(294, 0.22, 0.22, "sawtooth", 0.03, 270); tone(247, 0.44, 0.5, "sawtooth", 0.03, 180); tone(70, 0.44, 0.35, "sine", 0.06, 45); },
  rush: () => { tone(988, 0, 0.06, "square", 0.03); tone(1319, 0.07, 0.08, "square", 0.03); noise(0.07, 0.12, 0.02, 6000, 2); },
  // бросок отчёта: «фшух» листа
  throw: () => { noise(0, 0.13, 0.05, 700, 1.4, "bandpass", 2600); tone(jit(600), 0, 0.06, "triangle", 0.02, 900); },
  block: () => { tone(320, 0, 0.1, "sine", 0.07, 160); noise(0, 0.05, 0.04, 500, 1); },
  achieve: () => { [1175, 1568, 2093].forEach((f, i) => bell(f, i * 0.08, 0.03, 0.7)); },
  // гудок фуры: два расстроенных «рожка»
  horn: () => { [0, 0.3].forEach((at, k) => { const d = k ? 0.42 : 0.18; tone(233, at, d, "sawtooth", 0.025); tone(277, at, d, "sawtooth", 0.022); tone(117, at, d, "square", 0.012); }); },
  door: () => { noise(0, 0.25, 0.05, 380, 1, "lowpass"); tone(95, 0, 0.18, "sine", 0.07, 55); noise(0.18, 0.09, 0.03, 2400, 6); },
  engine: () => { tone(48, 0, 1.3, "sawtooth", 0.02, 72); noise(0, 1.3, 0.02, 220, 1, "lowpass"); },
  // 1.82: планёрка
  whistle: () => { [0, 0.42].forEach((at, k) => { const d = k ? 0.5 : 0.28; tone(2350, at, d, "sine", 0.045); tone(2470, at, d, "sine", 0.03); noise(at, d, 0.03, 2400, 10); }); },   // свисток бригадира
  steps: () => { for (let k = 0; k < 4; k++) noise(k * 0.19 + Math.random() * 0.03, 0.05, 0.035, jit(260, 0.3), 2, "lowpass"); },
  murmur: () => { for (let k = 0; k < 6; k++) noise(k * 0.22, 0.5, 0.012, jit(520, 0.5), 3); },              // гул собравшейся смены
  talk: () => (typeof voice === "function" ? voice(0, jit(120, 0.3), jit(100, 0.2), 0.085, jit(720, 0.3), 0.05, -0.2) : tone(jit(170, 0.25), 0, 0.045, "square", 0.012)),   // «бормотание» реплики голосом
  tick: () => { noise(0, 0.09, 0.04, 3200, 2, "bandpass", 1800); tone(1400, 0.02, 0.03, "sine", 0.012); },       // галочка карандашом
  count: () => tone(jit(1500, 0.05), 0, 0.025, "square", 0.01),
  bell: () => { bell(880, 0, 0.05, 1.4); bell(1109, 0.12, 0.035, 1.3); bell(1319, 0.24, 0.03, 1.2); },          // смена началась
  // 1.83: бой как в файтинге
  whoosh: () => noise(0, 0.28, 0.05, 400, 1.2, "bandpass", 3200),
  vs: () => { tone(55, 0, 0.7, "sine", 0.13, 32); tone(110, 0, 0.22, "square", 0.03, 55); noise(0, 0.55, 0.08, 320, 0.7, "lowpass"); noise(0, 0.22, 0.05, 3200, 0.9, "highpass"); },
  round: () => { tone(196, 0, 0.32, "square", 0.03); tone(262, 0.16, 0.42, "square", 0.03); bell(523, 0.16, 0.04, 0.9); },
  go: () => { tone(392, 0, 0.1, "square", 0.04); tone(784, 0.09, 0.34, "square", 0.04); noise(0.09, 0.22, 0.045, 2600, 1); tone(60, 0.09, 0.3, "sine", 0.08, 40); },
  ko: () => { tone(98, 0, 1, "sawtooth", 0.035, 46); tone(73, 0.15, 0.9, "sine", 0.06, 40); noise(0, 0.7, 0.05, 260, 0.7, "lowpass"); },
  cheer: () => { for (let k = 0; k < 8; k++) noise(k * 0.05, 0.35, 0.02, jit(900, 0.6), 2); tone(392, 0.1, 0.25, "triangle", 0.02, 440); }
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
