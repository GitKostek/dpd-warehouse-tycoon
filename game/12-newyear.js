/* Новогодняя тема 2.0: свой декор в каждой локации, мигающие ёлки, выбор музыки (🎵 — вкл/выкл, 🎼 — трек).
   Музыка синтезируется на лету (без файлов, без трафика). Убрать тему — удалить этот файл, newyear.css и их подключение. */
(() => {
  const scene = document.getElementById("scene");
  const $ = id => document.getElementById(id);
  const deco = document.createElement("div");
  deco.className = "ny"; deco.dataset.loc = "line"; deco.setAttribute("aria-hidden", "true");

  // ёлка: 3 яруса, звезда, шары и мигающая гирлянда; cls — размер/позиция
  const COLS = ["#ff4b5c", "#ffd54a", "#5fe08a", "#6cc4ff"];
  // 1.89: ёлка с 3 пушистыми ярусами (светлая левая сторона, тень справа), снег на лапах, золотая гирлянда, шары, звезда и горшок
  const TIERS = [[6, 20, 7.5], [14, 31, 11], [24, 45, 15.5]];   // верх, низ, полуширина яруса
  const f = n => +n.toFixed(2);
  const tierSvg = ([t, b, w]) => {
    const m = f(t + (b - t) * .6), x = k => f(20 + w * k), l = k => f(20 - w * k);
    const body = `M20 ${t} L${x(.55)} ${m} L${x(.36)} ${m - .6} L${x(1)} ${b} Q${x(.5)} ${b + 2.4} 20 ${b + 1.2} Q${l(.5)} ${b + 2.4} ${l(1)} ${b} L${l(.36)} ${m - .6} L${l(.55)} ${m} Z`;
    const lit = `M20 ${t} L${l(.55)} ${m} L${l(.36)} ${m - .6} L${l(1)} ${b} Q${l(.5)} ${b + 2.4} 20 ${b + 1.2} Z`;
    const shade = `M20 ${t} L${x(.55)} ${m} L${x(.36)} ${m - .6} L${x(1)} ${b} Q${x(.5)} ${b + 2.4} 20 ${b + 1.2} Z`;
    const twigs = [.25, .5, .75].map(k => `<path d="M${l(k * .7)} ${f(t + (b - t) * k)} l${f(-w * .18)} ${f((b - t) * .09)}M${x(k * .7)} ${f(t + (b - t) * k)} l${f(w * .18)} ${f((b - t) * .09)}" stroke="#0b3320" stroke-width=".5" opacity=".5" fill="none"/>`).join("");
    const swag = `<path d="M${l(.8)} ${b - 3.2} Q20 ${b + .6} ${x(.8)} ${b - 3.2}" fill="none" stroke="#ffe08a" stroke-width=".9" stroke-linecap="round"/>`;
    const snow = [[l(1), b], [x(1), b], [l(.55), m], [x(.55), m]].map(([cx, cy]) => `<ellipse cx="${cx}" cy="${cy - .3}" rx="1.6" ry=".9" fill="#f4fbff"/>`).join("");
    return `<path fill="#17683d" d="${body}"/><path fill="#33a45f" opacity=".75" d="${lit}"/><path fill="#06251a" opacity=".28" d="${shade}"/>` + twigs + swag + snow + `<path fill="none" stroke="#0b3320" stroke-width=".7" stroke-linejoin="round" d="${body}"/>`;
  };
  const bulbs = [[15.5,16.6],[20,19],[24.5,16.6],[13.2,27.6],[20,30.2],[26.8,27.6],[9.6,41.6],[14.8,43.4],[20.4,44.2],[25.4,43.4],[30.6,41.6],[17,11],[23,10],[20,25.5]];
  const star = (() => { const c = [20, 3.6], r1 = 4.8, r2 = 2; return "M" + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1; return f(c[0] + r * Math.cos(a)) + " " + f(c[1] + r * Math.sin(a)); }).join(" L") + "Z"; })();
  const tree = cls => `<svg class="ny-tree ${cls}" viewBox="0 -3 40 60">` +
    `<ellipse cx="20" cy="55" rx="13" ry="1.7" fill="#000" opacity=".25"/>` +
    `<path fill="#c23b3b" stroke="#5a1414" stroke-width=".6" d="M14.5 50.5h11l-1.3 5H15.8z"/><path fill="#7a4a28" stroke="#3d2412" stroke-width=".5" d="M17.8 46h4.4v5h-4.4z"/>` +
    TIERS.map(tierSvg).join("") +
    `<path class="ny-star" fill="#ffd54a" stroke="#b8860b" stroke-width=".4" stroke-linejoin="round" d="${star}"/>` +
    bulbs.map(([x, y], k) => `<circle class="ny-bulb b${k % 4}" cx="${x}" cy="${y}" r="1.5" fill="${COLS[k % 4]}"/><circle cx="${f(x - .4)}" cy="${f(y - .4)}" r=".4" fill="#fff" opacity=".7"/>`).join("") + `</svg>`;
  const lights = n => `<div class="ny-lights">${"<i></i>".repeat(n)}</div>`;
  const flakes = n => Array.from({ length: n }, () => { const s = 2 + Math.random() * 3 | 0, d = 6 + Math.random() * 8;
    return `<b style="left:${(Math.random() * 100).toFixed(1)}%;width:${s}px;height:${s}px;animation-duration:${d.toFixed(1)}s;animation-delay:-${(Math.random() * d).toFixed(1)}s"></b>`; }).join("");

  deco.innerHTML = lights(28) +
    // линия (главный зал): две большие ёлки по краям и маленькая у центра
    `<div class="ny-set s-line">${tree("l")}${tree("r")}${tree("m")}<div class="ny-garland"></div></div>` +
    // выгрузка: ёлка у ворот + огоньки по стене, "тёплый" оттенок
    `<div class="ny-set s-unload">${tree("l")}${tree("r2")}<div class="ny-wall"></div></div>` +
    // отгрузка: гирлянда над воротами + ёлка + красный свет
    `<div class="ny-set s-out">${tree("r")}${tree("l2")}<div class="ny-gates"><i></i><i></i><i></i></div></div>` +
    // кухня: уютная ёлка рядом с подарками, тёплое свечение
    `<div class="ny-set s-kitchen">${tree("l big")}<div class="ny-gift g1"></div><div class="ny-gift g2"></div></div>` +
    // бюро: маленькая ёлка на столе, колпак-мишура
    `<div class="ny-set s-office">${tree("r small")}<div class="ny-tinsel"></div></div>` +
    // улица (после смены): ёлка у здания и холодный синий оттенок
    `<div class="ny-set s-outro">${tree("l big")}${tree("r")}<div class="ny-frost"></div></div>` +
    `<div class="ny-drift"></div>` + flakes(45);
  scene.appendChild(deco);

  // какая сейчас локация — смотрим на скрытые блоки раз в 0,5 с (дёшево, без правок остального кода)
  const loc = () => {
    if (!$("office").hidden) return "office";
    if (!$("outro").hidden) return "outro";
    if (!$("kitchen").hidden) return "kitchen";
    return scene.dataset.zone || "line";
  };
  let cur = "";
  // подарок: раз за смену лежит в случайной зоне склада; клик — награда как у кухонного подарка, чуть меньше
  const gift = document.createElement("button");
  gift.type = "button"; gift.className = "ny-giftbox"; gift.hidden = true; gift.title = "🎁";
  gift.innerHTML = "<i></i>"; deco.appendChild(gift);
  const GK = "dpd_ny_gift", ZONES = ["line", "unload", "out"];
  let gShift = -1, gZone = "line";
  const claimed = () => { try { return localStorage.getItem(GK) === String(state.shiftsDone); } catch (e) { return false; } };
  const sync = () => {
    const l = loc(); if (l !== cur) { cur = l; deco.dataset.loc = l; }
    if (state.shiftsDone !== gShift) {   // новая смена — новое место подарка
      gShift = state.shiftsDone; gZone = ZONES[Math.random() * 3 | 0];
      gift.style.left = (18 + Math.random() * 62).toFixed(0) + "%";
    }
    gift.hidden = claimed() || l !== gZone;
  };
  gift.addEventListener("click", () => {
    if (claimed()) return;
    try { localStorage.setItem(GK, String(state.shiftsDone)); } catch (e) {}
    const m = Math.max(10, Math.round(taskReward() * 0.5));
    earn(m); addXP(10); gift.hidden = true;
    floatText("🎁 +" + money(m), gift, true);
    if (typeof sfx === "function") sfx("achieve");
    toast("🎁 Новогодний подарок: " + money(m));
    save(false); requestRender();
  });
  setInterval(sync, 500); sync();

  // ---------- музыка: короткие нотные строки [MIDI длительность], мелодии народные/в общественном достоянии ----------
  const rep = (s, n) => Array(n).fill(s).join(",");
  const J = "76 1,76 1,76 2,76 1,76 1,76 2,76 1,79 1,72 1.5,74 .5,76 4,77 1,77 1,77 1.5,77 .5,77 1,76 1,76 1,76 .5,76 .5,";
  const TRACKS = [
    { name: "Jingle Bells", beat: .27, bass: [48, 55], wave: "triangle",
      n: J + "76 1,74 1,74 1,76 1,74 2,79 2," + J + "79 1,79 1,77 1,74 1,72 4" },
    { name: "В лесу родилась ёлочка", beat: .34, bass: [48, 55], wave: "triangle",
      n: "67 1,72 1.5,72 .5,72 1,74 1,72 1,71 1,69 1,67 1,67 2,67 1,72 1.5,72 .5,72 1,74 1,72 1,71 1,69 1,67 2,65 2,64 1,64 1,65 1,64 1,62 1,60 4" },
    { name: "We Wish You a Merry Christmas", beat: .3, bass: [48, 55], wave: "triangle",
      n: "67 1,72 1,72 .5,74 .5,72 .5,71 .5,69 1,69 1,69 1,74 1,74 .5,76 .5,74 .5,72 .5,71 1,67 1,67 1,76 1,76 .5,77 .5,76 .5,74 .5,72 1,69 1,67 .5,67 .5,69 1,74 1,71 1,72 3" },
    { name: "Тихая ночь", beat: .42, bass: [48, 43], wave: "sine",
      n: "67 1.5,69 .5,67 1,64 3,67 1.5,69 .5,67 1,64 3,74 2,74 1,71 3,72 2,72 1,67 3,69 2,69 1,72 1.5,71 .5,69 1,67 1.5,69 .5,67 1,64 3,69 2,69 1,72 1.5,71 .5,69 1,67 1.5,69 .5,67 1,64 3,74 2,74 1,77 1.5,74 .5,71 1,72 3,79 3,72 1,67 1,64 1,67 1,65 1,62 1,60 3" },
  ].map(x => ({ ...x, s: x.n.split(",").map(q => q.split(" ").map(Number)) }));
  const K = "dpd_ny_music", KT = "dpd_ny_track";
  let on = true, trk = 0, timer = 0, i = 0, next = 0, bus = null;
  try { on = localStorage.getItem(K) !== "0"; trk = Math.min(TRACKS.length - 1, +localStorage.getItem(KT) || 0); } catch (e) {}

  function note(a, midi, t, dur, vol, type) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .05);
  }
  function tick() {
    const a = audio(); if (!a || a.state !== "running" || document.hidden || office.on || !state.sound) { next = 0; return; }   // в бою играет боевая музыка; 1.90: звук выключен — тишина
    const T = TRACKS[trk], B = T.beat;
    if (next < a.currentTime) next = a.currentTime + .05;
    while (next < a.currentTime + .4) {
      const [m, len] = T.s[i], d = len * B;
      note(a, m, next, d * .95, .05, T.wave);
      note(a, m + 12, next, Math.min(d, .25), .012, "sine");   // «колокольчик»
      if (i % 2 === 0) note(a, T.bass[(i >> 1) % 2], next, B * .9, .03, "sine");
      next += d; i = (i + 1) % T.s.length;
    }
  }
  function start() { if (!on || timer) return; const a = audio(); if (!a) return;
    bus = a.createGain(); bus.connect((typeof out === "function" && out()) || a.destination); next = 0; timer = setInterval(tick, 100); }   // 1.90: через общий выход — слушается ползунка громкости
  function stop() { clearInterval(timer); timer = 0; if (bus) { bus.disconnect(); bus = null; } }

  const mk = (txt) => { const b = document.createElement("button"); b.type = "button"; b.className = "icon-btn ny-btn"; b.textContent = txt; return b; };
  const btn = mk("🎵"), prev = mk(""), nextB = mk("");
  const arrow = d => `<svg viewBox="0 0 12 12" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  prev.innerHTML = arrow("M10 1v10L3 6zM1 1h2v10H1z"); nextB.innerHTML = arrow("M2 1v10l7-5zM8 1h2v10H8z");
  prev.classList.add("ny-arrow", "ny-prev"); nextB.classList.add("ny-arrow", "ny-next");
  const paint = () => { btn.classList.toggle("off", !on); btn.setAttribute("aria-pressed", on);
    btn.title = btn.ariaLabel = phone() ? (on ? "Следующий трек (долгое нажатие — выключить)" : "Включить новогоднюю музыку") : on ? "Выключить новогоднюю музыку" : "Включить новогоднюю музыку";
    prev.title = prev.ariaLabel = "Предыдущий трек"; nextB.title = nextB.ariaLabel = "Следующий трек: " + TRACKS[(trk + 1) % TRACKS.length].name; };
  const toggle = () => { on = !on; try { localStorage.setItem(K, on ? "1" : "0"); } catch (e) {} on ? start() : stop(); paint(); if (typeof toast === "function") toast(on ? "🎵 " + TRACKS[trk].name : "🎵 ✕"); };
  // 1.97: на телефоне в шапке нет места для стрелок — 🎵: нажатие = следующий трек, долгое нажатие = выкл/вкл
  const phone = () => window.matchMedia("(max-width: 800px)").matches;
  let lp = 0, lpDone = false;
  btn.addEventListener("pointerdown", () => { lpDone = false; clearTimeout(lp); if (phone()) lp = setTimeout(() => { lpDone = true; toggle(); }, 600); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => btn.addEventListener(ev, () => clearTimeout(lp)));
  btn.addEventListener("contextmenu", e => { if (phone()) e.preventDefault(); });
  btn.addEventListener("click", () => { if (lpDone) { lpDone = false; return; } if (phone() && on) go(1); else toggle(); });
  const go = d => {
    trk = (trk + d + TRACKS.length) % TRACKS.length; i = 0; next = 0;
    try { localStorage.setItem(KT, trk); } catch (e) {}
    if (!on) { on = true; try { localStorage.setItem(K, "1"); } catch (e) {} }
    start(); paint();
    if (typeof toast === "function") toast("🎵 " + TRACKS[trk].name);
  };
  prev.addEventListener("click", () => go(-1)); nextB.addEventListener("click", () => go(1));
  paint();
  const sb = $("soundBtn"); sb.before(btn); sb.before(prev); sb.before(nextB);
  ["pointerdown", "keydown"].forEach(ev => addEventListener(ev, e => { if (![btn, prev, nextB].includes(e.target)) start(); }));
})();
