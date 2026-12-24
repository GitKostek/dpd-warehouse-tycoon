"use strict";
// 2.1: от старого боя здесь остались боевая музыка и «живой склад» (промахи смены, которые начальник припомнит).
// Сам бой — game/14-fight.js.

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
  const hot = typeof FT !== "undefined" && FT && (FT.rage || FT.fury);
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
