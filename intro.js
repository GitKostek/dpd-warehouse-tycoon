/* DPD Warehouse Tycoon — intro cutscene (build 1.6.0)
 * Звонок в дверь → посылка на коврике → письмо о приёме на работу → имя.
 * Все звуки синтезируются Web Audio, файлов нет.
 * API: window.DPDIntro.play({ name, sound, shiftNo }) → Promise<{ name, sound }>
 */
(() => {
  "use strict";

  /* ---------------- Sound ---------------- */
  // Один общий аудиоканал для вступления и игры + «разблокировка» звука на телефонах.
  // iPhone не играет Web Audio, пока его не запустили прямо из нажатия, и глушит его
  // переключателем «без звука». Тихий <audio> переводит страницу в режим «воспроизведение».
  const SILENT = "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
  let ctx = null, master = null, noiseBuf = null, silentEl = null;
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state !== "running") { try { ctx.resume(); } catch (e) { /* ignore */ } }
    return ctx;
  }
  function unlock() {
    const api = window.DPDAudio;
    if (api.wanted && !api.wanted()) return;
    const c = ac();
    if (!c) return;
    if (c.state === "running" && silentEl && !silentEl.paused) return;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* Safari 16.4+ */ }
    if (!silentEl) {
      silentEl = new Audio(SILENT);
      silentEl.setAttribute("playsinline", "");
      silentEl.loop = true;
    }
    const pr = silentEl.play();
    if (pr && pr.catch) pr.catch(() => {});
    try {
      const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource();
      src.buffer = b; src.connect(c.destination); src.start(0);
    } catch (e) { /* ignore */ }
  }
  function stop() { if (silentEl) silentEl.pause(); }
  window.DPDAudio = { ctx: ac, unlock, stop, wanted: null };
  ["pointerdown", "touchend", "keydown", "click"].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  function noise() {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  function env(g, t, attack, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function osc(type, f, t, dur, peak, attack = 0.005, to) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    env(g, t, attack, peak, dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(t, dur, peak, type, freq, q = 1, attack = 0.003) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, t, attack, peak, dur);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function play(fn) { try { if (ac()) fn(ctx.currentTime + 0.02); } catch (e) { /* звук не обязателен */ } }
  const SND = {
    bell: () => play(t => {          // «динь-дон»
      [[659.25, 0], [523.25, 0.55]].forEach(([f, d]) => {
        osc("sine", f, t + d, 1.7, 0.3, 0.004);
        osc("sine", f * 2.01, t + d, 0.8, 0.07, 0.004);
        osc("triangle", f * 3, t + d, 0.25, 0.025, 0.002);
      });
    }),
    unlock: () => play(t => {        // щелчок замка
      burst(t, 0.05, 0.5, "highpass", 2500, 0.7);
      burst(t + 0.15, 0.07, 0.45, "bandpass", 1800, 2);
      osc("square", 170, t + 0.15, 0.05, 0.04);
    }),
    creak: () => play(t => {         // скрип двери
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(70, t);
      o.frequency.linearRampToValueAtTime(118, t + 0.5);
      o.frequency.linearRampToValueAtTime(88, t + 1.05);
      lfo.frequency.value = 23; lg.gain.value = 9;
      lfo.connect(lg).connect(o.frequency);
      f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 3;
      env(g, t, 0.08, 0.15, 1.15);
      o.connect(f).connect(g).connect(master);
      o.start(t); lfo.start(t); o.stop(t + 1.25); lfo.stop(t + 1.25);
    }),
    thud: () => play(t => { osc("sine", 130, t, 0.25, 0.45, 0.004, 55); burst(t, 0.12, 0.25, "lowpass", 500); }),
    rip: () => play(t => { for (let i = 0; i < 8; i++) burst(t + i * 0.05, 0.07, 0.2 + Math.random() * 0.12, "bandpass", 2200 + Math.random() * 1400, 1.5); }),
    flap: () => play(t => { burst(t, 0.18, 0.2, "bandpass", 900, 0.8, 0.02); burst(t + 0.16, 0.16, 0.16, "bandpass", 750, 0.8, 0.02); }),
    paper: () => play(t => burst(t, 0.45, 0.13, "highpass", 3500, 0.5, 0.08)),
    sign: () => play(t => { for (let i = 0; i < 7; i++) burst(t + i * 0.1 + Math.random() * 0.03, 0.08, 0.11, "bandpass", 3000 + Math.random() * 1500, 2, 0.01); }),
    stamp: () => play(t => { osc("sine", 95, t, 0.3, 0.6, 0.003, 45); burst(t, 0.1, 0.4, "lowpass", 900); }),
    fanfare: () => play(t => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc("triangle", f, t + i * 0.11, i === 3 ? 0.8 : 0.22, 0.12));
      osc("triangle", 783.99, t + 0.44, 0.8, 0.05);
    })
  };

  /* ---------------- Markup ---------------- */
  const T = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
  const today = () => new Date().toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function build(opts) {
    const root = document.createElement("div");
    root.className = "intro";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", T("intro_aria"));
    root.dataset.i18nAttr = "aria-label:intro_aria";
    root.innerHTML = `
      <div class="lang-switch" role="group" aria-label="Язык / Język"><button type="button" data-lang="ru">RU</button><button type="button" data-lang="pl">PL</button></div>
      <button type="button" class="intro-skip" id="introSkip" data-i18n="intro_skip">${T("intro_skip")}</button>
      <div class="intro-stage" id="introStage" data-step="start">
        <div class="hall" aria-hidden="true">
          <div class="hall-wall"></div>
          <div class="hall-floor"></div>
          <div class="hall-clock"><b id="introClock">21:58</b></div>
          <div class="coat"><i class="hook"></i><i class="jacket"></i><i class="cap"></i></div>
          <div class="doorway">
            <div class="stairwell"><i class="rail"></i><i class="steps"></i><i class="cone"></i><i class="bulb"></i></div>
            <button type="button" class="parcel-small" id="introParcel" tabindex="-1" aria-label="${T("intro_parcel_aria")}" data-i18n-attr="aria-label:intro_parcel_aria"><i class="ps-tape"></i><i class="ps-label"></i></button>
            <div class="door" id="introDoor"><i class="panel p1"></i><i class="panel p2"></i><i class="peephole"></i><i class="lock"></i><i class="handle"></i></div>
            <i class="door-light"></i>
          </div>
          <div class="doormat"></div>
          <div class="shoes"><i></i><i></i></div>
        </div>
        <div class="parcel-big" aria-hidden="true">
          <div class="pb-back"></div>
          <div class="pb-letter"><i></i><i></i><i></i></div>
          <div class="pb-flap pb-flap-l"></div><div class="pb-flap pb-flap-r"></div>
          <div class="pb-front"><i class="pb-tape"></i><div class="pb-label"><b>${esc(opts.addressee || "Do rąk własnych")}</b><small>PL-BB · ZMIANA NOCNA · 22:00</small><i class="pb-barcode"></i></div></div>
        </div>
        <form class="letter" id="introLetter" autocomplete="off" novalidate>
          <div class="lt-head"><span class="lt-bar"></span><div><b>Centrum sortowania · zmiana nocna</b><small>PL-BB · Line 04 · Bay 12</small></div><span class="lt-date">${today()}</span></div>
          <h2 data-i18n="intro_h">${T("intro_h")}</h2>
          <p data-i18n-html="intro_p1_html">${T("intro_p1_html")}</p>
          <p data-i18n="intro_p2">${T("intro_p2")}</p>
          <label class="lt-field"><span data-i18n="intro_name">${T("intro_name")}</span><input id="introName" maxlength="20" spellcheck="false" placeholder="${T("name_ph")}" data-i18n-attr="placeholder:name_ph" value="${esc(opts.name || "")}"></label>
          <label class="lt-check"><input type="checkbox" id="introSound" ${opts.sound === false ? "" : "checked"}> <span data-i18n="intro_sound">${T("intro_sound")}</span></label>
          <div class="lt-sign"><span data-i18n="intro_sign">${T("intro_sign")}</span><i class="lt-sig" id="introSig"></i></div>
          <button type="submit" class="intro-btn primary" id="introSubmit" data-i18n="intro_submit">${T("intro_submit")}</button>
          <small class="lt-note" data-i18n="intro_note">${T("intro_note")}</small>
          <div class="lt-stamp" aria-hidden="true" data-i18n-html="intro_stamp_html">${T("intro_stamp_html")}</div>
        </form>
        <div class="intro-title" aria-live="polite"><small>SHIFT ${String(opts.shiftNo || 1).padStart(2, "0")} · 22:00</small><b id="introWelcome"></b></div>
      </div>
      <div class="intro-caption" id="introCaption"><p id="introText" aria-live="polite"></p><button type="button" class="intro-btn" id="introBtn"></button></div>`;
    document.body.appendChild(root);
    return root;
  }

  /* ---------------- Flow ---------------- */
  function playIntro(opts = {}) {
    return new Promise(resolve => {
      const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      const root = build(opts);
      const q = id => root.querySelector("#" + id);
      const stage = q("introStage"), text = q("introText"), btn = q("introBtn"), caption = q("introCaption");
      const SKIP = Symbol("skip");
      let skipped = false, skipResolve;
      const skipP = new Promise(r => { skipResolve = r; });
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      document.body.classList.add("intro-open");

      const guard = async p => { await Promise.race([p, skipP]); if (skipped) throw SKIP; };
      const wait = ms => guard(new Promise(r => setTimeout(r, reduce ? Math.min(ms, 150) : ms)));
      const setStep = s => { stage.dataset.step = s; };
      let typing = 0, sayKey = null, btnKey = null;
      function say(key) {
        sayKey = key;
        const str = T(key);
        const my = ++typing;
        text.textContent = "";
        if (reduce) { text.textContent = str; return Promise.resolve(); }
        return new Promise(res => {
          let i = 0;
          const tick = () => {
            if (my !== typing) return res();
            text.textContent = str.slice(0, ++i);
            if (i >= str.length) return res();
            setTimeout(tick, str[i - 1] === "." ? 160 : 26);
          };
          tick();
        });
      }
      function button(key, ...alsoClick) {
        btnKey = key;
        btn.textContent = T(key);
        btn.hidden = false;
        btn.focus({ preventScroll: true });
        return guard(new Promise(res => {
          const done = () => {
            btn.hidden = true;
            [btn, ...alsoClick].forEach(el => el.removeEventListener("click", done));
            res();
          };
          [btn, ...alsoClick].forEach(el => el.addEventListener("click", done));
        }));
      }

      async function story() {
        btn.hidden = true;
        await say("s_start");
        await button("b_start");
        ac();                                      // звук разрешён после клика
        setStep("ring");
        SND.bell();
        await wait(350);
        await say("s_ring");
        const door = q("introDoor");
        let again = setTimeout(() => {
          if (skipped || stage.dataset.step !== "ring") return;
          SND.bell();
          stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake");
          say("s_ring2");
        }, 5500);
        try { await button("b_open", door); } finally { clearTimeout(again); }
        SND.unlock();
        await wait(380);
        SND.creak();
        setStep("open");
        q("introClock").textContent = "21:59";
        await wait(900);
        await say("s_open");
        const parcel = q("introParcel");
        parcel.tabIndex = 0;
        await button("b_take", parcel);
        SND.thud();
        setStep("closeup");
        await wait(500);
        await say("s_close");
        await button("b_unbox");
        caption.classList.add("dim");
        SND.rip();
        setStep("rip");
        await wait(650);
        SND.flap();
        setStep("flaps");
        await wait(650);
        SND.paper();
        setStep("rise");
        await wait(900);
      }

      function showLetter() {
        setStep("letter");
        caption.hidden = true;
        q("introSkip").hidden = true;
        setTimeout(() => q("introName").focus({ preventScroll: true }), reduce ? 0 : 450);
      }

      if (window.I18N) {
        window.I18N.applyDom(root);
        window.I18N.onChange(() => {
          if (!root.isConnected) return;
          if (sayKey) { typing++; text.textContent = T(sayKey); }
          if (btnKey) btn.textContent = T(btnKey);
        });
      }

      q("introSkip").addEventListener("click", () => {
        ac();
        skipped = true;
        typing++;
        skipResolve();
      });

      const form = q("introLetter");
      form.addEventListener("submit", async e => {
        e.preventDefault();
        const input = q("introName");
        const name = input.value.replace(/\s+/g, " ").trim().slice(0, 20);
        if (!name) {
          input.classList.remove("bad"); void input.offsetWidth; input.classList.add("bad");
          input.focus();
          return;
        }
        const sound = q("introSound").checked;
        q("introSubmit").disabled = true;
        input.readOnly = true;
        q("introSig").textContent = name;
        stage.classList.add("signing");
        SND.sign();
        await new Promise(r => setTimeout(r, reduce ? 100 : 900));
        stage.classList.add("stamped");
        SND.stamp();
        await new Promise(r => setTimeout(r, reduce ? 100 : 1000));
        q("introWelcome").textContent = T("intro_welcome", { n: name });
        setStep("title");
        SND.fanfare();
        await new Promise(r => setTimeout(r, reduce ? 200 : 1900));
        root.classList.add("leaving");
        await new Promise(r => setTimeout(r, reduce ? 50 : 600));
        root.remove();
        document.body.style.overflow = prevOverflow;
        document.body.classList.remove("intro-open");
        resolve({ name, sound });
      });

      story().then(showLetter, err => { if (err === SKIP) showLetter(); else { console.error(err); showLetter(); } });
    });
  }

  window.DPDIntro = { play: playIntro };
})();
