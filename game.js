/* DPD Warehouse Tycoon — game logic (build 1.2.0)
 * Fan-made, unofficial. Single static file, no dependencies.
 * Save key is unchanged from 1.1, old saves are migrated automatically.
 */
(() => {
  "use strict";

  /* ======================================================================
   * Constants
   * ==================================================================== */
  const $ = id => document.getElementById(id);
  const SAVE_KEY = "dpd-warehouse-tycoon-v1";
  const SAVE_VERSION = 2;
  const CODE_PREFIX = "DPDWT2:";
  const SHIFT_LEN = 480;          // игровых минут в смене; 1 реальная секунда = 1 игровая минута
  const SHIFT_START = 22 * 60;    // смена начинается в 22:00
  const SHIFT_BONUS = 0.10;       // премия в конце смены — 10% от заработанного за смену
  const OFFLINE_CAP = 4 * 3600;   // офлайн-доход начисляется максимум за 4 часа
  const OFFLINE_RATE = 0.5;       // ...и на половине обычной скорости
  const BOSS_TIME = 30;           // секунд на проверку начальника
  const BOSS_PASSIVE = 0.25;      // доля автоматики, которая идёт в урон по начальнику
  const REPAIR_CLICKS = 8;
  const COMBO_WINDOW = 1400;      // мс между кликами, чтобы комбо не сбросилось
  const COMBO_CAP = 50;           // максимум +50%
  const RUSH_LIFETIME = 7000;
  const MAX_BOXES = 18;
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

  const workerSVG = helmet => `<svg viewBox="0 0 40 72" aria-hidden="true">
    <rect x="13" y="44" width="6" height="23" rx="2" fill="#2a3134"/><rect x="21" y="44" width="6" height="23" rx="2" fill="#2a3134"/>
    <rect x="5" y="24" width="6" height="18" rx="3" fill="#3b4549"/><rect x="29" y="24" width="6" height="18" rx="3" fill="#3b4549"/>
    <rect x="10" y="22" width="20" height="25" rx="5" fill="#3b4549"/>
    <path d="M12 24h16v21H12z" fill="#e9c548"/><path d="M18.5 24h3v21h-3z" fill="#c9a63a"/>
    <rect x="12" y="33" width="16" height="2.4" fill="#dfe5e6"/><rect x="12" y="39" width="16" height="2.4" fill="#dfe5e6"/>
    <circle cx="20" cy="14.5" r="6.3" fill="#d6a37c"/>
    <path d="M12.6 13a7.4 7.4 0 0 1 14.8 0z" fill="${helmet}"/><rect x="11" y="12" width="18" height="2.4" rx="1.2" fill="${helmet}"/>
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
    { id: "scanner", name: "Профессиональный сканер", desc: "Увеличивает оплату за ручную сортировку", icon: "scanner", base: 35, growth: 1.62, click: 1, effect: "+1 zł за клик" },
    { id: "belt", name: "Конвейерная лента", desc: "Автоматически обрабатывает посылки", icon: "line", base: 90, growth: 1.62, auto: 1, effect: "+1 посылка / сек" },
    { id: "worker", name: "Сотрудник на линии", desc: "Нанять ещё одного работника склада", icon: "helmet", base: 190, growth: 1.62, auto: 3, workers: 1, effect: "+3 посылки / сек" },
    { id: "energy", name: "Энергетик XXL", desc: "Сомнительная, но эффективная мотивация", icon: "can", base: 350, growth: 1.62, click: 5, effect: "+5 zł за клик" },
    { id: "sorter", name: "Автоматический сортировщик", desc: "Промышленная система сортировки", icon: "sorter", base: 700, growth: 1.62, auto: 8, effect: "+8 посылок / сек" },
    { id: "forklift", name: "Погрузчик", desc: "Паллеты переезжают сами. Почти.", icon: "forklift", base: 2500, growth: 1.55, auto: 20, req: 5, effect: "+20 посылок / сек" },
    { id: "ring", name: "Кольцевой сканер", desc: "Сканер на пальце: руки свободны, темп выше", icon: "barcode", base: 3200, growth: 1.6, click: 20, req: 6, effect: "+20 zł за клик" },
    { id: "brigadier", name: "Опытный бригадир", desc: "Раздаёт задачи так, что линия не простаивает", icon: "clipboard", base: 6000, growth: 1.9, autoMult: 0.1, req: 8, effect: "+10% к автоматике" },
    { id: "robot", name: "Робот-паллетайзер", desc: "Не устаёт, не опаздывает, не просит отпуск", icon: "robot", base: 15000, growth: 1.55, auto: 60, req: 12, effect: "+60 посылок / сек" }
  ];

  const EVENTS = [
    { id: "truck", title: "Прибыла дополнительная фура!", desc: "Поток заказов вырос. Доход увеличен вдвое.", icon: "truck", duration: 20, multiplier: 2, kind: "good" },
    { id: "breakdown", title: "Конвейер вышел из строя", desc: "Автоматика стоит. Почини ленту вручную или дождись техника.", icon: "wrench", duration: 15, paused: true, kind: "bad" },
    { id: "premium", title: "Премиальная смена", desc: "За каждую посылку начисляется тройная оплата.", icon: "coins", duration: 18, multiplier: 3, kind: "good" },
    { id: "rush", title: "Срочный заказ", desc: "Экспресс-посылки заполонили склад. Бонус к доходу ×2.", icon: "siren", duration: 15, multiplier: 2, kind: "good" },
    { id: "peak", title: "Чёрная пятница", desc: "Объёмы как в сезон распродаж. Доход ×1,5.", icon: "pallet", duration: 30, multiplier: 1.5, kind: "good" }
  ];

  const BOSSES = ["Проверяющий №1", "Региональный менеджер", "Директор логистики", "Главный аудитор", "Комиссия из центрального хаба", "Тайный покупатель"];

  const ACHIEVEMENTS = [
    { id: "first", name: "Первая коробка", desc: "Обработать 1 посылку", icon: "box", goal: 1, value: s => s.parcels },
    { id: "p100", name: "Работник месяца", desc: "Обработать 100 посылок", icon: "medal", goal: 100, value: s => s.parcels },
    { id: "p1k", name: "Поток не остановить", desc: "Обработать 1 000 посылок", icon: "express", goal: 1000, value: s => s.parcels },
    { id: "m10k", name: "Маленький бизнес", desc: "Заработать 10 000 zł", icon: "coins", goal: 10000, value: s => s.totalEarned },
    { id: "shift1", name: "Первая смена", desc: "Отработать полную смену", icon: "moon", goal: 1, value: s => s.shiftsDone },
    { id: "boss1", name: "Проверка пройдена", desc: "Победить начальника смены", icon: "idcard", goal: 1, value: s => s.bossWins },
    { id: "combo", name: "В потоке", desc: "Набрать комбо 50", icon: "flame", goal: 50, value: s => s.bestCombo },
    { id: "rush10", name: "Ловкие руки", desc: "Поймать 10 срочных посылок", icon: "siren", goal: 10, value: s => s.rushCaught },
    { id: "crew10", name: "Своя бригада", desc: "Нанять 10 сотрудников", icon: "helmet", goal: 10, value: s => s.upgrades[2] || 0 },
    { id: "lvl10", name: "Карьерный рост", desc: "Достичь 10 уровня", icon: "chart", goal: 10, value: s => s.level },
    { id: "p10k", name: "Региональный хаб", desc: "Обработать 10 000 посылок", icon: "truck", goal: 10000, value: s => s.parcels },
    { id: "boss5", name: "Гроза аудиторов", desc: "Пройти 5 проверок", icon: "trophy", goal: 5, value: s => s.bossWins },
    { id: "m250k", name: "Серьёзный бизнес", desc: "Заработать 250 000 zł", icon: "coins", goal: 250000, value: s => s.totalEarned },
    { id: "p100k", name: "Логистическая империя", desc: "Обработать 100 000 посылок", icon: "pallet", goal: 100000, value: s => s.parcels }
  ];

  /* ======================================================================
   * State
   * ==================================================================== */
  const bossMaxHp = level => Math.round(100 * Math.pow(level, 1.35));

  const fresh = () => ({
    version: SAVE_VERSION,
    money: 0, parcels: 0, level: 1, xp: 0, totalEarned: 0, record: 0,
    upgrades: UPGRADES.map(() => 0),
    bossLevel: 1, bossHp: 100, bossWins: 0,
    eventId: null, eventSeconds: 0, repairLeft: 0, nextEventIn: 40,
    shiftSeconds: 0, shiftsDone: 0, shiftParcels: 0, shiftEarned: 0, bestShift: 0,
    clicks: 0, bestCombo: 0, rushCaught: 0, playSeconds: 0,
    ach: [], sound: false, buyMode: "1", lastSaved: Date.now()
  });

  let state = fresh();
  let D = { clickPower: 1, auto: 0, autoMult: 1, workers: 0 };   // derived from upgrades
  let currentParcel = PARCELS[0];
  let combo = 0, lastClickAt = 0;
  let boss = { active: false, endsAt: 0, cooldownUntil: 0 };
  let rush = { visible: false, endsAt: 0, nextAt: 0 };
  let nextAutoBoxAt = 0;
  let toastTimer = 0;
  let renderQueued = false;
  let crewCount = -1;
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
    return h > 0 ? `${h} ч ${m} мин` : m > 0 ? `${m} мин` : `${sec} сек`;
  }

  const currentEvent = () => (state.eventId && state.eventSeconds > 0) ? EVENTS.find(e => e.id === state.eventId) || null : null;
  const eventMult = () => currentEvent()?.multiplier || 1;
  const autoPaused = () => !!currentEvent()?.paused;
  const comboMult = () => 1 + Math.min(Math.max(combo - 1, 0), COMBO_CAP) / 100;
  const rank = () => state.level >= 20 ? "DYREKTOR" : state.level >= 12 ? "НАЧАЛЬНИК" : state.level >= 7 ? "БРИГАДИР" : state.level >= 3 ? "СТАРШИЙ" : "СТАЖЁР";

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
    (opts.actions || [{ label: "ПОНЯТНО", primary: true }]).forEach(a => {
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
   * Warehouse scene: boxes on the belt, crew, scanner, rush parcel
   * ==================================================================== */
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
    const distance = w + bw + 8;
    const anim = el.animate(
      [{ transform: `translateX(${-bw - 4}px)` }, { transform: `translateX(${w + 4}px)` }],
      { duration: distance / 0.12, easing: "linear" }
    );
    const rec = { el, anim };
    boxes.push(rec);
    anim.onfinish = () => { el.remove(); const i = boxes.indexOf(rec); if (i >= 0) boxes.splice(i, 1); };
  }
  function setBeltPaused(paused) {
    $("scene").classList.toggle("stopped", paused);
    boxes.forEach(b => paused ? b.anim.pause() : b.anim.play());
  }
  function randomBoxType() {
    const r = Math.random();
    return r < 0.55 ? "standard" : r < 0.7 ? "fragile" : r < 0.85 ? "heavy" : r < 0.95 ? "express" : "lost";
  }
  function flashScanner() {
    const beam = $("scanBeam");
    beam.classList.remove("flash");
    void beam.offsetWidth;
    beam.classList.add("flash");
  }

  const CREW_SPOTS = [57, 24, 69, 35, 80];
  function renderCrew() {
    const count = 1 + Math.min(D.workers, CREW_SPOTS.length - 1);
    if (count === crewCount) return;
    const crew = $("crew");
    const prev = crewCount;
    crewCount = count;
    crew.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const m = document.createElement("div");
      m.className = "crew-member" + (prev >= 0 && i >= prev ? " enter" : "");
      m.style.left = `${CREW_SPOTS[i]}%`;
      m.style.animationDelay = `${-i * 0.45}s`;
      m.innerHTML = workerSVG(i === 0 ? "#e52b3c" : "#e8ecea");
      crew.appendChild(m);
    }
  }

  function scheduleRush(now) { rush.nextAt = now + rand(40000, 85000); }
  function showRush(now) {
    const btn = $("rushParcel");
    btn.style.left = `${rand(14, 74)}%`;
    btn.style.top = `${rand(14, 32)}%`;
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
    log(`Срочная посылка поймана · +${money(reward)}`, "DONE");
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
      toast(`Новый уровень ${state.level}! Премия ${money(bonus)}`);
      log(`Получен уровень ${state.level}. Премия ${money(bonus)}`, "LVL");
      const unlocked = UPGRADES.filter(u => u.req === state.level);
      unlocked.forEach(u => log(`Открыто улучшение: ${u.name}`, "LVL"));
      leveled = true;
    }
    if (leveled) sfx("level");
  }

  function chooseParcel() {
    currentParcel = pick(PARCELS);
    const ic = $("parcelIcon");
    ic.innerHTML = icon(currentParcel.icon);
    ic.dataset.type = currentParcel.id;
    ic.classList.remove("pop"); void ic.offsetWidth; ic.classList.add("pop");
    $("parcelName").textContent = currentParcel.name;
    $("parcelInfo").textContent = currentParcel.info;
  }

  const clickReward = () => currentParcel.pay * D.clickPower * eventMult() * comboMult();

  function scan() {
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
    if (p.pay >= 10) log(`${p.name} обработана · +${money(reward)}`);

    spawnBox(p.id);
    flashScanner();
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
    toast(`${label}: улучшение куплено`);
    log(`Куплено: ${label}`, "BUY");
    sfx("buy");
    const row = upgradeRows[i].row;
    row.classList.remove("bought"); void row.offsetWidth; row.classList.add("bought");
    renderCrew();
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
    if (e.paused) setBeltPaused(true);
    toast(e.title);
    log(`Событие: ${e.title}`, "EVENT");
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
    log(reason || "Событие завершилось");
    requestRender();
  }
  function repair() {
    if (!autoPaused()) return;
    state.repairLeft = Math.max(0, state.repairLeft - 1);
    sfx("hit");
    if (state.repairLeft === 0) {
      addXP(20);
      toast("Конвейер починен! +20 XP");
      sfx("win");
      endEvent("Конвейер починен вручную");
      return;
    }
    requestRender();
  }

  /* ---- Boss ---- */
  const bossName = () => BOSSES[state.bossLevel - 1] || `Аудитор уровня ${state.bossLevel}`;
  const bossDamage = () => Math.max(1, D.clickPower * 3);
  function bossButton() {
    const now = performance.now();
    if (boss.active) return hitBoss(bossDamage());
    if (now < boss.cooldownUntil) return;
    boss.active = true;
    boss.endsAt = now + BOSS_TIME * 1000;
    state.bossHp = bossMaxHp(state.bossLevel);
    log(`${bossName()} начал проверку`, "EVENT");
    sfx("alarm");
    requestRender();
  }
  function hitBoss(dmg, silent) {
    if (!boss.active) return;
    state.bossHp = Math.max(0, state.bossHp - dmg);
    if (!silent) {
      sfx("hit");
      const p = $("bossPanel");
      p.classList.remove("hit"); void p.offsetWidth; p.classList.add("hit");
      floatText(`−${fmt(dmg)} HP`, $("bossBtn"));
    }
    if (state.bossHp <= 0) winBoss();
    requestRender();
  }
  function winBoss() {
    const reward = Math.round(200 * Math.pow(state.bossLevel, 1.3));
    const name = bossName();
    earn(reward);
    addXP(60 + state.bossLevel * 20);
    state.bossWins++;
    state.bossLevel++;
    state.bossHp = bossMaxHp(state.bossLevel);
    boss.active = false;
    boss.cooldownUntil = performance.now() + 10000;
    toast(`Проверка пройдена! Премия ${money(reward)}`);
    log(`${name}: проверка пройдена · +${money(reward)}`, "DONE");
    sfx("win");
    checkAchievements();
    save(false);
  }
  function failBoss() {
    boss.active = false;
    boss.cooldownUntil = performance.now() + 20000;
    state.bossHp = bossMaxHp(state.bossLevel);
    toast("Проверка провалена. Начальник вернётся через 20 секунд");
    log(`${bossName()}: проверка провалена`, "FAIL");
    sfx("fail");
    requestRender();
  }

  /* ---- Shift ---- */
  function endShift() {
    const bonus = Math.round(state.shiftEarned * SHIFT_BONUS);
    const report = { no: state.shiftsDone + 1, parcels: state.shiftParcels, earned: state.shiftEarned, bonus };
    earn(bonus);
    state.bestShift = Math.max(state.bestShift, Math.floor(state.shiftParcels));
    state.shiftsDone++;
    state.shiftSeconds = 0;
    state.shiftParcels = 0;
    state.shiftEarned = 0;
    log(`Смена ${pad(report.no)} закрыта · премия ${money(bonus)}`, "DONE");
    log(`Смена ${pad(report.no + 1)} началась`);
    sfx("win");
    checkAchievements();
    save(false);
    openModal({
      icon: "moon", eyebrow: `ОТЧЁТ · SHIFT ${pad(report.no)}`, title: "Смена закрыта",
      html: `<p>06:00, ворота закрываются. Вот как прошла ночь:</p>
        <div class="report">
          <div><small>ПОСЫЛОК</small><b>${fmt(report.parcels)}</b></div>
          <div><small>ЗАРАБОТАНО</small><b>${money(report.earned)}</b></div>
          <div class="accent"><small>ПРЕМИЯ 10%</small><b>+${money(report.bonus)}</b></div>
          <div><small>ЛУЧШАЯ СМЕНА</small><b>${fmt(state.bestShift)}</b></div>
        </div>
        <p>Следующая смена уже началась — склад не спит.</p>`,
      actions: [{ label: "В НОВУЮ СМЕНУ", primary: true }]
    });
  }

  /* ---- Achievements ---- */
  function checkAchievements(silent = false) {
    ACHIEVEMENTS.forEach(a => {
      if (state.ach.includes(a.id)) return;
      if (a.value(state) >= a.goal) {
        state.ach.push(a.id);
        if (!silent) {
          toast(`Достижение: ${a.name}`);
          log(`Достижение «${a.name}»`, "DONE");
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
          r.btn.innerHTML = `УР. ${u.req}`;
          r.lastHtml = null;
          r.btn.disabled = true;
          r.btn.setAttribute("aria-label", `${u.name}: откроется на уровне ${u.req}`);
          r.level.textContent = `Откроется на ${u.req} уровне · ${u.effect}`;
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
      r.btn.setAttribute("aria-label", `Купить ${u.name}${plan.n > 1 ? ` ×${plan.n}` : ""} за ${money(plan.cost)}`);
      r.row.classList.toggle("affordable", plan.afford);
      const lvlText = `УР. ${state.upgrades[i]} · ${u.effect}`;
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
      r.small.textContent = isDone ? `${r.a.desc} · выполнено` : `${r.a.desc} · ${fmt(value)}/${fmt(r.a.goal)}`;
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
      $("eventTimer").textContent = `${state.eventSeconds} сек`;
      $("eventBar").style.width = `${state.eventSeconds / e.duration * 100}%`;
      status.textContent = e.kind === "bad" ? "АВАРИЯ" : "АКТИВНО";
      status.className = "tiny-status " + (e.kind === "bad" ? "bad" : "warn");
      const rb = $("repairBtn");
      rb.hidden = !e.paused;
      $("repairLeft").textContent = state.repairLeft;
    } else {
      panel.dataset.kind = "ok";
      $("eventIcon").innerHTML = icon("check");
      $("eventTitle").textContent = "Все линии работают штатно";
      $("eventDesc").textContent = "Пока что никто не уронил палету. Наслаждайся моментом.";
      $("eventTimer").textContent = "—";
      status.textContent = "НОРМА";
      status.className = "tiny-status";
      $("repairBtn").hidden = true;
    }

    const chip = $("sceneChip");
    const top = document.querySelector(".top-status");
    if (boss.active) {
      chip.hidden = false; chip.className = "scene-chip boss";
      chip.textContent = `ПРОВЕРКА · ${Math.max(0, Math.ceil((boss.endsAt - performance.now()) / 1000))} СЕК`;
    } else if (e && e.paused) {
      chip.hidden = false; chip.className = "scene-chip bad"; chip.textContent = "КОНВЕЙЕР ОСТАНОВЛЕН";
    } else if (e) {
      chip.hidden = false; chip.className = "scene-chip";
      chip.textContent = `ДОХОД ×${String(e.multiplier).replace(".", ",")} · ${state.eventSeconds} СЕК`;
    } else {
      chip.hidden = true;
    }
    const stopped = !!(e && e.paused);
    top.classList.toggle("alert", stopped);
    $("lineStatus").textContent = stopped ? "ЛИНИЯ ОСТАНОВЛЕНА" : "СКЛАД АКТИВЕН";
    $("liveDot").classList.toggle("warn", stopped);
  }

  function renderBoss() {
    const now = performance.now();
    const maxHp = bossMaxHp(state.bossLevel);
    $("bossName").textContent = bossName();
    $("bossHp").textContent = `${fmt(state.bossHp)} / ${fmt(maxHp)} HP`;
    $("bossBar").style.width = `${clamp(state.bossHp / maxHp * 100, 0, 100)}%`;
    const btn = $("bossBtn"), hint = $("bossHint"), panel = $("bossPanel");
    panel.classList.toggle("fighting", boss.active);
    $("bossTimeWrap").hidden = !boss.active;
    if (boss.active) {
      const left = Math.max(0, (boss.endsAt - now) / 1000);
      $("bossTimeBar").style.width = `${left / BOSS_TIME * 100}%`;
      btn.disabled = false;
      btn.textContent = `ОТЧИТАТЬСЯ · −${fmt(bossDamage())} HP`;
      const passive = autoPaused() ? 0 : D.auto * eventMult() * BOSS_PASSIVE;
      hint.textContent = `Осталось ${Math.ceil(left)} сек.` + (passive > 0 ? ` Автоматика снимает ${fmtRate(passive)} HP/сек.` : " Жми быстрее!");
    } else if (now < boss.cooldownUntil) {
      btn.disabled = true;
      btn.textContent = `СЛЕДУЮЩАЯ ПРОВЕРКА ЧЕРЕЗ ${Math.ceil((boss.cooldownUntil - now) / 1000)} СЕК`;
      hint.textContent = "Начальник пьёт кофе и готовит новые вопросы.";
    } else {
      btn.disabled = false;
      btn.textContent = `НАЧАТЬ ПРОВЕРКУ · ${BOSS_TIME} СЕК`;
      hint.textContent = `Победа: ${money(Math.round(200 * Math.pow(state.bossLevel, 1.3)))} и опыт. Автоматика тоже помогает.`;
    }
  }

  function render() {
    renderQueued = false;
    const mult = eventMult();
    const rate = autoPaused() ? 0 : D.auto * mult;

    $("money").innerHTML = `${fmt(state.money)} <small>zł</small>`;
    $("incomeRate").textContent = autoPaused() ? "0 zł / сек · линия стоит" : `${fmtRate(rate)} zł / сек`;
    $("parcels").textContent = fmt(state.parcels);
    $("level").textContent = pad(state.level);
    $("rank").textContent = rank();
    $("avatar").title = rank();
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

    $("clickReward").textContent = `+${money(clickReward())}`;
    $("record").textContent = fmt(Math.max(state.record, state.parcels));
    $("totalEarned").textContent = money(state.totalEarned);
    $("upgradeCount").textContent = fmt(state.upgrades.reduce((a, b) => a + b, 0));
    $("shiftsDone").textContent = fmt(state.shiftsDone);
    $("bossWins").textContent = fmt(state.bossWins);
    $("bestCombo").textContent = fmt(state.bestCombo);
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
    $("comboCount").textContent = active ? `${combo} подряд` : "0";
  }

  /* ======================================================================
   * Save / load / migration
   * ==================================================================== */
  function normalize(saved) {
    const s = fresh();
    if (!saved || typeof saved !== "object") return s;
    const num = (v, d = 0) => (typeof v === "number" && isFinite(v) && v >= 0) ? v : d;
    ["money", "parcels", "xp", "totalEarned", "record", "bossWins", "shiftsDone", "shiftParcels", "shiftEarned",
      "bestShift", "clicks", "bestCombo", "rushCaught", "playSeconds", "eventSeconds", "repairLeft"]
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
      if (showToast) toast("Прогресс сохранён на этом устройстве");
    } catch (e) {
      if (showToast) toast("Не удалось сохранить прогресс в браузере");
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
    state = next;
    boss = { active: false, endsAt: 0, cooldownUntil: 0 };
    combo = 0;
    recompute();
    setBeltPaused(autoPaused());
    crewCount = -1;
    renderCrew();
    upgradeRows.forEach(r => { r.lockedShown = null; });
    achRows.forEach(r => { r.done = null; });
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
    toast(`Пока вкладка была свёрнута, линия заработала ${money(produced)}`);
  }

  /* ======================================================================
   * Settings & reset
   * ==================================================================== */
  function openSettings() {
    openModal({
      icon: "sliders", eyebrow: "НАСТРОЙКИ", title: "Сохранения", noAutofocus: true,
      html: `<p>Прогресс хранится в этом браузере. Чтобы перенести его на телефон или другой компьютер, скопируй код и вставь его там.</p>
        <h4>ТВОЙ КОД СОХРАНЕНИЯ</h4>
        <textarea id="exportCode" readonly spellcheck="false"></textarea>
        <div class="row"><button type="button" class="btn" id="copyCode">СКОПИРОВАТЬ КОД</button></div>
        <h4>ЗАГРУЗИТЬ КОД</h4>
        <textarea id="importCode" spellcheck="false" placeholder="Вставь сюда код, начинающийся с ${CODE_PREFIX}"></textarea>
        <div class="row"><button type="button" class="btn" id="importBtn">ЗАГРУЗИТЬ ПРОГРЕСС</button><button type="button" class="btn btn-danger" id="resetFromSettings">СБРОСИТЬ ВСЁ</button></div>`,
      actions: [{ label: "ЗАКРЫТЬ", primary: true }],
      onOpen: body => {
        const out = body.querySelector("#exportCode");
        out.value = encodeSave();
        body.querySelector("#copyCode").addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(out.value); toast("Код скопирован"); }
          catch (e) { out.select(); document.execCommand && document.execCommand("copy"); toast("Код выделен — скопируй его вручную, если не получилось"); }
        });
        body.querySelector("#importBtn").addEventListener("click", () => {
          const input = body.querySelector("#importCode").value;
          if (!input.trim()) { toast("Сначала вставь код сохранения"); return; }
          try {
            const next = decodeSave(input);
            next.lastSaved = Date.now();
            applyState(next);
            save(false);
            modal.close();
            log("Прогресс загружен из кода", "DONE");
            toast("Прогресс загружен");
          } catch (e) {
            toast("Код не подходит. Проверь, что скопирован целиком");
          }
        });
        body.querySelector("#resetFromSettings").addEventListener("click", () => { modal.close(); confirmReset(); });
      }
    });
  }

  function confirmReset() {
    openModal({
      icon: "lock", eyebrow: "ОСТОРОЖНО", title: "Сбросить весь прогресс?",
      html: "<p>Деньги, улучшения, уровни, достижения и рекорды будут удалены с этого устройства. Отменить это нельзя.</p><p>Если хочешь сохранить копию — сначала скопируй код сохранения в настройках.</p>",
      actions: [
        { label: "ОТМЕНА" },
        { label: "ДА, СБРОСИТЬ", danger: true, onClick: () => {
          try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
          const keepSound = state.sound;
          const next = fresh();
          next.sound = keepSound;
          applyState(next);
          $("logList").innerHTML = "";
          log("Новая смена началась. Склад пуст и полон надежд.");
          chooseParcel();
          save(false);
          toast("Прогресс сброшен");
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
      if (boss.active) hitBoss(produced * eventMult() * BOSS_PASSIVE, true);
    }

    if (state.eventId) {
      state.eventSeconds--;
      if (state.eventSeconds <= 0) endEvent();
    } else if (--state.nextEventIn <= 0) {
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
  function loop() {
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
    if (boss.active) {
      if (now >= boss.endsAt) failBoss();
      else renderBoss();
    } else if (boss.cooldownUntil && now < boss.cooldownUntil + 300) {
      renderBoss();
    }
    if (rush.visible) {
      const left = (rush.endsAt - now) / RUSH_LIFETIME;
      $("rushBar").style.width = `${clamp(left * 100, 0, 100)}%`;
      if (left <= 0) hideRush(now);
    } else if (now >= rush.nextAt && !document.hidden) {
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

  $("workBtn").addEventListener("click", scan);
  $("bossBtn").addEventListener("click", bossButton);
  $("repairBtn").addEventListener("click", repair);
  $("rushParcel").addEventListener("click", catchRush);
  $("saveBtn").addEventListener("click", () => save(true));
  $("settingsBtn").addEventListener("click", openSettings);
  $("resetBtn").addEventListener("click", confirmReset);
  $("soundBtn").addEventListener("click", () => {
    state.sound = !state.sound;
    if (state.sound) { audio(); sfx("buy"); }
    toast(state.sound ? "Звук включён" : "Звук выключен");
    requestRender();
    save(false);
  });
  document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
    state.buyMode = b.dataset.buy;
    requestRender();
  }));

  document.addEventListener("keydown", e => {
    if (e.repeat || modal.open || e.ctrlKey || e.metaKey || e.altKey) return;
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
  renderCrew();
  setBeltPaused(autoPaused());
  scheduleRush(performance.now() - 20000);
  log(`Смена ${pad(state.shiftsDone + 1)} началась. Терминал готов к работе.`);
  $("clock").textContent = new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  render();
  updateNavFromScroll();
  setInterval(loop, 250);

  if (offline) {
    log(`Ночная смена без тебя: +${money(offline.produced)}`, "DONE");
    openModal({
      icon: "clock", eyebrow: "ПОКА ТЕБЯ НЕ БЫЛО", title: "Склад работал без тебя",
      html: `<p>Тебя не было ${fmtDuration(offline.away)}. Бригада держала линию на половине обычной скорости${offline.away > OFFLINE_CAP ? " (учитываются максимум 4 часа)" : ""}.</p>
        <div class="report">
          <div><small>ПОСЫЛОК</small><b>${fmt(offline.produced)}</b></div>
          <div class="accent"><small>ЗАРАБОТАНО</small><b>+${money(offline.produced)}</b></div>
        </div>`,
      actions: [{ label: "ЗАБРАТЬ И РАБОТАТЬ", primary: true }]
    });
  }
  save(false);
})();
