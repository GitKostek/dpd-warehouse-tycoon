/* Новогодняя тема 2.0: свой декор в каждой локации, мигающие ёлки, выбор музыки (🎵 — вкл/выкл, 🎼 — трек).
   Музыка синтезируется на лету (без файлов, без трафика). Убрать тему — удалить этот файл, newyear.css и их подключение. */
(() => {
  const scene = document.getElementById("scene");
  const $ = id => document.getElementById(id);
  const deco = document.createElement("div");
  deco.className = "ny"; deco.dataset.loc = "line"; deco.setAttribute("aria-hidden", "true");

  // ёлка: 3 яруса, звезда, шары и мигающая гирлянда; cls — размер/позиция
  const COLS = ["#ff4b5c", "#ffd54a", "#5fe08a", "#6cc4ff"];
  const bulbs = [[15,21],[26,32],[12,42],[24,18],[15,32],[29,43],[20,27],[8,45],[32,45],[18,12]];
  const tree = cls => `<svg class="ny-tree ${cls}" viewBox="0 0 40 56"><path fill="#6b4226" d="M17 46h6v8h-6z"/><path fill="#1f7a46" stroke="#0e3b22" d="M20 6 31 22h-5l9 13h-6l9 12H2l9-12H5l9-13H9z"/><path class="ny-star" fill="#ffd54a" d="m20 0 2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z"/>` +
    bulbs.map(([x, y], k) => `<circle class="ny-bulb b${k % 4}" cx="${x}" cy="${y}" r="1.9" fill="${COLS[k % 4]}"/>`).join("") + `</svg>`;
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
  const sync = () => { const l = loc(); if (l !== cur) { cur = l; deco.dataset.loc = l; } };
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
  let on = true, trk = 0, timer = 0, i = 0, next = 0, out = null;
  try { on = localStorage.getItem(K) !== "0"; trk = Math.min(TRACKS.length - 1, +localStorage.getItem(KT) || 0); } catch (e) {}

  function note(a, midi, t, dur, vol, type) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur);
  }
  function tick() {
    const a = audio(); if (!a || a.state !== "running" || document.hidden || office.on) return;   // в бою играет боевая музыка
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
    out = a.createGain(); out.connect(a.destination); next = 0; timer = setInterval(tick, 100); }
  function stop() { clearInterval(timer); timer = 0; if (out) { out.disconnect(); out = null; } }

  const mk = (txt) => { const b = document.createElement("button"); b.type = "button"; b.className = "icon-btn ny-btn"; b.textContent = txt; return b; };
  const btn = mk("🎵"), pick = mk("🎼");
  const paint = () => { btn.classList.toggle("off", !on); btn.setAttribute("aria-pressed", on);
    btn.title = btn.ariaLabel = on ? "Выключить новогоднюю музыку" : "Включить новогоднюю музыку";
    pick.title = pick.ariaLabel = "Трек: " + TRACKS[trk].name + " (нажми — следующий)"; };
  btn.addEventListener("click", () => { on = !on; try { localStorage.setItem(K, on ? "1" : "0"); } catch (e) {} on ? start() : stop(); paint(); });
  pick.addEventListener("click", () => {
    trk = (trk + 1) % TRACKS.length; i = 0; next = 0;
    try { localStorage.setItem(KT, trk); } catch (e) {}
    if (!on) { on = true; try { localStorage.setItem(K, "1"); } catch (e) {} }
    start(); paint();
    if (typeof toast === "function") toast("🎼 " + TRACKS[trk].name);
  });
  paint();
  const sb = $("soundBtn"); sb.before(btn); sb.before(pick);
  ["pointerdown", "keydown"].forEach(ev => addEventListener(ev, e => { if (e.target !== btn && e.target !== pick) start(); }));
})();
