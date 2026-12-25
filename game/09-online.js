/* DPD Warehouse Tycoon — game/09-online.js (9/10): рейтинг, аккаунт и облачное сохранение, задания смены, болтовня, достижения.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ======================================================================
 * Рейтинг 1.30: коллекция «score». Считается каждый заработанный злотый и каждая пачка
 * с момента, как ты попал в рейтинг; отправляется раз в минуту (и когда сворачиваешь игру).
 * Код сохранения на другом устройстве не размножает счёт: там рейтинг начинается с нуля.
 * Правила базы не дают счёту расти быстрее LB_RATE в секунду — честной игрой туда не упереться.
 * Аккаунт (логин + пароль) = тот же вход Firebase на всех устройствах + облачное сохранение.
 * ==================================================================== */
const LB = {
  key: "AIzaSyAv6DrYSdMlfOFulK1Yyv-tJli8rRJmhDg",
  project: "dpd-warehouse-tycoon",
  auth: null, lastSent: 0, lastSig: "", sort: "money", cache: {}, open: -1, srv: null, skew: 0, busy: false
};
const LB_STORE = "dpd-lb-auth", LB_MARK = "dpd-lb-mark", CLOUD_STORE = "dpd-cloud";
const LB_COL = "score";
const LB_RATE = x => 50000 + 5 * Math.sqrt(Math.max(0, x));   // то же число, что в правилах базы (в секунду)
const LB_WINDOW = 900, LB_CREATE = 3000000;
const LOGIN_DOMAIN = "dpd-warehouse-tycoon.firebaseapp.com";
const LB_LIVE = /^https?:$/.test(location.protocol);        // с диска (file://) счёт не отправляем
const LB_DOCS = `projects/${LB.project}/databases/(default)/documents`;
const LB_FS = `https://firestore.googleapis.com/v1/${LB_DOCS}`;
const readJSON = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const writeJSON = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
const fsNum = f => (f ? +(f.integerValue || f.doubleValue || 0) : 0);
const fsInt = v => ({ integerValue: String(Math.max(0, Math.floor(v))) });
const lbName = () => (state.playerName || "").replace(/\s+/g, " ").trim().slice(0, 16);
const lbMyId = () => (LB.auth && LB.auth.uid) || (readJSON(LB_STORE) || {}).uid || null;
const accLogin = () => (LB.auth ? LB.auth.login : (readJSON(LB_STORE) || {}).login) || "";
function lbSetAuth(d, login) {
  LB.auth = { uid: d.uid, idToken: d.idToken, refresh: d.refresh, exp: Date.now() + (d.ttl || 3600) * 1000, login: login || "" };
  writeJSON(LB_STORE, { uid: d.uid, refresh: d.refresh, login: login || "" });
  return LB.auth;
}
async function lbAuth() {
  if (LB.auth && Date.now() < LB.auth.exp - 60000) return LB.auth;
  const saved = readJSON(LB_STORE);
  if (saved && saved.refresh) {
    const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(saved.refresh)}` });
    if (r.ok) { const d = await r.json(); return lbSetAuth({ uid: d.user_id, idToken: d.id_token, refresh: d.refresh_token, ttl: +d.expires_in }, saved.login); }
    if (r.status >= 500) throw new Error(`token ${r.status}`);
    if (saved.login) { writeJSON(CLOUD_STORE, null); toast(t("acc_lost")); }   // аккаунт удалён или пароль сменили — дальше как гость
  }
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
  if (!r.ok) throw new Error(`auth ${r.status}`);
  const d = await r.json();
  return lbSetAuth({ uid: d.localId, idToken: d.idToken, refresh: d.refreshToken, ttl: +d.expiresIn }, "");
}
// С какого места считать прибавку. Метка своя у каждого устройства и аккаунта и в код сохранения не попадает.
function lbMark(uid) {
  let m = readJSON(LB_MARK);
  if (!m || m.uid !== uid) m = { uid, m: state.totalEarned, p: state.parcels };
  m.m = Math.min(m.m, state.totalEarned);     // прогресс откатился (сброс) — считаем от нового места
  m.p = Math.min(m.p, state.parcels);
  writeJSON(LB_MARK, m);
  return m;
}
// Прогресс заменили целиком (код сохранения, облако, сброс) — заработанное раньше в рейтинг не идёт.
function lbRemark() {
  const uid = lbMyId();
  writeJSON(LB_MARK, uid ? { uid, m: state.totalEarned, p: state.parcels } : null);
}
async function lbSrv(a) {
  const r = await fetch(`${LB_FS}:batchGet?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${a.idToken}` }, body: JSON.stringify({ documents: [`${LB_DOCS}/${LB_COL}/${a.uid}`] }) });
  if (!r.ok) throw new Error(`get ${r.status}`);
  const x = (await r.json())[0] || {};
  const now = Date.parse(x.readTime);
  if (now) LB.skew = now - Date.now();
  if (!x.found) return { uid: a.uid, missing: true, money: 0, parcels: 0, atMs: 0 };
  const f = x.found.fields || {};
  return { uid: a.uid, missing: false, money: fsNum(f.money), parcels: fsNum(f.parcels), atMs: Date.parse(f.at && f.at.timestampValue) || Date.parse(x.found.updateTime) || 0 };
}
// Отправить прибавку: не чаще раза в минуту (база сама не пустит чаще 20 секунд и быстрее LB_RATE).
async function lbSend(force) {
  if (!LB_LIVE || state.lbOff || !state.introDone || !lbName() || LB.busy) return false;
  const now = Date.now();
  if (now - LB.lastSent < (force ? 21000 : 60000)) return false;
  LB.lastSent = now;
  LB.busy = true;
  try {
    const a = await lbAuth();
    if (!LB.srv || LB.srv.uid !== a.uid) LB.srv = await lbSrv(a);
    const s = LB.srv, mk = lbMark(a.uid);
    let allowM = LB_CREATE * 0.95, allowP = LB_CREATE * 0.95;
    if (!s.missing) {
      const dt = Math.min(LB_WINDOW, (Date.now() + LB.skew - s.atMs) / 1000 - 2);
      if (dt < 21) return false;
      allowM = dt * LB_RATE(s.money) * 0.95;
      allowP = dt * LB_RATE(s.parcels) * 0.95;
    }
    const incM = Math.floor(Math.max(0, Math.min(state.totalEarned - mk.m, allowM)));
    const incP = Math.floor(Math.max(0, Math.min(state.parcels - mk.p, allowP)));
    const meta = { name: lbName(), level: Math.max(1, Math.min(999, Math.floor(state.level))), shifts: Math.min(1000000, Math.floor(state.shiftsDone)) };
    const sig = JSON.stringify(meta);
    if (!incM && !incP && (s.missing || sig === LB.lastSig)) return false;    // пустую строку не заводим: в рейтинг попадаешь, когда что-то заработал
    const body = { writes: [{
      update: { name: `${LB_DOCS}/${LB_COL}/${a.uid}`, fields: { name: { stringValue: meta.name }, level: fsInt(meta.level), shifts: fsInt(meta.shifts) } },
      updateMask: { fieldPaths: ["name", "level", "shifts"] },
      updateTransforms: [
        { fieldPath: "money", increment: { integerValue: String(incM) } },
        { fieldPath: "parcels", increment: { integerValue: String(incP) } },
        { fieldPath: "at", setToServerValue: "REQUEST_TIME" }]
    }] };
    const r = await fetch(`${LB_FS}:commit?key=${LB.key}`, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", Authorization: `Bearer ${a.idToken}` }, body: JSON.stringify(body) });
    if (r.ok) {
      const j = await r.json();
      const ct = Date.parse(j.commitTime);
      if (ct) LB.skew = ct - Date.now();
      mk.m += incM; mk.p += incP;
      writeJSON(LB_MARK, mk);
      Object.assign(s, { missing: false, money: s.money + incM, parcels: s.parcels + incP, atMs: ct || Date.now() + LB.skew });
      LB.lastSig = sig; LB.cache = {};
      return true;
    }
    LB.srv = null;        // база не пустила (например, только что писало другое устройство) — перечитаем строку
  } catch (e) { /* нет сети — попробуем через минуту */ } finally { LB.busy = false; }
  return false;
}
function lbTick() { if (LB_LIVE && !document.hidden) { lbSend(false); cloudPush(false); } }
async function lbHide() {
  try {
    const a = await lbAuth();
    await fetch(`${LB_FS}/${LB_COL}/${a.uid}?key=${LB.key}`, { method: "DELETE", headers: { Authorization: `Bearer ${a.idToken}` } });
    LB.cache = {}; LB.lastSig = ""; LB.srv = null;
  } catch (e) { /* ignore */ }
}
async function lbLoad(sort) {
  const c = LB.cache[sort];
  if (c && Date.now() - c.t < 30000) return c.rows;
  const body = { structuredQuery: { from: [{ collectionId: LB_COL }], orderBy: [{ field: { fieldPath: sort }, direction: "DESCENDING" }], limit: 50 } };
  const r = await fetch(`${LB_FS}:runQuery?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`query ${r.status}`);
  const j = await r.json();
  const rows = j.filter(x => x.document).map(x => {
    const f = x.document.fields || {};
    return { id: x.document.name.split("/").pop(), name: (f.name && f.name.stringValue) || "?", money: fsNum(f.money), parcels: fsNum(f.parcels), level: fsNum(f.level), shifts: fsNum(f.shifts), at: Date.parse(x.document.updateTime) || 0 };
  });
  LB.cache[sort] = { t: Date.now(), rows };
  return rows;
}

/* ---- 1.26: аккаунт (логин + пароль) и облачное сохранение ---- */
const cloudOn = () => LB_LIVE && !!accLogin();
const cloudMeta = () => { const c = readJSON(CLOUD_STORE); return c && c.uid === lbMyId() ? c : null; };
const cloudSig = () => JSON.stringify([Math.floor(state.totalEarned), Math.floor(state.parcels), state.upgrades, state.level, state.shiftsDone, state.playerName, state.role]);
const cloud = { busy: false, last: 0, sig: "" };
async function cloudGet(a) {
  const r = await fetch(`${LB_FS}/saves/${a.uid}?key=${LB.key}`, { headers: { Authorization: `Bearer ${a.idToken}` } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`cloud ${r.status}`);
  const d = await r.json(), f = d.fields || {};
  return { data: f.data && f.data.stringValue, money: fsNum(f.money), level: fsNum(f.level), atMs: Date.parse(f.at && f.at.timestampValue) || Date.parse(d.updateTime) || 0, updateTime: d.updateTime };
}
// mode: false — по таймеру (раз в минуту и только если что-то изменилось), true — сейчас, если изменилось, 2 — сейчас в любом случае
async function cloudPush(mode) {
  if (!cloudOn() || cloud.busy || !state.introDone) return false;
  const now = Date.now(), sig = cloudSig();
  if (!mode && (now - cloud.last < 60000 || cloud.auto === false)) return false;
  if (mode !== 2 && sig === cloud.sig) return false;
  cloud.busy = true; cloud.last = now;
  try {
    const a = await lbAuth();
    if (!a.login) return false;
    const meta = cloudMeta();
    const body = JSON.stringify({ writes: [{
      update: { name: `${LB_DOCS}/saves/${a.uid}`, fields: { data: { stringValue: serialize() }, build: { stringValue: BUILD }, level: fsInt(state.level), money: fsInt(state.totalEarned) } },
      updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }],
      currentDocument: meta && meta.updateTime ? { updateTime: meta.updateTime } : { exists: false }
    }] });
    const r = await fetch(`${LB_FS}:commit?key=${LB.key}`, { method: "POST", keepalive: body.length < 60000, headers: { "Content-Type": "application/json", Authorization: `Bearer ${a.idToken}` }, body });
    if (r.ok) {
      const j = await r.json();
      writeJSON(CLOUD_STORE, { uid: a.uid, updateTime: j.writeResults[0].updateTime, at: Date.parse(j.commitTime) || Date.now() });
      cloud.sig = sig;
      return true;
    }
    const err = await r.json().catch(() => ({}));
    const st = ((Array.isArray(err) ? err[0] : err).error || {}).status;
    // Облако успели поменять с другого устройства — смотрим, чей прогресс оставить.
    if (st === "FAILED_PRECONDITION" || st === "ALREADY_EXISTS" || st === "NOT_FOUND") { cloud.sig = ""; setTimeout(() => cloudSync(), 50); }
  } catch (e) { /* нет сети — в следующий раз */ } finally { cloud.busy = false; }
  return false;
}
function decodeCloud(data) {
  const d = JSON.parse(data);
  if (!d || typeof d !== "object" || !Array.isArray(d.upgrades)) throw new Error("bad cloud save");
  return normalize(d);
}
function applyCloud(next, c, uid) {
  if (modal.open && modal.dataset.kind === "offline") modal.close();   // «пока тебя не было» уже не про этот прогресс
  next.lastSaved = Date.now();
  applyState(next);
  restartShift(state);
  bootBriefing();                  // 2.2.1: новая смена — снова планёрка и выбор участка
  requestRender();
  save(false);
  writeJSON(CLOUD_STORE, { uid, updateTime: c.updateTime, at: c.atMs });
  cloud.sig = cloudSig();
}
function askCloud(next, c, uid) {
  const sum = s => t("cl_sum", { l: Math.floor(s.level), m: money(s.totalEarned) });
  openModal({
    icon: "save", eyebrow: t("cl_eyebrow"), title: t("cl_title"), kind: "cloud",
    html: `<p>${t("cl_text")}</p>
        <div class="cl-cmp"><div><small>${t("cl_cloud")}</small><b>${sum(next)}</b><small>${lbAgo(c.atMs).replace(/^\S+\s/, "")}</small></div>
        <div><small>${t("cl_here")}</small><b>${sum(state)}</b><small>${t("cl_now")}</small></div></div>`,
    actions: [
      { label: t("cl_take"), onClick: () => applyCloud(next, c, uid) },
      { label: t("cl_keep"), primary: true, onClick: () => { writeJSON(CLOUD_STORE, { uid, updateTime: c.updateTime, at: c.atMs }); cloud.sig = ""; setTimeout(() => cloudPush(2), 5200); } }]
  });
}
// При входе в игру и когда облако поменялось с другого устройства.
async function cloudSync() {
  if (!cloudOn()) return;
  try {
    const a = await lbAuth();
    if (!a.login) return;
    const c = await cloudGet(a);
    const meta = cloudMeta();
    if (!c || !c.data) { writeJSON(CLOUD_STORE, null); await cloudPush(2); return; }
    if (meta && meta.updateTime === c.updateTime) { await cloudPush(true); return; }
    let next;
    try { next = decodeCloud(c.data); } catch (e) { writeJSON(CLOUD_STORE, { uid: a.uid, updateTime: c.updateTime }); await cloudPush(2); return; }
    if (next.totalEarned >= state.totalEarned - 1) { applyCloud(next, c, a.uid); toast(t("toast_cloud_loaded")); }
    else askCloud(next, c, a.uid);
  } catch (e) { /* нет сети — играем локально */ }
}
const cleanLogin = v => String(v || "").trim().toLowerCase();
const loginOk = l => /^[a-z0-9_.-]{3,20}$/.test(l);
async function idt(path, body) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${path}?key=${LB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || `HTTP ${r.status}`);
  return j;
}
function accErr(e) {
  const m = String((e && e.message) || "");
  if (/EMAIL_EXISTS/.test(m)) return t("acc_err_taken");
  if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|USER_NOT_FOUND|INVALID_EMAIL/.test(m)) return t("acc_err_wrong");
  if (/WEAK_PASSWORD/.test(m)) return t("acc_err_pass");
  if (/OPERATION_NOT_ALLOWED|ADMIN_ONLY/.test(m)) return t("acc_err_off");
  if (/TOO_MANY_ATTEMPTS/.test(m)) return t("acc_err_many");
  return t("acc_err_net");
}
// Гостя превращаем в аккаунт: тот же вход Firebase, место в рейтинге сохраняется.
async function accCreate(login, pass) {
  const a = await lbAuth();
  if (a.login) return "same";
  // signUp с idToken гостя = привязать логин к тому же входу (accounts:update в новых проектах Firebase запрещён)
  const d = await idt("signUp", { idToken: a.idToken, email: `${login}@${LOGIN_DOMAIN}`, password: pass, returnSecureToken: true });
  lbSetAuth({ uid: d.localId || a.uid, idToken: d.idToken || a.idToken, refresh: d.refreshToken || a.refresh, ttl: +d.expiresIn || 3600 }, login);
  writeJSON(CLOUD_STORE, null);
  await cloudPush(2);
  return "created";
}
async function accSignIn(login, pass) {
  const d = await idt("signInWithPassword", { email: `${login}@${LOGIN_DOMAIN}`, password: pass, returnSecureToken: true });
  const old = readJSON(LB_STORE);
  if (old && old.uid === d.localId) { lbSetAuth({ uid: d.localId, idToken: d.idToken, refresh: d.refreshToken, ttl: +d.expiresIn }, login); return "same"; }
  // Прогресс гостя на этом устройстве заменится прогрессом аккаунта — его строка в рейтинге больше не нужна.
  if (old && old.refresh && !old.login && !state.lbOff) await lbHide();
  lbSetAuth({ uid: d.localId, idToken: d.idToken, refresh: d.refreshToken, ttl: +d.expiresIn }, login);
  LB.srv = null; LB.lastSig = ""; LB.cache = {};
  writeJSON(CLOUD_STORE, null);
  const c = await cloudGet(LB.auth);
  if (c && c.data) {
    let next = null;
    try { next = decodeCloud(c.data); } catch (e) { /* битое облако — перезапишем */ }
    if (next) { applyCloud(next, c, d.localId); return "loaded"; }
    writeJSON(CLOUD_STORE, { uid: d.localId, updateTime: c.updateTime });
  }
  lbRemark();
  await cloudPush(2);
  return "pushed";
}
function accOut() {
  writeJSON(LB_STORE, null); writeJSON(CLOUD_STORE, null); writeJSON(LB_MARK, null);
  LB.auth = null; LB.srv = null; LB.lastSig = ""; LB.cache = {};
  cloud.sig = "";
}
function accRender(box) {
  if (!box || !box.isConnected) return;
  if (!LB_LIVE) { box.innerHTML = `<p class="set-note">${t("acc_web_only")}</p>`; return; }
  const login = accLogin();
  if (login) {
    const meta = cloudMeta();
    box.innerHTML = `<p>${t("acc_in", { l: escapeHtml(login) })} ${meta && meta.at ? t("acc_cloud_at", { a: lbAgo(meta.at).replace(/^\S+\s/, "") }) : t("acc_cloud_never")}</p>
        <div class="row"><button type="button" class="btn" data-acc="sync">${t("acc_sync")}</button><button type="button" class="btn" data-acc="out">${t("acc_out")}</button></div>
        <p class="acc-msg" aria-live="polite"></p><small class="acc-small">${t("acc_out_note")}</small>`;
  } else {
    box.innerHTML = `<p class="set-note">${t("acc_guest")}</p>
        <div class="acc-form">
          <input class="name-input" data-acc-in="login" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="${t("acc_login_ph")}">
          <input class="name-input" data-acc-in="pass" type="password" maxlength="64" autocomplete="current-password" placeholder="${t("acc_pass_ph")}">
          <div class="row"><button type="button" class="btn btn-primary" data-acc="create">${t("acc_create")}</button><button type="button" class="btn" data-acc="signin">${t("acc_signin")}</button></div>
        </div>
        <p class="acc-msg" aria-live="polite"></p><small class="acc-small">${t("acc_warn")}</small>`;
  }
  const msg = box.querySelector(".acc-msg");
  const say = (text, bad) => { msg.textContent = text; msg.classList.toggle("bad", !!bad); };
  const lock = on => box.querySelectorAll("button, input").forEach(el => { el.disabled = on; });
  box.querySelectorAll("[data-acc]").forEach(b => b.addEventListener("click", async () => {
    const act = b.dataset.acc;
    if (act === "out") { accOut(); accRender(box); box.querySelector(".acc-msg").textContent = t("acc_ok_out"); return; }
    if (act === "sync") {
      lock(true); say(t("acc_busy"));
      const ok = await cloudPush(2);
      accRender(box); box.querySelector(".acc-msg").textContent = ok ? t("acc_ok_synced") : t("acc_err_net");
      return;
    }
    const login = cleanLogin(box.querySelector('[data-acc-in="login"]').value);
    const pass = box.querySelector('[data-acc-in="pass"]').value;
    if (!loginOk(login)) { say(t("acc_err_login"), true); return; }
    if (pass.length < 6) { say(t("acc_err_pass"), true); return; }
    lock(true); say(t("acc_busy"));
    try {
      const res = act === "create" ? await accCreate(login, pass) : await accSignIn(login, pass);
      accRender(box);
      const done = { created: t("acc_ok_created", { l: login }), loaded: t("acc_ok_loaded", { l: login }), pushed: t("acc_ok_pushed"), same: t("acc_ok_pushed") }[res];
      box.querySelector(".acc-msg").textContent = done;
      LB.lastSent = 0; lbSend(true);
    } catch (e) {
      lock(false); say(accErr(e), true);
    }
  }));
}
function lbAgo(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return t("lb_ago_now");
  if (m < 60) return t("lb_ago_min", { n: m });
  const h = Math.floor(m / 60);
  return h < 24 ? t("lb_ago_h", { n: h }) : t("lb_ago_d", { n: Math.floor(h / 24) });
}
function openLeaderboard() {
  LB.open = -1;
  openModal({
    icon: "trophy", eyebrow: t("lb_eyebrow"), title: t("lb_title"), noAutofocus: true,
    html: `<div class="lb">
        <div class="lb-tabs" role="tablist"><button type="button" role="tab" data-sort="money">${t("lb_money")}</button><button type="button" role="tab" data-sort="parcels">${t("lb_parcels")}</button></div>
        <div class="lb-me"></div>
        <ol class="lb-list" aria-live="polite"></ol>
        <label class="lb-opt"><input type="checkbox" class="lb-show"${state.lbOff ? "" : " checked"}> ${t("lb_show_me")}</label>
        <p class="lb-note">${t("lb_note")}</p>
      </div>`,
    onOpen: body => {
      const root = body.querySelector(".lb");
      root.querySelectorAll("[data-sort]").forEach(b => b.addEventListener("click", () => { LB.sort = b.dataset.sort; LB.open = -1; lbRender(root); }));
      root.querySelector(".lb-show").addEventListener("change", async e => {
        state.lbOff = !e.target.checked;
        save(false);
        if (state.lbOff) await lbHide(); else { LB.lastSent = 0; await lbSend(true); }
        LB.cache = {};
        lbRender(root);
      });
      lbRender(root);
      lbSend(true).then(sent => { if (sent) lbRender(root); });
    }
  });
}
function lbMe(root, rows) {
  const me = root.querySelector(".lb-me");
  const id = lbMyId();
  const pos = rows ? rows.findIndex(r => r.id === id) : -1;
  const where = state.lbOff ? t("lb_me_off") : !rows ? "" : pos >= 0 ? t("lb_me_rank", { n: pos + 1 }) : t("lb_me_out");
  const mine = LB.srv && LB.srv.uid === id && !LB.srv.missing ? `<small class="lb-next">${t("lb_mine", { m: money(LB.srv.money), p: fmt(LB.srv.parcels) })}</small>` : "";
  me.innerHTML = `<span>${t("lb_you")}</span><b>${escapeHtml(lbName() || "—")}</b><small>${where}</small><button type="button" class="lb-edit">${t("lb_edit")}</button>${state.lbOff ? "" : mine}`;
  me.querySelector(".lb-edit").addEventListener("click", () => {
    me.innerHTML = `<input class="lb-name" maxlength="16" spellcheck="false" value="${escapeHtml(lbName())}" placeholder="${t("name_ph")}"><button type="button" class="lb-edit lb-ok">${t("lb_save")}</button>`;
    const inp = me.querySelector(".lb-name");
    inp.focus(); inp.select();
    const ok = async () => {
      const v = inp.value.replace(/\s+/g, " ").trim().slice(0, 16);
      if (v && v !== state.playerName) { state.playerName = v; save(false); requestRender(); LB.lastSent = 0; await lbSend(true); LB.cache = {}; }
      lbRender(root);
    };
    me.querySelector(".lb-ok").addEventListener("click", ok);
    inp.addEventListener("keydown", e => { if (e.key === "Enter") ok(); });
  });
}
async function lbRender(root) {
  if (!root.isConnected) return;
  root.querySelectorAll("[data-sort]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.sort === LB.sort)));
  const list = root.querySelector(".lb-list");
  if (!LB.cache[LB.sort]) list.innerHTML = `<li class="lb-msg">${t("lb_loading")}</li>`;
  lbMe(root, null);
  let rows;
  try { rows = await lbLoad(LB.sort); } catch (e) { list.innerHTML = `<li class="lb-msg">${t("lb_error")}</li>`; return; }
  if (!root.isConnected) return;
  lbMe(root, rows);
  if (!rows.length) { list.innerHTML = `<li class="lb-msg">${t("lb_empty")}</li>`; return; }
  const id = lbMyId();
  list.innerHTML = rows.map((r, i) => `<li class="${r.id === id ? "me" : ""}${i === LB.open ? " open" : ""}">
        <button type="button" class="lb-row" data-i="${i}" aria-expanded="${i === LB.open}"><em class="p${i < 3 ? i + 1 : ""}">${i + 1}</em><b>${escapeHtml(r.name)}${r.id === id ? ` <i>${t("lb_you_tag")}</i>` : ""}</b><span>${LB.sort === "money" ? money(r.money) : fmt(r.parcels)}</span></button>
        <div class="lb-more"${i === LB.open ? "" : " hidden"}>${t("lb_details", { p: fmt(r.parcels), m: money(r.money), l: r.level, s: r.shifts })}<small>${lbAgo(r.at)}</small></div>
      </li>`).join("");
  list.querySelectorAll(".lb-row").forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.i;
    LB.open = LB.open === i ? -1 : i;
    list.querySelectorAll("li").forEach((li, k) => {
      li.classList.toggle("open", k === LB.open);
      const more = li.querySelector(".lb-more");
      if (more) more.hidden = k !== LB.open;
      const btn = li.querySelector(".lb-row");
      if (btn) btn.setAttribute("aria-expanded", String(k === LB.open));
    });
  }));
}

/* ---- Shift tasks: three small goals per shift ---- */
const TASK_POOL = [
  { id: "fragile", kind: "scan_fragile", goals: [10, 15, 20], roles: ["scan", "sort", "unload"] },
  { id: "express", kind: "scan_express", goals: [5, 8, 10], roles: ["scan", "sort", "unload"] },
  { id: "lost", kind: "scan_lost", goals: [3, 5], roles: ["scan", "sort"] },
  { id: "manual", kind: "scan", goals: [80, 120, 160] },
  { id: "combo", kind: "combo", goals: [25, 35, 50], max: true, roles: ["scan", "sort"] },
  { id: "rush", kind: "rush", goals: [1, 2] },
  { id: "boss", kind: "boss", goals: [1] },
  { id: "buy", kind: "buy", goals: [3, 5] },
  { id: "pallets", kind: "pallet", goals: [3, 5, 8] },
  { id: "sort", kind: "sorted", goals: [30, 50, 80], workers: true },
  { id: "courier", kind: "courier", goals: [4, 6, 8] },
  { id: "fix", kind: "fix", goals: [2, 3], roles: ["scan", "sort"] },
  { id: "r_sort", kind: "r_sort", goals: [40, 60, 90], roles: ["sort"] },
  { id: "r_streak", kind: "r_streak", goals: [15, 20, 30], max: true, roles: ["sort"] },
  { id: "r_trailer", kind: "r_trailer", goals: [2, 3, 4], roles: ["unload"] },
  { id: "r_gold", kind: "r_gold", goals: [1, 2], roles: ["unload"] },
  { id: "r_trip", kind: "r_trip", goals: [4, 6, 8], roles: ["truck"] },
  { id: "r_ontime", kind: "r_ontime", goals: [3, 4, 5], max: true, roles: ["truck"] }
];
const taskDef = id => TASK_POOL.find(x => x.id === id);
const taskReward = () => Math.max(50, Math.round((D.auto * 50 + D.clickPower * 40) * PAY));
const taskFits = d => (!d.workers || D.workers > 0) && (!d.roles || d.roles.includes(state.role)) && (d.kind !== "boss" || bossOpen());
const ownTask = d => !!d.roles && d.roles.length === 1;
function newTasks() {
  const pool = TASK_POOL.filter(taskFits);
  const out = [];
  const own = pool.filter(ownTask);                 // хотя бы одно задание своего участка
  if (own.length) {
    const d = pick(own);
    pool.splice(pool.indexOf(d), 1);
    out.push({ id: d.id, goal: pick(d.goals), prog: 0, done: false });
  }
  while (out.length < 3 && pool.length) {
    const d = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    out.push({ id: d.id, goal: pick(d.goals), prog: 0, done: false });
  }
  state.tasks = out;
  lastTasksHtml = "";
}
// Поменял участок после перерыва — задания, которые теперь не сделать, меняются на подходящие.
function retargetTasks() {
  const have = new Set((state.tasks || []).map(x => x.id));
  state.tasks = (state.tasks || []).map(task => {
    const d = taskDef(task.id);
    if (task.done || !d || taskFits(d)) return task;
    const pool = TASK_POOL.filter(x => taskFits(x) && !have.has(x.id));
    if (!pool.length) return task;
    const own = pool.filter(ownTask);
    const nd = pick(own.length ? own : pool);
    have.add(nd.id);
    return { id: nd.id, goal: pick(nd.goals), prog: 0, done: false };
  });
  lastTasksHtml = "";
}
function taskEvent(kind, amount = 1) {
  let changed = false;
  (state.tasks || []).forEach(task => {
    const d = taskDef(task.id);
    if (!d || task.done || d.kind !== kind) return;
    const before = task.prog;
    task.prog = Math.min(task.goal, d.max ? Math.max(task.prog, amount) : task.prog + amount);
    if (task.prog !== before) changed = true;
    if (task.prog >= task.goal) {
      task.done = true;
      state.tasksDone++;
      const reward = taskReward();
      earn(reward);
      addXP(30);
      toast(t("task_done_toast", { m: money(reward) }));
      log(t("task_done_log", { m: money(reward) }), "DONE");
      sfx("achieve");
      if (state.tasks.every(x => x.done)) {
        const bonus = reward * 2;
        earn(bonus);
        log(t("task_all", { m: money(bonus) }), "DONE");
        setTimeout(() => toast(t("task_all", { m: money(bonus) })), 1400);
        crewCheer();
      }
      checkAchievements();
    }
  });
  if (changed) requestRender();
}
let lastTasksHtml = "";
function renderTasks() {
  const html = (state.tasks || []).map(task => {
    const d = taskDef(task.id);
    if (!d) return "";
    const text = t("task_" + d.kind, { n: fmt(task.goal) });
    return `<div class="st-row${task.done ? " done" : ""}"><span class="st-check"></span><div><b>${escapeHtml(text)}</b><small>${task.done ? "✓" : `${fmt(task.prog)} / ${fmt(task.goal)}`} · +${money(taskReward())}</small><i class="st-bar"><span style="width:${task.prog / task.goal * 100}%"></span></i></div></div>`;
  }).join("");
  if (html !== lastTasksHtml) { $("taskList").innerHTML = html; lastTasksHtml = html; }
  const cur = (state.tasks || []).find(x => !x.done && taskDef(x.id));          // 1.40: текущая задача поверх склада
  const card = $("sceneTask");
  card.hidden = !cur;
  if (cur) {
    $("sceneTaskText").textContent = t("task_" + taskDef(cur.id).kind, { n: fmt(cur.goal) });
    $("sceneTaskProg").textContent = `${fmt(cur.prog)} / ${fmt(cur.goal)}`;
  }
}

/* ---- Crew chatter ---- */
let nextChatAt = performance.now() + 8000;
function chatter(now) {
  if (now < nextChatAt) return;
  nextChatAt = now + rand(9000, 16000);
  const pool = [...crew.bots, ...crew.extras];
  if (boss.active || briefing || !pool.length || document.hidden) return;
  const bot = pick(pool);
  const el = document.createElement("span");
  el.className = "chat";
  el.textContent = pick(t("chat").split("|"));
  bot.el.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* ---- Achievements ---- */
function checkAchievements(silent = false) {
  ACHIEVEMENTS.forEach(a => {
    if (state.ach.includes(a.id)) return;
    if (a.value(state) >= a.goal) {
      state.ach.push(a.id);
      if (!silent) {
        toast(t("toast_ach", { n: a.name }));
        log(t("log_ach", { n: a.name }), "DONE");
        sfx("achieve");
      }
    }
  });
}
