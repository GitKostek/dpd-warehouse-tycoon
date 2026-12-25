/* DPD Warehouse Tycoon — game/04-shift.js (4/10): смена: бюро смены, смена, брифинг, перерыв в 04:00.
 * Обычный скрипт (не ES-модуль), подключается в index.html строго по номеру: 01 → 10.
 * Все файлы game/ делят одну общую область видимости, порядок подключения важен. Карта файлов — DEV_NOTES.md.
 */
"use strict";

/* ======================================================================
 * 1.35: бюро смены. Начальник вызывает к себе: камеры, придирки к пачкам и оправдания на время.
 * ==================================================================== */
function tl(pair) { return window.I18N && window.I18N.lang === "pl" ? pair[1] : pair[0]; }
// Что кому нравится: sorry — признать и исправить, fact — процедура и бумаги, data — цифры,
// blame — свалить на других, deny — «это не я» при живой записи, joke — шутка, alibi — запись тебя оправдывает.
const EXCUSE_SCORE = {
  norbid: { sorry: 2, data: 1, fact: 0, joke: -1, blame: -1, deny: -2, alibi: 3 },
  kacper: { fact: 2, sorry: 1, data: 0, joke: -1, blame: -1, deny: -2, alibi: 3 },
  marcin: { data: 2, fact: 1, sorry: 0, joke: -1, blame: -1, deny: -2, alibi: 3 }
};
const A = (type, label, line, s) => ({ type, label, line, s });
const ACCUSE = [
  { id: "throw", kind: "cam", cam: 3, clip: "throw", cap: ["Бросок посылки в клетку", "Rzut paczką do klatki"], q: ["Это что, баскетбол, {name}?", "To koszykówka, {name}?"], ans: [
    A("sorry", ["Виноват", "Moja wina"], ["Виноват. Больше кидать не буду.", "Moja wina. Więcej nie będę rzucać."]),
    A("fact", ["Мягкая упаковка", "Miękka paczka"], ["Это была мягкая упаковка, такие можно класть сверху.", "To była miękka paczka, takie można kłaść na górę."]),
    A("data", ["0 повреждений", "0 uszkodzeń"], ["За месяц у меня ноль повреждённых посылок.", "W tym miesiącu mam zero uszkodzonych paczek."]),
    A("deny", ["Это не я", "To nie ja"], ["Это не я, это кто-то другой.", "To nie ja, to ktoś inny."])] },
  { id: "sit", kind: "cam", cam: 1, clip: "sit", cap: ["Сидит на паллете", "Siedzi na palecie"], q: ["Отдыхаем, {name}?", "Odpoczywamy, {name}?"], ans: [
    A("sorry", ["Признаю", "Przyznaję"], ["Да, присел на минуту. Уже догоняю.", "Tak, usiadłem na minutę. Już nadrabiam."]),
    A("fact", ["Лента стояла", "Taśma stała"], ["Лента стояла, я ждал, пока её запустят.", "Taśma stała, czekałem, aż ją uruchomią."]),
    A("data", ["План на час сделан", "Plan na godzinę zrobiony"], ["Мой план на этот час уже выполнен.", "Mój plan na tę godzinę jest już zrobiony."]),
    A("joke", ["Тест паллеты", "Test palety"], ["Проверял паллету на прочность. Выдержала.", "Testowałem paletę na wytrzymałość. Wytrzymała."])] },
  { id: "phone", kind: "cam", cam: 4, clip: "phone", cap: ["Телефон на линии", "Telefon na linii"], q: ["Кому пишем, {name}?", "Do kogo piszemy, {name}?"], ans: [
    A("sorry", ["Уже убрал", "Już schowałem"], ["Извините, уже убрал.", "Przepraszam, już schowałem."]),
    A("fact", ["Писал бригадиру", "Pisałem do brygadzisty"], ["Писал бригадиру, что сканер зависает.", "Pisałem do brygadzisty, że skaner się zawiesza."]),
    A("data", ["Темп не упал", "Tempo nie spadło"], ["Посмотрите график: темп за это время не упал.", "Proszę spojrzeć na wykres: tempo nie spadło."]),
    A("joke", ["Это калькулятор", "To kalkulator"], ["Это не телефон, это калькулятор. Считал посылки.", "To nie telefon, to kalkulator. Liczyłem paczki."])] },
  { id: "cage", kind: "cam", cam: 2, clip: "cage", cap: ["Посылка в Пщину в клетке «Бельско»", "Paczka do Pszczyny w klatce „Bielsko”"], q: ["География не твоё, {name}?", "Geografia to nie twoje, {name}?"], ans: [
    A("sorry", ["Моя ошибка", "Mój błąd"], ["Моя ошибка, сейчас переложу.", "Mój błąd, zaraz przełożę."]),
    A("fact", ["Смазанная наклейка", "Rozmazana etykieta"], ["Наклейка была смазана, я сортировал по коду.", "Etykieta była rozmazana, sortowałem po kodzie."]),
    A("data", ["99% точность", "99% trafności"], ["У меня 99% правильной сортировки за смену.", "Mam 99% poprawnego sortowania na zmianie."]),
    A("blame", ["Сортер ошибся", "To sorter"], ["Это сортер ошибся, не я.", "To sorter się pomylił, nie ja."])] },
  { id: "label", kind: "box", clip: "label", cap: ["Порвана накладная", "Podarty list przewozowy"], q: ["Кто так клеил, {name}?", "Kto to tak nakleił, {name}?"], ans: [
    A("sorry", ["Переклею", "Przekleję"], ["Сейчас перепечатаю и переклею.", "Zaraz wydrukuję i przekleję."]),
    A("fact", ["Пришла такой", "Przyszła taka"], ["Она пришла уже порванной, есть отметка с выгрузки.", "Przyszła już podarta, jest adnotacja z rozładunku."]),
    A("data", ["1 из 3000", "1 na 3000"], ["Это одна пачка из трёх тысяч за смену.", "To jedna paczka na trzy tysiące na zmianie."]),
    A("blame", ["Курьер порвал", "Kurier podarł"], ["Это курьер порвал, я видел.", "To kurier podarł, widziałem."])] },
  { id: "crush", kind: "box", clip: "crush", cap: ["Смятый угол коробки", "Zgnieciony róg kartonu"], q: ["Ты на ней стоял, {name}?", "Stałeś na niej, {name}?"], ans: [
    A("sorry", ["Не досмотрел", "Przeoczyłem"], ["Не досмотрел. Оформлю повреждение.", "Przeoczyłem. Zgłoszę uszkodzenie."]),
    A("fact", ["Протокол есть", "Jest protokół"], ["Я уже составил протокол повреждения.", "Już spisałem protokół szkody."]),
    A("data", ["Меньше всех брака", "Najmniej szkód"], ["Повреждений у меня меньше всех в смене.", "Mam najmniej uszkodzeń na zmianie."]),
    A("deny", ["Она нормальная", "Jest w porządku"], ["Нормальная коробка, так и было.", "Normalny karton, tak było."])] },
  { id: "tape", kind: "box", clip: "tape", cap: ["Отклеился скотч", "Odkleiła się taśma"], q: ["А это что торчит, {name}?", "A co tu wystaje, {name}?"], ans: [
    A("sorry", ["Заклею", "Zakleję"], ["Сейчас заклею как положено.", "Zaraz zakleję jak należy."]),
    A("fact", ["Упаковка клиента", "Opakowanie klienta"], ["Это упаковка клиента, мы её не вскрываем.", "To opakowanie klienta, nie otwieramy go."]),
    A("data", ["Вес совпадает", "Waga się zgadza"], ["Вес на весах совпадает, ничего не пропало.", "Waga się zgadza, nic nie zginęło."]),
    A("joke", ["Это сюрприз", "To niespodzianka"], ["Это сюрприз для получателя.", "To niespodzianka dla odbiorcy."])] },
  // 1.92: только по-настоящему — когда ты на вузеке наехал на коллегу (живой склад)
  { id: "bump", live: 1, kind: "cam", cam: 5, clip: "bump", cap: ["Вузек задел коллегу", "Wózek potrącił kolegę"], q: ["Права где купил, {name}?", "Gdzie kupiłeś prawko, {name}?"], ans: [
    A("sorry", ["Не заметил", "Nie zauważyłem"], ["Не заметил его за паллетой. Буду сигналить.", "Nie zauważyłem go za paletą. Będę trąbić."]),
    A("fact", ["Он вышел из-за клетки", "Wyszedł zza klatki"], ["Он вышел из-за клетки прямо под вилы, я тормозил.", "Wyszedł zza klatki prosto pod widły, hamowałem."]),
    A("data", ["Ноль травм", "Zero urazów"], ["Скорость была минимальная, никто не пострадал, акт составлен.", "Prędkość minimalna, nikt nie ucierpiał, jest protokół."]),
    A("blame", ["Пусть смотрит", "Niech patrzy"], ["Пусть сам смотрит, куда идёт.", "Niech sam patrzy, gdzie idzie."])] },
  // Записи, которые оправдывают: надо заметить время перерыва или чужую шапку.
  { id: "sleep", kind: "cam", cam: 3, clip: "sleep", time: "04:12:37", cap: ["Спит на паллете", "Śpi na palecie"], q: ["Спим на работе, {name}?", "Śpimy w pracy, {name}?"], ans: [
    A("alibi", ["На записи 04:12", "Nagranie z 04:12"], ["На записи 04:12, это перерыв. Имею право.", "Nagranie z 04:12, to przerwa. Mam prawo."]),
    A("sorry", ["Простите", "Przepraszam"], ["Простите, больше не буду.", "Przepraszam, więcej nie będę."], -1),
    A("joke", ["Медитация", "Medytacja"], ["Это не сон, это медитация.", "To nie sen, to medytacja."]),
    A("blame", ["Скучная смена", "Nudna zmiana"], ["Смена такая скучная, кто угодно уснёт.", "Zmiana taka nudna, każdy by zasnął."])] },
  { id: "beanie", kind: "cam", cam: 2, clip: "beanie", cap: ["Бросок посылки", "Rzut paczką"], q: ["Опять бросаешь, {name}?", "Znowu rzucasz, {name}?"], ans: [
    A("alibi", ["На нём шапка", "On ma czapkę"], ["Посмотрите: на нём шапка. Я хожу без шапки.", "Proszę spojrzeć: on ma czapkę. Ja chodzę bez czapki."]),
    A("sorry", ["Виноват", "Moja wina"], ["Виноват, больше не буду.", "Moja wina, więcej nie będę."], -1),
    A("data", ["0 повреждений", "0 uszkodzeń"], ["За месяц у меня ноль повреждённых посылок.", "W tym miesiącu mam zero uszkodzonych paczek."], 0),
    A("blame", ["Лента быстрая", "Taśma za szybka"], ["Это всё лента, она слишком быстрая.", "To przez taśmę, jest za szybka."])] }
];
const VERDICT = { 3: [16, "good", "vd_3", "rx_3"], 2: [12, "good", "vd_2", "rx_2"], 1: [6, "good", "vd_1", "rx_1"], 0: [0, "", "vd_0", "rx_0"],
  "-1": [-5, "bad", "vd_m1", "rx_m1"], "-2": [-9, "bad", "vd_m2", "rx_m2"], to: [-6, "bad", "vd_to", "rx_to"] };
function accuseCount(info) { return Math.min(4, info.cycle + 2); }            // 2 разбора на первом круге, до 4 дальше
function answerTime(info) { return info.cycle === 0 ? 6500 : info.cycle === 1 ? 5200 : 4300; }

// Записи с камер — в серых тонах; пачки — крупным планом в цвете.
function clipFigure(look, x, y, k, extra = "") {
  const inner = workerSVG({ ...look, tool: "" }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return `<g transform="translate(${x} ${y}) scale(${k})${extra}">${inner}</g>`;
}
function clipSVG(a) {
  const me = { ...PLAYER_LOOK }, other = { hair: "#1d1f22", style: "beanie", top: "#2b2e32", pants: "#1e2023", vest: "#f26a1f", beard: true };
  const hall = `<rect width="160" height="90" fill="#8d938c"/><path d="M0 58h160v32H0z" fill="#6d736c"/><path d="M0 58h160" stroke="#4d534c"/>
      <path d="M0 50h70v5H0z" fill="#3e4440"/><path d="M0 55h70" stroke="#2b302c" stroke-width="2" stroke-dasharray="3 2"/>`;
  const cage = (x, label) => `<g transform="translate(${x} 20)"><path d="M0 0h34v40H0z" fill="none" stroke="#3a3f3b" stroke-width="1.6"/><path d="M0 10h34M0 20h34M0 30h34M8.5 0v40M17 0v40M25.5 0v40" stroke="#555b56" stroke-width=".7"/><rect x="3" y="-8" width="28" height="7" fill="#e8ebe6" stroke="#3a3f3b" stroke-width=".6"/><text x="17" y="-2.6" font-size="5" font-weight="800" text-anchor="middle" fill="#1d1a18" font-family="Arial, sans-serif">${label}</text></g>`;
  const box = (x, y, w = 12, h = 9, extra = "") => `<g${extra}><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#b08a62" stroke="#3a2f24" stroke-width=".7"/><path d="M${x + w / 2} ${y}v${h}" stroke="#d3b48c" stroke-width="1.6"/></g>`;
  const pallet = (x, y) => `<path d="M${x} ${y}h40v3h-40zM${x} ${y + 5}h40v3h-40z" fill="#9c8462" stroke="#3a2f24" stroke-width=".6"/><path d="M${x + 2} ${y + 3}h4v2h-4zM${x + 18} ${y + 3}h4v2h-4zM${x + 34} ${y + 3}h4v2h-4z" fill="#7d6a4e"/>`;
  if (a.clip === "throw" || a.clip === "beanie") {
    const who = a.clip === "beanie" ? other : me;
    return `<svg viewBox="0 0 160 90">${hall}${cage(104, "BIELSKO")}${clipFigure(who, 46, 12, 0.56)}${box(80, 30, 12, 9, ' class="clip-fly"')}${box(110, 50)}${box(122, 51)}</svg>`;
  }
  if (a.clip === "sit") {
    // видно только до пояса: сидит на паллете, ноги свесил за неё
    const inner = workerSVG({ ...me, tool: "" }).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    return `<svg viewBox="0 0 160 90">${hall}${cage(110, "PSZCZYNA")}${box(28, 62, 14, 11)}
        <svg x="46" y="36.5" width="37.3" height="36.5" viewBox="-3.33 0 66.67 65">${inner}</svg>${pallet(42, 73)}<path d="M58 73q4 4 3 12M66 73q3 5 2 12" stroke="#2b302c" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>`;
  }
  if (a.clip === "phone") {
    return `<svg viewBox="0 0 160 90">${hall}${cage(112, "CIESZYN")}${clipFigure(me, 56, 12, 0.56)}<rect class="clip-glow" x="79.5" y="24" width="4" height="6.5" rx=".8" fill="#fff"/>${box(20, 42)}${box(36, 43)}</svg>`;
  }
  if (a.clip === "cage") {
    return `<svg viewBox="0 0 160 90">${hall}${cage(70, "BIELSKO")}${cage(116, "PSZCZYNA")}${clipFigure(me, 24, 12, 0.56)}
        <g class="clip-slide">${box(56, 36, 14, 10)}<rect x="58" y="38" width="10" height="4" fill="#f2f2ee" stroke="none"/><text x="63" y="41.3" font-size="3.2" font-weight="800" text-anchor="middle" fill="#1d1a18" font-family="Arial, sans-serif">PSZ</text></g></svg>`;
  }
  if (a.clip === "bump") {   // 1.92: вузек с паллетой задевает человека
    const fk = `<g class="clip-slide"><path d="M64 70h30v-3H64z" fill="#9aa0a3" stroke="#1d1a18" stroke-width=".6"/>${box(72, 56, 14, 11)}<path d="M92 46h16v26H92z" fill="#f26a1f" stroke="#1d1a18" stroke-width=".8"/><path d="M95 50h10v8H95z" fill="#2b2e32"/><path d="M104 40v8" stroke="#1d1a18" stroke-width="2.2"/><circle cx="96" cy="74" r="3" fill="#232628"/><circle cx="106" cy="74" r="3" fill="#232628"/></g>`;
    return `<svg viewBox="0 0 160 90">${hall}${cage(118, "CIESZYN")}${clipFigure(other, 30, 14, 0.56)}${fk}
        <text x="40" y="14" font-family="Arial, sans-serif" font-size="9" font-weight="900" fill="#c51e2d">!</text></svg>`;
  }
  if (a.clip === "sleep") {
    return `<svg viewBox="0 0 160 90">${hall}${cage(112, "BIELSKO")}${pallet(40, 72)}${clipFigure(me, 104, 52, 0.48, " rotate(90)")}
        <g class="clip-z" font-family="Arial, sans-serif" font-weight="800" fill="#f2f2ee"><text x="64" y="46" font-size="7">Z</text><text x="71" y="38" font-size="9">Z</text></g></svg>`;
  }
  // крупный план пачки
  const base = `<rect width="160" height="90" fill="#e7e9e4"/><path d="M0 70h160v20H0z" fill="#c9ccc5"/>
      <path d="M44 28l36-12 38 12v40l-38 12-36-12z" fill="#c4935c" stroke="#1d1a18" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M44 28l36 12 38-12M80 40v40" fill="none" stroke="#1d1a18" stroke-width="1.2"/><path d="M80 40l38-12v40l-38 12z" fill="#a97b4a"/>
      <path d="M62 22l36 12" stroke="#d8b07c" stroke-width="4"/>`;
  const ring = (x, y, r) => `<circle class="clip-ring" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#c51e2d" stroke-width="2.2"/>`;
  if (a.clip === "label") return `<svg viewBox="0 0 160 90">${base}<path d="M50 44l22 7v16l-22-7z" fill="#f4f4ef" stroke="#1d1a18" stroke-width=".7"/>
      <path d="M53 49l15 5M53 53l10 3" stroke="#7d8285" stroke-width="1"/><path d="M58 58l3-4 2 5 3-4 2 4 2-3 2 4v6l-14-4.5z" fill="#c4935c" stroke="#1d1a18" stroke-width=".6"/>${ring(62, 58, 13)}</svg>`;
  if (a.clip === "crush") return `<svg viewBox="0 0 160 90">${base}<path d="M108 25l10 3v12l-7-2-4-7z" fill="#8a6338" stroke="#1d1a18" stroke-width=".8"/>
      <path d="M104 30l5 6M110 31l-1 7M113 30l2 8" stroke="#5a3f22" stroke-width=".8"/>${ring(111, 32, 12)}</svg>`;
  return `<svg viewBox="0 0 160 90">${base}<path d="M62 22l36 12-4 6-30-10z" fill="#d8b07c" stroke="#1d1a18" stroke-width=".6"/>
      <path d="M78 30q4-9 12-8l2 7q-6 0-9 5z" fill="#c51e2d" stroke="#1d1a18" stroke-width=".6"/><path d="M80 27l9-2M81 30l8-2" stroke="#f2f2ee" stroke-width="1.2"/>${ring(84, 28, 13)}</svg>`;
}
function camTime() {
  let m = (SHIFT_START + Math.max(3, state.shiftSeconds - Math.floor(rand(3, 40)))) % 1440;
  if (m >= 238 && m <= 272) m = 233;                       // запись не должна попасть в перерыв (кроме «алиби»)
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}:${pad(Math.floor(rand(0, 60)))}`;
}

function officeSrc() { return $("ofPlayer"); }
function openOffice() {
  if (!boss.active || boss.exiting) return;
  const info = bossInfo(), now = performance.now();
  office.on = true;
  office.used = [];
  office.accused = 0;
  $("ofPlayer").innerHTML = hallMan({ ...PLAYER_LOOK, pose: "p1" });   // 1.52: тот же ты, что в зале
  $("ofScreen").hidden = true;
  $("ofSay").hidden = true;
  $("ofVerdict").hidden = true;
  actor.classList.remove("walking", "leaving");
  actor.style.transition = "none";
  actor.style.left = "";
  $("ofBossSlot").appendChild(actor);
  actor.classList.add("in-office");
  $("office").appendChild($("bossBubble"));
  const o = $("office");
  o.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("show")));
  scene.classList.add("office-on");
  document.body.classList.add("in-office");
  boss.calling = false;
  boss.endsAt = now + BOSS_TIME * 1000;
  boss.lastTick = now;
  boss.nextAccuseAt = now + 2600;
  boss.nextMechAt = now + 6800;
  boss.nextTalkAt = now + 9000;
  log(t("log_office", { b: info.fullName }), "EVENT");
  sfx("door");
  requestRender();
}
// Убрать бюро: сразу (сброс, конец смены) или после финальной реплики начальника.
function closeOffice(instant) {
  office.timers.forEach(clearTimeout);
  office.timers = [];
  closeDialog();
  const o = $("office");
  const finish = () => {
    if (office.on) return;
    o.hidden = true;
    o.classList.remove("show");
    $("ofScreen").hidden = true;
    $("ofSay").hidden = true;
    $("ofVerdict").hidden = true;
    if (actor.parentNode !== scene) scene.insertBefore(actor, $("kitchen"));
    if ($("bossBubble").parentNode !== actor) actor.insertBefore($("bossBubble"), $("bossBody"));
    actor.classList.remove("in-office");
    actor.hidden = true;
    $("bossBubble").hidden = true;
    boss.exiting = false;
    requestRender();
  };
  office.on = false;
  scene.classList.remove("office-on");
  document.body.classList.remove("in-office");
  if (instant || o.hidden) { finish(); return; }
  o.classList.remove("show");
  setTimeout(finish, 450);
}
function playerSay(text, ms = 1700) {
  const el = $("ofSay");
  el.textContent = text;
  el.hidden = false;
  restartClass(el, "pop");
  clearTimeout(office.sayTimer);
  office.sayTimer = setTimeout(() => { el.hidden = true; }, ms);
}
function startAccuse(info, forced, when) {
  const pool = ACCUSE.filter(a => !a.live && !office.used.includes(a.id));   // 1.92: live-записи — только по настоящему промаху
  const a = (forced && ACCUSE.find(x => x.id === forced)) || pick(pool.length ? pool : ACCUSE);   // 1.84: раунд задаёт «случай»
  office.used.push(a.id);
  office.accused++;
  let answers = a.ans.map(x => ({ ...x, score: x.s ?? (EXCUSE_SCORE[info.id] || EXCUSE_SCORE.norbid)[x.type] ?? 0 }));
  if (info.cycle === 0) {                                     // на первом круге три варианта: убираем самый слабый
    const worst = answers.reduce((w, x) => (x.score < w.score ? x : w), answers[0]);
    answers = answers.filter(x => x !== worst);
  }
  answers.sort(() => Math.random() - 0.5);
  boss.tasks.forEach(tk => { clearTimeout(tk.timer); tk.el.remove(); });   // разговор важнее: задания убираем без штрафа
  boss.tasks = [];
  office.dlg = { a, answers, time: answerTime(info), phase: "show" };
  const s = $("ofScreen");
  $("ofsTitle").textContent = (a.kind === "cam" ? `● REC  CAM 0${a.cam}` : t("ofs_qc")) + (when ? " · " + t("bf_live") : "");   // 1.92: настоящий промах
  $("ofsTime").textContent = a.kind === "cam" ? (when || a.time || camTime()) : `#${Math.floor(rand(1e8, 9e8))}`;
  $("ofsView").innerHTML = clipSVG(a);
  $("ofsCap").textContent = tl(a.cap);
  s.className = `of-screen k-${a.kind}`;
  s.hidden = false;
  restartClass(s, "pop");
  setMood("angry");
  bossSay(fillName(tl(a.q)), 2400);
  sfx("alarm");
  office.timers.push(setTimeout(openChoices, reduceMotion ? 300 : 1300));
  requestRender();
}
const DLG_SLOTS = ["t", "l", "r", "b"];
function openChoices() {
  const d = office.dlg;
  if (!d || !boss.active) return;
  const box = $("ofDlg");
  box.innerHTML = `<div class="dl-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="dl-track"/><circle cx="20" cy="20" r="16" class="dl-arc"/></svg><b>${escapeHtml(t("dl_why"))}</b></div>` +
    d.answers.map((x, i) => `<button type="button" class="dl-opt s-${DLG_SLOTS[i]}" data-i="${i}"><kbd>${i + 1}</kbd><b>${escapeHtml(tl(x.label))}</b></button>`).join("");
  box.style.setProperty("--dl-time", `${d.time}ms`);
  box.querySelectorAll(".dl-opt").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); if (e.isTrusted !== false) answerPick(+b.dataset.i); }));
  box.hidden = false;
  restartClass(box, "show");
  d.phase = "choose";
  d.t0 = performance.now();
  d.timer = setTimeout(() => answerPick(-1), d.time);
  requestRender();
}
function closeDialog() {
  const d = office.dlg;
  if (d) clearTimeout(d.timer);
  office.dlg = null;
  $("ofDlg").hidden = true;
  $("ofDlg").innerHTML = "";
}
function answerPick(i) {
  const d = office.dlg;
  if (!d || d.phase !== "choose" || !boss.active) return;
  clearTimeout(d.timer);
  d.phase = "said";
  const box = $("ofDlg");
  box.querySelectorAll(".dl-opt").forEach((b, k) => { b.disabled = true; b.classList.add(k === i ? "picked" : "gone"); });
  box.classList.add("done");
  office.timers.push(setTimeout(() => { box.hidden = true; }, 380));
  const ans = i >= 0 ? d.answers[i] : null;
  if (ans) { playerSay(fillName(tl(ans.line)), 1900); sfx("scan"); }
  office.timers.push(setTimeout(() => verdict(ans), ans ? (reduceMotion ? 400 : 1500) : 250));
}
function verdict(ans) {
  if (!boss.active || !office.dlg) return;
  const key = ans ? String(clamp(ans.score, -2, 3)) : "to";
  const [k, kind, vd, rx] = VERDICT[key];
  const u = bossDamage();
  const v = $("ofVerdict");
  v.textContent = t(vd);
  v.className = `of-verdict ${kind}`;
  v.hidden = false;
  restartClass(v, "pop");
  office.timers.push(setTimeout(() => { v.hidden = true; }, 1300));
  bossSay(fillName(pick(t(rx).split("|"))), 1800);
  if (k > 0) {
    setMood("worried");
    throwReport(() => hitFx(k * u, "good"));
    sfx(k >= 12 ? "win" : "rush");
    damageBoss(k * u);
  } else if (k < 0) {
    setMood("smug");
    state.bossHp = Math.min(fightMax(), state.bossHp - k * u);
    boss.endsAt -= key === "-2" ? 3000 : 2000;
    updateActorHud();
    const h = scenePoint($("bossBody"), 0.12);
    sceneNum(t("boss_heal", { n: fmt(-k * u) }), h.x, h.y - 14, "bad");
    sceneNum(t(key === "-2" ? "minus3" : "minus2"), h.x, h.y + 26, "bad");
    sfx("fail");
  } else sfx("block");
  if (!boss.active) return;
  office.timers.push(setTimeout(() => {
    if (!boss.active) return;
    $("ofScreen").hidden = true;
    closeDialog();
    boss.nextMechAt = Math.max(boss.nextMechAt, performance.now() + 1800);
    boss.nextAccuseAt = performance.now() + rand(7000, 9500) * (boss.raged ? 0.75 : 1);
    requestRender();
  }, 1500));
  requestRender();
}
function officeKey(e) {
  const d = office.dlg;
  if (!d || d.phase !== "choose" || e.repeat) return false;
  let i = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code.replace("Numpad", "Digit"));
  if (i < 0) i = DLG_SLOTS.indexOf({ ArrowUp: "t", ArrowLeft: "l", ArrowRight: "r", ArrowDown: "b" }[e.key] || "");
  if (i < 0 || i >= d.answers.length) return false;
  answerPick(i);
  return true;
}

/* ---- Shift ---- */
function endShift() {
  xsfx("buzzer");
  const bonus = Math.round(state.shiftEarned * SHIFT_BONUS);
  const planMet = state.shiftPlan > 0 && state.shiftParcels >= state.shiftPlan;
  const planBonus = planMet ? Math.round(state.shiftEarned * PLAN_BONUS * (state.career >= 4 ? 2 : 1)) : 0;
  const report = { no: state.shiftsDone + 1, parcels: state.shiftParcels, earned: state.shiftEarned, bonus, plan: state.shiftPlan, planMet, planBonus };
  const sortAll = state.shiftSort + state.shiftSortBad;
  report.roles = [
    state.shiftSort ? t("rep_sort", { n: fmt(state.shiftSort), a: Math.round(state.shiftSort / Math.max(1, sortAll) * 100) }) : "",
    state.shiftTrailers ? t("rep_unload", { n: fmt(state.shiftTrailers) }) : "",
    state.shiftTrips ? t("rep_truck", { n: fmt(state.shiftTrips), b: state.bumps }) : ""
  ].filter(Boolean).join(" · ");
  earn(bonus + planBonus);
  if (planMet) { state.plansMet++; log(t("log_plan_ok", { m: money(planBonus) }), "DONE"); }
  state.bestShift = Math.max(state.bestShift, Math.floor(state.shiftParcels));
  state.shiftsDone++;
  careerShiftEnd();                 // 2.3: печать в табель, приказ на смену сгорает
  if (state.tut < TUT_FULL) { state.tut++; state.tutNew = state.tut; }
  setTimeout(() => lbSend(true), 1500);
  state.safeShifts++;
  state.shiftSeconds = 0;
  state.breakDone = false;
  state.rested = false;
  state.energyBuff = false;
  state.bunBuff = false;
  state.giftDone = false;
  state.bumps = 0;
  state.shiftSort = 0; state.shiftSortBad = 0; state.shiftTrailers = 0; state.shiftTrips = 0; state.slips = [];
  clearCouriers();
  state.couriersSent = 0;
  state.shiftParcels = 0;
  state.shiftEarned = 0;
  state.shiftPlan = computePlan();
  renderSceneInfo();
  log(t("log_shift_closed", { n: pad(report.no), m: money(bonus) }), "DONE");
  log(t("log_shift_start", { n: pad(report.no + 1) }));
  sfx("win");
  checkAchievements();
  save(false);
  const planText = report.plan ? `${fmt(report.parcels)} / ${fmt(report.plan)} · ${planMet ? t("plan_ok", { m: money(planBonus) }) : t("plan_fail")}` : "—";
  const showReport = () => openModal({
    icon: "moon", eyebrow: t("report_eyebrow", { n: pad(report.no) }), title: t("report_title", { name: nm() }),
    html: `<p>${t("report_intro")}</p>
        <div class="report">
          <div><small>${t("lbl_parcels")}</small><b>${fmt(report.parcels)}</b></div>
          <div><small>${t("lbl_earned")}</small><b>${money(report.earned)}</b></div>
          <div class="accent"><small>${t("lbl_bonus")}</small><b>+${money(report.bonus)}</b></div>
          <div><small>${t("lbl_best")}</small><b>${fmt(state.bestShift)}</b></div>
          <div class="wide ${planMet ? "ok" : "bad"}"><small>${t("lbl_plan")}</small><b>${planText}</b></div>
          ${report.roles ? `<div class="wide"><small>${t("lbl_roles")}</small><b>${report.roles}</b></div>` : ""}
        </div>
        <p>${t("report_next")}</p>`,
    actions: [
      { label: t("btn_share"), onClick: () => { shareShift(report); return false; } },
      { label: t("btn_new_shift"), primary: true, onClick: () => {} }
    ],
    onClose: () => setTimeout(startBriefing, 350)          // 2.9: и кнопкой, и крестиком, и Esc
  });
  if (!document.hidden && !reduceMotion && !introActive) runOutro(showReport);
  else showReport();
}

/* ---- Shift briefing: the crew gathers, Norbert announces the plan and safety rules ---- */
const PLAN_BONUS = 0.15;
function computePlan() {
  const raw = Math.max(80, (D.auto * SHIFT_LEN + 160) * 0.85);
  const step = Math.pow(10, Math.max(1, Math.floor(Math.log10(raw)) - 1));
  return Math.round(raw / step) * step;
}
let briefing = null;
const BRIEF_X = 24;                                   // планёрка у зоны приёма, а не у сканера
const BRIEF_SPOTS = [13, 36, 18, 41, 8, 46];
// Места вокруг Norbert: задний ряд у клеток, по бокам и спереди у ленты.
const BRIEF_RING = [[18, 0.86], [28, 0.9], [13, 0.8], [33, 0.84], [23, 0.97], [8, 0.7], [38, 0.74], [43, 0.58], [5, 0.46], [12, 0.22], [37, 0.2],
  [42, 0.38], [16, 0.06], [46, 0.12], [3, 0.9], [48, 0.88]];
const BRIEF_DEPTH = [0.12, 0.18, 0.88, 0.82, 0.5, 0.5];
function startBriefing() {
  if (briefing || introActive || document.hidden) return;
  cancelFight();
  setZone("line");
  state.shortRole = pick(openRoles().filter(r => r !== state.shortRole && r !== "scan")) || "";   // сегодня здесь не хватает людей
  if (!state.shiftPlan) state.shiftPlan = computePlan();
if (!state.tasks || !state.tasks.length) newTasks();
  briefing = { timers: [], el: null, typer: 0 };
  scene.classList.add("briefing");
  // 1.82: заставка смены — номер, время, план
  scene.querySelector(".shift-card")?.remove();
  scene.insertAdjacentHTML("beforeend", `<div class="shift-card" aria-hidden="true"><small>${escapeHtml(t("shift_card_n", { n: state.shiftsDone + 1 }))}</small><b>00:00 – 08:00</b><em>${escapeHtml(t("brief_board", { plan: fmt(state.shiftPlan) }))}</em></div>`);
  setTimeout(() => scene.querySelector(".shift-card")?.classList.add("out"), reduceMotion ? 900 : 1350);
  setTimeout(() => scene.querySelector(".shift-card")?.remove(), reduceMotion ? 1200 : 1850);
  dropIncident();
  goFloor();
  $("briefPlan").textContent = t("brief_board", { plan: fmt(state.shiftPlan) });
  $("briefBoard").querySelectorAll("li").forEach(li => li.classList.remove("done"));
  $("briefBoard").hidden = false;
  $("briefSkip").hidden = true;
  // На планёрку собирается вся ночная смена, а не только твоя бригада.
  const listeners = [...crew.bots, ...crew.extras];
  crew.crowd = [];
  const need = Math.max(0, (isLite() ? 7 : CROWD_TARGET) - listeners.length);   // на телефоне толпа поменьше
  for (let k = 0; k < need; k++) {
    const c = makeColleague("crowd", -6 - k * 2, rand(0.3, 0.7));         // приходят из раздевалки слева
    crew.crowd.push(c);
    listeners.push(c);
  }
  listeners.forEach((b, i) => {
    clearTimeout(b.timer);
    b.repairing = false;
    b.el.classList.remove("carrying", "drinking", "repair", "bend");
    const [x, d] = BRIEF_RING[i % BRIEF_RING.length];
    const face = () => b.el.classList.toggle("face-left", x > BRIEF_X);
    if (reduceMotion) { stopMove(b); b.el.style.transition = "none"; b.x = x; b.el.style.left = `${x}%`; setDepth(b, d); face(); return; }
    if (b.el.classList.contains("crowd")) b.timer = setTimeout(() => botGo(b, x, face, d), 100 + i * 90);   // подходят по одному
    else botGo(b, x, face, d);
  });
  if (crew.player) {
    const pl = crew.player;
    pl.classList.add("at-briefing", "face-left", "walking");
    setTimeout(() => pl.classList.remove("walking"), 1250);
  }
  // Norbert выходит в центр
  const el = document.createElement("div");
  el.className = "crew-member briefer walking";
  el.innerHTML = `<div class="cm-inner">${bossSVG("norbid")}</div>`;
  el.style.left = "-8%";
  $("crew").appendChild(el);
  briefing.el = el;
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.left = `${BRIEF_X}%`; }));
  const later = (ms, fn) => briefing.timers.push(setTimeout(fn, reduceMotion ? Math.min(ms, 300) : ms));
  later(1100, () => { el.classList.remove("walking"); sfx("whistle"); restartClass(el, "whistle"); });   // свисток — все в круг
  sfx("steps"); later(450, () => sfx("steps")); later(300, () => sfx("murmur"));
  // Первая смена — полная планёрка; дальше Norbert говорит коротко, все и так всё знают.
  const lines = state.shiftsDone < 1 ? [
    ["brief_1"], ["brief_2", { plan: fmt(state.shiftPlan) }], ["brief_3", null, 0], ["brief_4", null, 1],
    ["brief_5", null, 2], ["brief_6", null, 3], ["brief_8"], ["brief_7", { name: nm() }]
  ] : [
    ["brief_1"], ["brief_2", { plan: fmt(state.shiftPlan) }], ["brief_short", null, "all"], ["brief_7", { name: nm() }]
  ];
  lines.forEach(([key, vars, tick], i) => later(1600 + i * 2700, () => {
    briefSay(t(key, vars || undefined), el);
    if (key === "brief_2") briefCount();                                   // план «набегает» на табличке
    if (tick !== undefined) {
      const items = [...$("briefBoard").querySelectorAll("li")];
      (tick === "all" ? items : [items[tick]]).forEach((li, k) => later(500 + k * 180, () => { li.classList.add("done"); restartClass(li, "tick"); sfx("tick"); }));
    }
  }));
  later(1600 + lines.length * 2700, endBriefing);
  sfx("event");
  requestRender();
}
// 1.82: реплика печатается по буквам с «бормотанием»; рамка сразу нужного размера (невидимый хвост текста)
function briefSay(text, el) {
  const b = $("briefBubble");
  clearInterval(briefing.typer);
  b.hidden = false;
  restartClass(b, "pop");
  restartClass(el, "talking");
  if (reduceMotion) { b.textContent = text; return; }
  b.innerHTML = `<span></span><span class="bb-rest"></span>`;
  const [shown, rest] = b.children;
  let i = 0;
  rest.textContent = text;
  briefing.typer = setInterval(() => {
    i = Math.min(text.length, i + 2);
    shown.textContent = text.slice(0, i); rest.textContent = text.slice(i);
    if (i % 6 === 0 && text[i - 1] !== " ") sfx("talk");
    if (i >= text.length) clearInterval(briefing.typer);
  }, 30);
}
function briefCount() {
  const el = $("briefPlan"), goal = state.shiftPlan, t0 = performance.now(), dur = reduceMotion ? 0 : 900;
  let last = -1;
  const step = now => {
    if (!briefing) return;
    const k = dur ? Math.min(1, (now - t0) / dur) : 1, v = Math.round(goal * (1 - Math.pow(1 - k, 3)));
    el.textContent = t("brief_board", { plan: fmt(v) });
    const n = Math.floor(k * 12); if (n !== last) { last = n; if (k < 1) sfx("count"); }
    if (k < 1) requestAnimationFrame(step); else restartClass(el, "pop");
  };
  requestAnimationFrame(step);
}
// Конец речи или «Пропустить»: Norbert раздаёт участки, смена начнётся после выбора.
function endBriefing() {
  if (!briefing || rolePick) return;
  briefing.timers.forEach(clearTimeout);
  briefing.timers = [];
  clearInterval(briefing.typer);
  $("briefSkip").hidden = true;
  $("briefBubble").hidden = true;
  if (state.tutNew) tutCard(() => { if (briefing && !rolePick) showRolePick("shift"); });
  else showRolePick("shift");
}
function finishBriefing() {
  if (!briefing) return;
  const b = briefing;
  briefing = null;
  b.timers.forEach(clearTimeout);
  clearInterval(b.typer);
  scene.classList.remove("briefing");
  scene.querySelector(".shift-card")?.remove();
  sfx("bell"); setTimeout(() => sfx("cheer"), 250);                       // 1.82: «К работе!» — колокол и бригада
  crewCheer();
  $("briefBubble").hidden = true;
  $("briefBoard").hidden = true;
  $("briefSkip").hidden = true;
  if (crew.player) {
    const pl = crew.player;
    pl.classList.remove("at-briefing", "face-left");
    pl.classList.add("walking");
    setTimeout(() => { pl.classList.remove("walking"); pl.classList.add("face-left"); }, 1250);
  }
  if (b.el) {
    b.el.classList.add("walking");
    b.el.style.left = "-10%";
    setTimeout(() => b.el.remove(), 1600);
  }
  crew.bots.forEach(bot => { clearTimeout(bot.timer); bot.el.classList.remove("walking"); botWait(bot, rand(100, 700), () => botThink(bot)); });
  crew.extras.forEach(e => { clearTimeout(e.timer); e.el.classList.remove("walking"); botWait(e, rand(300, 1500), () => extraThink(e)); });
  crew.crowd.forEach(c => {                 // остальные расходятся по своим линиям
    clearTimeout(c.timer);
    const out = c.x < 30 ? -8 : 108;
    c.timer = setTimeout(() => botGo(c, out, () => { c.dead = true; c.el.remove(); }, c.d), rand(0, 1200));
  });
  crew.crowd = [];
  lastWall = Date.now();
  acc = 0;
  newTasks();
  log(t("log_plan", { plan: fmt(state.shiftPlan) }), "EVENT");
  toast(t("toast_plan", { plan: fmt(state.shiftPlan) }));
  scheduleRush(performance.now());
  save(false);
  requestRender();
}

/* ---- 04:00 break: everyone goes to the kitchen ---- */
let brk = null;
const breakLeft = () => Math.max(1, BREAK_AT + BREAK_LEN - state.shiftSeconds);
function startBreak() {
  if (brk || briefing) return;
  state.breakDone = true;
  brk = { timers: [] };
  dropIncident();
  if (rush.visible) hideRush(performance.now());
  scene.classList.add("on-break");
  goFloor();
  crew.bots.forEach(b => {
    clearTimeout(b.timer);
    b.repairing = false;
    b.el.classList.remove("carrying", "drinking", "repair", "bend", "cheer");
    if (!reduceMotion) botGo(b, -8, () => {});
  });
  crew.extras.forEach(e => { clearTimeout(e.timer); e.el.classList.remove("bend"); if (!reduceMotion) botGo(e, -8, () => {}); });
  if (crew.player) crew.player.classList.add("to-kitchen", "walking");
  if (crew.foreman) crew.foreman.classList.add("to-kitchen");
  roomBreak();                                                 // 2.11: перерыв — на новой кухне (22-rooms.js)
  log(t("log_break"), "EVENT");
  toast(t("toast_break"));
  xsfx("buzzer");
  requestRender();
}
// Кухня: стол, микроволновка, чайник. Кто-то греет еду, остальные сидят за столом.
function showKitchen() {
  if (!brk) return;
  if (crew.player) crew.player.classList.remove("walking");
  const people = $("kPeople");
  people.innerHTML = "";
  const list = [];
  if (crew.foreman) list.push({ look: FOREMAN_LOOK });
  crew.bots.forEach(b => list.push({ look: b.look }));
  crew.extras.forEach(e => list.push({ look: e.look }));
  // один стоит у микроволновки, остальные за столом
  const standing = list.length > 1 ? list.splice(list.length > 2 ? 1 : 0, 1)[0] : null;
  const seats = [44, 50, 56, 62, 68, 74];
  list.slice(0, seats.length).forEach((p, i) => {
    const el = document.createElement("div");
    const faceRight = i % 2 === 0;          // сидят парами, лицом друг к другу
    el.className = `k-person k-hm k-sit${faceRight ? "" : " face-left"}${p.me ? " me" : ""}`;
    el.style.left = `${seats[i]}%`;
    // 1.54: те же человечки, что в зале; за столом видно только по пояс
    el.innerHTML = `<div class="k-cut">${hallMan({ ...p.look, pose: i % 3 === 1 ? "p5" : "p2" })}</div><i class="k-can"></i>`;
    if (p.me) { const tag = document.createElement("b"); tag.className = "you-tag"; tag.textContent = nm(); el.appendChild(tag); }
    people.appendChild(el);
  });
  if (standing) {
    const el = document.createElement("div");
    el.className = "k-person k-hm standing face-left";
    el.innerHTML = hallMan({ ...standing.look, pose: "p3" });   // стоит спиной, выбирает в автомате
    people.appendChild(el);
  }
  const k = $("kitchen");
  k.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => k.classList.add("show")));
  $("breakSkip").hidden = false;
  nextKChatAt = performance.now() + 900;
  setKitchenClock();
  buildGarland();
  spawnWalker();
  requestRender();
}
function setKitchenClock() {
  const m = (SHIFT_START + state.shiftSeconds) % 1440;
  $("kHour").style.transform = `rotate(${((m / 60) % 12) * 30}deg)`;
  $("kMin").style.transform = `rotate(${(m % 60) * 6}deg)`;
  $("kMicro").textContent = `0:${pad(59 - (state.shiftSeconds * 7) % 60)}`;
}
let nextKChatAt = 0;
function kitchenChat(now) {
  if (now < nextKChatAt || document.hidden) return;
  nextKChatAt = now + rand(2600, 4200);
  const people = [...document.querySelectorAll("#kPeople .k-person")];
  if (!people.length) return;
  const p = pick(people);
  p.querySelectorAll(".chat").forEach(c => c.remove());
  const el = document.createElement("span");
  el.className = "chat";
  el.textContent = pick(t("k_chat").split("|"));
  p.appendChild(el);
  setTimeout(() => el.remove(), 2800);
  const sip = pick(people);
  if (!sip.classList.contains("standing")) { sip.classList.add("drinking"); setTimeout(() => sip.classList.remove("drinking"), 1500); }
}
// Убрать кухню без последствий (загрузка сохранения, сброс).
function dropBreak() {
  if (!brk) return;
  brk.timers.forEach(clearTimeout);
  brk = null;
  stopWalker();
  $("kitchen").classList.remove("show");
  $("kitchen").hidden = true;
  $("kPeople").innerHTML = "";
  $("breakSkip").hidden = true;
  scene.classList.remove("on-break");
}
function endBreak(skipped) {
  if (!brk) return;
  const b = brk;
  brk = null;
  b.timers.forEach(clearTimeout);
  stopWalker();
  state.rested = !skipped;
  const k = $("kitchen");
  k.classList.remove("show");
  setTimeout(() => { if (!brk) { k.hidden = true; $("kPeople").innerHTML = ""; } }, 450);
  $("breakSkip").hidden = true;
  scene.classList.remove("on-break");
  if (crew.player) {
    const pl = crew.player;
    pl.classList.remove("to-kitchen", "face-left");
    pl.classList.add("walking");
    setTimeout(() => { pl.classList.remove("walking"); pl.classList.add("face-left"); }, 1250);
  }
  if (crew.foreman) crew.foreman.classList.remove("to-kitchen");
  crew.bots.forEach(bot => {
    clearTimeout(bot.timer);
    bot.el.classList.remove("walking");
    stopMove(bot);
    bot.el.style.transition = "none";
    bot.x = -8;
    bot.el.style.left = "-8%";
    botWait(bot, rand(150, 900), () => botThink(bot));
  });
  crew.extras.forEach(e => {
    clearTimeout(e.timer);
    e.el.classList.remove("walking");
    stopMove(e);
    e.el.style.transition = "none";
    e.x = -8;
    e.el.style.left = "-8%";
    botWait(e, rand(600, 2200), () => extraThink(e));
  });
  log(t("log_break_end"), "OK");
  toast(t(skipped ? "toast_break_short" : "toast_rested"));
  if (!skipped) crewCheer();
  scheduleRush(performance.now());
  save(false);
  requestRender();
  if (!introActive && !document.hidden) setTimeout(() => { if (!brk && !briefing && !outro) showRolePick("break"); }, reduceMotion ? 50 : 700);
}
