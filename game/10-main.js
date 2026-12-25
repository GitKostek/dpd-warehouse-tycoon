/* DPD Warehouse Tycoon — game/10-main.js (10/10): отрисовка, сохранение/загрузка, настройки, главный цикл, навигация, кнопки, автообновление, запуск.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ======================================================================
 * Rendering
 * ==================================================================== */
const upgradeRows = [];
let readyCount = 0;   // 1.68.1: сколько улучшений можно купить прямо сейчас (для заголовка вкладки)
function buildUpgrades() {
  const list = $("upgradeList");
  if (!$("equipBox")) { list.insertAdjacentHTML("beforebegin", `<div class="equip-box" id="equipBox"></div>`); list.insertAdjacentHTML("afterend", `<div class="syn-box" id="synBox"></div>`); }
  eqHtml = synHtml = "";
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
    upgradeRows.push({ row, btn, level: row.querySelector(".upgrade-level"), iconEl: row.querySelector(".upgrade-icon"), nameEl: row.querySelector(".upgrade-info b"), lockedShown: null });
  });
}
// 1.81: оборудование линии (по порядку) и бонусы склада — над списком улучшений
let eqHtml = "", synHtml = "";
function updateEquip() {
  const box = $("equipBox");
  if (!box) return;
  const next = eqNext(), owned = EQUIP.filter(e => eqHas(e.id));
  let html = `<div class="eq-head"><b>${escapeHtml(t("eq_head"))}</b><span>${owned.length}/${EQUIP.length}</span></div>`;
  html += `<div class="eq-owned">${EQUIP.map(e => `<i class="${eqHas(e.id) ? "on" : ""}" title="${escapeHtml(L2(e.name))}">${icon(e.icon)}</i>`).join("")}</div>`;
  if (next) {
    const ok = state.money >= next.cost, pct = ok ? 100 : Math.min(99, Math.floor(state.money / next.cost * 100));
    const after = EQUIP[EQUIP.indexOf(next) + 1];
    html += `<div class="upgrade eq-row${ok ? " affordable" : ""}"><div class="upgrade-icon">${icon(next.icon)}</div>
      <div class="upgrade-info"><em class="eq-tag">${escapeHtml(t("eq_next"))}</em><b>${escapeHtml(L2(next.name))}</b><small>${escapeHtml(L2(next.desc))}</small>${after ? `<div class="upgrade-level">${escapeHtml(t("eq_after", { n: L2(after.name) }))}</div>` : ""}</div>
      <button type="button" class="buy-btn" data-eq="${next.id}" style="--fill:${pct}%"${ok ? "" : " disabled"}>${money(next.cost)}</button></div>`;
  } else html += `<div class="eq-done">✓ ${escapeHtml(t("eq_done"))}</div>`;
  if (html !== eqHtml) {
    eqHtml = html; box.innerHTML = html;
    box.querySelector("[data-eq]")?.addEventListener("click", ev => buyEquip(ev.currentTarget.dataset.eq));
  }
  const sb = $("synBox");
  // готовые бонусы — значками в строку, следующий — с полоской
  const done = SYNERGY.filter(synOn), nx = SYNERGY.find(s => !synOn(s));
  let sh = `<div class="eq-head"><b>${escapeHtml(t("syn_head"))}</b><span>×${String(+(D.syn || 1).toFixed(2)).replace(".", ",")}</span></div>`;
  if (done.length) sh += `<div class="syn-done">${done.map(s => `<em>✓ ${escapeHtml(L2(s.name))} ×${String(s.mult).replace(".", ",")}</em>`).join("")}</div>`;
  if (nx) { const have = synHave(nx), all = synIds(nx).length;
    sh += `<div class="syn"><b>${escapeHtml(L2(nx.name))} ×${String(nx.mult).replace(".", ",")}</b><small>${escapeHtml(t(nx.ids ? "syn_need5" : "syn_need", { a: nx.at }))}</small><i><s style="width:${have / all * 100}%"></s></i><em>${have}/${all}</em></div>`; }
  if (sh !== synHtml) { synHtml = sh; sb.innerHTML = sh; }
  sb.hidden = !eqHas("belt");                                    // бонусы — когда уже есть что прокачивать
}
function updateUpgrades() {
  updateEquip();
  // 2.2: из закрытых видны только две ближайшие, остальные — одной строкой
  let shut = 0; const rest = UPGRADES.filter((u, i) => isLocked(i)).length - 2;
  UPGRADES.forEach((u, i) => { const far = isLocked(i) && ++shut > 2; if (upgradeRows[i].row.hidden !== far) upgradeRows[i].row.hidden = far; });
  let more = $("upgMore"); if (!more) { more = document.createElement("p"); more.id = "upgMore"; $("upgradeList").after(more); }
  const mt = rest > 0 ? t("upg_more", { n: rest }) : ""; if (more.textContent !== mt) more.textContent = mt; more.hidden = !mt;
  UPGRADES.forEach((u, i) => {
    const r = upgradeRows[i];
    const locked = isLocked(i);
    if (locked) {
      const need = upgNeed(i), key = need ? "eq:" + need.id : "lvl";
      if (r.lockedShown !== key) {
        r.row.classList.add("locked");
        r.iconEl.innerHTML = icon("lock");
        r.btn.innerHTML = need ? icon("lock") : t("lvl_short", { n: u.req });
        r.lastHtml = null;
        r.btn.disabled = true;
        r.btn.setAttribute("aria-label", need ? t("need_eq", { n: L2(need.name) }) : t("locked_aria", { n: u.name, l: u.req }));
        r.level.textContent = need ? `${t("need_eq", { n: L2(need.name) })} · ${u.effect}` : t("locked_text", { l: u.req, e: u.effect });
        r.lockedShown = key;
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
    const pct = plan.afford ? 100 : Math.min(99, Math.floor(state.money / plan.cost * 100));   // 1.68: сколько уже накоплено
    if (r.pct !== pct) { r.pct = pct; r.btn.style.setProperty("--fill", pct + "%"); }
    r.btn.setAttribute("aria-label", t("buy_btn_aria", { n: u.name + (plan.n > 1 ? ` ×${plan.n}` : ""), m: money(plan.cost) }));
    r.row.classList.toggle("affordable", plan.afford);
    const lv = state.upgrades[i], k = msMult(lv), nx = nextMs(lv);   // 1.81: вехи
    const lvlText = lv < 1 ? t("upg_level", { l: lv, e: u.effect }) : nx ? t("upg_ms", { l: lv, k, e: u.effect, k2: k * 2, r: nx - lv }) : t("upg_ms_max", { l: lv, k, e: u.effect });
    if (r.level.textContent !== lvlText) r.level.textContent = lvlText;
    const nameText = u.name + (msCount(lv) ? " " + "★".repeat(Math.min(5, msCount(lv))) : "");
    if (r.nameEl.textContent !== nameText) r.nameEl.textContent = nameText;
    r.row.style.setProperty("--ms", nx ? `${clamp((lv - (MILESTONES[MILESTONES.indexOf(nx) - 1] || 0)) / (nx - (MILESTONES[MILESTONES.indexOf(nx) - 1] || 0)) * 100, 0, 100)}%` : "100%");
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
    $("bossTimeBar").style.width = `${clamp(left / (boss.timeMax || BOSS_TIME) * 100, 0, 100)}%`;
    btn.disabled = false;
    btn.textContent = office.dlg ? t("of_answer_btn") : stopOn(now) ? t("boss_stop_btn") : now < boss.shieldUntil ? t("boss_coffee_btn") : weakOn(now) ? t("boss_weak_btn", { d: fmt(bossDamage() * 3) }) : t("boss_btn_hit", { d: fmt(bossDamage()) });
    btn.classList.toggle("boss-stop-on", stopOn(now));
    hint.textContent = boss.calling ? t("of_going") : t("boss_hint_active", { n: Math.ceil(left) });
  } else if (bossAway()) {
    btn.disabled = true; btn.textContent = t("boss_away"); hint.textContent = t("boss_away_hint");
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
  badge.parentElement.classList.toggle("has-ready", affordable > 0);   // 1.68.1: пункт меню и вкладка браузера сообщают, что можно купить
  readyCount = affordable;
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
  $("workLabel").textContent = outro ? t("outro_home") : rolePick ? t("rp_keep", { r: t("role_" + state.role) }) : brk ? t("break_btn", { n: breakLeft() }) : tired ? t("hands_btn", { n: Math.max(1, Math.ceil((HANDS.until - performance.now()) / 1000)) }) : t(briefing ? "brief_listen" : boss.active ? bossBtnKey() : scanBtnKey(), { n: SC.taps });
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
  $("gateScreen").textContent = `+${fmt(SCAN_PAY[currentParcel.id] * D.clickPower * PAY * eventMult() * (state.energyBuff ? ENERGY_MULT : 1) * roleMult("scan"))} zł`;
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

  document.title = `${readyCount ? `(${readyCount}) ` : ""}${money(state.money)} · DPD Warehouse Tycoon`;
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
  // 1.81: оборудование линии; у старых сохранений с прогрессом — всё уже стоит
  s.equip = Array.isArray(saved.equip) ? saved.equip.filter(id => EQUIP.some(e => e.id === id))
    : ((Array.isArray(saved.upgrades) && saved.upgrades.some(n => n > 0)) || num(saved.parcels) > 30 ? EQUIP.map(e => e.id) : []);
  ["money", "parcels", "xp", "totalEarned", "record", "bossWins", "bossSpares", "shiftsDone", "shiftParcels", "shiftEarned",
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
  s.scanSeen = Array.isArray(saved.scanSeen) ? saved.scanSeen.filter(k => k in SCAN_INTRO) : [];   // 2.2: какие посылки уже показаны
  ["stamps", "walkParcels", "walkGradas", "walkBest"].forEach(k => { s[k] = Math.floor(num(saved[k], 0)); });      // 2.3: карьера, табель, живой склад
  if (Array.isArray(saved.crew)) s.crew = s.crew.map((c, i) => { const q = saved.crew[i] || {}; return { t: clamp(Math.floor(Number(q.t) || 0), -3, 10), l: clamp(Math.floor(Number(q.l) || 0), 0, 60), n: typeof q.n === "string" ? q.n.slice(0, 12) : "" }; });
  { const all = ["yur", "bog", "and", "vol", "amir", "misha", "vit", "rud", "san", "ign"]; s.hired = saved.crewV === 3 && Array.isArray(saved.hired) ? all.filter(q => saved.hired.includes(q)) : all.slice(0, 4).filter((q, i) => s.crew[i].l > 0); }   // 2.13: кого обучал за деньги, тот остаётся
  s.frAt = Number.isFinite(saved.frAt) ? Math.floor(saved.frAt) : -1; if (saved.frTalk && typeof saved.frTalk === "object") s.hired.forEach(q => { const v = saved.frTalk[q]; if (v) s.frTalk[q] = { n: clamp(Math.floor(Number(v.n) || 1), 1, 3), s: Number.isFinite(v.s) ? v.s : -1 }; }); s.selfie = saved.selfie === true; if (!(saved.crewV >= 2)) s.crew.forEach(c => { c.n = ""; });   // 2.12: в бригаде другие люди, старые клички сбрасываем один раз
  if (saved.fin && typeof saved.fin === "object") { ["line", "truck", "unload"].forEach(k => { s.fin[k] = clamp(Math.floor(Number(saved.fin[k]) || 0), 0, 999); }); s.fin.on = saved.fin.on === true; s.fin.done = saved.fin.done === true; }
  s.tour = typeof saved.tour === "number" ? clamp(Math.floor(saved.tour), 0, 9) : (saved.shiftsDone > 0 || saved.walkParcels > 0) ? 9 : 0;
  s.career = clamp(Math.floor(num(saved.career, 0)), 0, 5);
  s.careerShift = typeof saved.careerShift === "number" ? saved.careerShift : -1;
  s.orderShift = typeof saved.orderShift === "number" ? saved.orderShift : -1;
  s.order = ["speed", "belt", "calm"].includes(saved.order) ? saved.order : "";
  s.stampDay = typeof saved.stampDay === "string" ? saved.stampDay.slice(0, 10) : "";
  s.demoDone = saved.demoDone === true || s.tut >= 1 || s.bossWins > 0;                              // первая короткая стычка с Norbert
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
          restartShift(state);
          save(false);
          modal.close();
          bootBriefing();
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
        setTimeout(runIntro, 400);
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
  if (window.DPDTitle || window.DPDFinal || introActive || briefing || outro || rolePick) { lastWall = Date.now(); acc = 0; if (briefing) renderCombo(); return; }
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
  if (brk) { /* 2.11: болтают в новых комнатах, roomChat */ } else chatter(now);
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
    $("parcelInfo").textContent = t("sc_i_" + currentParcel.id);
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
if (DEV_HOST && /[?&]rtest/.test(location.search)) window.__rt = { get game() { return roleGame; }, get state() { return state; }, chooseRole, showRolePick, startBriefing, startBoss, fitStage, addParked, setZone, get parked() { return PARKED; }, get docks() { return docks; }, get auto() { return D.auto; }, lbSend, cloudPush, cloudSync, openSettings, endShift, get LB() { return LB; }, get cloud() { return cloud; }, get hands() { return HANDS; }, get boss() { return boss; }, get office() { return office; }, openOffice, startAccuse: () => startAccuse(bossInfo()), ACCUSE, runMech: m => runMech(m, bossInfo()), bossInfo, bossDamage, workerSVG, CREW_LOOKS, COURIER_LOOKS, startBreak };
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
  if (scanKind() === "lost") { const c = ["Digit1", "Digit2", "Digit3"].indexOf(e.code.replace("Numpad", "Digit")), a = ["ArrowLeft", "ArrowUp", "ArrowRight"].indexOf(e.code), i = c >= 0 ? c : a; if (i >= 0) { e.preventDefault(); scanCity(i, e); return; } }
  if (e.code === "Space" || e.code === "Enter") {
    e.preventDefault();
    if (scanKind() === "fragile") { scanHoldStart(e); return; }
    const btn = $("workBtn");
    btn.classList.add("pressed");
    setTimeout(() => btn.classList.remove("pressed"), 90);
    scan(e);
  }
});

document.addEventListener("keyup", e => { if (e.code === "Space" || e.code === "Enter") scanHoldEnd(); if (roleGame && roleGame.key) roleGame.key(e, false); });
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
placeZoneTabs();
if (phoneMQ.addEventListener) phoneMQ.addEventListener("change", placeZoneTabs);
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
{ const bl = $("buildLabel"); if (bl) bl.textContent = "v" + BUILD; }   // 1.68: номер версии в шапке берём из BUILD
function runIntro() {
  if (introActive) return;
  if (!window.DPDIntro) { state.introDone = true; save(false); setTimeout(() => firstNight(), document.readyState === "complete" ? 0 : 900); return; }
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
    if (first) setTimeout(() => (tourOn() ? firstNight() : startBriefing()), 500);
  });
}

// 1.93: каждый заход — новая смена, и начинается она с планёрки (в конце планёрки — выбор участка и новые роли).
// Всё, что зовёт файлы 11–12, — через setTimeout: на этой строке они ещё не подключены.
const bootBriefing = () => setTimeout(() => {
  if (window.DPDTitle) return;
  if (document.hidden) { if (!bootWait) { bootWait = true; document.addEventListener("visibilitychange", () => { bootWait = false; bootBriefing(); }, { once: true }); } return; }
  if (modal.open) { modal.addEventListener("close", () => bootBriefing(), { once: true }); return; }   // сначала окно (например, вопрос про облако)
  if (!window.DPDTitle && !window.DPDNewsOpen && !brk && !briefing && !outro && !introActive && !rolePick && state.introDone) startBriefing();
}, 700);
// 2.2.1: вкладку открыли в фоне — планёрка начнётся, когда на неё посмотрят (раньше не начиналась вовсе, и участок было не выбрать)
let bootWait = false;
window.DPDTitle = true;
window.DPDReturning = state.introDone;   // 2.0: «Что нового» показываем только тем, кто уже играл
const bootStart = () => {                // 2.8: зовёт титульный экран (23-title.js), когда нажали «Играть»
if (!state.introDone) setTimeout(runIntro, 0);
else if (KEEP_SHIFT) { if (!state.rolesSeen && openRoles().length > 1) setTimeout(() => { if (!briefing && !rolePick) showRolePick("new"); }, 1200); }
else if (!offline) bootBriefing();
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
    actions: [{ label: t("btn_collect"), primary: true }],
    onClose: () => { if (!KEEP_SHIFT) bootBriefing(); }      // 2.2.1: и крестиком, и Esc, и мимо окна
  });
} else if (shiftWasOn && !KEEP_SHIFT) {
  log(t("log_shift_restart", { n: pad(state.shiftsDone + 1) }));
  setTimeout(() => toast(t("toast_shift_restart")), 900);
}
};
save(false);
if (cloudOn()) setTimeout(cloudSync, 400);
if (LB_LIVE && state.introDone && !state.lbOff) setTimeout(() => lbSend(true), 2500);   // узнать свою строку рейтинга
if (KEEP_SHIFT && state.introDone && state.tutNew) setTimeout(() => { if (!briefing && !introActive && state.tutNew) tutCard(() => { if (!briefing && !rolePick && openRoles().length > 1) showRolePick("new"); }); }, 1600);   // без планёрки новые роли показываем сразу
