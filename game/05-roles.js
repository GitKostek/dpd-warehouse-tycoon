/* DPD Warehouse Tycoon — game/05-roles.js (5/10): участки: обучение по сменам, выбор участка, сканер, фасовщик, выгрузка.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ======================================================================
 * Roles: scanner, sorter at the cages, trailer unloading, pallet truck.
 * The role is picked at the briefing and can be changed after the break.
 * ==================================================================== */
const ROLE_IDS = ["scan", "sort", "unload", "truck"];
/* ---- 1.27: постепенное обучение. Смена 1 — только сканер; 2 — фасовщик и отгрузка; 3 — выгрузка; 4 — вузек и отчёты Norbert. ---- */
const TUT_ROLE = { scan: 0, sort: 1, unload: 1, truck: 1 }   /* 2.7: со второй смены открыто всё */;
const TUT_ZONE = { line: 0, out: 1, unload: 2 };
const TUT_BOSS = 1;   // 2.2: начальник зовёт на проверку уже со 2-й смены; в 1-й — короткая стычка (15-first-fight.js)
const tutNow = () => (state.tutNew ? state.tutNew - 1 : state.tut || 0);   // новое открывается, когда о нём рассказали
const roleOpen = id => tutNow() >= (TUT_ROLE[id] || 0);
const zoneOpen = z => true;   // 1.38: смотреть любую зону можно с самого начала (роли по-прежнему открываются по сменам)
const bossAway = () => !boss.active && state.shiftSeconds < BREAK_AT && bossInfo().id === "kacper";   // 2.11: Kacper приходит к 04:00
const bossOpen = () => tutNow() >= TUT_BOSS && !bossAway();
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

const rolePlaying = () => !document.body.classList.contains("room-on") && state.role !== "scan" && !rolePick && !briefing && !brk && !outro && !introActive && !office.on;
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
      pl.querySelector(".cm-inner").innerHTML = hallMan({ ...PLAYER_LOOK, pose: "p1" });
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
  if (reason === "break" && (WK || wkResume)) return;       // 2.7: с перерыва — сразу на свой участок живого склада
  if (openRoles().length < 2) {                     // первая смена: выбирать пока не из чего
    if (reason === "shift") finishBriefing();
    wkGo(tourOn() && state.tour < 3 ? TOUR_JOB[state.tour] : "line");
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
function chooseRole(id, office) {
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
  if (roleGame && !state.roleHelp[roleGame.id] && office) openHelp();
  setTimeout(fitStage, 450);
  wkResume = ""; if (!office) setTimeout(() => { if (state.role === id) wkGo(ROLE_AT[id]); }, 500);   // 2.7: любой участок начинается на живом складе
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
  return `<div class="rs-head"><span class="rs-ic">${icon(ROLE_ICON[id])}</span><b class="rs-name">${t("role_" + id)}</b><small class="rs-lvl"></small><i class="rs-xp"><span></span></i><em class="rs-short" hidden>×1,5</em><span class="rs-info"></span><button type="button" class="rs-walk">${t("wk_tab")}</button><button type="button" class="rs-q" title="${t("rh_btn")}" aria-label="${t("rh_btn")}">?</button></div>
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
const POSTCODES = [["43-3"], ["43-4"], ["43-2"]];
const STREETS = ["ul. Długa", "ul. Krótka", "ul. Polna", "ul. Leśna", "ul. Słoneczna", "ul. Kwiatowa", "ul. Ogrodowa", "ul. Szkolna", "ul. Lipowa", "ul. Brzozowa", "ul. Mickiewicza", "ul. Kościuszki"];
const SORT_TYPES = ["standard", "standard", "standard", "standard", "fragile", "fragile", "heavy", "heavy", "express"];
const WAVE_FROM = ["Czechowice-Dz.", "Żywiec", "Skoczów", "Oświęcim", "Ustroń", "Tychy"];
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
          ${CAGES.map((c, i) => `<button type="button" class="sg-bin" data-bin="${i}" style="--c:${c.color}"><span class="sg-key">${["←", "↑", "→"][i]}</span><b>${c.city}</b><small>${range(POSTCODES[i])}<span class="sg-x">xx</span></small></button>`).join("")}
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
    const code = `${pick(POSTCODES[bin] || ["00-0"])}${String(Math.floor(rand(0, 99))).padStart(2, "0")}`;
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
      slip("cage");                            // 1.92: начальник это увидит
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
    slip("crush");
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
