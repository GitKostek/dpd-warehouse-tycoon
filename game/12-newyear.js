/* Новогодняя тема: снег, гирлянда, ёлки и музыка (выключается кнопкой 🎵). Чтобы убрать тему — удалить этот файл, newyear.css и их подключение. */
(() => {
  const scene = document.getElementById("scene");
  const deco = document.createElement("div");
  deco.className = "ny"; deco.setAttribute("aria-hidden", "true");
  const tree = side => `<svg class="ny-tree ${side}" viewBox="0 0 40 56"><path fill="#6b4226" d="M17 46h6v8h-6z"/><path fill="#1f7a46" stroke="#0e3b22" d="M20 6 31 22h-5l9 13h-6l9 12H2l9-12H5l9-13H9z"/><path fill="#ffd54a" d="m20 0 2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z"/><g fill="#ff4b5c"><circle cx="15" cy="21" r="2"/><circle cx="26" cy="32" r="2"/><circle cx="12" cy="42" r="2"/></g><g fill="#8fd3ff"><circle cx="24" cy="18" r="1.6"/><circle cx="15" cy="32" r="1.6"/><circle cx="29" cy="43" r="1.6"/></g></svg>`;
  deco.innerHTML = `<div class="ny-lights">${"<i></i>".repeat(28)}</div>${tree("l")}${tree("r")}<div class="ny-drift"></div>` +
    Array.from({ length: 45 }, () => { const s = 2 + Math.random() * 3 | 0, d = 6 + Math.random() * 8;
      return `<b style="left:${(Math.random() * 100).toFixed(1)}%;width:${s}px;height:${s}px;animation-duration:${d.toFixed(1)}s;animation-delay:-${(Math.random() * d).toFixed(1)}s"></b>`; }).join("");
  scene.appendChild(deco);

  // Музыка синтезируется на лету: «Jingle Bells» (народная мелодия XIX века), файлов не нужно. [нота MIDI, длительность в долях]
  const P = "76 1,76 1,76 2,76 1,76 1,76 2,76 1,79 1,72 1.5,74 .5,76 4,77 1,77 1,77 1.5,77 .5,77 1,76 1,76 1,76 .5,76 .5,";
  const SONG = (P + "76 1,74 1,74 1,76 1,74 2,79 2," + P + "79 1,79 1,77 1,74 1,72 4").split(",").map(n => n.split(" ").map(Number));
  const BEAT = .27, KEY = "dpd_ny_music";
  let on = true, timer = 0, i = 0, next = 0, out = null;
  try { on = localStorage.getItem(KEY) !== "0"; } catch (e) {}

  function note(a, midi, t, dur, vol, type) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur);
  }
  function tick() {
    const a = audio(); if (!a || a.state !== "running" || document.hidden) return;
    if (next < a.currentTime) next = a.currentTime + .05;
    while (next < a.currentTime + .4) {
      const [m, len] = SONG[i], d = len * BEAT;
      note(a, m, next, d * .95, .05, "triangle");
      note(a, m + 12, next, Math.min(d, .25), .012, "sine");   // «колокольчик»
      note(a, m === 74 || m === 77 ? 55 : 48, next, BEAT * .9, .035, "sine");
      next += d; i = (i + 1) % SONG.length;
    }
  }
  function start() {
    if (!on || timer) return;
    const a = audio(); if (!a) return;
    out = a.createGain(); out.connect(a.destination);
    next = 0; timer = setInterval(tick, 100);
  }
  function stop() {
    clearInterval(timer); timer = 0;
    if (out) { out.disconnect(); out = null; }
  }

  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "icon-btn ny-btn"; btn.textContent = "🎵";
  const paint = () => { btn.classList.toggle("off", !on); btn.setAttribute("aria-pressed", on);
    btn.title = btn.ariaLabel = on ? "Выключить новогоднюю музыку" : "Включить новогоднюю музыку"; };
  btn.addEventListener("click", () => {
    on = !on;
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {}
    on ? start() : stop(); paint();
  });
  paint();
  document.getElementById("soundBtn").before(btn);
  // браузер разрешает звук только после первого касания или клавиши
  ["pointerdown", "keydown"].forEach(ev => addEventListener(ev, e => { if (e.target !== btn) start(); }));
})();
