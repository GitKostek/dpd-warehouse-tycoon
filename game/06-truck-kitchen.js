/* DPD Warehouse Tycoon — game/06-truck-kitchen.js (6/10): вузек (карта склада), экономная графика, параллакс, кухня, бонусы, вкладки телефона.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ---- Pallet truck: top view of the same hall. Top = back wall with the docks, bottom = the front lane.
   Everyone you see on the map really is in the hall: your brigade, colleagues, the foreman and the forklifts. ---- */
// Схема вузека — весь склад: выгрузка (x 0–100), линия (100–200), отгрузка (200–300). На экране видно 100 единиц.
const TK = {
  W: 300, H: 60, VIEW: 100,
  rects: [
    { x: 113, y: 30, w: 71.5, h: 6, kind: "belt" },
    { x: 108, y: 10, w: 5, h: 26, kind: "curve" },
    { x: 161, y: 28.6, w: 13, h: 8.8, kind: "sorter" },
    { x: 192, y: 3, w: 7, h: 8, kind: "fridge" },
    { x: 133, y: 3, w: 12, h: 5, kind: "office" },
    { x: 33.5, y: 3, w: 5, h: 7, kind: "incline" },
    { x: 55.5, y: 3, w: 5, h: 7, kind: "incline" },
    { x: 33.5, y: 10, w: 79.5, h: 3, kind: "feeder" },
    { x: 203, y: 37, w: 8, h: 3.5, kind: "trolley" },
    { x: 221, y: 9.5, w: 4, h: 3.5, kind: "boxes" }
  ],
  robot: { x: 184, y: 41, r: 2.6 },
  // ворота: выгрузка 55–58, отгрузка 22–26
  udocks: [{ x: 14, n: 55 }, { x: 36, n: 56 }, { x: 58, n: 57 }, { x: 80, n: 58 }],
  docks: [{ x: 212, n: 22 }, { x: 230, n: 23 }, { x: 248, n: 24 }, { x: 266, n: 25 }, { x: 284, n: 26 }],
  cages: [{ x: 134.6, y: 11 }, { x: 153.2, y: 11 }, { x: 174.9, y: 11 }],
  // палеты на полу выгрузки: обычные (к ленте) и габарит (в бус)
  inbound: [{ x: 12, y: 37, p: 0 }, { x: 74, y: 35.5, p: 2 }],
  big: { x: 34, y: 32.5, p: 1 },
  beltDrop: { x: 110.5, y: 40 },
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
    fkTrack(el, g.x, el.classList.contains("left") ? -1 : 1, !!g.load);   // 1.72: колёса, разворот, паллета на вилах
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
    const font = n => `800 ${n}px Inter, Arial, sans-serif`;
    const ink = "#0b0c0e";
    // 1.49: схема в том же пиксельном стиле, что и зал: пол плиткой, красные ленты с роликами, таблички
    x.fillStyle = "#a9aca7"; x.fillRect(0, 0, TK.W, TK.H);
    x.fillStyle = "#b2b5b0"; x.fillRect(101, 12.5, 98, 17);
    x.fillStyle = "#9fa29d"; x.fillRect(1, 38, TK.W - 2, 21);
    x.fillStyle = "#979a95";
    for (let i = 0; i < TK.W; i += 8) x.fillRect(i, 3, 0.25, TK.H);
    for (let j = 9; j < TK.H; j += 6) x.fillRect(0, j, TK.W, 0.25);
    // названия зон на полу
    x.fillStyle = "#0000001f"; x.font = font(6);
    x.fillText(t("zone_unload").toUpperCase(), 50, 24); x.fillText(t("zone_out").toUpperCase(), 250, 27);
    // жёлтая разметка: проходы и полоса вузеков
    x.fillStyle = "#e6b81f";
    x.fillRect(101, 12.2, 98, 0.7); x.fillRect(1, 37.7, TK.W - 2, 0.7); x.fillRect(201, 15.7, TK.W - 202, 0.7);
    for (let i = 4; i < TK.W - 4; i += 4) { x.fillRect(i, TK.laneY + 3.3, 2.4, 0.6); x.fillRect(i, TK.laneY - 3.9, 2.4, 0.6); }
    // граница зон — тонкий пунктир, это один зал
    x.fillStyle = "#ffffff55";
    [100, 200].forEach(zx => { for (let j = 3; j < TK.H - 1; j += 2.4) x.fillRect(zx - 0.15, j, 0.3, 1); });
    // стены
    x.fillStyle = "#2b2e32"; x.fillRect(0, 0, TK.W, 3); x.fillStyle = ink; x.fillRect(0, 2.7, TK.W, 0.4);
    x.fillRect(0, 0, 1, TK.H); x.fillRect(TK.W - 1, 0, 1, TK.H); x.fillRect(0, TK.H - 1, TK.W, 1);
    const label = (cx, cy, text, bg, fg) => {
      x.font = font(2); const w = text.length * 1.55 + 1.8;
      x.fillStyle = ink; x.fillRect(cx - w / 2 - 0.35, cy - 1.55, w + 0.7, 3.1);
      x.fillStyle = bg; x.fillRect(cx - w / 2, cy - 1.2, w, 2.4);
      x.fillStyle = fg; x.fillText(text, cx, cy + 0.15);
    };
    const door = (d, code) => {
      x.fillStyle = ink; x.fillRect(d.x - 6.4, 3, 12.8, 5.2);
      x.fillStyle = "#3b4048"; x.fillRect(d.x - 5.8, 3, 11.6, 4.6);
      x.fillStyle = "#16181b"; x.fillRect(d.x - 4.8, 3, 9.6, 4);
      label(d.x, 1.6, String(d.n), "#f3f1ea", ink);
      [d.x - 7.5, d.x + 6.7].forEach(px => { x.fillStyle = ink; x.fillRect(px, 3.2, 0.9, 2.6); x.fillStyle = "#f7c01d"; x.fillRect(px + 0.15, 3.35, 0.6, 0.8); x.fillRect(px + 0.15, 4.75, 0.6, 0.8); });
      if (code) { x.fillStyle = "#e6b81fcc"; x.font = font(1.5); x.fillText(code, d.x, 9.6); }
    };
    const CODES = { 22: "A0542", 23: "A0543", 24: "A0545", 25: "A0546", 26: "A0647" };
    TK.udocks.forEach(d => door(d, ""));
    TK.docks.forEach(d => door(d, CODES[d.n]));
    const roller = (r, vertical) => {
      x.fillStyle = ink; x.fillRect(r.x - 0.35, r.y - 0.35, r.w + 0.7, r.h + 0.7);
      x.fillStyle = "#c42f2a"; x.fillRect(r.x, r.y, r.w, r.h);
      x.fillStyle = "#dfe2e4"; x.fillRect(r.x + 0.7, r.y + 0.7, r.w - 1.4, r.h - 1.4);
      x.fillStyle = "#8d949a";
      if (vertical) for (let i = r.y + 1.4; i < r.y + r.h - 0.7; i += 1.2) x.fillRect(r.x + 0.7, i, r.w - 1.4, 0.3);
      else for (let i = r.x + 1.4; i < r.x + r.w - 0.7; i += 1.2) x.fillRect(i, r.y + 0.7, 0.3, r.h - 1.4);
    };
    const box = (r, fill, text) => {
      x.fillStyle = ink; x.fillRect(r.x - 0.35, r.y - 0.35, r.w + 0.7, r.h + 0.7);
      x.fillStyle = fill; x.fillRect(r.x, r.y, r.w, r.h);
      if (text) { x.fillStyle = "#fff"; x.font = font(1.5); x.fillText(text, r.x + r.w / 2, r.y + r.h / 2); }
    };
    const R = k => TK.rects.filter(o => o.kind === k);
    // выгрузка: наклонные ленты из прицепов и сборная лента на линию
    R("incline").forEach(r => { x.fillStyle = ink; x.fillRect(r.x - 0.35, r.y, r.w + 0.7, r.h); x.fillStyle = "#3b4048"; x.fillRect(r.x, r.y, r.w, r.h); x.fillStyle = "#c42f2a"; x.fillRect(r.x, r.y, 0.7, r.h); x.fillRect(r.x + r.w - 0.7, r.y, 0.7, r.h); });
    R("feeder").forEach(r => roller(r));
    R("curve").forEach(r => roller(r, true));
    // линия: лента, арка SCAN в начале, сортер, бюро, автомат
    const b = R("belt")[0];
    roller(b);
    const sx = b.x + 5, sh = b.h + 2.8;
    x.fillStyle = ink; x.fillRect(sx - 0.4, b.y - 1.4, 4, sh);
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? ink : "#f7c01d"; x.fillRect(sx, b.y - 1.1 + i * (sh - 0.6) / 5, 3.2, (sh - 0.6) / 5); }
    label(sx + 1.6, 40.4, "SCAN", "#f7c01d", ink);
    const so = R("sorter")[0];
    x.fillStyle = ink; x.fillRect(so.x - 0.4, so.y - 0.4, so.w + 0.8, so.h + 0.8);
    x.fillStyle = "#c42f2a"; x.fillRect(so.x, so.y, so.w, so.h);
    x.fillStyle = "#e24a4f"; x.fillRect(so.x, so.y, so.w, 0.8);
    x.fillStyle = "#16181b"; x.fillRect(so.x + 1.5, so.y + 2.4, so.w - 3, so.h - 3.6);
    x.fillStyle = "#6f767b"; for (let i = so.x + 2.2; i < so.x + so.w - 1.6; i += 1.3) x.fillRect(i, so.y + 2.4, 0.35, so.h - 3.6);
    x.fillStyle = "#4fd36a"; [0.3, 0.5, 0.7].forEach(f => x.fillRect(so.x + so.w * f - 0.5, so.y + 0.9, 1, 0.9));
    label(so.x + so.w / 2, 40.4, "SORT", "#16181b", "#f3f1ea");
    box(R("office")[0], "#f3f1ea"); x.fillStyle = "#3b4048"; x.font = font(1.5); x.fillText("BIURO", 139, 5.6);
    box(R("fridge")[0], "#c42f2a", "ENERGY");
    // робот-паллетайзер
    x.fillStyle = ink; x.beginPath(); x.arc(TK.robot.x, TK.robot.y, TK.robot.r + 0.35, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#3a4248"; x.beginPath(); x.arc(TK.robot.x, TK.robot.y, TK.robot.r, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#e07b2a"; x.lineWidth = 1.3; x.beginPath(); x.moveTo(TK.robot.x, TK.robot.y); x.lineTo(TK.robot.x + 3.2, TK.robot.y + 2.4); x.stroke();
    // отгрузка: тележка и коробки, коды мест на полу
    box(R("trolley")[0], "#2f5fb4"); box(R("boxes")[0], "#c4935c");
    x.fillStyle = "#e6b81f99"; x.font = font(3.2);
    x.fillText("A0542", 222, 31); x.fillText("546", 250, 31); x.fillText("A0647", 278, 31);
    return c;
  }
  function drawPallet(x, cx, cy, kind, color, fill) {
    x.save(); x.translate(cx, cy);
    x.lineWidth = 0.3; x.strokeStyle = "#161715";
    if (kind === "cage") {
      x.fillStyle = "#0b0c0e"; x.fillRect(-3, -3.4, 6, 6.2);
      x.fillStyle = "#cfd2d4"; x.fillRect(-2.5, -2.9, 5, 5.2);
      const f = fill === undefined ? 0.7 : fill;
      if (f > 0) { x.fillStyle = "#c4935c"; x.fillRect(-2.5, 2.3 - 5.2 * f, 5, 5.2 * f); x.fillStyle = "#dcb07c"; x.fillRect(-2.5, 2.3 - 5.2 * f, 5, 0.5); }
      x.fillStyle = color || "#c42f2a";
      for (let i = -2.5; i <= 2.6; i += 1.25) x.fillRect(i - 0.15, -2.9, 0.3, 5.2);
      for (let j = -1.6; j <= 2.3; j += 1.3) x.fillRect(-2.5, j - 0.15, 5, 0.3);
      x.fillRect(-2.5, -2.9, 5, 0.8);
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
    const L = p.look || {};
    const top = L.vest || L.top || "#17191b", pants = L.pants || L.lower || "#1e2023", hair = L.hair || "#2b211b", skin = L.skin || "#e0ac7e";
    const left = Math.cos(p.k.face || 0) < -0.2;
    const u = 0.62, ox = p.x - 2.5 * u, oy = p.y + 1.2 - 10 * u;   // человечек 5×10 клеток, ноги — в его точке
    const px = (c, r, w, h, col) => { x.fillStyle = col; x.fillRect(ox + c * u, oy + r * u, w * u, h * u); };
    x.fillStyle = "#00000033"; x.beginPath(); x.ellipse(p.x, p.y + 1.2, 1.8, 0.6, 0, 0, Math.PI * 2); x.fill();
    px(0.6, -0.4, 3.8, 4.6, "#0b0c0e"); px(-0.4, 3.6, 5.8, 3.8, "#0b0c0e"); px(0.6, 7, 3.8, 3.4, "#0b0c0e");
    px(1, 0, 3, 1.4, hair); px(1, 1.4, 3, 2.6, skin); px(left ? 1 : 3.2, 1.4, 0.8, 0.9, hair);
    px(left ? 1.5 : 2.7, 2.3, 0.6, 0.6, "#0b0c0e");
    px(0, 4, 5, 3, top); px(1.6, 4, 1.8, 0.6, "#c42f2a");
    px(left ? 0.8 : 3.2, 5, 0.9, 0.9, top === "#c42f2a" ? "#f3f1ea" : "#c42f2a");
    px(1, 7, 1.3, 3, pants); px(2.7, 7, 1.3, 3, pants);
    if (p.k.say > 0 && p.k.sayText) bubble(x, p.x, p.y - 4.8, p.k.sayText);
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
    const mx = 3, mw = w - mx * 2, my = 12, mh = h - my - 1, gap = 4, zw = (mw - gap * 2) / 3;
    x.textAlign = "center"; x.textBaseline = "middle"; x.font = "800 10.5px Inter, Arial, sans-serif";
    ["unload", "line", "out"].forEach((z, i) => {
      const px = mx + i * (zw + gap), on = zoneOfX(g.x) === z;   // подсвечена зона, где ты сейчас
      x.fillStyle = "#0b0c0e"; x.fillRect(px, my, zw, mh);
      x.fillStyle = on ? "#3b4048" : "#26292d"; x.fillRect(px + 2, my + 2, zw - 4, mh - 4);
      x.fillStyle = on ? "#4a5058" : "#30343a"; x.fillRect(px + 2, my + 2, zw - 4, 2);
      if (on) { x.fillStyle = "#f7c01d"; x.fillRect(px + 2, my + mh - 4, zw - 4, 2); }
      x.fillStyle = on ? "#f3f1ea" : "#9a9fa3"; x.fillText(t("zone_" + z), px + zw / 2, my + mh / 2);
    });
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
  el.innerHTML = `<div class="cm-inner">${hallMan({ ...PLAYER_LOOK, pose: "p1" })}</div>`;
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

// 1.45: на телефоне «Выгрузка / Линия / Отгрузка» — ряд кнопок под складом (стрелки на складе убраны)
const phoneMQ = window.matchMedia ? matchMedia("(max-width: 800px)") : { matches: false };
function placeZoneTabs() {
  const zt = $("zoneTabs"); if (!zt) return;
  // 1.50: и на компьютере кнопки зон под сценой — сверху слева теперь карточка задачи, как на макете
  if (zt.parentNode === scene) scene.after(zt);
  zt.classList.add("zt-under");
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
  let tbT = $("tbTrophy");                                     // 1.40: побед над начальством (иконку кнопки рисует скрипт — добавляем число после неё)
  if (!tbT) { tbT = document.createElement("b"); tbT.className = "tb-trophy"; tbT.id = "tbTrophy"; $("lbBtn").appendChild(tbT); }
  tbT.textContent = Math.max(0, state.bossLevel - 1);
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
