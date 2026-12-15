"use strict";
// 1.79: бой с начальником в бюро, по-новому (Norbid; 1.80 — Kacper).
// Отчёты бьют только в ритме (полоска РИТМ: частые клики перестают засчитываться), разбор записей с камер бьёт
// сильно (до 20% терпения), а атаки начальника — короткие испытания на уворот в рамке-роллкейдже прямо в бюро:
// увернулся чисто — контратака, попали — теряешь нервы, а начальник успокаивается. Фазы на 50% и 25% терпения.
// Шкала «Доволен» (хорошие ответы и чистые увороты) открывает «Договориться» — пощада с наградой ×1,25.
const BF_BOSSES = ["norbid", "kacper"];
const bfFor = info => BF_BOSSES.includes(info.id);
const BF_MAX = 1000, BF_TIME = 38, BF_HEAT_DECAY = 3;
const BFL = {
  patience: ["ТЕРПЕНИЕ", "CIERPLIWOŚĆ"], pleased: ["ДОВОЛЕН", "ZADOWOLONY"], nerves: ["НЕРВЫ", "NERWY"], rhythm: ["РИТМ", "RYTM"],
  slow: ["ПОМЕДЛЕННЕЕ!", "WOLNIEJ!"], unread: ["НЕ ЧИТАЕТ", "NIE CZYTA"],
  deal: ["ДОГОВОРИТЬСЯ", "DOGADAJ SIĘ"], dealSay: ["Ладно. Работай.", "Dobra. Pracuj."],
  ready: ["Готовься!", "Uwaga!"], dodgeTip: ["стрелки / WASD или тяни пальцем", "strzałki / WASD lub przeciągnij palcem"],
  clean: ["ЧИСТО! −{n}", "CZYSTO! −{n}"], hurt: ["−{n} НЕРВОВ", "−{n} NERWÓW"], calm: ["+{n} ТЕРПЕНИЯ", "+{n} CIERPLIWOŚCI"],
  phase2: ["ФАЗА II · {b} ЗЛИТСЯ", "FAZA II · {b} SIĘ ZŁOŚCI"], phase3: ["ФАЗА III · ПОСЛЕДНИЙ РЫВОК", "FAZA III · OSTATNI ZRYW"],
  nervesOut: ["Нервы кончились…", "Nerwy puściły…"], spareToast: ["{b} отпустил тебя по-хорошему: премия ×1,25", "{b} puścił cię po dobroci: premia ×1,25"],
  stopTip: ["СИНИЕ ЛУЧИ — ЗАМРИ", "NIEBIESKIE — STÓJ"],
  a_parcels: ["ПОСЫЛКИ С ЛЕНТЫ", "PACZKI Z TAŚMY"], a_scan: ["ЛУЧИ СКАНЕРА", "PROMIENIE SKANERA"], a_phone: ["ЗВОНОК ДИРЕКТОРА", "TELEFON OD DYREKTORA"],
  a_stop: ["STOP! ПЕРЕСЧЁТ", "STOP! PRZELICZENIE"], a_badge: ["ПРОПУСК НА ШНУРКЕ", "IDENTYFIKATOR NA SMYCZY"],
  s_parcels: ["Лови пачки, {name}!", "Łap paczki, {name}!"], s_scan: ["Проверим сканером!", "Sprawdzimy skanerem!"], s_phone: ["Alo? Tak, dyrektor…", "Alo? Tak, dyrektor…"],
  s_stop: ["STOP! Никому не двигаться!", "STOP! Nikt się nie rusza!"], s_badge: ["Смотри сюда, на пропуск!", "Patrz tu, na identyfikator!"],
  // Kacper (1.80)
  a_belt: ["КОНВЕЙЕР", "PRZENOŚNIK"], a_tasks: ["ЗАДАНИЯ НА ПЛАНШЕТАХ", "ZADANIA NA TABLETACH"], a_grin: ["УЛЫБКА С БРЕКЕТАМИ", "UŚMIECH Z APARATEM"],
  s_belt: ["Лента не ждёт, {name}!", "Taśma nie czeka, {name}!"], s_tasks: ["Лови задания! Только нужные!", "Łap zadania! Tylko te dobre!"], s_grin: ["Хе-хе. Улыбнись, {name}!", "He-he. Uśmiechnij się, {name}!"],
  beltTip: ["ЛЕНТА ТАЩИТ — ПЕРЕСКАКИВАЙ", "TAŚMA CIĄGNIE — PRZESKAKUJ"], tasksTip: ["ЗЕЛЁНЫЕ ЛОВИ · КРАСНЫЕ ОБХОДИ", "ZIELONE ŁAP · CZERWONE OMIJAJ"],
  grinTip: ["ВСТАНЬ В ПРОСВЕТ МЕЖДУ ЗУБАМИ", "STAŃ W SZPARZE MIĘDZY ZĘBAMI"], caught: ["+{n} ЗАДАН.", "+{n} ZADAŃ"]
};
const bf$ = (k, v) => {
  const e = BFL[k]; let s = e ? (window.I18N && I18N.lang === "pl" ? e[1] : e[0]) : k;
  if (v) s = s.replace(/\{(\w+)\}/g, (m, n) => (n in v ? v[n] : m));
  return s;
};
const BF_PAT = {
  norbid: [["parcels", "scan", "phone"], ["parcels", "scan", "stop", "phone"], ["parcels", "scan", "stop", "badge", "phone"]],
  kacper: [["tasks", "belt", "rush"], ["tasks", "belt", "grin", "rush"], ["tasks", "belt", "grin", "parcels", "rush"]]
};
const BF_TIPS = { stop: "stopTip", belt: "beltTip", tasks: "tasksTip", grin: "grinTip" };
let BF = null;

function bfStart() {
  if (!boss.active || !office.on) return;
  const info = bossInfo(), now = performance.now(), c = info.cycle;
  boss.v2 = true;
  boss.maxHp = BF_MAX; state.bossHp = BF_MAX;
  boss.timeMax = BF_TIME; boss.endsAt = now + BF_TIME * 1000;
  boss.nextMechAt = now + 6500;
  const maxN = 20 + 4 * c;
  BF = { info, c, nerves: maxN, maxN, spare: 0, phase: 1, heat: 0, heatAt: now, slowAt: 0, turn: 0, raf: 0, keys: new Set(), dodge: null, deal: false };
  const o = $("office");
  o.querySelectorAll(".bf-el").forEach(e => e.remove());
  o.insertAdjacentHTML("beforeend", `
    <div class="bf-hud bf-el" id="bfHud">
      <div class="bf-who"><span class="bf-face">${bossSVG(info.id, true, c)}</span><b>${escapeHtml(info.fullName)}</b><em class="bf-pips" id="bfPhase"><i class="on"></i><i></i><i></i></em></div>
      <div class="bf-bars">
        <div class="bf-pat"><i id="bfP"></i><u style="left:50%"></u><u style="left:25%"></u><small><span>${bf$("patience")}</span><span id="bfPn"></span></small></div>
        <div class="bf-sp" id="bfSpW"><i id="bfS"></i><small>${bf$("pleased")}</small></div>
      </div>
      <div class="bf-me"><b class="bf-time" id="bfT"></b><div class="bf-n"><i id="bfN"></i><small><span>${bf$("nerves")}</span><span id="bfNn"></span></small></div></div>
    </div>
    <div class="bf-rh bf-el" id="bfRh"><span>${bf$("rhythm")}</span><i><s id="bfRhI"></s></i></div>
    <button type="button" class="bf-deal bf-el" id="bfDeal" hidden><i></i>${bf$("deal")}</button>
    <div class="bf-warn bf-el" id="bfWarn" hidden><b>!</b><span id="bfWarnT"></span></div>
    <div class="bf-arena bf-el" id="bfArena" hidden><div class="bf-cage" id="bfCage"><b class="bf-plate" id="bfPlate"></b><i class="bf-timer"><s id="bfTm"></s></i><canvas id="bfCv"></canvas></div><small class="bf-tip" id="bfTip"></small></div>
    <b class="bf-banner bf-el" id="bfBanner" hidden></b><i class="bf-flash bf-el" id="bfFlash"></i>`);
  o.classList.add("bf2");
  document.body.classList.add("bf2-on");
  $("bfDeal").addEventListener("click", bfSpare);
  o.addEventListener("pointerdown", bfPointer);
  window.addEventListener("keydown", bfKey, true);
  window.addEventListener("keyup", bfKeyUp, true);
  bfHud(now);
  BF.visAt = 0;
}
function bfStop() {
  if (!BF) return;
  cancelAnimationFrame(BF.raf);
  window.removeEventListener("keydown", bfKey, true);
  window.removeEventListener("keyup", bfKeyUp, true);
  const o = $("office");
  o.removeEventListener("pointerdown", bfPointer);
  o.classList.remove("bf2", "bf-p2", "bf-p3", "bf-warning", "bf-dodging");
  document.body.classList.remove("bf2-on");
  o.querySelectorAll(".bf-el").forEach(e => e.remove());
  boss.dodge = false;
  BF = null;
}

// урон отчёта: зависит от прокачки сканера, но мягко (×1…1,4)
const bfUp = () => clamp(1 + 0.1 * Math.log2(Math.max(1, D.clickPower)), 1, 1.4);
const bfTough = () => (BF ? 1 + 0.3 * BF.c : 1);                 // II и III круг — начальник терпеливее
const bfClickDmg = () => Math.max(1, Math.round(7 * bfUp() / bfTough()));
function bfHeatNow(now) {
  BF.heat = Math.max(0, BF.heat - (now - BF.heatAt) / 1000 * BF_HEAT_DECAY);
  BF.heatAt = now;
  return BF.heat;
}
// множитель за ритм: до ~3 отчётов в секунду — полный урон, чаще — всё меньше, при спаме — ноль
function bfRhythm(now) {
  if (!BF) return 1;
  const h = bfHeatNow(now), k = h <= 3 ? 1 : Math.max(0, 1 - (h - 3) * 0.25);
  BF.heat = Math.min(9, h + 1);
  if (k < 0.75 && now - BF.slowAt > 1100) {
    BF.slowAt = now;
    const p = scenePoint($("bossBody"), 0.12);
    sceneNum(k === 0 ? bf$("unread") : bf$("slow"), p.x, p.y + 8, "block");
  }
  return k;
}
// разбор записи с камер: кроме урона — «Доволен» и нервы
function bfVerdict(key) {
  if (!BF) return;
  const sp = { 3: 34, 2: 22, 1: 10, 0: 0, "-1": -10, "-2": -20, to: -12 }[key] || 0;
  const nv = { "-1": 2, "-2": 4, to: 3 }[key] || 0;
  BF.spare = clamp(BF.spare + (sp > 0 ? sp / (1 + 0.3 * BF.c) : sp), 0, 100);
  if (nv) bfHurtN(nv);
  bfHud(performance.now());
}
function bfHurtN(n) {
  BF.nerves = Math.max(0, BF.nerves - n);
  const o = $("office");
  if (!reduceMotion) restartClass(o, "bf-shake");
  restartClass($("bfFlash"), "on");
}

function bfHud(now) {
  if (!BF) return;
  if (now - (BF.visAt || 0) > 1000 && !BF.dodge) { BF.visAt = now; $("office").style.setProperty("--bf-vis", `${bfVis()}px`); }
  const hp = state.bossHp;
  $("bfP").style.width = `${clamp(hp / BF_MAX * 100, 0, 100)}%`;
  $("bfPn").textContent = `${Math.ceil(hp / 10)}%`;
  $("bfS").style.width = `${BF.spare}%`;
  $("bfN").style.width = `${BF.nerves / BF.maxN * 100}%`;
  $("bfNn").textContent = `${BF.nerves}/${BF.maxN}`;
  const left = Math.max(0, Math.ceil((boss.endsAt - now) / 1000));
  const T = $("bfT"); T.textContent = `${left}`; T.classList.toggle("low", left <= 8);
  const h = bfHeatNow(now);
  $("bfRhI").style.width = `${clamp(h / 7 * 100, 0, 100)}%`;
  $("bfRh").className = `bf-rh bf-el ${h > 5 ? "hot" : h > 3 ? "warm" : ""}`;
  const ready = BF.spare >= 100;
  if (ready !== BF.deal) { BF.deal = ready; $("bfDeal").hidden = !ready; $("bfSpW").classList.toggle("full", ready); if (ready) { sfx("event"); bossSay(bf$("dealSay"), 1600); } }
}
function bfBanner(text) {
  const b = $("bfBanner"); b.textContent = text; b.hidden = false; restartClass(b, "pop");
  setTimeout(() => { if (BF) b.hidden = true; }, 1700);
}

// вызывается из bossTick вместо старых приёмов
function bfTick(now) {
  if (!BF) return;
  const info = BF.info;
  bfHud(now);
  if (BF.dodge) return;
  if (now >= boss.endsAt) { failBoss(); return; }
  if (BF.nerves <= 0) { bossSay(pick(info.lines.win), 2000); failBoss(); return; }
  if (boss.weakUntil && now >= boss.weakUntil) { boss.weakUntil = 0; actor.classList.remove("weak"); updateActorHud(); requestRender(); }
  const r = state.bossHp / BF_MAX;
  if (BF.phase < 2 && r <= 0.5) { BF.phase = 2; bfPhase(bf$("phase2", { b: info.name })); }
  if (BF.phase < 3 && r <= 0.25) { BF.phase = 3; bfPhase(bf$("phase3")); }
  if (office.dlg || boss.weakUntil) return;
  if (office.accused < accuseCount(info) && now >= boss.nextAccuseAt && boss.endsAt - now > 4000) { startAccuse(info); return; }
  if (now >= boss.nextMechAt && boss.endsAt - now > 3500) {
    const gap = (BF.phase === 1 ? rand(7000, 8500) : BF.phase === 2 ? rand(5600, 6600) : rand(4600, 5400)) - BF.c * 400;
    boss.nextMechAt = now + gap;
    boss.nextAccuseAt = Math.max(boss.nextAccuseAt, now + 3800);
    bfAttack(info);
    return;
  }
  if (now >= boss.nextTalkAt) {
    if (now >= boss.bubbleUntil) bossSay(pick(info.lines.idle));
    boss.nextTalkAt = now + rand(4200, 6500);
  }
}
function bfPhase(text) {
  const o = $("office");
  o.classList.add(BF.phase === 2 ? "bf-p2" : "bf-p3");
  $("bfPhase").querySelectorAll("i").forEach((e, i) => e.classList.toggle("on", i < BF.phase));
  actor.classList.add("rage");
  setMood("angry");
  bfBanner(text);
  sfx("alarm");
  bossSay(bossLine(BF.info, "rage"), 1800);
  boss.nextMechAt = Math.min(boss.nextMechAt, performance.now() + 2200);
}
function bfAttack(info) {
  const list = (BF_PAT[info.id] || BF_PAT.norbid)[Math.min(2, BF.c)];
  const pat = list[BF.turn % list.length];
  BF.turn++;
  // окно для урона, а не уворот: Norbid говорит с директором (через раз), Kacper отвечает в чате — отчёты бьют втрое
  if (pat === "rush" || (pat === "phone" && BF.turn % 2 === 0)) { bossWeak(info); return; }
  const pats = [pat];
  if (BF.phase === 3) { const extra = list[(BF.turn + 1) % list.length]; if (extra !== pat && !["stop", "rush"].includes(extra) && pat !== "stop") pats.push(extra); }
  bfDodge(pats);
}

// ---------- испытание: уворачиваться коробкой DPD ----------
// низ бюро бывает закрыт панелью под сценой — берём только видимую часть
function bfVis() {
  const o = $("office"), r = o.getBoundingClientRect();
  for (let y = r.bottom - 2; y > r.top + 40; y -= 6) { const e = document.elementFromPoint(r.left + r.width / 2, y); if (e && o.contains(e)) return y - r.top; }
  return r.height;
}
function bfDodge(pats) {
  const main = pats[0], o = $("office");
  BF.dodge = { pats, phase: "warn", hits: 0 };
  boss.dodge = true;
  o.classList.add("bf-warning");
  $("bfWarnT").textContent = bf$("a_" + main);
  $("bfWarn").style.height = `${bfVis()}px`;
  $("bfWarn").hidden = false;
  bossSay(bf$("s_" + main), 1500);
  if (main === "phone") actor.classList.add("weak");
  sfx("alarm");
  setTimeout(() => { if (BF && BF.dodge) bfDodgeRun(); }, reduceMotion ? 500 : 1000);
}
function bfDodgeRun() {
  const d = BF.dodge, pats = d.pats, o = $("office");
  o.classList.remove("bf-warning"); o.classList.add("bf-dodging");
  $("bfWarn").hidden = true;
  const W = 132, H = 96;
  const cv = $("bfCv"), ctx = cv.getContext("2d");
  const r = o.getBoundingClientRect();
  const vis = bfVis();
  $("bfArena").style.height = `${vis}px`;
  const S = Math.max(1.5, Math.min(3, (r.width * 0.86) / W, (vis - 64) / H));
  cv.width = W; cv.height = H; cv.style.width = `${W * S}px`; cv.style.height = `${H * S}px`;
  ctx.imageSmoothingEnabled = false;
  $("bfPlate").textContent = pats.map(p => bf$("a_" + p)).join(" + ");
  const tip = pats.map(p => BF_TIPS[p]).find(Boolean);
  $("bfTip").textContent = bf$(tip || "dodgeTip");
  $("bfArena").hidden = false;
  restartClass($("bfCage"), "pop");
  const X = { c: BF.c, raged: BF.phase >= 2 };
  const m = 1 + 0.15 * BF.c + (BF.phase - 1) * 0.12;
  const dur = 3.8 + 0.4 * BF.c + (BF.phase === 3 ? 0.6 : 0);
  const soul = { x: W / 2 - 4, y: H / 2 - 3, w: 8, h: 7, inv: 0, moved: false, px: 0, py: 0 };
  d.soul = soul; d.S = S; d.phase = "run"; X.soul = soul;
  d.bul = []; d.caught = 0;
  const bul = d.bul, ev = [];
  pats.forEach(p => BF_ATK[p](ev, bul, W, H, m, dur, pats.length > 1, X));
  ev.sort((a, b) => a.at - b.at);
  const dmgN = 3 + BF.c + (BF.phase === 3 ? 1 : 0);
  let t = 0, last = performance.now();
  const frame = now => {
    if (!BF || BF.dodge !== d) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    while (ev.length && ev[0].at <= t) ev.shift().fn(t);
    for (const b of bul) if (b.push && !b.dead) b.push(soul, dt, t);       // лента тащит коробку
    const k = BF.keys, sp = 64;
    let dx = (k.has("r") ? 1 : 0) - (k.has("l") ? 1 : 0), dy = (k.has("d") ? 1 : 0) - (k.has("u") ? 1 : 0);
    if (dx && dy) { dx *= 0.707; dy *= 0.707; }
    const ox = soul.x, oy = soul.y;
    soul.x = clamp(soul.x + dx * sp * dt + soul.px, 0, W - soul.w); soul.y = clamp(soul.y + dy * sp * dt + soul.py, 0, H - soul.h);
    soul.px = soul.py = 0;
    soul.moved = Math.hypot(soul.x - ox, soul.y - oy) > 0.05;
    for (const b of bul) b.upd(t, dt);
    if (soul.inv > 0) soul.inv -= dt;
    for (const b of bul) if (b.good && !b.dead && b.hit(soul)) { b.dead = true; d.caught++; sfx("scan"); }   // нужное задание — поймал
    if (soul.inv <= 0) for (const b of bul) if (!b.good && !b.dead && b.hit(soul)) { d.hits++; bfHurtN(dmgN); sfx("fail"); soul.inv = 0.9; break; }
    // пол клетки: тёмный, с сеткой роллкейджа
    ctx.fillStyle = "#121519"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1b2025";
    for (let x = 11; x < W; x += 12) ctx.fillRect(x, 0, 1, H);
    for (let y = 11; y < H; y += 12) ctx.fillRect(0, y, W, 1);
    for (const b of bul) if (!b.dead) b.draw(ctx, t);
    if (!(soul.inv > 0 && Math.floor(t * 14) % 2)) bfDrawSoul(ctx, soul);
    for (let i = bul.length - 1; i >= 0; i--) if (bul[i].dead) bul.splice(i, 1);
    $("bfTm").style.width = `${clamp((1 - t / dur) * 100, 0, 100)}%`;
    bfHud(now);
    if (BF.nerves <= 0 || t >= dur) { bfDodgeEnd(d); return; }
    BF.raf = requestAnimationFrame(frame);
  };
  BF.raf = requestAnimationFrame(frame);
}
function bfDodgeEnd(d) {
  const o = $("office");
  o.classList.remove("bf-dodging");
  $("bfArena").hidden = true;
  actor.classList.remove("weak");
  BF.dodge = null; BF.keys.clear();
  boss.dodge = false;
  boss.lastTick = performance.now();
  const p = scenePoint($("bossBody"), 0.12);
  if (BF.nerves <= 0) { sceneNum(bf$("nervesOut"), p.x, p.y - 14, "bad"); return; }   // поражение — в bfTick
  if (d.caught) {                                    // пойманные задания бьют в любом случае
    const bonus = Math.round(9 * d.caught * bfUp() / bfTough());
    BF.spare = clamp(BF.spare + 1.5 * d.caught, 0, 100);
    sceneNum(bf$("caught", { n: d.caught }), p.x, p.y - 54, "good");
    damageBoss(bonus);
    if (!boss.active) return;
  }
  if (!d.hits) {                                     // чисто: контратака и плюс к «Доволен»
    const dmg = Math.round(80 * bfUp() / bfTough());
    BF.spare = clamp(BF.spare + 12 / (1 + 0.3 * BF.c), 0, 100);
    setMood("worried");
    throwReport(() => hitFx(dmg, "good"));
    sceneNum(bf$("clean", { n: dmg }), p.x, p.y - 34, "good");
    sfx("win");
    damageBoss(dmg);
  } else {                                           // попали: начальник доволен собой и успокаивается
    const heal = 25 * d.hits;
    state.bossHp = Math.min(BF_MAX, state.bossHp + heal);
    setMood("smug");
    sceneNum(bf$("calm", { n: Math.round(heal / 10) + "%" }), p.x, p.y - 14, "bad");
    updateActorHud();
  }
  bfHud(performance.now());
  requestRender();
}
function bfDrawSoul(ctx, s) {
  const x = Math.round(s.x), y = Math.round(s.y);
  ctx.fillStyle = "#3d070d"; ctx.fillRect(x, y, 8, 7);
  ctx.fillStyle = "#dc0032"; ctx.fillRect(x + 1, y + 1, 6, 5);
  ctx.fillStyle = "#ff5a6e"; ctx.fillRect(x + 1, y + 1, 6, 1);
  ctx.fillStyle = "#f2f2ee"; ctx.fillRect(x + 3, y + 1, 2, 5);
}
function bfSpare() {
  if (!BF || !BF.deal || !boss.active || BF.dodge) return;
  const name = BF.info.name;
  state.bossSpares = (state.bossSpares || 0) + 1;
  setMood("smug");
  winBoss(1.25);
  bossSay(bf$("dealSay"), 2200);
  toast(bf$("spareToast", { b: name }));
}

// ---------- управление в испытании ----------
const BF_DIR = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d" };
function bfKey(e) {
  if (!BF || !BF.dodge) return;
  const dir = BF_DIR[e.code];
  if (!dir && e.code !== "Space" && e.code !== "Enter") return;
  e.preventDefault(); e.stopPropagation();
  if (dir) BF.keys.add(dir);
}
function bfKeyUp(e) { if (BF && BF_DIR[e.code]) BF.keys.delete(BF_DIR[e.code]); }
function bfPointer(e) {
  if (!BF || !BF.dodge || !BF.dodge.soul) return;
  e.preventDefault();
  const d = BF.dodge;
  let lx = e.clientX, ly = e.clientY;
  const move = ev => { if (!BF || BF.dodge !== d) return; const k = 1.2 / d.S; d.soul.px += (ev.clientX - lx) * k; d.soul.py += (ev.clientY - ly) * k; lx = ev.clientX; ly = ev.clientY; ev.preventDefault(); };
  const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  window.addEventListener("pointermove", move, { passive: false }); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
}

// ---------- атаки (из 1.78): каждая добавляет события (ev) и пули (bul): upd(t, dt), draw(ctx, t), hit(soul), dead ----------
const ovl = (s, x, y, w, h) => s.x + 1 < x + w && s.x + s.w - 1 > x && s.y + 1 < y + h && s.y + s.h - 1 > y;
const blink = t => Math.floor(t * 10) % 2 === 0;

// Атаки: каждая добавляет события (ev) и пули (bul). Пуля: upd(t, dt), draw(ctx, t), hit(soul), dead.
const BF_ATK = {
  // посылки падают с ленты: сначала метка сверху, потом коробка
  parcels(ev, bul, W, H, m, dur, combo, X) {
    const gap = (combo ? 0.75 : 0.42) / m;
    for (let at = 0.4; at < dur - 1.2; at += gap) ev.push({ at, fn: () => {
      const x = Math.round(Math.random() * (W - 10)), big = Math.random() < 0.25, w = big ? 13 : 9, h = big ? 10 : 7;
      const b = { x, y: -h, w, h, vy: 0, t0: null, dead: false,
        upd(t, dt) { if (this.t0 === null) this.t0 = t; if (t - this.t0 < 0.45) return; this.vy += 170 * m * dt; this.y += this.vy * dt; if (this.y > H) this.dead = true; },
        draw(c, t) {
          if (this.y < 0 && t - (this.t0 ?? t) < 0.45) { if (blink(t)) { c.fillStyle = "#ff3344"; c.fillRect(this.x + w / 2 - 2, 1, 4, 2); c.fillRect(this.x + w / 2 - 1, 3, 2, 1); } return; }
          const X = Math.round(this.x), Y = Math.round(this.y);
          c.fillStyle = "#3a2716"; c.fillRect(X, Y, w, h); c.fillStyle = "#b8874f"; c.fillRect(X + 1, Y + 1, w - 2, h - 2);
          c.fillStyle = "#d9b07a"; c.fillRect(X + (w >> 1) - 1, Y + 1, 2, h - 2);
          if (big) { c.fillStyle = "#f2f2ee"; c.fillRect(X + 2, Y + 3, 3, 2); }
        },
        hit(s) { return this.y > -h + 1 && ovl(s, this.x, this.y, w, h); } };
      bul.push(b);
    } });
  },
  // лучи сканера: пунктир-предупреждение, потом луч
  scan(ev, bul, W, H, m, dur, combo, X) {
    const gap = (combo ? 1.5 : 0.95) / m;
    let i = 0;
    for (let at = 0.3; at < dur - 1.0; at += gap, i++) ev.push({ at, fn: t0 => {
      const hor = Math.random() < 0.5, pos = hor ? 4 + Math.random() * (H - 12) : 4 + Math.random() * (W - 12), th = 6, warn = 0.62 / Math.sqrt(m), on = 0.32;
      const sweep = X.c >= 1 && i % 3 === 2 ? (Math.random() < 0.5 ? -1 : 1) * 38 * m : 0;
      bul.push({ p: pos, dead: false, tn: t0,
        upd(t, dt) { this.tn = t; if (t - t0 > warn) this.p += sweep * dt; if (t - t0 > warn + on + (sweep ? 1.2 : 0)) this.dead = true; },
        draw(c, t) {
          const live = t - t0 > warn, p = Math.round(this.p);
          if (!live) { if (!blink(t)) return; c.fillStyle = "#ffd23a";
            for (let k = 0; k < (hor ? W : H); k += 4) hor ? c.fillRect(k, p + th / 2, 2, 1) : c.fillRect(p + th / 2, k, 1, 2);
            c.fillStyle = "#ff3344"; hor ? c.fillRect(0, p, 3, th) : c.fillRect(p, 0, th, 3); return; }
          c.fillStyle = "#c8102e"; hor ? c.fillRect(0, p, W, th) : c.fillRect(p, 0, th, H);
          c.fillStyle = "#ffb3bd"; hor ? c.fillRect(0, p + 2, W, 2) : c.fillRect(p + 2, 0, 2, H);
        },
        hit(s) { return this.tn - t0 > warn && (hor ? ovl(s, 0, this.p, W, th) : ovl(s, this.p, 0, th, H)); } });
    } });
  },
  // звонок: телефон у края, кольца расходятся, в кольце есть проход
  phone(ev, bul, W, H, m, dur, combo) {
    const corners = [[6, 6], [W - 12, 6], [6, H - 14], [W - 12, H - 14], [W / 2 - 3, 4]];
    const [px, py] = pick(corners), cx = px + 3, cy = py + 4;
    const ph = { dead: false, t0: null, upd(t) { if (this.t0 === null) this.t0 = t; }, hit: () => false,
      draw(c, t) { const sh = t - this.t0 < 0.6 && blink(t) ? 1 : 0; c.fillStyle = "#1d2023"; c.fillRect(px + sh, py, 6, 9); c.fillStyle = "#6ec3ff"; c.fillRect(px + 1 + sh, py + 1, 4, 5); c.fillStyle = "#ffd23a"; if (blink(t)) c.fillRect(px + 7, py - 2, 2, 2); } };
    ev.push({ at: 0, fn: () => bul.push(ph) });
    const gapW = combo ? 1.3 : 1.0;
    let ga = Math.random() * 6.28;
    for (let at = 0.7; at < dur - 1.5; at += (combo ? 1.4 : 1.0) / m) ev.push({ at, fn: t0 => {
      const s = Math.atan2(H / 2 - cy, W / 2 - cx); ga = s + (Math.random() - 0.5) * 2.2;
      const gA = ga;
      bul.push({ r: 4, dead: false,
        upd(t, dt) { this.r += 40 * m * dt; if (this.r > 220) this.dead = true; },
        draw(c) {
          c.strokeStyle = "#f2f2ee"; c.lineWidth = 2; c.beginPath();
          c.arc(cx, cy, this.r, gA + gapW / 2, gA - gapW / 2 + Math.PI * 2); c.stroke();
          c.strokeStyle = "#dc0032"; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, this.r, gA + gapW / 2, gA - gapW / 2 + Math.PI * 2); c.stroke();
        },
        hit(s) {
          const x = s.x + 4, y = s.y + 3.5, d = Math.hypot(x - cx, y - cy);
          if (Math.abs(d - this.r) > 3.2) return false;
          let a = Math.atan2(y - cy, x - cx) - gA; a = Math.atan2(Math.sin(a), Math.cos(a));
          return Math.abs(a) > gapW / 2 - 0.08;
        } });
      void t0;
    } });
  },
  // СТОП: синие лучи — не опасны, если стоишь на месте
  stop(ev, bul, W, H, m, dur) {
    const sign = { dead: false, hit: () => false, upd() {},
      draw(c, t) { const x = W - 15, y = 2; c.fillStyle = "#7a0b18"; c.fillRect(x + 2, y, 9, 13); c.fillRect(x, y + 2, 13, 9); c.fillStyle = "#e01e37"; c.fillRect(x + 3, y + 1, 7, 11); c.fillRect(x + 1, y + 3, 11, 7);
        c.fillStyle = "#fff"; if (blink(t / 2)) c.fillRect(x + 3, y + 6, 7, 1); } };
    ev.push({ at: 0, fn: () => bul.push(sign) });
    let dir = 1;
    for (let at = 0.6; at < dur - 1.6; at += 1.25 / m) ev.push({ at, fn: t0 => {
      const hor = Math.random() < 0.5, v = (dir = -dir) * 52 * m, from = v > 0 ? -6 : (hor ? H : W) + 6;
      bul.push({ p: from, dead: false,
        upd(t, dt) { this.tn = t; if (t - t0 > 0.5) this.p += v * dt; if (this.p < -10 || this.p > (hor ? H : W) + 10) { if (t - t0 > 1) this.dead = true; } },
        draw(c, t) {
          if (t - t0 < 0.5) { if (blink(t)) { c.fillStyle = "#3fa7ff"; hor ? c.fillRect(v > 0 ? 1 : W - 4, 2, 3, H - 4) : c.fillRect(2, v > 0 ? 1 : H - 4, W - 4, 3); } return; }
          const p = Math.round(this.p); c.fillStyle = "#1e6fd9"; hor ? c.fillRect(0, p, W, 4) : c.fillRect(p, 0, 4, H);
          c.fillStyle = "#9fd3ff"; hor ? c.fillRect(0, p + 1, W, 1) : c.fillRect(p + 1, 0, 1, H);
        },
        hit(s) { return this.tn - t0 > 0.5 && s.moved && (hor ? ovl(s, 0, this.p, W, 4) : ovl(s, this.p, 0, 4, H)); } });
    } });
  },
  // пропуск на шнурке качается как маятник
  badge(ev, bul, W, H, m, dur, combo, X) {
    const n = X.raged ? 2 : 1;
    for (let j = 0; j < n; j++) ev.push({ at: 0.2 + j * 0.3, fn: t0 => {
      const L = H * 0.78, ox = W / 2, A = 1.0, w = 1.9 * m, ph = j * Math.PI;
      bul.push({ dead: false, x: 0, y: 0,
        upd(t) { const a = A * Math.sin((t - t0) * w + ph) * Math.min(1, (t - t0) / 0.8); this.x = ox + Math.sin(a) * L - 4; this.y = Math.cos(a) * L - 12 - 10; if (t > dur - 0.3) this.dead = true; this.tn = t; },
        draw(c, t) {
          c.strokeStyle = "#c8102e"; c.lineWidth = 1; c.beginPath(); c.moveTo(ox, -10); c.lineTo(this.x + 4, this.y); c.stroke();
          const X = Math.round(this.x), Y = Math.round(this.y);
          c.fillStyle = "#2a2a2a"; c.fillRect(X - 1, Y - 1, 10, 13); c.fillStyle = "#f2f2ee"; c.fillRect(X, Y, 8, 11);
          c.fillStyle = "#c8102e"; c.fillRect(X, Y, 8, 3); c.fillStyle = "#8fa3ad"; c.fillRect(X + 2, Y + 4, 4, 3); c.fillStyle = "#555"; c.fillRect(X + 1, Y + 8, 6, 1);
          if (t - t0 < 0.8 && blink(t)) { c.fillStyle = "#ffd23a"; c.fillRect(X + 3, Y - 4, 2, 2); }
        },
        hit(s) { return this.tn - t0 > 0.8 && ovl(s, this.x, this.y, 8, 11); } });
    } });
  },
  // Kacper: пол клетки — три ленты в разные стороны, тащат коробку; по лентам едут посылки
  belt(ev, bul, W, H, m, dur, combo) {
    const lanes = 3, lh = H / lanes, spd = 24 * m, warn = 0.7;
    const dirs = [1, -1, 1].map(v => (Math.random() < 0.5 ? v : -v));
    ev.push({ at: 0, fn: t0 => bul.push({ dead: false, tn: t0, hit: () => false,
      upd(t) { this.tn = t; if (t > dur - 0.05) this.dead = true; },
      push(s, dt) { if (this.tn - t0 < warn) return; const li = clamp(Math.floor((s.y + 3.5) / lh), 0, lanes - 1); s.px += dirs[li] * spd * dt; },
      draw(c, t) {
        for (let li = 0; li < lanes; li++) {
          const y0 = Math.round(li * lh), y1 = Math.round((li + 1) * lh), on = t - t0 >= warn;
          c.fillStyle = li % 2 ? "#1d2227" : "#181c20"; c.fillRect(0, y0, W, y1 - y0);
          c.fillStyle = "#3a434a"; c.fillRect(0, y0, W, 1); c.fillRect(0, y1 - 1, W, 1);
          const off = on ? (((t - t0 - warn) * spd * dirs[li]) % 12 + 12) % 12 : 0, cy = Math.round((y0 + y1) / 2);
          c.fillStyle = !on ? (blink(t) ? "#ffd23a" : "#3a434a") : "#323a41";
          for (let x = -12 + off; x < W; x += 12) {               // шевроны по направлению ленты
            const X = Math.round(x), dx = dirs[li];
            c.fillRect(X, cy - 3, 1, 1); c.fillRect(X + dx, cy - 2, 1, 1); c.fillRect(X + 2 * dx, cy - 1, 1, 2); c.fillRect(X + dx, cy + 1, 1, 1); c.fillRect(X, cy + 2, 1, 1);
          }
        }
      } }) });
    for (let at = warn + 0.2; at < dur - 0.8; at += (combo ? 0.85 : 0.5) / m) ev.push({ at, fn: () => {
      const li = Math.floor(Math.random() * lanes), dir = dirs[li], big = Math.random() < 0.3, w = big ? 14 : 10, h = big ? 9 : 7;
      const y = Math.round(li * lh + (lh - h) / 2), v = dir * spd * 1.9;
      bul.push({ x: dir > 0 ? -w : W, dead: false,
        upd(t, dt) { this.x += v * dt; if (this.x < -w - 2 || this.x > W + 2) this.dead = true; },
        draw(c) { const X = Math.round(this.x); c.fillStyle = "#3a2716"; c.fillRect(X, y, w, h); c.fillStyle = "#b8874f"; c.fillRect(X + 1, y + 1, w - 2, h - 2);
          c.fillStyle = "#d9b07a"; c.fillRect(X + (w >> 1) - 1, y + 1, 2, h - 2); c.fillStyle = "#dc0032"; c.fillRect(X + 1, y + h - 3, 3, 2); },
        hit(s) { return ovl(s, this.x, y, w, h); } });
    } });
  },
  // Kacper: планшеты с заданиями летят с краёв; зелёные (нужные) — лови, красные — обходи
  tasks(ev, bul, W, H, m, dur, combo) {
    for (let at = 0.3; at < dur - 1.0; at += (combo ? 0.7 : 0.36) / m) ev.push({ at, fn: t0 => {
      const good = Math.random() < 0.3, side = Math.floor(Math.random() * 3), w = 7, h = 9, sp = (34 + Math.random() * 14) * m, warn = 0.4;
      let x, y, vx, vy;
      if (side === 0) { x = -w; y = 4 + Math.random() * (H - 17); vx = sp; vy = (Math.random() - 0.5) * 16; }
      else if (side === 1) { x = W; y = 4 + Math.random() * (H - 17); vx = -sp; vy = (Math.random() - 0.5) * 16; }
      else { x = 4 + Math.random() * (W - 15); y = -h; vx = (Math.random() - 0.5) * 16; vy = sp; }
      const ex = clamp(x, 1, W - 4), ey = clamp(y, 1, H - 4);
      bul.push({ x, y, good, dead: false, tn: t0,
        upd(t, dt) { this.tn = t; if (t - t0 < warn) return; this.x += vx * dt; this.y += vy * dt; if (this.x < -12 || this.x > W + 4 || this.y > H + 4) this.dead = true; },
        draw(c, t) {
          if (t - t0 < warn) { if (blink(t)) { c.fillStyle = good ? "#5ee07a" : "#ff3344"; c.fillRect(ex, ey, 3, 3); } return; }
          const X = Math.round(this.x), Y = Math.round(this.y);
          c.fillStyle = "#3a2716"; c.fillRect(X, Y, w, h); c.fillStyle = "#8a6136"; c.fillRect(X + 1, Y + 1, w - 2, h - 2);
          c.fillStyle = "#f2f2ee"; c.fillRect(X + 2, Y + 2, 3, 5); c.fillStyle = "#9aa2a4"; c.fillRect(X + 2, Y, 3, 2);
          c.fillStyle = good ? "#2fbf55" : "#e0233b";
          if (good) { c.fillRect(X + 2, Y + 4, 1, 1); c.fillRect(X + 3, Y + 5, 1, 1); c.fillRect(X + 4, Y + 3, 1, 2); }
          else { c.fillRect(X + 2, Y + 3, 1, 1); c.fillRect(X + 4, Y + 3, 1, 1); c.fillRect(X + 3, Y + 4, 1, 1); c.fillRect(X + 2, Y + 5, 1, 1); c.fillRect(X + 4, Y + 5, 1, 1); }
          if (good && blink(t * 0.5)) { c.fillStyle = "rgba(94,224,122,.35)"; c.fillRect(X - 1, Y - 1, w + 2, h + 2); }
        },
        hit(s) { return this.tn - t0 >= warn && ovl(s, this.x, this.y, w, h); } });
    } });
  },
  // Kacper: улыбка с брекетами — зубы смыкаются сверху и снизу, спасает только просвет (синие метки брекетов)
  grin(ev, bul, W, H, m, dur, combo, X) {
    const bites = combo || X.c < 2 ? 2 : 3, step = (dur - 0.4) / bites, gw = X.c >= 2 ? 18 : 22;
    for (let i = 0; i < bites; i++) ev.push({ at: 0.15 + i * step, fn: t0 => {
      const sx = X.soul ? X.soul.x + 4 : W / 2, sh = (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 22);   // просвет — в досягаемости
      const gx = clamp(sx + sh - gw / 2, 4, W - 4 - gw), warn = 0.85 / Math.sqrt(m), close = 0.3, hold = 0.22, open = 0.3, half = H / 2 + 1;
      bul.push({ dead: false, j: 0, tn: t0,
        upd(t) { this.tn = t; const k = t - t0 - warn;
          this.j = k < 0 ? 0 : k < close ? k / close : k < close + hold ? 1 : k < close + hold + open ? 1 - (k - close - hold) / open : 0;
          if (k > close + hold + open) this.dead = true; },
        draw(c, t) {
          const jh = Math.round(this.j * half) + (this.tn - t0 < warn ? 3 : 0);
          for (let x = 0; x < W; x += 10) {
            if (x + 10 > gx && x < gx + gw) continue;                    // просвет
            const tw = Math.min(9, W - x);
            c.fillStyle = "#f4f2ee"; c.fillRect(x, 0, tw, jh); c.fillRect(x, H - jh, tw, jh);
            c.fillStyle = "#c9c4bb"; c.fillRect(x + tw - 1, 0, 1, jh); c.fillRect(x + tw - 1, H - jh, 1, jh);
            if (jh > 3) { c.fillStyle = "#3f7bd8"; c.fillRect(x + 3, jh - 4, 3, 2); c.fillRect(x + 3, H - jh + 2, 3, 2); }   // брекеты
          }
          if (jh > 3) { c.fillStyle = "#9fb7d9"; c.fillRect(0, jh - 3, W, 1); c.fillRect(0, H - jh + 2, W, 1); }   // проволока
          c.fillStyle = "#d9737f"; c.fillRect(0, 0, W, Math.min(2, jh)); c.fillRect(0, H - Math.min(2, jh), W, Math.min(2, jh));   // десна
          if (this.tn - t0 < warn && blink(t)) { c.fillStyle = "#3f7bd8"; c.fillRect(Math.round(gx), 4, 2, H - 8); c.fillRect(Math.round(gx + gw - 2), 4, 2, H - 8); }
        },
        danger(s) { const inGap = s.x + 1 >= gx && s.x + s.w - 1 <= gx + gw; return inGap ? 0 : 1 + Math.abs(s.x + 4 - gx - gw / 2) / 20; },   // для тестового бота
        hit(s) { const jh = this.j * half; if (jh < 2) return false; const inGap = s.x + 1 >= gx && s.x + s.w - 1 <= gx + gw; return !inGap && (s.y + 1 < jh || s.y + s.h - 1 > H - jh); } });
    } });
  }
};
