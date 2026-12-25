/* DPD Warehouse Tycoon — game/03-gameplay.js (3/10): основной геймплей: скан, защита от автокликера, улучшения, события, бой с боссом.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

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

/* ---- 2.2: скан — это решение ----
   Кнопка одна, но сначала смотришь на этикетку:
   обычная — нажать; хрупкая — держать, пока полоска не заполнится (два раза ткнул — разбил); тяжёлая — три нажатия;
   срочная — успеть, пока горит полоска; потерянная — по индексу выбрать город.
   Ошибка: комбо сгорает, рекламация и запись на камеру (slip) — начальник припомнит её перед боем.
   Дальше видно три следующие посылки — можно готовиться. Новичку виды открываются по одному (SCAN_INTRO — после скольких сканов). */
const SCAN_PAY = { standard: 4, fragile: 10, heavy: 17, express: 24, lost: 42 };
const SCAN_ODDS = { standard: 50, fragile: 15, heavy: 13, express: 13, lost: 9 };
const SCAN_INTRO = { fragile: 10, express: 22, heavy: 36, lost: 52 };
const SCAN_HOLD = 550, SCAN_LIFE = 2600, SCAN_LIFTS = 3;
const SCAN_CITY = [["BIELSKO-BIAŁA", "BIE", ["43-3"], "BIELSKO"], ["CIESZYN", "CIE", ["43-4"], "CIESZYN"], ["PSZCZYNA", "PSZ", ["43-2"], "PSZCZYNA"]];   // 2.7.1: город, код, начало индекса, короткое имя для табличек
const cityIndex = i => `${pick(SCAN_CITY[i][2])}${10 + Math.floor(Math.random() * 90)}`;
const SC = { queue: [], hold: 0, taps: 0, crack: 0, life: SCAN_LIFE, late: false, city: 0, index: "", swallow: -1e9 };
const scanFree = () => !document.body.classList.contains("room-on") && state.role === "scan" && !boss.active && !boss.exiting && !brk && !briefing && !rolePick && !outro && !introActive && !modal.open && !window.DPDNewsOpen;
const scanKind = () => (scanFree() ? currentParcel.id : "");
function scanNext() {
  const seen = state.scanSeen || (state.scanSeen = []), last = SC.queue[SC.queue.length - 1];
  const fresh = Object.keys(SCAN_INTRO).find(k => !seen.includes(k) && !SC.queue.includes(k) && state.clicks + SC.queue.length >= SCAN_INTRO[k]);
  if (fresh && !SC.queue.some(k => k !== "standard" && !seen.includes(k))) return fresh;      // новый вид — по одному
  const open = Object.keys(SCAN_ODDS).filter(k => k === "standard" || seen.includes(k)).filter(k => k === "standard" || k !== last);
  let x = Math.random() * open.reduce((a, k) => a + SCAN_ODDS[k], 0);
  return open.find(k => (x -= SCAN_ODDS[k]) < 0) || "standard";
}
function chooseParcel() {
  while (SC.queue.length < 4) SC.queue.push(scanNext());
  currentParcel = PARCELS.find(p => p.id === SC.queue[0]) || PARCELS[0];
  SC.queue.shift(); SC.queue.push(scanNext());
  SC.hold = 0; SC.taps = 0; SC.crack = 0; SC.life = SCAN_LIFE; SC.late = false;
  SC.city = Math.floor(Math.random() * 3); SC.index = cityIndex(SC.city);
  const ic = $("parcelIcon");
  ic.innerHTML = icon(currentParcel.icon);
  ic.dataset.type = currentParcel.id;
  restartClass(ic, "pop");
  $("parcelName").textContent = currentParcel.name;
  $("parcelInfo").textContent = t("sc_i_" + currentParcel.id);
  if (window.DPDLabel) window.DPDLabel(currentParcel.id);   // 2.0: этикетка посылки (13-v2.js)
}

const clickReward = () => SCAN_PAY[currentParcel.id] * (SC.late ? 0.3 : 1) * D.clickPower * PAY * eventMult() * comboMult() * (state.energyBuff ? ENERGY_MULT : 1);

/* ---- 1.32: защита от автокликера ----
   • нажатия, сделанные скриптом (не человеком), не считаются;
   • больше 15 нажатий в секунду не считается;
   • если нажатия идут как у машины (одинаковые промежутки, точка в точку на экране) или без передышки 7 минут,
     Norbert устраивает проверку: нажать посылку со звёздочкой. Пока проверка не пройдена — сканер не платит,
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
  if (briefing) return;                                       // планёрку не пропустить: Norbert говорит
  if (brk) { restartClass($("breakSkip"), "nudge"); return; }   // на перерыве сканер лежит; вернуться можно кнопкой
  if (e && e.type === "click" && performance.now() - SC.swallow < 400) return;   // 2.2: это отпустили кнопку после удержания
  if (!acGate(e)) return;                                     // автокликер, скрипт или проверка Норберта
  if (boss.active) { if (state.role === "scan" || office.on) attackBoss(); else if (roleGame) restartClass(roleGame.root, "nudge"); return; }
  if (boss.exiting) return;
  if (state.role !== "scan") { if (roleGame) restartClass(roleGame.root, "nudge"); return; }   // руки заняты на другом участке
  // 2.2: вид посылки решает, что делать
  const kind = currentParcel.id;
  if (kind === "fragile") { scanBump(); return; }                               // хрупкую не тычут, а держат
  if (kind === "lost") { restartClass(document.body, "sc-ask"); sfx("block"); return; }   // сначала выбери город
  if (kind === "heavy" && ++SC.taps < SCAN_LIFTS) { lastClickAt = performance.now(); sfx("throw"); scanUi("lift"); requestRender(); return; }
  scanDone();
}
function scanDone() {
  const now = performance.now();
  combo = (now - lastClickAt < comboWindow() + ({ fragile: 900, lost: 2600, heavy: 400 }[currentParcel.id] || 0)) ? combo + 1 : 1;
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
  if (p.id !== "standard" && !state.scanSeen.includes(p.id)) state.scanSeen.push(p.id);
  if (p.id === "lost") log(t("log_parcel", { p: p.name, m: money(reward) }));
  taskEvent("scan");
  LIVE.lastScan = performance.now();   // 1.92: для «телефона на линии»
  taskEvent("scan_" + p.id);
  if (combo >= 10) taskEvent("combo", combo);

  spawnBox(p.id, true);
  flashScanner();
  playerSwing();
  floatText(`+${money(reward)}`, mobileBarOn ? $("mbScan") : $("workBtn"), p.id !== "standard" && !SC.late);
  sfx("scan");
  chooseParcel();
  checkAchievements();
  requestRender();
}

const scanSpot = () => (mobileBarOn ? $("mobileBar") : document.querySelector(".work-wrap"));
// ошибка: посылка испорчена или уехала не туда
function scanFail(key, slipId) {
  combo = 0; state.complaints++;
  const had = (state.slips || []).length;
  if (typeof slip === "function") slip(slipId);
  floatText(t(key), scanSpot(), true);
  if ((state.slips || []).length > had) setTimeout(() => toast(t("sc_rec", { b: bossInfo().name })), 500);
  sfx("fail"); scanUi("fail"); LIVE.lastScan = performance.now();
  if (window.DPDVibe) window.DPDVibe.buzz(60);
  if (!state.scanSeen.includes(currentParcel.id)) state.scanSeen.push(currentParcel.id);
  chooseParcel(); requestRender();
}
function scanBump() {
  SC.hold = 0; SC.crack++; scanUi("crack");
  if (SC.crack >= 2) { scanFail("sc_broke", "crush"); return; }
  floatText(t("sc_hold"), scanSpot()); sfx("drop");
}
function scanHoldStart(e) {
  if (scanKind() !== "fragile" || SC.hold || !acGate(e)) return;
  const my = SC.hold = performance.now(); scanUi("hold"); sfx("tick");
  setTimeout(() => { if (SC.hold !== my) return; SC.hold = 0; if (scanKind() === "fragile") { scanUi(""); scanDone(); } else scanUi(""); }, SCAN_HOLD);
}
function scanHoldEnd() { if (!SC.hold) return; if (scanKind() === "fragile") scanBump(); else { SC.hold = 0; scanUi(""); } }
function scanCity(i, e) {
  if (scanKind() !== "lost" || !acGate(e)) return;
  if (i === SC.city) scanDone(); else scanFail("sc_wrong", "cage");
}
const scanBtnKey = () => ({ fragile: "sc_b_fragile", heavy: "sc_b_heavy", express: SC.late ? "sc_b_late" : "sc_b_express", lost: "sc_b_lost" })[currentParcel.id] || "scan_btn";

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
const upgNeed = i => { const n = UPG_NEED[UPGRADES[i].id]; return n && !eqHas(n) ? EQUIP.find(e => e.id === n) : null; };
const isLocked = i => state.level < (UPGRADES[i].req || 0) || !!upgNeed(i);

function buyUpgrade(i) {
  const u = UPGRADES[i];
  if (isLocked(i)) return;
  const plan = buyPlan(i);
  if (!plan.afford) return;
  state.money -= plan.cost;
  const before = state.upgrades[i], synBefore = SYNERGY.filter(synOn).length;
  state.upgrades[i] += plan.n;
  recompute();
  if (msCount(state.upgrades[i]) > msCount(before)) {               // 1.81: веха — эффект ×2
    setTimeout(() => toast(t("ms_toast", { n: u.name, k: msMult(state.upgrades[i]) })), 900);
    sfx("level");
  }
  SYNERGY.filter(synOn).slice(synBefore).forEach(s => setTimeout(() => toast(t("syn_toast", { n: L2(s.name), k: String(s.mult).replace(".", ",") })), 1600));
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

// 1.81: оборудование линии — по порядку
function buyEquip(id) {
  const e = eqNext();
  if (!e || e.id !== id || state.money < e.cost) return;
  state.money -= e.cost;
  state.equip = [...(state.equip || []), id];
  recompute();
  taskEvent("buy", 1);
  toast(t("eq_toast", { n: L2(e.name) }));
  log(t("log_bought", { n: L2(e.name) }), "BUY");
  sfx("level");
  syncScene(true);
  const el = id.startsWith("cage") ? CAGES[+id[4] - 1]?.el : id === "pallet" ? $("pallet") : null;
  if (el) restartClass(el, "eq-pop");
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
 * Boss fight: Norbert, Kacper, Marcin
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
  office.timers.push(setTimeout(() => ftStart(info), reduceMotion ? 400 : 1500));   // 2.1: бой — отдельный экран, game/14-fight.js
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
  if (boss.dodge || boss.intro) return;                            // 1.79: идёт испытание — уворачивайся; 1.83: или заставка
  playerSwing();
  const now = performance.now();
  if (hitBlocked(now)) return;
  const weak = weakOn(now), dmg = bossDamage() * (weak ? 3 : 1);
  if (!dmg) { sfx("block"); return; }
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
// У каждого начальника свои реплики; если для приёма их нет (Norbert II кидает задания) — общие.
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
  if (office.dlg || boss.dodge || boss.intro) {      // разбор записи, испытание, заставка — часы боя стоят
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
  if (typeof ftStop === "function") ftStop();   // при запуске игры файл боя (14) ещё не подключён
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
function winBoss(mult = 1) {
  const info = bossInfo();
  const reward = Math.round(bossReward() * mult);   // 1.78: пощада — ×1.25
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
  if (typeof ftStop === "function") ftStop();   // при запуске игры файл боя (14) ещё не подключён
  if (boss.active || boss.exiting) endFightCommon();
  closeOffice(true);
  boss = newBossRun();
  actor.hidden = true;
  actor.classList.remove("walking", "leaving", "shielding", "weak", "stop", "rage");
  document.querySelectorAll(".order-box, .boss-excel").forEach(e => e.remove());
  $("bossBubble").hidden = true;
}
