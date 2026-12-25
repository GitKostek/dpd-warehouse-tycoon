/* DPD Warehouse Tycoon — game/07-sound-outro.js (7/10): звук склада, после смены (улица, бус), ошибки, «поделиться», курьеры 05:30.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ======================================================================
 * Warehouse sound: one output with volume, ambience layers, sound effects
 * ==================================================================== */
// Общий выход: громкость из настроек + мягкий компрессор, чтобы ничего не хрипело.
let outGain = null;
const vol = () => { const v = Number(state.volume); return Number.isFinite(v) ? clamp(v, 0, 1) : 0.8; };
function out() {
  const a = audio();
  if (!a) return null;
  if (!outGain || outGain.context !== a) {
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4;
    comp.attack.value = 0.004; comp.release.value = 0.25;
    outGain = a.createGain();
    outGain.gain.value = vol();
    outGain.connect(comp).connect(a.destination);
  }
  return outGain;
}
function setVolume(v) {
  state.volume = clamp(v, 0, 1);
  if (outGain) outGain.gain.setTargetAtTime(vol(), outGain.context.currentTime, 0.05);
}
let whiteBuf = null, brownBuf = null;
function buffers(a) {
  if (whiteBuf && whiteBuf.sampleRate === a.sampleRate) return;
  const n = a.sampleRate * 2;
  whiteBuf = a.createBuffer(1, n, a.sampleRate);
  brownBuf = a.createBuffer(1, n * 2, a.sampleRate);
  const w = whiteBuf.getChannelData(0);
  for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
  const b = brownBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < b.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
}
function noiseSrc(a, brown) {
  const s = a.createBufferSource();
  s.buffer = brown ? brownBuf : whiteBuf;
  s.loop = true;
  return s;
}
function panned(a, node, pan) {
  if (pan === undefined || !a.createStereoPanner) return node;
  const p = a.createStereoPanner();
  p.pan.value = clamp(pan, -1, 1);
  return node.connect(p);
}
// Короткий шумовой удар: картон, щелчок, хруст снега, шипение рации.
function nb(start, dur, peak, type, freq, q = 1, o = {}) {
  const a = audio(), dst = out();
  if (!a || !dst) return;
  buffers(a);
  const t = a.currentTime + start;
  const s = noiseSrc(a, o.brown), f = a.createBiquadFilter(), g = a.createGain();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + (o.attack || 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  panned(a, s.connect(f).connect(g), o.pan).connect(dst);
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.05);
}
// Тон с панорамой (tone() из старой части игры звучит по центру).
function pt(freq, start, dur, type, v, pan, slideTo) {
  const a = audio(), dst = out();
  if (!a || !dst) return;
  const t = a.currentTime + start;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  panned(a, o.connect(g), pan).connect(dst);
  o.start(t);
  o.stop(t + dur + 0.03);
}
// Что-то похожее на голос: пила через полосовой фильтр (водила ворчит, рация бубнит).
function voice(start, f0, f1, dur, formant, v, pan) {
  const a = audio(), dst = out();
  if (!a || !dst) return;
  const t = a.currentTime + start;
  const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  f.type = "bandpass"; f.frequency.value = formant; f.Q.value = 4;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.03);
  g.gain.setValueAtTime(v, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  panned(a, o.connect(f).connect(g), pan).connect(dst);
  o.start(t);
  o.stop(t + dur + 0.03);
}
const side = () => rand(-0.75, 0.75);
const SND = {
  drop: () => { nb(0, 0.08, 0.16, "lowpass", 380, 0.7, { pan: rand(-0.4, 0.4) }); },
  whoosh: () => nb(0, 0.16, 0.035, "bandpass", 700, 1.3, { to: 2600, pan: rand(-0.3, 0.3) }),
  horn: () => { [0, 0.36].forEach(t0 => { pt(392, t0, 0.28, "square", 0.02, 0); pt(494, t0, 0.28, "square", 0.015, 0); }); },
  hiss: () => { nb(0, 0.4, 0.016, "highpass", 3200, 0.7); pt(70, 0, 0.4, "sawtooth", 0.008, 0, 96); },
  rattle: () => {
    const p = rand(-0.3, 0.3);
    nb(0, 1.1, 0.035, "lowpass", 260, 0.8, { brown: true, pan: p });
    for (let i = 0; i < 14; i++) nb(i * 0.07 + rand(0, 0.02), 0.03, 0.032, "bandpass", rand(1900, 2700), 3, { pan: p });
  },
  shutterUp: () => {
    pt(62, 0, 0.95, "sawtooth", 0.018, 0, 84);
    for (let i = 0; i < 15; i++) nb(i * 0.058, 0.025, 0.02, "bandpass", 1700, 4);
  },
  shutterDown: () => {
    pt(84, 0, 0.8, "sawtooth", 0.016, 0, 60);
    for (let i = 0; i < 12; i++) nb(i * 0.06, 0.025, 0.018, "bandpass", 1500, 4);
    nb(0.78, 0.18, 0.06, "lowpass", 320, 0.8);
  },
  forklift: () => {
    const p = side(), n = 3 + Math.floor(rand(0, 3));
    for (let i = 0; i < n; i++) pt(1046, i * 0.5, 0.26, "square", 0.018, p);
  },
  radio: () => {
    const p = side();
    nb(0, 0.12, 0.018, "highpass", 2600, 0.7, { pan: p });
    let tt = 0.14;
    const n = 5 + Math.floor(rand(0, 5));
    for (let i = 0; i < n; i++) {
      const d = rand(0.07, 0.17);
      voice(tt, rand(150, 220), rand(130, 240), d, rand(1100, 1600), 0.022, p);
      nb(tt, d, 0.008, "bandpass", 1400, 1.5, { pan: p });
      tt += d + rand(0.01, 0.06);
    }
    nb(tt + 0.02, 0.2, 0.018, "highpass", 2600, 0.7, { pan: p });
  },
  clang: () => {
    const p = side();
    nb(0, 0.2, 0.05, "lowpass", 140, 0.7, { brown: true, pan: p });
    [523, 1347, 2210, 3170].forEach((f, i) => pt(f * rand(0.97, 1.03), 0.005, 1.2 - i * 0.2, "sine", 0.012 / (i + 1), p));
  },
  botScan: () => pt(1850, 0, 0.05, "square", 0.012, side()),
  buzzer: () => { pt(196, 0, 1.1, "square", 0.02, 0); pt(233, 0, 1.1, "square", 0.014, 0); },
  ding: () => { pt(1568, 0, 1.1, "sine", 0.03, -0.6); pt(2093, 0, 0.8, "sine", 0.012, -0.6); },
  chair: () => nb(0, 0.32, 0.12, "bandpass", 650, 5, { to: 1150, pan: side() }),
  kettle: () => { nb(0, 2.2, 0.012, "bandpass", 3200, 2, { attack: 1.2, pan: -0.7 }); pt(980, 1.9, 0.08, "square", 0.01, -0.7); },
  vend: () => {
    pt(2637, 0, 0.06, "square", 0.02); pt(3520, 0.05, 0.08, "triangle", 0.02);
    pt(84, 0.2, 0.75, "sawtooth", 0.022, 0, 96);
    nb(0.98, 0.1, 0.08, "lowpass", 320, 0.8);
    nb(1.0, 0.05, 0.03, "bandpass", 1600, 2);
  },
  rustle: () => { for (let i = 0; i < 6; i++) nb(i * 0.07 + rand(0, 0.03), 0.07, 0.02, "highpass", 2800, 0.8); },
  step: () => nb(0, 0.05, 0.14, "lowpass", 520, 0.8),
  crunch: () => { nb(0, 0.08, 0.09, "bandpass", rand(1500, 2100), 1.2, { pan: rand(-0.5, 0.5) }); nb(0.01, 0.06, 0.05, "lowpass", 420, 0.7); },
  car: () => {
    const a = audio(), dst = out();
    if (!a || !dst) return;
    buffers(a);
    const t = a.currentTime, dur = 3;
    const s = noiseSrc(a, true), f = a.createBiquadFilter(), g = a.createGain();
    f.type = "lowpass"; f.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + dur / 2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = s.connect(f).connect(g);
    if (a.createStereoPanner) {
      const p = a.createStereoPanner();
      const dir = Math.random() < 0.5 ? -1 : 1;
      p.pan.setValueAtTime(-0.9 * dir, t);
      p.pan.linearRampToValueAtTime(0.9 * dir, t + dur);
      node = node.connect(p);
    }
    node.connect(dst);
    s.start(t); s.stop(t + dur + 0.05);
  },
  doorSlide: () => { nb(0, 0.45, 0.12, "bandpass", 420, 1.2, { to: 1200 }); nb(0.42, 0.08, 0.1, "lowpass", 600, 0.8); },
  slam: () => { pt(72, 0, 0.3, "sine", 0.14, 0, 42); nb(0, 0.14, 0.09, "lowpass", 900, 0.8); },
  grumble: () => {
    const base = rand(95, 120);
    let tt = 0;
    const n = 2 + Math.floor(rand(0, 3));
    for (let i = 0; i < n; i++) {
      const d = rand(0.1, 0.22);
      voice(tt, base * rand(1, 1.35), base * rand(0.8, 1.1), d, rand(550, 850), 0.08, -0.2);
      tt += d + 0.03;
    }
  }
};
// Звуки обстановки (фон) зависят ещё и от переключателя «Фон склада».
function asfx(name) {
  if (!state.sound || !state.ambience || document.hidden || office.on) return;   // в бою склад не слышно
  try { SND[name] && SND[name](); } catch (e) { /* audio is optional */ }
}
function xsfx(name) {
  if (!state.sound || document.hidden || office.on) return;
  try { SND[name] && SND[name](); } catch (e) { /* audio is optional */ }
}
let lastDropAt = 0;
function dropSound() {
  const now = performance.now();
  if (now - lastDropAt < 220) return;
  lastDropAt = now;
  asfx("drop");
}

// Дизель буса: тихий холостой ход, газ при отъезде.
let engine = null;
function engineStart() {
  if (!state.sound || engine) return;
  const a = audio(), dst = out();
  if (!a || !dst) return;
  const t = a.currentTime;
  const o1 = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), knock = a.createOscillator(), kd = a.createGain(), am = a.createGain();
  o1.type = "sawtooth"; o1.frequency.setValueAtTime(58, t); o1.frequency.exponentialRampToValueAtTime(36, t + 2.6);
  o2.type = "square"; o2.frequency.setValueAtTime(116, t); o2.frequency.exponentialRampToValueAtTime(72, t + 2.6);
  f.type = "lowpass"; f.frequency.value = 260;
  knock.frequency.value = 12; kd.gain.value = 0.35; am.gain.value = 0.65;
  knock.connect(kd).connect(am.gain);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.022, t + 0.8);
  o1.connect(f); o2.connect(f);
  f.connect(am).connect(g).connect(dst);
  [o1, o2, knock].forEach(o => o.start(t));
  engine = { o1, o2, knock, g, f };
}
function engineRev() {
  if (!engine) return;
  const a = engine.g.context, t = a.currentTime;
  engine.o1.frequency.cancelScheduledValues(t);
  engine.o2.frequency.cancelScheduledValues(t);
  engine.o1.frequency.setTargetAtTime(64, t, 0.5);
  engine.o2.frequency.setTargetAtTime(128, t, 0.5);
  engine.f.frequency.setTargetAtTime(520, t, 0.4);
  engine.g.gain.setTargetAtTime(0.034, t, 0.3);
}
function engineStop(fade = 1.2) {
  if (!engine) return;
  const e = engine;
  engine = null;
  const t = e.g.context.currentTime;
  e.g.gain.cancelScheduledValues(t);
  e.g.gain.setTargetAtTime(0.0001, t, fade / 4);
  [e.o1, e.o2, e.knock].forEach(o => { try { o.stop(t + fade + 0.1); } catch (err) { /* already stopped */ } });
}

// Фон: гул зала, лента, кухня, улица. Работает слоями, громкость каждого плавно меняется.
const AMB = { hall: 0.025, belt: 0.017, kitchen: 0.03, outside: 0.035 };
const amb = { a: null, L: null, t: 0, off: 0, next: {} };
function ambBuild(a) {
  buffers(a);
  const dst = out();
  const L = { srcs: [] };
  const bus = () => { const g = a.createGain(); g.gain.value = 0.0001; g.connect(dst); return g; };
  const start = (...nodes) => nodes.forEach(n => { n.start(); L.srcs.push(n); });
  // зал: вентиляция и далёкий гул
  L.hall = bus();
  {
    const s = noiseSrc(a, true), f = a.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 300;
    s.connect(f).connect(L.hall);
    start(s);
  }
  // лента: мотор + дребезг роликов
  L.belt = bus();
  {
    const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = "sawtooth"; o.frequency.value = 49;
    f.type = "lowpass"; f.frequency.value = 150;
    g.gain.value = 0.5;
    o.connect(f).connect(g).connect(L.belt);
    const n = noiseSrc(a, false), bp = a.createBiquadFilter(), am = a.createGain(), lfo = a.createOscillator(), depth = a.createGain();
    bp.type = "bandpass"; bp.frequency.value = 1500; bp.Q.value = 1.4;
    am.gain.value = 0.35; lfo.frequency.value = 9; depth.gain.value = 0.3;
    lfo.connect(depth).connect(am.gain);
    n.connect(bp).connect(am).connect(L.belt);
    start(o, n, lfo);
  }
  // кухня: холодильник и бубнёж за столом
  L.kitchen = bus();
  {
    const o = a.createOscillator(), g = a.createGain();
    o.type = "sine"; o.frequency.value = 100; g.gain.value = 0.18;
    o.connect(g).connect(L.kitchen);
    const n = noiseSrc(a, true), bp = a.createBiquadFilter(), mg = a.createGain();
    bp.type = "bandpass"; bp.frequency.value = 520; bp.Q.value = 0.9; mg.gain.value = 1;
    n.connect(bp).connect(mg).connect(L.kitchen);
    L.murmur = mg;
    start(o, n);
  }
  // улица: ветер
  L.outside = bus();
  {
    const n = noiseSrc(a, false), lp = a.createBiquadFilter(), lfo = a.createOscillator(), d = a.createGain();
    lp.type = "lowpass"; lp.frequency.value = 520; lp.Q.value = 1.5;
    lfo.frequency.value = 0.13; d.gain.value = 280;
    lfo.connect(d).connect(lp.frequency);
    n.connect(lp).connect(L.outside);
    start(n, lfo);
  }
  return L;
}
function ambDestroy() {
  if (!amb.L) return;
  const t = amb.a.currentTime;
  amb.L.srcs.forEach(s => { try { s.stop(t + 0.05); } catch (e) { /* ignore */ } });
  ["hall", "belt", "kitchen", "outside"].forEach(k => { try { amb.L[k].disconnect(); } catch (e) { /* ignore */ } });
  amb.L = null;
}
const ambSet = (g, v, tc = 0.6) => g.gain.setTargetAtTime(Math.max(0.0001, v), g.context.currentTime, tc);
function due(key, now, min, max) {
  if (!amb.next[key]) amb.next[key] = now + rand(min, max) * 1000;
  if (now < amb.next[key]) return false;
  amb.next[key] = now + rand(min, max) * 1000;
  return true;
}
function ambTick(now) {
  if (now < amb.t) return;
  amb.t = now + 300;
  const want = state.sound && state.ambience && !document.hidden && !introActive && !office.on;   // в бою фон склада выключен
  if (!want) {
    if (amb.L) {
      ["hall", "belt", "kitchen", "outside"].forEach(k => ambSet(amb.L[k], 0, 0.15));
      if (!amb.off) amb.off = now;
      else if (now - amb.off > 3000) ambDestroy();
    }
    if (engine && (!state.sound || document.hidden || office.on)) engineStop(0.3);
    return;
  }
  amb.off = 0;
  const a = audio();
  if (!a) return;
  if (!amb.L || amb.a !== a) { ambDestroy(); amb.a = a; amb.L = ambBuild(a); }
  const L = amb.L;
  const kitchenOn = !!brk;
  const place = outro ? "outside" : kitchenOn ? "kitchen" : "hall";
  const beltOn = place === "hall" && D.auto > 0 && !autoPaused() && !brk && !briefing;
  ambSet(L.hall, place === "hall" ? AMB.hall : place === "kitchen" ? AMB.hall * 0.25 : 0);
  ambSet(L.belt, beltOn ? AMB.belt * Math.min(1.3, 0.7 + lvlOf("belt") / 25) : 0);
  ambSet(L.kitchen, place === "kitchen" ? AMB.kitchen : 0);
  ambSet(L.outside, place === "outside" ? AMB.outside : 0);
  if (place === "kitchen") L.murmur.gain.setTargetAtTime(rand(0.35, 1.25), a.currentTime, 0.25);

  // Случайные звуки обстановки.
  if (place === "hall" && !briefing) {
    if (lvlOf("forklift") > 0 && due("fork", now, 20, 45)) asfx("forklift");
    if (due("radio", now, 28, 60)) asfx("radio");
    if (due("clang", now, 35, 75)) asfx("clang");
    if (crew.bots.length && due("bscan", now, 2.5, 6)) asfx("botScan");
  } else if (place === "kitchen") {
    if (due("ding", now, 14, 26)) asfx("ding");
    if (due("chair", now, 8, 16)) asfx("chair");
    if (due("kettle", now, 20, 35)) asfx("kettle");
    if (kw.el && kw.el.classList.contains("walking")) asfx("step");
  } else if (place === "outside") {
    if (due("car", now, 9, 18)) asfx("car");
    if (outro && outro.people.some(p => p.el.classList.contains("walking"))) asfx("crunch");
  }
}

/* ---- After the shift: outside, waiting for the bus, the driver ---- */
let outro = null;
const BUS_STOP = () => (narrow.matches ? 14 : 22);      // где останавливается бус, % слева
const SKIN_HEADS = ["#d6a37c", "#c08a64", "#e3b48f", "#a8714e", "#e8bd98"];
const HAIR_HEADS = ["#2b211b", "#c9a25a", "#17191b", "#5a3b26", "#8d9397", "#3a2a20"];
function buildSnow() {
  const box = $("oSnow");
  if (box.childElementCount) return;
  for (let i = 0; i < 26; i++) {
    const f = document.createElement("i");
    const size = rand(2, 4);
    f.style.cssText = `left:${rand(0, 100).toFixed(1)}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;animation-duration:${rand(6, 11).toFixed(1)}s;animation-delay:${(-rand(0, 11)).toFixed(1)}s`;
    box.appendChild(f);
  }
}
function addHead(win, pressed) {
  const h = document.createElement("i");
  h.className = "ob-head" + (pressed ? " pressed" : "");
  h.style.left = `${rand(18, 82).toFixed(0)}%`;
  h.style.setProperty("--skin", pick(SKIN_HEADS));
  h.style.setProperty("--hair", pick(HAIR_HEADS));
  $(win).appendChild(h);
}
function resetHeads() {
  ["oWin2", "oWin3", "oWinD"].forEach(id => { $(id).innerHTML = ""; });
  addHead("oWin2"); addHead("oWin3"); addHead("oWin3");   // в бусе уже сидят люди с других складов
}
function busHeadIn() {
  const wins = ["oWin2", "oWin3"].map(id => ({ id, n: $(id).childElementCount })).sort((a, b) => a.n - b.n);
  if (wins[0].n < 3) addHead(wins[0].id);
}
function outroX(el) {
  const o = $("outro").getBoundingClientRect(), r = el.getBoundingClientRect();
  return o.width ? (r.left + r.width / 2 - o.left) / o.width * 100 : 50;
}
function oMove(p, x, y, sec) {
  const el = p.el;
  el.style.transition = `left ${sec}s linear, bottom ${sec}s linear, opacity .35s, scale ${sec}s linear`;
  if (Math.abs(x - p.x) > 0.5) el.classList.toggle("face-left", x < p.x);
  el.style.left = `${x}%`;
  el.style.bottom = `${y}%`;
  el.style.scale = (1 - y / 37 * 0.28).toFixed(3);   // дальше от зрителя — меньше
  el.classList.add("walking");
  p.x = x; p.y = y;
  clearTimeout(p.walkT);
  p.walkT = setTimeout(() => el.classList.remove("walking"), sec * 1000);
}
function oSay(el, text, ms = 2200) {
  el.querySelectorAll(".chat").forEach(c => c.remove());
  const b = document.createElement("span");
  b.className = "chat";
  b.textContent = text;
  el.appendChild(b);
  setTimeout(() => b.remove(), ms);
  return b;
}
function driverSay(key, big) {
  const b = $("oBubble");
  $("oSay").textContent = t(key);
  const sub = t(key + "_sub");
  $("oSub").textContent = sub === key + "_sub" ? "" : sub;
  b.classList.toggle("big", !!big);
  b.hidden = false;
  restartClass(b, "pop");
  const d = $("oDriver");
  d.classList.add("yell");
  xsfx("grumble");
  clearTimeout(driverSay.t);
  clearTimeout(driverSay.h);
  driverSay.t = setTimeout(() => d.classList.remove("yell"), 1300);
  driverSay.h = setTimeout(() => { b.hidden = true; }, 2700);
}
function busFx(cls) { restartClass($("oBus"), cls); }
function runOutro(done) {
  if (outro) return;
  cancelFight();
  dropBreak();
  goFloor();
  const o = $("outro");
  outro = { timers: [], done, people: [] };
  dropIncident();
  const later = (ms, fn) => outro.timers.push(setTimeout(() => { if (outro) fn(); }, ms));
  buildSnow();
  resetHeads();
  const bus = $("oBus");
  bus.className = "o-bus";
  bus.style.transition = "none";
  bus.style.left = "112%";
  $("oDoor").className = "ob-door";
  $("oDriver").classList.remove("yell");
  $("oBubble").hidden = true;
  o.classList.remove("morning");
  $("oClock").textContent = t("outro_wait", { t: "08:00" });
  const black = $("oBlack");
  black.className = "o-black on";
  $("oBlackText").textContent = "";
  o.hidden = false;
  $("outroSkip").hidden = false;
  scene.classList.add("outro-on");
  requestAnimationFrame(() => requestAnimationFrame(() => black.classList.remove("on")));

  // Выходим из склада: сначала ты, потом бригадир и остальные.
  const box = $("oCrew");
  box.innerHTML = "";
  const list = [{ look: casualLook({ ...PLAYER_LOOK, top: "#2b2e32", coat: "zip" }, 0), me: true }];
  FRIEND_LOOKS.forEach((l, i) => list.push({ look: casualLook(state.hired.includes(l.fr) ? l : JACK_LOOKS[i % JACK_LOOKS.length], i) }));
  if (crew.foreman) list.push({ look: casualLook(FOREMAN_LOOK, 1) });
  crew.bots.forEach((b, i) => list.push({ look: casualLook(b.look, i + 2) }));
  crew.extras.forEach((e, i) => list.push({ look: casualLook(e.look, i + 5) }));
  const DOOR_X = 11;
  // Места на остановке: все в ряд (два ряда вглубь), ты посередине, друзья рядом с тобой, никто никого не закрывает.
  const N = list.length, gap = Math.min(10, 82 / Math.max(1, N));
  const xs = Array.from({ length: N }, (_, k) => 50 + (k - (N - 1) / 2) * gap);
  const mid = Math.floor((N - 1) / 2), order = [mid];
  for (let d = 1; order.length < N; d++) { if (mid + d < N) order.push(mid + d); if (mid - d >= 0) order.push(mid - d); }
  const OUT_STEP = Math.min(380, Math.round(3000 / Math.max(1, list.length)));
  list.forEach((item, i) => {
    const el = document.createElement("div");
    el.className = "crew-member o-person face-left";
    // 1.61: те же люди с макета, что в зале, только в своей одежде; идут боком (p2/p5), спиной к дороге не поворачиваются
    el.innerHTML = `<div class="cm-inner">${hallMan({ ...item.look, casual: true, vest: null, pose: i % 3 === 2 ? "p5" : "p2" })}</div>`;
    if (item.me) {
      const tag = document.createElement("b");
      tag.className = "you-tag";
      tag.textContent = nm();
      el.appendChild(tag);
    }
    el.style.left = `${DOOR_X}%`;
    el.style.bottom = "37%";
    el.style.opacity = "0";
    el.style.scale = ".72";
    box.appendChild(el);
    const k = order[i];
    const p = { el, me: !!item.me, x: DOOR_X, y: 37, spot: { x: clamp(xs[k], 6, 94), y: 3 + (k % 2) * 4 } };
    outro.people.push(p);
    later(500 + i * OUT_STEP, () => { el.style.opacity = "1"; oMove(p, p.spot.x, p.spot.y, 2); });
  });
  const people = outro.people;
  const others = people.filter(p => !p.me);
  const me = people.find(p => p.me);

  // Ждём полчаса: часы бегут, светает, все ноют.
  const tWait = 500 + people.length * OUT_STEP + 2100, WAIT = 5600;
  // Чем больше народу, тем быстрее садятся: интро не должно растягиваться.
  const BOARD_GAP = Math.min(700, Math.round(4200 / Math.max(1, others.length)));
  later(tWait, () => {
    o.classList.add("morning");
    let m = 0;
    const tick = () => {
      if (!outro) return;
      m++;
      $("oClock").textContent = t("outro_wait", { t: `08:${pad(m)}` });
      if (m < 30) outro.timers.push(setTimeout(tick, WAIT / 30));
    };
    tick();
  });
  const lines = t("outro_lines").split("|");
  [600, 2100, 3600].forEach((ms, k) => later(tWait + ms, () => {
    const who = k === 1 || !others.length ? me : pick(others);
    oSay(who.el, lines[(k * 3 + Math.floor(rand(0, 3))) % lines.length], 1900);
  }));

  // Подъезжает белый бус.
  const tBus = tWait + WAIT;
  later(tBus, () => {
    bus.style.transition = "left 2.6s cubic-bezier(.15,.6,.25,1)";
    bus.classList.add("driving");
    bus.style.left = `${BUS_STOP()}%`;
    engineStart();
  });
  later(tBus + 2600, () => { bus.classList.remove("driving"); busFx("brake"); sfx("horn"); });
  const tDrv = tBus + 3000;
  later(tDrv, () => driverSay("drv_1"));
  later(tDrv + 500, () => { $("oDoor").classList.add("open"); xsfx("doorSlide"); });

  // Садимся по одному.
  const tBoard = tDrv + 1700;
  later(tBoard, () => driverSay("drv_2"));
  const board = p => {
    const doorX = outroX($("oDoor")) + rand(-1.5, 1.5);
    const sec = Math.max(0.35, Math.abs(p.x - doorX) / 38);
    oMove(p, doorX, 6, sec);
    outro.timers.push(setTimeout(() => {
      if (!outro) return;
      p.el.classList.remove("walking");
      p.el.style.transition = "bottom .4s ease-in, opacity .4s ease-in, scale .4s ease-in";
      p.el.style.bottom = "18%";
      p.el.style.opacity = "0";
      p.el.style.scale = ".78";
      busFx("sag");
      busHeadIn();
    }, sec * 1000));
    return sec;
  };
  others.forEach((p, k) => later(tBoard + k * BOARD_GAP, () => board(p)));

  // Ты последний — места нет.
  const tMe = tBoard + others.length * BOARD_GAP + 600;
  let meWalk = 1;
  later(tMe, () => {
    const doorX = outroX($("oDoor"));
    meWalk = Math.max(0.35, Math.abs(me.x - doorX) / 38);
    oMove(me, doorX, 6, meWalk);
  });
  const tFail = tMe + 1700;
  later(tFail, () => { restartClass(me.el, "o-push"); busFx("shake"); driverSay("drv_3"); });
  later(tFail + 2100, () => driverSay("drv_4", true));
  later(tFail + 3900, () => { me.el.classList.remove("face-left"); oSay(me.el, t("say_squeeze"), 1500); });
  later(tFail + 5300, () => {
    me.el.style.transition = "bottom .35s ease-in, opacity .35s ease-in, scale .35s ease-in";
    me.el.style.bottom = "18%";
    me.el.style.opacity = "0";
    me.el.style.scale = ".78";
  });
  later(tFail + 5650, () => {
    $("oDoor").classList.remove("open");
    xsfx("slam");
    bus.classList.add("packed");
    addHead("oWinD", true);
    addHead("oWinD", true);
    busFx("shake");
  });
  later(tFail + 6100, () => oSay(bus, t("say_ouch"), 1500).classList.add("ob-ouch"));
  later(tFail + 7000, () => driverSay("drv_5"));

  // Уезжаем, затемнение.
  const tGo = tFail + 8600;
  later(tGo, () => {
    $("oBubble").hidden = true;
    bus.style.transition = "left 2.8s cubic-bezier(.55,0,.9,.55)";
    bus.classList.add("driving");
    bus.style.left = "-75%";
    engineRev();
    for (let i = 0; i < 6; i++) {
      outro.timers.push(setTimeout(() => {
        if (!outro) return;
        const puff = document.createElement("i");
        puff.className = "ob-puff";
        bus.appendChild(puff);
        setTimeout(() => puff.remove(), 1100);
      }, i * 260));
    }
  });
  later(tGo + 1500, () => { $("oBlackText").textContent = t("outro_home"); black.classList.add("on"); });
  later(tGo + 3900, finishOutro);
  requestRender();
}
function finishOutro() {
  if (!outro) return;
  const o = outro;
  outro = null;
  o.timers.forEach(clearTimeout);
  o.people.forEach(p => clearTimeout(p.walkT));
  engineStop();
  $("outro").hidden = true;
  $("oCrew").innerHTML = "";
  $("outroSkip").hidden = true;
  scene.classList.remove("outro-on");
  lastWall = Date.now();
  acc = 0;
  requestRender();
  o.done();
}
function skipOutro() {
  if (!outro) return;
  outro.timers.forEach(clearTimeout);
  outro.timers = [];
  engineStop(0.3);
  $("oBlackText").textContent = t("outro_home");
  $("oBlack").classList.add("on", "fast");
  setTimeout(finishOutro, 350);
}

/* ---- Mistakes on the shift: a parcel in the wrong cage, a torn label ---- */
const INC_TIME = 12000;
let incident = null;
let nextIncidentIn = 60;
const fixReward = () => Math.max(20, Math.round(taskReward() * 0.35));
function incidentTick() {                       // раз в игровую секунду из step()
  if (incident) return;
  if (boss.active || boss.exiting || brk || briefing || outro || introActive || rolePick || document.hidden || state.level < 2 || state.role !== "scan") return;
  if (state.shiftSeconds < 30 || state.shiftSeconds > SHIFT_LEN - 20) return;
  if (--nextIncidentIn > 0) return;
  nextIncidentIn = Math.round(rand(70, 120));
  const withBoxes = CAGES.filter(c => !c.busy && c.count > 0);
  if (withBoxes.length && Math.random() < 0.55) startWrongCage(pick(withBoxes));
  else startTornLabel();
}
function showIncCard(title, text, actions) {
  $("incTitle").textContent = title;
  $("incText").textContent = text;
  const box = $("incActions");
  box.innerHTML = "";
  actions.forEach(a => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "inc-btn" + (a.main ? " main" : "");
    b.innerHTML = `<span>${escapeHtml(a.label)}</span>${a.note ? `<small>${escapeHtml(a.note)}</small>` : ""}`;
    b.addEventListener("click", a.onClick);
    box.appendChild(b);
  });
  const card = $("incCard");
  card.hidden = false;
  card.parentElement.classList.add("has-inc");
  restartClass(card, "pop");
  const bar = $("incBar");
  bar.style.transition = "none";
  bar.style.width = "100%";
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bar.style.transition = `width ${INC_TIME / 1000}s linear`;
    bar.style.width = "0%";
  }));
  sfx("event");
}
function endIncidentUi() {
  if (incident) clearTimeout(incident.timer);
  $("incCard").hidden = true;
  $("incCard").parentElement.classList.remove("has-inc");
  $("incSpot").hidden = true;
}
function startWrongCage(cage) {
  const box = cage.el.querySelector("i:last-of-type");
  if (!box) return startTornLabel();
  const dest = pick(CAGES.filter(c => c !== cage));
  box.classList.add("wrong");
  box.style.setProperty("--wc", dest.color);
  incident = { type: "cage", cage, dest, box, timer: setTimeout(incidentTimeout, INC_TIME) };
  const s = sceneRect(), r = cage.el.getBoundingClientRect();
  const spot = $("incSpot");
  spot.style.left = `${r.left - s.left - 7}px`;
  spot.style.top = `${r.top - s.top - 7}px`;
  spot.style.width = `${r.width + 14}px`;
  spot.style.height = `${r.height + 14}px`;
  spot.hidden = false;
  showIncCard(t("inc_cage_t"), t("inc_cage_x", { w: dest.city, c: cage.city }), [{ label: t("inc_cage_btn"), main: true, onClick: fixWrongCage }]);
}
function fixWrongCage() {
  const inc = incident;
  if (!inc || inc.type !== "cage") return;
  if (!inc.box.isConnected) { incidentTimeout(); return; }   // клетку уже увезли вместе с ней
  endIncidentUi();
  incident = null;
  const s = sceneRect(), a = inc.box.getBoundingClientRect(), d = inc.dest.el.getBoundingClientRect();
  const fly = document.createElement("i");
  fly.className = "inc-fly";
  fly.style.setProperty("--wc", inc.dest.color);
  fly.style.cssText += `;left:${a.left - s.left}px;top:${a.top - s.top}px;width:${a.width}px;height:${a.height}px`;
  scene.appendChild(fly);
  inc.box.remove();
  inc.cage.count = Math.max(0, inc.cage.count - 1); cageFill(inc.cage);
  const dx = d.left + d.width / 2 - (a.left + a.width / 2), dy = d.top + d.height * 0.6 - (a.top + a.height / 2);
  const anim = fly.animate([
    { transform: "translate(0, 0)" },
    { transform: `translate(${dx / 2}px, ${dy / 2 - 46}px)`, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px)` }
  ], { duration: reduceMotion ? 10 : 650, easing: "ease-in-out" });
  anim.onfinish = () => {
    fly.remove();
    if (!inc.dest.busy) {
      const b = document.createElement("i");
      inc.dest.el.appendChild(b);
      inc.dest.count++; cageFill(inc.dest);
    }
  };
  incidentWin(t("inc_cage_ok", { c: inc.dest.city }), fixReward());
}
function startTornLabel() {
  incident = { type: "label", timer: setTimeout(incidentTimeout, INC_TIME) };
  const r = fixReward();
  showIncCard(t("inc_label_t"), t("inc_label_x"), [
    { label: t("inc_label_safe"), note: `+${money(r * 0.6)}`, onClick: () => labelChoice(false) },
    { label: t("inc_label_risk"), note: t("inc_label_risk_note", { m: money(r * 2.2) }), main: true, onClick: () => labelChoice(true) }
  ]);
}
function labelChoice(risky) {
  const inc = incident;
  if (!inc || inc.type !== "label") return;
  endIncidentUi();
  incident = null;
  const r = fixReward();
  if (!risky) incidentWin(t("inc_label_ok_safe"), r * 0.6);
  else if (Math.random() < 0.55) incidentWin(t("inc_label_lucky"), r * 2.2);
  else incidentLose(t("inc_label_bad"), r * 0.8);
}
function incidentTimeout() {
  const inc = incident;
  if (!inc) return;
  endIncidentUi();
  incident = null;
  if (inc.type === "cage") {
    if (inc.box.isConnected) { inc.box.remove(); inc.cage.count = Math.max(0, inc.cage.count - 1); cageFill(inc.cage); }
    incidentLose(t("inc_cage_fail", { w: inc.dest.city }), fixReward() * 0.5);
  } else {
    toast(t("inc_label_auto"));
    log(t("inc_label_auto"), "OK");
  }
}
function incidentWin(text, m) {
  m = Math.round(m);
  earn(m);
  addXP(15);
  state.fixes++;
  taskEvent("fix");
  toast(`${text} · +${money(m)}`);
  log(`${text} · +${money(m)}`, "DONE");
  sfx("achieve");
  checkAchievements();
  requestRender();
}
function incidentLose(text, penalty) {
  const p = Math.max(0, Math.min(Math.round(penalty), Math.floor(state.money)));
  state.money -= p;
  state.complaints++;
  toast(`${text} · −${money(p)}`);
  log(`${text} · −${money(p)}`, "EVENT");
  sfx("fail");
  requestRender();
}
// Убрать без последствий: перерыв, конец смены, загрузка сохранения.
function dropIncident() {
  if (!incident) return;
  endIncidentUi();
  if (incident.box) { incident.box.classList.remove("wrong"); incident.box.style.removeProperty("--wc"); }
  incident = null;
}

/* ---- Share the shift result with friends ---- */
function shareShift(r) {
  const url = location.origin + location.pathname;
  const plan = r.plan ? t(r.planMet ? "share_plan_ok" : "share_plan_no", { plan: fmt(r.plan) }) : "—";
  const text = t("share_text", { n: pad(r.no), name: nm(), p: fmt(r.parcels), plan, m: money(r.earned + r.bonus + r.planBonus), best: fmt(state.bestShift) });
  const copied = () => toast(t("share_copied"));
  if (navigator.share) {
    navigator.share({ text: `${text}\n${url}` }).catch(() => {});
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(`${text}\n${url}`).then(copied, () => {});
  }
}

/* ---- 05:30 couriers: vans back up to the docks one by one and take the sorted parcels ---- */
const couriersOn = () => state.shiftSeconds >= COURIER_AT;
let docks = [];
let courierPlan = null;
const PLATE_L = "ABCEGKLMNPRSTWXY";
const plate = () => `SB ${Math.floor(rand(1, 9.99))}${PLATE_L[Math.floor(rand(0, PLATE_L.length))]}${Math.floor(rand(100, 999))}`;
const COURIER_LOOKS = [     // курьеры в красно-чёрных куртках
  { kind: "courier", hair: "#1d1f22", style: "beanie", top: "#c42f2a", lower: "#17191b", pants: "#1d1f22", vest: null, tool: "scanner", build: "heavy", h: 0.95 },
  { kind: "courier", hair: "#b98b54", style: "buzz", top: "#c42f2a", lower: "#17191b", pants: "#24282b", vest: null, build: "stocky", tool: "scanner", h: 1.05 },
  { kind: "courier", hair: "#2c2f33", style: "hood", top: "#17191b", lower: "#c42f2a", pants: "#1d1f22", vest: null, tool: "scanner", build: "thin", h: 1.09 },
  { kind: "courier", hair: "#3b2a1e", style: "short", top: "#c42f2a", lower: "#17191b", pants: "#2b2f33", vest: null, tool: "scanner", h: 0.9 }
];
function initDocks() {
  docks = [...document.querySelectorAll("#zoneOut [data-courier]")].map((el, i) => ({ el, cage: PARKED[i], x: PARKED_X[i], queue: [], busy: null }));
}
// Убрать машины и курьеров со сцены (конец смены, загрузка).
function clearCouriers() {
  docks.forEach(d => {
    if (d.busy) { d.busy.dead = true; clearTimeout(d.busy.timer); d.busy.el.remove(); }
    d.busy = null;
    d.queue = [];
    d.el.classList.remove("open", "has-queue");
    d.el.dataset.q = "";
    d.el.querySelector(".dock-light").classList.remove("on");
  });
  courierPlan = null;
}
function courierTick() {
  if (!couriersOn() || !docks.length) return;
  const now = state.shiftSeconds;
  if (!courierPlan) {
    // по очереди: Бельско, Цешин, Пщина, снова Бельско…
    courierPlan = Array.from({ length: COURIERS }, (_, k) => ({ d: k % docks.length, at: COURIER_AT + k * COURIER_GAP + Math.floor(rand(0, 3)), done: k < state.couriersSent }));
    if (now < COURIER_AT + 2) { toast(t("toast_couriers")); log(t("toast_couriers"), "EVENT"); sfx("event"); }
  }
  courierPlan.forEach(c => { if (!c.done && c.at <= now) { c.done = true; docks[c.d].queue.push(c); } });
  docks.forEach(d => {
    if (!d.busy && d.queue.length && !document.hidden) { d.queue.shift(); startCourier(d); }
    const q = d.queue.length;
    d.el.classList.toggle("has-queue", q > 0);
    d.el.dataset.q = q ? `+${q}` : "";
  });
}
const dockX = d => d.x;
function startCourier(d) {
  const look = pick(COURIER_LOOKS);
  const x = dockX(d);
  d.el.querySelector(".plate").textContent = plate();
  d.el.classList.add("open");
  if (zone === "out") asfx("shutterUp");
  d.el.querySelector(".dock-light").classList.add("on");
  const el = makeMember("courier", hallMan({ ...look, skin: pick(SKINS), h: look.h * rand(0.97, 1.03) }), $("crewOut"));
  el.style.left = `${x}%`;
  el.style.setProperty("--tag", d.cage.color);
  const c = { el, x, dead: false, timer: 0, taken: 0, trips: 0, waits: 0, dock: d, look };
  c.resume = () => courierThink(c);
  setDepth(c, 1);
  d.busy = c;
  c.timer = setTimeout(() => {
    if (c.dead) return;
    el.classList.add("out");
    c.timer = setTimeout(() => { if (!c.dead) courierThink(c); }, reduceMotion ? 20 : 650);
  }, reduceMotion ? 30 : 900);
}
function takeFromCage(cage, n) {
  if (cage.busy) return 0;
  const got = Math.min(n, cage.count);
  if (!got) return 0;
  cage.count -= got;
  if (cage.line) drawParked(cage);
  else [...cage.el.querySelectorAll("i")].slice(-got).forEach(i => i.remove());
  zoneBadges();
  return got;
}
function courierThink(c) {
  if (c.dead) return;
  const d = c.dock, el = c.el;
  if (document.hidden) return botWait(c, 1000, () => courierThink(c));
  if (el.classList.contains("carrying")) {
    return botGo(c, dockX(d), () => botBend(c, () => { el.classList.remove("carrying"); c.trips++; botWait(c, 200, () => courierThink(c)); }), 1);
  }
  if (c.trips >= 3 || c.waits >= 3) return courierLeave(c);
  botGo(c, cageX(d.cage) + rand(-2, 2), () => botBend(c, () => {
    const got = takeFromCage(d.cage, 3);
    if (!got) { c.waits++; return botWait(c, 1400, () => courierThink(c)); }
    c.taken += got;
    el.classList.add("carrying");
    botWait(c, 150, () => courierThink(c));
  }), 0.85);
}
function courierLeave(c) {
  const d = c.dock;
  botGo(c, dockX(d), () => {
    c.el.classList.add("leaving");
    c.timer = setTimeout(() => {
      c.dead = true;
      c.el.remove();
      d.el.classList.remove("open");
      if (zone === "out") asfx("shutterDown");
      d.el.querySelector(".dock-light").classList.remove("on");
      state.couriersSent++;
      taskEvent("courier");
      if (c.taken) {
        const pay = Math.round(c.taken * Math.max(3, clickReward() * 0.75));
        earn(pay);
        addXP(c.taken * 2);
        log(t("log_courier", { c: d.cage.city, n: c.taken, m: money(pay) }), "DONE");
        if (zone === "out") {
          const s = sceneRect(), r = d.el.getBoundingClientRect();
          sceneFx("fx-label", `${d.cage.city} · ${c.taken} · +${money(pay)}`, r.left - s.left + r.width / 2, Math.max(26, r.top - s.top + 10), 1800);
        }
        sfx("buy");
      } else {
        log(t("log_courier_empty", { c: d.cage.city }), "EVENT");
      }
      // следующей машине нужно пару секунд, чтобы подъехать
      setTimeout(() => { if (d.busy === c) d.busy = null; }, reduceMotion ? 50 : 1600);
      requestRender();
    }, reduceMotion ? 30 : 700);
  }, 1);
}
