"use strict";
// 1.79: бой с начальником в бюро, по-новому (Norbid; 1.80 — Kacper).
// Отчёты бьют только в ритме (полоска РИТМ: частые клики перестают засчитываться), разбор записей с камер бьёт
// сильно (до 20% терпения), а атаки начальника — короткие испытания на уворот в рамке-роллкейдже прямо в бюро:
// увернулся чисто — контратака, попали — теряешь нервы, а начальник успокаивается. Фазы на 50% и 25% терпения.
// Шкала «Доволен» (хорошие ответы и чистые увороты) открывает «Договориться» — пощада с наградой ×1,25.
const BF_BOSSES = ["norbid", "kacper"];
const bfFor = info => BF_BOSSES.includes(info.id);
const BF_MAX = 1000, BF_HEAT_DECAY = 3;
// 1.83: все строки боя — в i18n.js (ключи bf_*)
const bf$ = (k, v) => t("bf_" + k, v);
// 1.84: «случай» — что попало на камеру и какая проверка из этого вытекает. Сейчас случай выбирается из темы начальника,
// потом (живой склад) сюда подставится то, на чём начальник тебя поймал. test — проверка, lie — что добавится за враньё.
const BF_CASES = {
  norbid: [{ id: "phone", test: "stop", lie: "parcels" }, { id: "sit", test: "badge", lie: "scan" }, { id: "throw", test: "catch", lie: "scan" },
    { id: "label", test: "scan", lie: "parcels" }, { id: "crush", test: "parcels", lie: "stop" }, { id: "sleep", test: "scan", lie: "badge" },
    { id: "bump", test: "stop", lie: "parcels", live: 1 }, { id: "cage", test: "scan", lie: "badge", live: 1 }],   // live — только если правда было
  kacper: [{ id: "cage", test: "sort", lie: "belt" }, { id: "sit", test: "belt", lie: "tasks" }, { id: "phone", test: "tasks", lie: "grin" },
    { id: "throw", test: "catch", lie: "belt" }, { id: "tape", test: "grin", lie: "tasks" }, { id: "label", test: "tasks", lie: "belt" },
    { id: "bump", test: "belt", lie: "tasks", live: 1 }, { id: "crush", test: "catch", lie: "belt", live: 1 }]
};
// ответ → [урон по терпению, длина проверки ×, сложность +, злость +, добавить «вранью» атаку]
const BF_ANS = { 3: [300, 0.55, -0.15, 0, false], 2: [220, 0.75, -0.05, 0, false], 1: [120, 0.9, 0, 0, false], 0: [40, 1, 0, 0, false],
  "-1": [0, 1.15, 0.15, 1, false], "-2": [0, 1.3, 0.25, 2, true], to: [0, 1.15, 0.1, 1, true] };
const BF_REPORT = [8, 7.5, 7];                                       // секунд на отчёт по кругам
const BF_TIPS = { stop: "stopTip", belt: "beltTip", tasks: "tasksTip", grin: "grinTip", catch: "catchTip", sort: "sortTip" };
let BF = null;

// ---------- боевая музыка: синтезируется на лету, играет, пока открыто бюро (office.on) ----------
// 1.90: переписана — раньше «резала уши» (голая пила в басе, квадрат в высоком регистре, писк на 1,7 кГц, шум хэта на
// каждую шестнадцатую). Теперь у музыки свой канал: плавное появление и затухание, общий фильтр сверху, у каждого голоса
// свой фильтр. Ля минор, Am – F – C – G: тёплый бас (пила через низкочастотный фильтр + синус-«суб»), мягкое арпеджио
// треугольником на октаву ниже, тихий пэд аккордами, бочка, мягкий малый, редкий хэт. Злится начальник — чуть быстрее и ярче.
const BFM = { timer: 0, next: 0, step: 0, bus: null, lp: null };
const BFM_ROOT = [45, 41, 48, 43], BFM_CH = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];   // тоника баса и ступени аккорда (Am: 0 3 7)
const BFM_LEAD = [[12, -1, 10, 7, -1, 7, 5, 3], [12, -1, 11, 7, -1, 4, 7, -1], [12, -1, 14, 12, -1, 7, 4, -1], [11, -1, 7, 5, -1, 2, 7, -1]];   // мотив восьмыми (−1 — пауза)
const bfmHz = m => 440 * 2 ** ((m - 69) / 12);
function bfmBus(a) {
  if (BFM.bus && BFM.bus.context === a) return BFM.bus;
  const g = a.createGain(), lp = a.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = 4200; lp.Q.value = 0.4;
  g.gain.value = 0.0001;
  g.connect(lp).connect(out() || a.destination);
  BFM.bus = g; BFM.lp = lp;
  return g;
}
// голос: осциллятор → свой фильтр → огибающая (мягкая атака, без щелчков) → канал музыки
function bfmV(a, f, at, dur, type, vol, o = {}) {
  const t = a.currentTime + at, osc = a.createOscillator(), fl = a.createBiquadFilter(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
  if (o.det) osc.detune.value = o.det;
  fl.type = "lowpass"; fl.Q.value = o.q || 0.7;
  fl.frequency.setValueAtTime(o.cut || 2400, t);
  if (o.cutTo) fl.frequency.exponentialRampToValueAtTime(o.cutTo, t + dur);
  const atk = o.atk || 0.012;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + atk);
  g.gain.setTargetAtTime(0.0001, t + Math.max(atk, dur * 0.55), dur * 0.22);
  osc.connect(fl).connect(g).connect(BFM.bus);
  osc.start(t); osc.stop(t + dur * 1.6 + 0.05);
}
function bfmNoise(a, at, dur, vol, type, freq, q) {
  if (typeof noiseBuf === "undefined" || !noiseBuf || noiseBuf.sampleRate !== a.sampleRate) { noise(0, 0.001, 0.00001); if (!noiseBuf) return; }
  const t = a.currentTime + at, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf; src.loop = true;
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(BFM.bus);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
}
function bfmTick() {
  if (!office.on || !state.sound || document.hidden) return;
  const a = audio(); if (!a || a.state !== "running") return;
  const bus = bfmBus(a), now = a.currentTime;
  if (!BFM.live) { BFM.live = true; bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now); bus.gain.linearRampToValueAtTime(0.85, now + 1.2); }
  const hot = BF && BF.anger >= 2;
  BFM.lp.frequency.setTargetAtTime(hot ? 5200 : 4200, now, 0.5);
  if (BFM.next < now) BFM.next = now + 0.05;
  while (BFM.next < now + 0.4) {
    const at = BFM.next - now, s = BFM.step % 128, bar = (s >> 4) & 3, k = s & 15, half = s >= 64;
    const sd = hot ? 0.1 : 0.112, root = BFM_ROOT[bar], ch = BFM_CH[bar];
    // бочка на каждую долю: короткий синус с падением высоты, без щелчка
    if (k % 4 === 0) bfmV(a, 130, at, 0.2, "sine", 0.16, { slide: 42, cut: 900 });
    // малый на 2 и 4: шум в полосе 1,5 кГц + «тело» треугольником, тише прежнего
    if (k === 4 || k === 12) { bfmNoise(a, at, 0.13, 0.035, "bandpass", 1500, 0.9); bfmV(a, 190, at, 0.09, "triangle", 0.035, { slide: 130, cut: 1200 }); }
    // хэт только на слабые восьмые и тихо
    if (k % 4 === 2) bfmNoise(a, at, 0.035, 0.006, "highpass", 6500, 0.6);
    // бас восьмыми: пила через фильтр (тёплая) + синус на октаву ниже
    if (k % 2 === 0) {
      const f = bfmHz(root + (k === 14 ? 7 : 0));
      bfmV(a, f, at, sd * 1.7, "sawtooth", 0.05, { cut: 520, cutTo: 260, q: 1.1 });
      bfmV(a, f / 2, at, sd * 1.7, "sine", 0.06, { cut: 400 });
    }
    // арпеджио: треугольник, на октаву ниже прежнего, со смягчающим фильтром
    const m = root + 12 + ch[[0, 1, 2, 1][(k >> 1) & 3]] + (k >= 8 && (k & 1) ? 12 : 0);
    bfmV(a, bfmHz(m), at, sd * 1.4, "triangle", 0.022, { cut: 1800 });
    // пэд: аккорд в начале такта, медленная атака, два слегка расстроенных голоса
    if (k === 0) ch.forEach(d => { [-7, 7].forEach(det => bfmV(a, bfmHz(root + 24 + d), at, sd * 16, "sawtooth", 0.0055, { cut: 900, det, atk: 0.35 })); });
    // мотив во второй половине круга — тихий, квадрат через фильтр 1,4 кГц (без писка)
    if (half && k % 2 === 0) { const n = BFM_LEAD[bar][k >> 1]; if (n >= 0) bfmV(a, bfmHz(root + 24 + n), at, sd * 1.8, "square", 0.012, { cut: 1400, q: 0.5 }); }
    BFM.next += sd; BFM.step++;
  }
}
function bfmStart() { if (!BFM.timer) { BFM.next = 0; BFM.step = 0; BFM.live = false; BFM.timer = setInterval(bfmTick, 100); } }
function bfmStop() {
  clearInterval(BFM.timer); BFM.timer = 0; BFM.live = false;
  if (BFM.bus) { const g = BFM.bus.gain, t = BFM.bus.context.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(0.0001, t + 0.6); }   // мягко затихает
}
setInterval(() => { office.on && state.sound ? bfmStart() : BFM.timer && bfmStop(); }, 250);   // следим за бюро: вошли — музыка, вышли — тишина
// 1.83: игрок для заставки и портрета — тот же склад, что на линии: жёлтый жилет поверх тёмной кофты
const BF_PLAYER = { style: "short", hair: "#3a2a20", skin: "#d6a37c", top: "hoodie", shirt: "#2e3440", sleeve: "#2e3440", pants: "#23272c", vest: "#f07a1f" };   // жилет оранжевый, как у всех на складе
function bfFigure(o, key) {
  const k = "bffig|" + key;
  if (HM.url.has(k)) return HM.url.get(k);
  const c = document.createElement("canvas"); c.width = 22; c.height = 47;
  const x = c.getContext("2d"), d = x.createImageData(22, 47), out = {};
  rgFrame(0, { ...RG_POSES[0], la: 2, ra: -2, le: 6, re: 6, out }, o, rgPalette(o), d.data, 0, 0, 22);
  x.putImageData(d, 0, 0);
  const h = out.head || [7, 0], f = document.createElement("canvas"); f.width = 12; f.height = 12;
  f.getContext("2d").drawImage(c, Math.round(h[0]) - 2, Math.max(0, Math.round(h[1]) - 1), 12, 12, 0, 0, 12, 12);
  const r = { url: c.toDataURL(), face: f.toDataURL() };
  HM.url.set(k, r);
  return r;
}
// Заставка VS: экран делится по диагонали, игрок слева, начальник справа, белая вспышка, «VS», наезд в бюро,
// «РАУНД 1» → «НАЧАЛИ!». Пока она идёт, часы боя стоят (boss.intro), отчёты не летят. Тап или Enter — пропустить.
function bfIntro(info, open) {
  boss.intro = true;
  const fig = bfFigure(BF_PLAYER, "player");
  const el = document.createElement("div");
  el.className = "vs";
  el.innerHTML = `<i class="vs-half vs-l"></i><i class="vs-half vs-r"></i><i class="vs-cut"></i>
    <div class="vs-fig vs-me"><img src="${fig.url}" alt=""><b>${escapeHtml(nm())}</b></div>
    <div class="vs-fig vs-boss">${bossSVG(info.id, false, info.cycle)}<b>${escapeHtml(info.fullName)}</b></div>
    <strong class="vs-vs">VS</strong>`;
  document.body.appendChild(el);
  el.querySelector(".vs-boss .boss-svg")?.setAttribute("data-mood", "angry");
  let done = false;
  const timers = [], later = (ms, fn) => timers.push(setTimeout(fn, reduceMotion ? Math.min(ms, 250) : ms));
  const toOffice = () => {
    if (done) return; done = true;
    timers.forEach(clearTimeout);
    window.removeEventListener("keydown", skipKey, true);
    if (!boss.active) { el.remove(); boss.intro = false; return; }
    open();
    el.classList.add("zoom");
    setTimeout(() => el.remove(), 480);
    bfRoundCall(1);
  };
  const skipKey = e => { if (["Enter", "Space", "Escape", "KeyZ"].includes(e.code)) { e.preventDefault(); e.stopPropagation(); toOffice(); } };
  el.addEventListener("pointerdown", toOffice);
  window.addEventListener("keydown", skipKey, true);
  sfx("whoosh");
  later(60, () => el.classList.add("in"));
  later(420, () => { el.classList.add("figs"); sfx("whoosh"); });
  later(820, () => { el.classList.add("hit"); sfx("vs"); });
  later(2300, toOffice);
}
// «РАУНД N» и «НАЧАЛИ!» поверх бюро; потом бой оживает
function bfRoundCall(n, then = bfRoundStart) {
  boss.intro = true;
  const o = $("office");
  const show = (text, cls, ms) => {
    o.querySelector(".fg-call")?.remove();
    o.insertAdjacentHTML("beforeend", `<b class="fg-call ${cls}">${escapeHtml(text)}</b>`);
    setTimeout(() => o.querySelector(`.fg-call.${cls}`)?.remove(), ms);
  };
  const go = reduceMotion ? 300 : 1350;
  setTimeout(() => { if (boss.active && office.on) { show(bf$("round", { n }), "round", 1200); sfx("round"); } }, reduceMotion ? 0 : 450);
  setTimeout(() => { if (boss.active && office.on) { show(bf$("fight"), "go", 750); sfx("go"); } }, go + 200);
  setTimeout(() => { boss.intro = false; boss.lastTick = performance.now(); if (BF && boss.active) then(); }, go + 400);
}

function bfStart() {
  if (!boss.active || !office.on) return;
  const info = bossInfo(), now = performance.now(), c = info.cycle;
  boss.v2 = true;
  boss.maxHp = BF_MAX; state.bossHp = BF_MAX;
  boss.timeMax = 1e4; boss.endsAt = now + 1e7;                   // 1.84: общего таймера нет — бой идёт раундами
  boss.nextMechAt = boss.nextAccuseAt = boss.nextTalkAt = Infinity;
  const maxN = 20 + 4 * c;
  BF = { info, c, nerves: maxN, maxN, spare: 0, anger: 0, heat: 0, heatAt: now, slowAt: 0, raf: 0, keys: new Set(), dodge: null,
    round: 1, wins: [0, 0], stage: "intro", used: [], mod: null, kase: null };
  const o = $("office");
  o.querySelectorAll(".bf-el").forEach(e => e.remove());
  o.insertAdjacentHTML("beforeend", `
    <div class="bf-hud fg bf-el" id="bfHud">
      <div class="fg-side fg-me">
        <span class="fg-face"><img src="${bfFigure(BF_PLAYER, "player").face}" alt=""></span>
        <div class="fg-col"><b class="fg-name">${escapeHtml(nm())}</b>
          <div class="fg-bar"><i class="fg-lag" id="bfNl"></i><i class="fg-fill" id="bfN"></i></div>
          <div class="fg-sub"><span>${bf$("nerves")}</span><span id="bfNn"></span><span class="fg-rounds"><u></u><u></u></span></div></div>
      </div>
      <div class="fg-mid"><b class="bf-time" id="bfT"></b><small class="fg-stage" id="bfStage"></small><em class="bf-pips" id="bfPhase"><i></i><i></i><i></i></em></div>
      <div class="fg-side fg-boss">
        <div class="fg-col"><b class="fg-name">${escapeHtml(info.fullName)}</b>
          <div class="fg-bar"><i class="fg-lag" id="bfPl"></i><i class="fg-fill" id="bfP"></i><u style="right:50%"></u><u style="right:25%"></u></div>
          <div class="fg-sub"><span class="fg-rounds"><u></u><u></u></span><span id="bfPn"></span><span>${bf$("patience")}</span></div>
          <div class="fg-sp"><small>${bf$("pleased")}</small><div class="bf-sp" id="bfSpW"><i id="bfS"></i></div></div></div>
        <span class="fg-face">${bossSVG(info.id, true, c)}</span>
      </div>
    </div>
    <div class="bf-rh bf-el" id="bfRh"><span>${bf$("rhythm")}</span><i><s id="bfRhI"></s></i></div>
    <div class="bf-warn bf-el" id="bfWarn" hidden><b>!</b><span id="bfWarnT"></span></div>
    <div class="bf-arena bf-el" id="bfArena" hidden><div class="bf-cage" id="bfCage"><b class="bf-plate" id="bfPlate"></b><i class="bf-timer"><s id="bfTm"></s></i><canvas id="bfCv"></canvas></div><small class="bf-tip" id="bfTip"></small></div>
    <b class="bf-banner bf-el" id="bfBanner" hidden></b><i class="bf-flash bf-el" id="bfFlash"></i>`);
  o.classList.add("bf2");
  document.body.classList.add("bf2-on");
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
const bfUp = () => clamp(1 + 0.2 * Math.log2(Math.max(1, D.clickPower)), 1, 3);   // сила игрока: ×1…3 (раньше потолок ×1,4)
const bfTough = () => (BF ? 1 + 0.3 * Math.min(BF.c, 5) : 1);    // терпение растёт до V круга и дальше не душит урон (раньше росло бесконечно)
const bfClickDmg = () => Math.max(1, Math.round(22 * bfUp() / bfTough()));   // 1.84: отчёт — короткая фаза раунда, удар сильнее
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
// ---------- 1.84: раунд = запись с камеры → ответ → проверка → отчёт ----------
// 1.92: живой склад — сначала разбирается то, что ты реально натворил за смену (state.slips), и время на записи настоящее.
// Нет промахов — случай из темы начальника, как раньше (кроме live-случаев: их без настоящего промаха не бывает).
function bfCase(info) {
  const all = BF_CASES[info.id] || BF_CASES.norbid;
  const slips = (state.slips || []).filter(s => !s.used && all.some(k => k.id === s.id) && !BF.used.includes(s.id));
  if (slips.length) {
    const s = slips[slips.length - 1];       // самый свежий промах
    s.used = true;
    BF.used.push(s.id);
    return { ...all.find(k => k.id === s.id), source: "patrol", time: s.time };
  }
  const base = all.filter(k => !k.live), pool = base.filter(k => !BF.used.includes(k.id));
  const k = pick(pool.length ? pool : base);
  BF.used.push(k.id);
  return { ...k, source: "random" };
}
// Промах на смене: начальник его запомнит (камеры всё пишут). id — запись из ACCUSE. Не чаще раза в 40 с на один вид.
const LIVE = { last: {}, lastScan: 0 };
function slip(id) {
  if (!state.slips) state.slips = [];
  const now = performance.now();
  if (boss.active || now - (LIVE.last[id] || -1e9) < 40000) return;
  LIVE.last[id] = now;
  const m = (SHIFT_START + state.shiftSeconds) % 1440;
  state.slips.push({ id, time: `${pad(Math.floor(m / 60))}:${pad(m % 60)}:${pad(Math.floor(rand(0, 60)))}` });
  if (state.slips.length > 8) state.slips.shift();
  if (state.slips.filter(s => !s.used).length === 1) log(t("bf_slip_log"), "EVENT");   // первый промах — подсказка в журнале
}
// Долго не сканируешь на своём участке — «телефон на линии»
setInterval(() => {
  if (!LIVE.lastScan || state.role !== "scan" || boss.active || brk || briefing || outro || document.hidden) { LIVE.lastScan = LIVE.lastScan && performance.now(); return; }
  if (performance.now() - LIVE.lastScan > 60000) { slip("phone"); LIVE.lastScan = performance.now(); }
}, 5000);
function bfRoundStart() {
  if (!BF || !boss.active) return;
  state.bossHp = BF_MAX;
  BF.nerves = BF.maxN;
  BF.barP = BF.barN = undefined;            // полоски снова полные, без белого стекания
  BF.heat = 0; BF.mod = null;
  BF.stage = "clip";
  BF.kase = bfCase(BF.info);
  boss.weakUntil = 0; actor.classList.remove("weak");
  setMood(BF.anger >= 2 ? "angry" : "smug");
  bfHud(performance.now());
  office.timers.push(setTimeout(() => { if (BF && boss.active && BF.stage === "clip") startAccuse(BF.info, BF.kase.id, BF.kase.source === "patrol" && BF.kase.time); }, 250));
}
// ответ на запись: урон, «Доволен», злость и то, какой будет проверка
function bfVerdict(key) {
  if (!BF) return;
  const sp = { 3: 34, 2: 22, 1: 10, 0: 0, "-1": -10, "-2": -20, to: -12 }[key] || 0;
  BF.spare = clamp(BF.spare + (sp > 0 ? sp / bfTough() : sp), 0, 100);
  const [dmg, durK, mAdd, anger, extra] = BF_ANS[key];
  BF.mod = { durK, mAdd, extra, key };
  const p = scenePoint($("bossBody"), 0.12);
  if (dmg) {
    const d = Math.round(dmg * bfUp() / bfTough());
    setMood("worried");
    throwReport(() => hitFx(d, "good"));
    sfx(dmg >= 220 ? "win" : "rush");
    damageBoss(d);
    if (durK < 1) sceneNum(bf$("goodNote"), p.x, p.y + 30, "good");
  } else {
    setMood(anger ? "angry" : "smug");
    sfx(anger ? "fail" : "block");
    if (extra) sceneNum(bf$("lieNote"), p.x, p.y + 30, "bad");
  }
  if (anger) bfAnger(anger);
  bfHud(performance.now());
  office.timers.push(setTimeout(() => {
    if (!BF || !boss.active || BF.stage !== "clip") return;
    $("ofScreen").hidden = true;
    closeDialog();
    BF.stage = "test";
    const k = BF.kase, pats = [k.test];
    if (BF.mod.extra && k.lie !== k.test) pats.push(k.lie);
    bfDodge(pats);
  }, reduceMotion ? 500 : 1500));
}
// злость — из-за вранья и тишины, а не из-за полоски: проверки жёстче, лицо злее
function bfAnger(n) {
  const was = BF.anger;
  BF.anger = Math.min(4, BF.anger + n);
  const o = $("office");
  o.classList.toggle("bf-p2", BF.anger >= 2);
  o.classList.toggle("bf-p3", BF.anger >= 4);
  $("bfPhase").querySelectorAll("i").forEach((e, i) => e.classList.toggle("on", i < Math.min(3, BF.anger)));
  if (BF.anger >= 2) actor.classList.add("rage");
  if (was < 2 && BF.anger >= 2) { bfBanner(bf$("angry", { b: BF.info.name })); sfx("alarm"); bossSay(bossLine(BF.info, "rage"), 1800); }
  else if (was < 4 && BF.anger >= 4) { bfBanner(bf$("furious", { b: BF.info.name })); sfx("alarm"); }
}
// отчёт: несколько секунд ритмичных кликов — единственное время, когда отчёты бьют
function bfReport() {
  if (!BF || !boss.active || BF.stage !== "test") return;
  const now = performance.now(), dur = BF_REPORT[Math.min(2, BF.c)] * 1000;
  BF.stage = "report";
  BF.reportEnd = now + dur;
  BF.winAt = now + dur * rand(0.25, 0.5);                 // один раз за отчёт начальник отвлекается — окно ×3
  BF.heat = 0;
  $("office").classList.add("bf-reporting");
  const o = $("office");
  o.querySelector(".fg-call")?.remove();
  o.insertAdjacentHTML("beforeend", `<b class="fg-call go rep">${escapeHtml(bf$("report"))}</b>`);
  setTimeout(() => o.querySelector(".fg-call.rep")?.remove(), 900);
  sfx("go");
  bfHud(now);
}
const bfCanHit = () => !!(BF && BF.stage === "report" && !BF.over);
// раунд выигран: терпение кончилось (зовётся из damageBoss)
function bfRoundWon() {
  if (!BF || BF.stage === "end" || BF.stage === "finisher" || BF.over) return;
  BF.stage = "end";
  BF.wins[0]++;
  bfRoundEndFx(true);
  office.timers.push(setTimeout(() => { if (BF && boss.active) (BF.wins[0] >= 2 ? bfFinisher() : bfNextRound()); }, reduceMotion ? 600 : 1800));
}
function bfRoundLost(why) {
  if (!BF || BF.stage === "end" || BF.over) return;
  BF.stage = "end";
  BF.lastWhy = why;
  BF.wins[1]++;
  bfRoundEndFx(false, why);
  office.timers.push(setTimeout(() => { if (BF && boss.active) (BF.wins[1] >= 2 ? bfLose(why) : bfNextRound()); }, reduceMotion ? 600 : 2000));
}
function bfRoundEndFx(won, why) {
  const o = $("office");
  o.classList.remove("bf-reporting");
  boss.weakUntil = 0; actor.classList.remove("weak");
  closeDialog(); $("ofScreen").hidden = true;
  const side = won ? ".fg-me" : ".fg-boss", u = $("bfHud").querySelectorAll(`${side} .fg-rounds u`);
  const n = BF.wins[won ? 0 : 1] - 1;
  if (u[n]) { u[n].classList.add("won"); restartClass(u[n], "pop"); }
  o.querySelector(".fg-call")?.remove();
  o.insertAdjacentHTML("beforeend", `<b class="fg-call ${won ? "you" : "lost"}">${escapeHtml(won ? bf$("roundYou") : bf$("roundBoss", { b: BF.info.name }))}${!won && why ? `<small>${escapeHtml(bf$(why === "nerves" ? "failNerves" : "failReport"))}</small>` : ""}</b>`);
  setTimeout(() => o.querySelector(".fg-call.you, .fg-call.lost")?.remove(), 1700);
  setMood(won ? "beaten" : "smug");
  if (!won) bossSay(pick(BF.info.lines.win), 1800);
  sfx(won ? "win" : "ko");
  bfHud(performance.now());
}
function bfNextRound() {
  BF.round++;
  BF.stage = "intro";
  bfRoundCall(BF.round);
}
// ---------- 1.84: добивание — «ПОДПИШИ ОТЧЁТ!»: дожать или договориться ----------
function bfFinisher() {
  BF.stage = "finisher";
  boss.intro = true;                                    // часы стоят, отчёты не летят
  setMood("worried");
  const ok = BF.spare >= 50, o = $("office");
  o.insertAdjacentHTML("beforeend", `<div class="fg-fin bf-el" id="bfFin">
    <b class="fg-fin-t">${escapeHtml(bf$("fin"))}</b>
    <div class="fg-sheet"><i></i><i></i><i></i><i></i><em id="bfStamp">${escapeHtml(bf$("signed"))}</em></div>
    <div class="fg-fin-btns"><button type="button" class="fg-push" id="bfPush"><kbd>1</kbd>${escapeHtml(bf$("finPush"))}</button>
    <button type="button" class="fg-dealb" id="bfDeal"${ok ? "" : " disabled"}><kbd>2</kbd>${escapeHtml(bf$("finDeal"))}${ok ? "" : `<small>${escapeHtml(bf$("finNeed", { n: Math.floor(BF.spare) }))}</small>`}</button></div>
    <i class="fg-fin-bar"><s></s></i></div>`);
  $("bfPush").addEventListener("click", bfFinish);
  $("bfDeal").addEventListener("click", bfSpare);
  sfx("round");
  BF.finTimer = setTimeout(bfFinish, reduceMotion ? 4000 : 7000);          // не выбрал — дожимаешь
}
function bfFinish() {
  if (!BF || BF.stage !== "finisher") return;
  BF.stage = "over"; clearTimeout(BF.finTimer);
  const fin = $("bfFin");
  fin.classList.add("signed");
  setMood("beaten");
  sfx("vs");
  setTimeout(() => { if (boss.active) { boss.intro = false; winBoss(1); } }, reduceMotion ? 300 : 1100);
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
  bfBar("P", clamp(hp / BF_MAX * 100, 0, 100));
  $("bfPn").textContent = `${Math.ceil(hp / 10)}%`;
  $("bfS").style.width = `${BF.spare}%`;
  bfBar("N", BF.nerves / BF.maxN * 100);
  $("bfNn").textContent = `${BF.nerves}/${BF.maxN}`;
  const T = $("bfT"), d = office.dlg;
  let left = null, stage = BF.stage;
  if (BF.stage === "report") left = Math.max(0, Math.ceil((BF.reportEnd - now) / 1000));
  else if (d && d.phase === "choose" && d.t0) { left = Math.max(0, Math.ceil((d.t0 + d.time - now) / 1000)); stage = "answer"; }
  T.textContent = left === null ? "·" : `${left}`; T.classList.toggle("low", left !== null && left <= 3);
  const st = $("bfStage"), stT = ["clip", "answer", "test", "report"].includes(stage) ? bf$("stage_" + stage) : `${bf$("round", { n: BF.round })}`;
  if (st.textContent !== stT) st.textContent = stT;
  const h = bfHeatNow(now);
  $("bfRhI").style.width = `${clamp(h / 7 * 100, 0, 100)}%`;
  $("bfRh").className = `bf-rh bf-el ${h > 5 ? "hot" : h > 3 ? "warm" : ""}`;
  $("bfSpW").classList.toggle("full", BF.spare >= 50);
}
// 1.83: полоска как в файтинге — урон сначала белеет, потом белый кусок медленно стекает
function bfBar(k, pct) {
  const prev = BF["bar" + k];
  if (prev === pct) return;
  BF["bar" + k] = pct;
  const fill = $("bf" + k), lag = $("bf" + k + "l");
  fill.style.width = `${pct}%`;
  if (prev === undefined || pct > prev) { lag.classList.remove("drain"); lag.style.width = `${pct}%`; return; }
  lag.classList.remove("drain"); void lag.offsetWidth; lag.classList.add("drain");
  lag.style.width = `${pct}%`;
  if (k === "N") restartClass($("bfHud").querySelector(".fg-me"), "hit");
}
function bfBanner(text) {
  const b = $("bfBanner"); b.textContent = text; b.hidden = false; restartClass(b, "pop");
  setTimeout(() => { if (BF) b.hidden = true; }, 1700);
}

// 1.83: проигрыш — экран темнеет, довольный начальник, «ПРОВЕРКА ПРОВАЛЕНА», потом старый failBoss()
function bfLose(why) {
  BF.over = true;
  boss.intro = true;                                     // часы боя стоят
  setMood("smug");
  bossSay(pick(BF.info.lines.win), 2400);
  const o = $("office");
  o.insertAdjacentHTML("beforeend", `<div class="fg-lose bf-el"><span class="fg-lose-face">${bossSVG(BF.info.id, true, BF.c)}</span><b>${escapeHtml(bf$("failed"))}</b><small>${escapeHtml(bf$(why === "nerves" ? "failNerves" : "failReport"))}</small></div>`);
  o.querySelector(".fg-lose .boss-svg")?.setAttribute("data-mood", "smug");
  sfx("ko");
  setTimeout(() => { if (boss.active) { boss.intro = false; failBoss(); } }, reduceMotion ? 900 : 2600);
}

// вызывается из bossTick: следит за отчётом, окном «отвлёкся» и концом раунда
function bfTick(now) {
  if (!BF) return;
  const info = BF.info;
  bfHud(now);
  if (BF.dodge || BF.over || BF.stage !== "report") return;
  if (boss.weakUntil && now >= boss.weakUntil) { boss.weakUntil = 0; actor.classList.remove("weak"); updateActorHud(); requestRender(); }
  if (BF.winAt && now >= BF.winAt) { BF.winAt = 0; bossWeak(info); }
  if (now >= BF.reportEnd) { bfRoundLost("report"); return; }
  if (now >= (BF.talkAt || 0) && now >= boss.bubbleUntil && !boss.weakUntil) { bossSay(pick(info.lines.idle), 1500); BF.talkAt = now + rand(3500, 5000); }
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
  const mod = BF.mod || { durK: 1, mAdd: 0 };
  const X = { c: BF.c, raged: BF.anger >= 2 };
  const m = Math.max(0.75, 1 + 0.15 * BF.c + 0.08 * BF.anger + mod.mAdd);
  const dur = (4.2 + 0.4 * BF.c) * mod.durK;
  const soul = { x: W / 2 - 4, y: H / 2 - 3, w: 8, h: 7, inv: 0, moved: false, px: 0, py: 0 };
  d.soul = soul; d.S = S; d.phase = "run"; X.soul = soul;
  d.bul = []; d.caught = 0;
  const bul = d.bul, ev = [];
  pats.forEach(p => BF_ATK[p](ev, bul, W, H, m, dur, pats.length > 1, X));
  ev.sort((a, b) => a.at - b.at);
  const dmgN = 3 + BF.c + (BF.anger >= 4 ? 1 : 0);
  X.sorted = () => { d.caught++; sfx("tick"); };
  X.wrong = () => { if (soul.inv > 0) return; d.hits++; bfHurtN(dmgN); sfx("fail"); soul.inv = 0.9; };
  X.drop = () => { d.hits++; bfHurtN(Math.max(2, dmgN - 1)); sfx("hit"); };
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
  if (BF.nerves <= 0) { sceneNum(bf$("nervesOut"), p.x, p.y - 14, "bad"); bfRoundLost("nerves"); return; }
  if (d.caught) {                                    // пойманные / разложенные пачки бьют в любом случае
    const bonus = Math.round(30 * d.caught * bfUp() / bfTough());
    BF.spare = clamp(BF.spare + 1.5 * d.caught, 0, 100);
    sceneNum(bf$("caught", { n: d.caught }), p.x, p.y - 54, "good");
    damageBoss(bonus);
    if (!boss.active || BF.stage !== "test") return;
  }
  if (!d.hits) {                                     // чисто: контратака и плюс к «Доволен»
    const dmg = Math.round(220 * bfUp() / bfTough());
    BF.spare = clamp(BF.spare + 12 / bfTough(), 0, 100);
    setMood("worried");
    throwReport(() => hitFx(dmg, "good"));
    sceneNum(bf$("clean", { n: dmg }), p.x, p.y - 34, "good");
    sfx("win");
    damageBoss(dmg);
    if (!boss.active || BF.stage !== "test") return;
  } else {                                           // попали: начальник доволен собой и успокаивается
    const heal = 50 * d.hits;
    state.bossHp = Math.min(BF_MAX, state.bossHp + heal);
    setMood("smug");
    sceneNum(bf$("calm", { n: Math.round(heal / 10) + "%" }), p.x, p.y - 14, "bad");
    updateActorHud();
  }
  bfHud(performance.now());
  requestRender();
  office.timers.push(setTimeout(bfReport, reduceMotion ? 300 : 800));
}
function bfDrawSoul(ctx, s) {
  const x = Math.round(s.x), y = Math.round(s.y);
  ctx.fillStyle = "#3d070d"; ctx.fillRect(x, y, 8, 7);
  ctx.fillStyle = "#dc0032"; ctx.fillRect(x + 1, y + 1, 6, 5);
  ctx.fillStyle = "#ff5a6e"; ctx.fillRect(x + 1, y + 1, 6, 1);
  ctx.fillStyle = "#f2f2ee"; ctx.fillRect(x + 3, y + 1, 2, 5);
}
function bfSpare() {
  if (!BF || BF.stage !== "finisher" || BF.spare < 50 || !boss.active) return;
  BF.stage = "over"; clearTimeout(BF.finTimer);
  boss.intro = false;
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
  if (BF && BF.stage === "finisher" && !e.repeat) {
    if (e.code === "Digit1" || e.code === "Numpad1" || e.code === "Enter") { e.preventDefault(); e.stopPropagation(); bfFinish(); }
    else if (e.code === "Digit2" || e.code === "Numpad2") { e.preventDefault(); e.stopPropagation(); bfSpare(); }
    return;
  }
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
  },
  // 1.84 «бросок посылки»: начальник кидает пачки по дуге — лови все, упавшая на пол = ошибка
  catch(ev, bul, W, H, m, dur, combo, X) {
    for (let at = 0.35; at < dur - 1.1; at += (combo ? 0.95 : 0.6) / m) ev.push({ at, fn: t0 => {
      const left = Math.random() < 0.5, w = 9, h = 7, warn = 0.4;
      const y0 = 8 + Math.random() * 30, vx0 = (left ? 1 : -1) * (36 + Math.random() * 26) * m, vy0 = -(22 + Math.random() * 24) * m, g = 70 * m;
      bul.push({ x: left ? -w : W, y: y0, vx: vx0, vy: vy0, good: true, dead: false, tn: t0,
        upd(t, dt) { this.tn = t; if (t - t0 < warn) return; this.vy += g * dt; this.x += this.vx * dt; this.y += this.vy * dt;
          if (this.x < -w - 2 || this.x > W + 2) this.dead = true;
          if (this.y > H - h) { this.dead = true; if (X.drop) X.drop(); } },
        draw(c, t) {
          if (t - t0 < warn) { if (blink(t)) { c.fillStyle = "#5ee07a"; c.fillRect(left ? 1 : W - 4, Math.round(y0), 3, 3); } return; }
          const Xp = Math.round(this.x), Y = Math.round(this.y);
          c.fillStyle = "#3a2716"; c.fillRect(Xp, Y, w, h); c.fillStyle = "#b8874f"; c.fillRect(Xp + 1, Y + 1, w - 2, h - 2);
          c.fillStyle = "#d9b07a"; c.fillRect(Xp + 3, Y + 1, 2, h - 2);
          c.fillStyle = "#dc0032"; c.fillRect(Xp + 1, Y + 1, 2, 2);
          if (this.y > H - 22 && blink(t)) { c.fillStyle = "#ff3344"; c.fillRect(Xp + 3, H - 2, 3, 2); }   // сейчас упадёт
        },
        hit(s) { return this.tn - t0 >= warn && ovl(s, this.x, this.y, w, h); } });
    } });
  },
  // 1.84 «не та града»: возьми пачку (коснись) и отнеси в граду её цвета внизу; не туда — ошибка; летят «срочные» планшеты
  sort(ev, bul, W, H, m, dur, combo, X) {
    const cols = ["#dc0032", "#ffd23a", "#3f7bd8"], bw = W / 3, bh = 13;
    ev.push({ at: 0, fn: () => bul.push({ dead: false, hit: () => false,
      upd() {
        const s = X.soul, c = X.carry;
        if (!c || !s || s.y + s.h < H - bh + 2) return;
        const zone = clamp(Math.floor((s.x + 4) / bw), 0, 2);
        c.dead = true; X.carry = null;
        if (zone === c.col) X.sorted(); else X.wrong();
        this.flash = { zone, ok: zone === c.col, t: performance.now() };
      },
      draw(c) {
        for (let i = 0; i < 3; i++) {
          const x = Math.round(i * bw);
          c.fillStyle = "#2a2f34"; c.fillRect(x + 1, H - bh, Math.round(bw) - 2, bh);
          c.fillStyle = cols[i]; c.fillRect(x + 1, H - bh, Math.round(bw) - 2, 3);
          c.fillStyle = "#1a1d20"; for (let k = x + 4; k < x + bw - 2; k += 5) c.fillRect(k, H - bh + 4, 1, bh - 4);   // сетка грады
        }
        const f = this.flash;
        if (f && performance.now() - f.t < 300) { c.fillStyle = f.ok ? "rgba(94,224,122,.5)" : "rgba(255,51,68,.55)"; c.fillRect(Math.round(f.zone * bw) + 1, H - bh, Math.round(bw) - 2, bh); }
      } }) });
    for (let at = 0.3; at < dur - 1.2; at += (combo ? 1.2 : 0.75) / m) ev.push({ at, fn: () => {
      const col = Math.floor(Math.random() * 3), w = 9, h = 7;
      bul.push({ x: 6 + Math.random() * (W - 20), y: -h, col, dead: false, carried: false, land: 0,
        upd(t, dt) {
          const s = X.soul;
          if (this.carried) { this.x = s.x - 0.5; this.y = s.y - h + 1; return; }
          if (!X.carry && s && ovl(s, this.x, this.y, w, h)) { this.carried = true; X.carry = this; sfx("count"); return; }
          if (this.y < H - bh - h - 1) this.y += 14 * m * dt; else if (!this.land) this.land = t; else if (t - this.land > 1.4) this.dead = true;
        },
        draw(c, t) {
          if (this.land && blink(t)) return;
          const Xp = Math.round(this.x), Y = Math.round(this.y);
          c.fillStyle = "#3a2716"; c.fillRect(Xp, Y, w, h); c.fillStyle = "#b8874f"; c.fillRect(Xp + 1, Y + 1, w - 2, h - 2);
          c.fillStyle = cols[col]; c.fillRect(Xp + 2, Y + 2, 5, 3);
        },
        hit: () => false });
    } });
    for (let at = 1.0; at < dur - 0.8; at += (combo ? 2.2 : 1.5) / m) ev.push({ at, fn: t0 => {   // «срочно!» — красный планшет поперёк
      const left = Math.random() < 0.5, y = 10 + Math.random() * (H - bh - 26), v = (left ? 1 : -1) * 44 * m, w = 7, h = 9, warn = 0.45;
      bul.push({ x: left ? -w : W, dead: false, tn: t0,
        upd(t, dt) { this.tn = t; if (t - t0 < warn) return; this.x += v * dt; if (this.x < -w - 2 || this.x > W + 2) this.dead = true; },
        draw(c, t) {
          if (t - t0 < warn) { if (blink(t)) { c.fillStyle = "#ff3344"; c.fillRect(left ? 1 : W - 4, Math.round(y + 3), 3, 3); } return; }
          const Xp = Math.round(this.x); c.fillStyle = "#3a2716"; c.fillRect(Xp, y, w, h); c.fillStyle = "#8a6136"; c.fillRect(Xp + 1, y + 1, w - 2, h - 2);
          c.fillStyle = "#e0233b"; c.fillRect(Xp + 2, y + 3, 3, 3);
        },
        hit(s) { return this.tn - t0 >= warn && ovl(s, this.x, y, w, h); } });
    } });
  }
};
