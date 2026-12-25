"use strict";
/* 2.12: кореша с настоящего склада. Первые четверо — бригада (20-crew.js). Знакомятся с ними разговором:
   новенький ждёт на складе с «!», после диалога он в state.hired. Денег за людей в игре нет и быть не должно. state.hired — кого позвал.
   Говорит каждый на своём языке при любом языке игры, поэтому фразы лежат здесь, а не в i18n.js.
   Фотографий в проекте нет и быть не должно: внешность задана цветами и буквами ниже. */
const FR_LONG = { 1: "..hhHHHHhhhh....", 2: ".hhHHhhHHhhhh...", 3: "hhHhhhhhHhhhhh..", 4: "hhhhHhhhhhHhhh..", 5: "hhhHhhhhhhhhhhh.", 6: "hhhhHhhSShhShS..", 7: "hhHhhhSSSSSSSS..", 8: "hhhhHSSSSSSSSSs.", 9: "hHhhhSSSSSSSSSs.", 10: "hhhHhSSSSSSSSSs.", 11: "hhhhhsSSSSSSSss.", 12: "hhHhhsSSSSSSss..", 13: "hhhhzssSSSSss...", 14: ".hhhzsssssss....", 15: ".hHhzzzzssss....", 16: ".hhhzzzzzzz....." };
// Амир: волосы собраны, спереди две светлые пряди
const FR_TIED = { 0: "....hhhhhh......", 1: "..hhHHHHhhhh....", 2: ".hhHHhhhhhyh....", 3: ".hhhhhhhhyyyh...", 4: "ghhhhhhhyyhyyh..", 5: "ghhhhhhyyShSyy..", 6: "gghhhhyySSSSSy..", 7: "gghhhsyySSSSSSy.", 8: "gghhsSySSSSSSSy.", 9: "gghzsSySSSSSSSs.", 10: ".gzszsySSSSSSSs." };
const FR_SPLIT = { ...FR_LONG, 2: ".hhhhhhhhyyh....", 3: "hhHhhhhhyyyyh...", 4: "hhhhhhhyySyyyh..", 5: "hhhhhhyyySSSyy..", 6: "hhhhhhyySSSSSyy.", 7: "hhHhhhyySSSSSSy.", 8: "hhhhhhySSSSSSSy.", 9: "hhHhhhySSSSSSSs.", 10: "hhhhhhySSSSSSSs." };
const FR_MESSY = { 0: "..h..Hh.hH.h....", 1: ".hhHhhHhhHhhh...", 2: "hhHhhHhhhHhhhh..", 3: ".hhhhhhHhhhHhhh.", 4: "ghhhhHhhhhhhhhh.", 5: "gghhhhShhShhSh..", 6: "gggsSSSSSSSSSS..", 7: "gggsSSSSSSSSSSs." };
const FR_PUFF = { 0: "..hHh.hHHh.hh...", 1: ".hHHhhhHhhhHHh..", 2: "hHhhghhhghhHhhh.", 3: "hhghHHhgHHhghHh.", 4: "gHHhhhghhhHhhgh.", 5: "hHhghhHhgShhShh.", 6: "ghhHhgSSSSSSSh..", 7: "hHhgSSSSSSSSSSs.", 8: "ghhhSSSSSSSSSSs.", 9: ".hHgzSSSSSSSSSs." };
const FR_ROUND = { 11: ".zzzssSSSSSSSSs.", 12: ".zzzsssSSSSSSss.", 13: "..zzzsssssssSss.", 14: "..zzzssssssssss.", 15: "..zzzzzsssssss..", 16: "...zzzzzzzzz...." };   // круглое лицо
// рост: 1,78 м — tall 0, каждый сантиметр — 0.6 (чуть сильнее, чем в жизни, чтобы разницу было видно)
const frTall = cm => (cm - 178) * 0.6;
// Виталик: тёмные кудри, сзади длиннее; родинка на лбу
const FR_MULLET = { ...FT_STYLE.curly, 5: "gghhghHhghSghS..", 6: "HghhhsSSSSSSS..", 9: "hghzzSSSSSSSSSs.", 10: "Hhgszs SSSSSSSss".replace(" ", ""), 11: "ghhzssSSSSSSSss.", 12: "hgHzsssSSSSSss..", 13: ".ghzzsssssssss.." };
FT_STYLE.puff = FR_PUFF;
// Богдан: лохматая чёлка на лоб
const FR_SWEPT = { 0: "....hhHhhh......", 1: "..hhHHhhhHhh....", 2: ".hhHhhhHhhhHhh..", 3: "hhHhhhHhhhHhhhh.", 4: "hHhhghhhghhhHhhh", 5: "hhhghhhghhhghhHh", 6: "ghhhhghhhShhShhh", 7: "hhghhhhShSSShSh.", 8: "ghhhsSSSSSSSSSs.", 9: "hghzzSSSSSSSSSs.", 10: ".hgzszsSSSSSSSss" };
// Игнат: прямая чёлка до бровей, волосы на уши
const FR_BOWL = { 0: "....hhhhhh......", 1: "..hhHHHHhhhh....", 2: ".hhHHhhhHhhhh...", 3: ".hhhhHhhhhHhhh..", 4: "ghhhhhhHhhhhhhh.", 5: "ghhhhhhhhhhhhhh.", 6: "gghhhhhhhShhShh.", 7: "gghhhSSSSSSSSS..", 8: "gghhhSSSSSSSSSs.", 9: "gghhzSSSSSSSSSs.", 10: ".ghhzsSSSSSSSss." };
const FR_ORANGE = "#f47b20";
const FR_LOOKS = [
  { fr: "yur", hair: "#6f5644", skin: "#ecc4a4", eye: "#4a3a26", shirt: "#6a6b43", sleeve: "#6a6b43", bare: true, pants: "#3c4f74", pin: "#7f93b8", boot: "#2a2a30", vest: "#212b4d", band: "#d8d33a", beard: 0.35, pierce: true, belt: true, mane: "loose", flare: true, wide: 0.94, tall: frTall(183), head: ftHead(FR_LONG) },
  { fr: "bog", hair: "#5a3f2c", skin: "#f0c6aa", eye: "#4b3a2e", shirt: "#1f2233", sleeve: "#1f2233", pants: "#2c2f33", boot: "#1d1e22", glove: "#eceae2", phones: "neck", hood: "#1a1c2c", zip: "#4a4d58", wide: 1, tall: frTall(181), head: ftHead(FR_SWEPT) },
  { fr: "and", hair: "#2a211c", skin: "#d8a27e", eye: "#2b1c14", shirt: "#26262b", sleeve: "#2c2c32", pants: "#1d1e22", boot: "#141418", vest: FR_ORANGE, open: true, beard: 0.5, pod: true, hood: "#33333a", ring: true, wide: 1.36, tall: frTall(183), arm: 1.22, head: ftHead({ ...FT_STYLE.buzz, ...FR_ROUND }) },
  { fr: "vol", hair: "#b99a68", skin: "#edbfa2", eye: "#5a5136", shirt: "#a9abae", sleeve: "#a9abae", pants: "#1d1e22", boot: "#2a2a30", vest: FR_ORANGE, open: true, phones: "head", hood: "#94979b", scarf: "#1a2136", pocket: true, wide: 1.2, tall: frTall(173), arm: 1.1, belly: 9, hips: 1.12, beard: 0.12, head: ftHead({ ...FT_STYLE.buzz, ...FR_ROUND }) },
  { fr: "amir", hair: "#3a2a22", streak: "#d9ab4e", skin: "#edc7a4", eye: "#1d1614", shirt: "#24242a", sleeve: "#2b2624", pants: "#1d1e22", boot: "#e6e6e2", vest: FR_ORANGE, open: true, zip: "#f0f0ec", chain: true, narrow: true, mane: "tail", wide: 0.9, tall: frTall(175), head: ftHead(FR_TIED) },
  { fr: "misha", hair: "#3a2a20", skin: "#e3b08e", eye: "#3a2a1c", shirt: "#56306a", sleeve: "#1f1f24", pants: "#26282d", boot: "#1d1e22", vest: FR_ORANGE, open: true, phones: "neck", beard: 0.2, wide: 1.02, tall: frTall(177), smile: true, head: ftHead(FT_STYLE.short) },
  { fr: "vit", hair: "#2a1f1b", skin: "#e6b594", eye: "#6f8ea6", shirt: "#b3b1ab", sleeve: "#b3b1ab", pants: "#26304a", boot: "#24242a", vest: FR_ORANGE, phones: "neck", beard: 0.16, wide: 1.12, tall: frTall(180), arm: 1.12, open: true, hood: "#a3a19b", print: "#3a3a40", sole: "#d9c21d", head: ftHead(FR_MULLET) },
  { fr: "rud", hair: "#86492c", skin: "#f1cbb2", eye: "#6d7f86", shirt: "#1d1d21", sleeve: "#4a4f55", pants: "#1b1b1f", boot: "#26262b", vest: FR_ORANGE, smile: true, wide: 0.92, tall: frTall(179), open: true, zip: "#73787e", phones: "neck", cans: "#dedbd4", hood: "#4a4f55", scarf: "#1d1d21", seam: "#e8e8e4", head: ftHead(FT_STYLE.curly) },
  { fr: "san", hair: "#dcbc6c", skin: "#efc2a2", eye: "#6b5f50", brow: "#4a3424", shirt: "#1b1b20", sleeve: "#1b1b20", pants: "#2a2b30", flare: true, boot: "#1d1e22", vest: FR_ORANGE, open: true, phones: "brow", smile: true, wide: 0.98, tall: frTall(180), head: ftHead(FR_SWEPT) },
  { fr: "ign", hair: "#241c1a", skin: "#edbd9f", eye: "#4a3020", shirt: "#8f8371", sleeve: "#8f8371", pants: "#2b2d33", boot: "#1d1e22", vest: "#24335e", band: "#d8d33a", hood: "#857966", pod: true, wide: 0.98, tall: frTall(180), head: ftHead(FR_BOWL) }
].map(l => ({ wide: 1, tall: 0, legRefl: false, cap: "", ...l, id: "fr-" + l.fr }));
const FR_MARCEL = { id: "marcel", hair: "#b8935f", skin: "#d2ab78", eye: "#4a5a6a", shirt: "#d3202f", sleeve: "#d3202f", bare: true, pants: "#1d1e22", shorts: true, boot: "#d2ab78", lanyard: "#17181c", badge: true, wide: 1, tall: 3, cap: "#d3202f", legRefl: false, head: ftHead(FT_STYLE.cap) };
const WK_CREW = [...FR_LOOKS, ...[
  { hair: "#1d1f22", skin: "#c08a64", eye: "#1d1a18", top: "#23262d", style: "beanie", cap: "#2f3440", stubble: true, wide: 1.12 },
  { hair: "#8d9397", skin: "#e3b48f", eye: "#4a3020", top: "#7a2f38", style: "short", stubble: true, wide: 1.1 },
  { hair: "#4a3426", skin: "#e8bd98", eye: "#3b2416", top: "#6b7075", style: "bun", wide: 0.88, tall: -2 },
  { hair: "#2c2f33", skin: "#a8714e", eye: "#1d1a18", top: "#56606a", style: "cap", cap: "#33476b", stubble: true, wide: 1.06 },
  { hair: "#5a4630", skin: "#e3b48f", eye: "#4a3020", top: "#4a5a3a", style: "beanie", cap: "#7a2f38", wide: 0.94, tall: 2 }
].map((l, i) => ({ id: "crew" + i, hair: l.hair, skin: l.skin, eye: l.eye, shirt: l.top, sleeve: l.top, pants: ["#34405c", "#3d4453", "#4b443a", "#2f3340"][i % 4], boot: ["#5a4433", "#2a2a30"][i % 2], vest: FR_ORANGE, legRefl: i % 2 === 0, stubble: l.stubble, wide: l.wide || 1, tall: l.tall || 0, cap: l.cap || "", head: ftHead(FT_STYLE[l.style]) }))];

/* ---- с кем уже познакомился ---- */
const FR_N = FR_LOOKS.length;                                 // после друзей в WK_CREW идут случайные рабочие
const FR_BR = ["yur", "bog", "and", "vol"], FR_NEW = ["amir", "misha", "vit", "rud", "san", "ign"];
const FR_ORDER = ["yur", "rud", "bog", "misha", "san", "vol", "amir", "ign", "vit", "and"];   // в таком порядке выходят новенькие
const frLook = id => WK_CREW.find(l => l.fr === id);
const frHere = id => state.hired.includes(id);
const frCount = () => state.hired.length;
const frLeft = () => FR_ORDER.filter(id => !frHere(id));
const frName = id => (FR_BR.includes(id) ? brName(FR_BR.indexOf(id)) : t("fr_" + id));
const frPerk = id => t(FR_BR.includes(id) ? "br_p" + FR_BR.indexOf(id) : "fr_p_" + id);
const frSlot = i => (frHere(FR_BR[i]) ? WK_CREW[i] : WK_CREW[FR_N + i]);            // пока кореша нет, на его месте случайный рабочий
const frExtras = () => WK_CREW.slice(FR_N).concat(FR_NEW.filter(q => q !== "misha" && frHere(q)).map(frLook));
const frKitchen = () => (frHere("vit") ? frLook("vit") : WK_CREW[FR_N]);
const frHall = () => { const l = ["amir", "rud", "san", "ign"].filter(frHere), k = state.shiftsDone % Math.max(1, l.length); return [l.length ? frLook(l[k]) : WK_CREW[FR_N + 2], l.length > 1 ? frLook(l[(k + 1) % l.length]) : WK_CREW[FR_N + 3]]; };
/* ---- что говорят ---- */
const FR_SAY = {
  yur: { hi: "Привіт, сонечко! Я Юрчик", idle: "Привіт, сонечко!|Ой, важка яка…|Та все буде добре|Хто сумний? Іди обійму|Ви в мене найкращі|Не поспішай, спинку бережи", ask: "Кава є? Дай ковточок", ok: "Дякую, сонечко!", boost: "Тримайся, я допоможу!", ship: "Який ти молодець!", spill: "Дякую, золотко!", bump: "Ой! Нічого, нічого…", shh: "Тихо, шеф іде!", chat: "Кому чаю налити?|Я вам печиво приніс|Всі поїли? Точно всі?|Ой, як же я вас люблю" },
  bog: { hi: "Богдан. Якшо шо, я на вузеку", idle: "Та нормально всьо|Отойди, бо переїду|Я тіки на п'ять мінут|Куди спішиш? Смєна довга|Щас подвезу, не кіпішуй|Не їде? Щас поїде", ask: "Слухай, кофе принеси, а?", ok: "О, то діло", ship: "Поїхала, родная", spill: "Та я сам би… але дякую", bump: "Ти шо, без прав?", cover: "Щас перекрию проїзд", shh: "Начальник іде, роби вид, шо работаєш", chat: "Я сплю з відкритими глазами|Вузек мій не чіпать|Шо там по часу?|Ше чаю, і поїхали" },
  and: { hi: "Андропов. Работаем", idle: "Нормально.|Не тяжёлая.|Сделаем.|Дай сюда.|Кто поставил?|*пик*|Одной рукой.", ask: "Кофе. Чёрный.", ok: "Уважаю.", ship: "Хорошо.", spill: "Поднял? Молодец.", bump: "Тележку не сломал?", shh: "Шеф.", chat: "Ем.|Нормально.|Ещё порцию.|Помолчим." },
  vol: { hi: "ШО?! Я Володя! Я в навушниках!", idle: "Та шо це за #@%!?!|ХТО ТАК ВАНТАЖИВ?!|Давай-давай, не спи!|ШО? Я в навушниках!|Та я це однією рукою!", ask: "КАВИ МЕНІ, #@%!", ok: "ОЦЕ ЛЮДИНА!", fix: "ЇДЬ, #@%!!!", ship: "ПІШЛА, #@%!", spill: "ДЯКУЮ, БРАТАН!", bump: "ТИ ШО, #@%!?!", shh: "О, шеф іде. Ну все, #@%!", yell: "ХТО ВЗЯВ МІЙ СКАНЕР, #@%!?!|НОРБЕРТ! ІДИ СЮДИ!|ШО ЗА #@%! НА ЛЕНТІ?!|ЦЕ НЕ КОРОБКА, ЦЕ #@%!!!", chat: "ДЕ МОЯ ЛОЖКА, #@%!?|ШО? А? НЕ ЧУЮ!|О ТО БОРЩ, #@%!|ХТО ЗЇВ МОЄ?!" },
  amir: { hi: "Амир. Не торопись, успеем", idle: "Да всё нормально будет|Не торопись, успеем|Я тут постою, подумаю|Лента горит? Вижу|Упала? Ну, бывает", ok: "Спасибо, спокойно", save: "Бывает. Работай дальше", ship: "Вот и славно", spill: "Спасибо. Я бы и сам, но потом", bump: "Больно. Но ладно", shh: "Идёт. Ничего страшного", chat: "Тишина. Хорошо|Марсель сегодня грустный|Ещё посидим|Куда спешить-то" },
  misha: { hi: "Разбудите, когда смена кончится. Миша", idle: "Я не сплю, я сканирую изнутри", jokes: "Почему коробка грустная? Её никто не поднял!|Паллета. Пал. Лета. Поняли? Лето упало!|Осторожно, стекло… А если оно уже стекло?|Знаете, почему лента устала? Она весь день на работе!|Как зовут посылку без адреса? Потеряшка. Как меня!|Что сказал сканер посылке? Пик. Ну смешно же!", caught: "Я НЕ СПЛЮ! Я тележку проверяю!", bump: "Мам, ещё пять минут…", chat: "Хр-р-р…|А что ест сканер? Штрих-кеды!|Разбудите к пятнице" },
  vit: { hi: "Виталик. Садись, поговорим о жизни", idle: "Человек по природе хищник. А мы коробки носим|Мясо, сон, работа. Всё|Лента как отношения: встала, а ты всё ждёшь|Моя бывшая тоже говорила: «Хрупкое»", talk: "Вот смотри. Человек сто тысяч лет ел мясо…|…а потом придумал булки. И смены по двенадцать часов|Бывшая говорила: «Ты много думаешь». А кто-то же должен!;Почему все боятся шефа? Стадо. Природа человека|А хищник не боится. Хищник сыт|Вот я утром съел шесть яиц. И спокоен;Бывшая ушла к вегетарианцу|Я не злюсь. Ему там нечего есть|Мораль: выбирай по питанию, а не по глазам", ship: "Охота удалась", spill: "Вот это по-человечески", bump: "Реакция у меня хорошая. У тебя нет", shh: "Вожак идёт", chat: "Хлеб? Не, я на мясе|Булку забирай, мне нельзя|Шесть яиц и стейк. Это завтрак|Бывшая бы не поняла|Человек человеку волк. А волк хотя бы не врёт" },
  rud: { hi: "Рыжий. Дай пять, хи-хи!", idle: "Хи-хи!|Дай пять!|Ой, не могу, хи-хи|Ещё чуть-чуть, и домой|После смены идём есть?|Нормально сегодня валит", five: "Есть контакт!", ship: "Красава!", spill: "Спасибо! С меня чай", bump: "Эй! Осторожно!", shh: "Шеф, шеф!", chat: "Хи-хи, ты видел его лицо?|Куда после смены?|Суши или шаурма?|Фотку сделаем?|Давайте все вместе в субботу" },
  san: { hi: "Саня. Спорим, рассмешу?", idle: "Спорим, рассмешу?|Наушники на лбу, чтобы мысли слушать|У тебя шнурок развязан. Шучу!|Стойка! Тебе посылка. В бубен!|Амир, моргни, если живой|Игнат, улыбнись, камера!", prank: "Норберт, вас к телефону! В Цешине!|Шеф, там Марсель уволился!|Шеф, у вас на спине наклейка «Хрупкое»!", ship: "И не возвращайся!", spill: "Скажем, что так и было", bump: "Ого, это уже не шутка!", shh: "Шеф! Всем сделать умные лица!", chat: "Макароны будешь? Я уже съел|Кто смешал сахар с солью? Ну я|Игнат опять серьёзный. Лечим?|Амир, это была шутка. Можно смеяться" },
  ign: { hi: "Игнат. Что надо делать?", idle: "Скан, вузек, грады. Что ещё?|Я тут всё делаю|Кто опять не досканировал?|Дай сюда, я сам|Сначала работа, потом шутки. Саня!", help: "Отойди, я сделаю", ship: "Следующая", spill: "Спасибо. Дальше аккуратнее", bump: "Кто тебя учил ездить?", shh: "Начальник справа. Работаем", chat: "Пять минут, и я на вузек|Я не злой. У меня лицо такое|Саня, верни вилку|Кто сегодня на скане?" }
};
const frSay = (c, k) => { const l = c && (c.look || c), s = l && l.fr && FR_SAY[l.fr][k]; return s ? pick(s.split("|")) : ""; };

/* ---- живой склад: новенькие ---- */
const FR_CART = 1262;
function frInit() {
  WK.saved = false; WK.napAt = -99; WK.talkAt = -99; WK.fiveAt = -99; WK.yellAt = 22; WK.talk = null; WK.grin = 0; WK.dlg = null; WK.duo = null; WK.duoAt = 9; WK.prankAt = -99; WK.helped = false;
  frGuest(); FR_NEW.filter(frHere).forEach((id, i) => {
    const nap = id === "misha"; if (WK.crew.some(c => c.look.fr === id)) return;
    WK.crew.push({ look: frLook(id), z: nap ? "nap" : undefined, x: nap ? FR_CART : rand(560, 1240), dir: nap ? -1 : 1, ph: i * 2, st: nap ? "nap" : "idle", t: 0, wait: rand(0.5, 3), job: "", box: false, dy: nap ? 8 : 6 + i * 2.5 });
  });
}
const frMan = id => WK.crew.find(c => c.look.fr === id);
function frStep(dt) {
  const m = WK.me, n = WK.nb; if (WK.grin > 0) WK.grin -= dt; frDuoStep(dt); if (WK.ev && !WK.helped && WK.ev.left < 4 && ["jam", "spill"].includes(WK.ev.k)) { const c = frMan("ign"); if (c && !c.guest && c.st !== "down" && WK.ev.c !== c) { WK.helped = true; wkSay(c, FR_SAY.ign.help, 2600); wkeEnd(true, wkePay(40)); } }
  if (WK.talk) { const k = WK.talk; k.t -= dt; if (Math.abs(m.x - k.c.x) > 60 || m.st === "down") { WK.talk = null; k.c.wait = 0.5; } else if (k.t <= 0) { if (k.l.length) { wkSay(k.c, k.l.shift(), 2300); k.t = 2.2; } else { WK.talk = null; WK.talkAt = WK.t; k.c.wait = 1; addXP(60); wkPop(t("fr_wise"), m.x, 112, "good"); sfx("level"); } } }
  WK.yellAt -= dt; const v = frMan("vol");                    // Володя орёт, начальник идёт к нему, а не к тебе
  if (v && brOn(3) && WK.yellAt <= 0 && !state.fin.on && n.st !== "tell" && !WK.seen && !WK.talk && v.st !== "down") { WK.yellAt = rand(38, 60); wkSay(v, frSay(v, "yell"), 2600); n.to = clamp(v.x, 290, 1990); n.wait = 0; wkHint(t("br_yell", { n: brName(3) }), 2600); }
}
function frCrew(c, dt) {                                      // Миша живёт в тележке
  if (WK.duo && (WK.duo.a === c || WK.duo.b === c)) { c.t += dt; return true; }
  if (c.st !== "nap" && c.st !== "guest") return false; if (c.st === "guest") c.dir = WK.me.x >= c.x ? 1 : -1; c.t += dt; c.mv = false; c.up = 0; return true;
}
function frOption() {
  const m = WK.me; if (m.carry.length || WK.talk) return null; const by = (id, d) => { const c = frMan(id); return c && c.st !== "down" && c.st !== "cover" && Math.abs(c.x - m.x) < d ? c : null; };
  if (frDuoNear()) return ["join"];
  const talk = WK.crew.filter(c => c.look.fr && c.st !== "down" && c.st !== "cover" && Math.abs(c.x - m.x) < (c.st === "nap" ? 42 : 30) && (c.guest || frFresh(c.look.fr))).sort((a, b) => !!b.guest - !!a.guest)[0]; if (talk) return ["talk", talk];
  if (WK.t - WK.napAt > 45 && by("misha", 42)) return ["wake"];
  if (WK.t - WK.talkAt > 70 && by("vit", 28)) return ["listen"];
  if (WK.t - WK.fiveAt > 60 && by("rud", 28)) return ["five"];
  if (WK.t - WK.prankAt > 60 && WK.nb.st === "walk" && by("san", 28)) return ["prank"];
  return null;
}
function frAct(k) {
  const m = WK.me;
  if (k === "wake") {
    const c = frMan("misha"), n = WK.nb; WK.napAt = WK.t; m.pose = "scan"; m.busy = 0.3; c.awake = WK.t + 4;
    if (Math.abs(n.x - c.x) < 260 && !state.fin.on) { const p = wkePay(45); wkSay(c, FR_SAY.misha.caught, 2600); WK.earned += p; earn(p); wkPop(`+${money(p)}`, m.x, 112, "good"); wkHint(t("fr_saved_m"), 3000); sfx("win"); return; }
    wkSay(c, frSay(c, "jokes"), 3600); const good = Math.random() < 0.5;
    setTimeout(() => { if (!WK) return; if (good) { WK.grin = 2.5; m.en = Math.min(100, m.en + 35); wkPop(t("fr_laugh"), m.x, 112, "good"); sfx("achieve"); } else { wkPop(t("fr_silence"), m.x, 112, "dim"); sfx("tick"); } }, 2000);
  }
  if (k === "listen") { const c = frMan("vit"); c.st = "idle"; c.box = false; c.job = ""; c.wait = 12; c.dir = m.x >= c.x ? 1 : -1; m.dir = -c.dir; WK.talk = { c, l: pick(FR_SAY.vit.talk.split(";")).split("|"), t: 0 }; }
  if (k === "join") { frJoin(); return; }
  if (k === "prank") { const c = frMan("san"), n = WK.nb; WK.prankAt = WK.t; c.wait = 1.5; wkSay(c, frSay(c, "prank"), 2800); c.dir = n.x >= c.x ? 1 : -1; n.to = m.x > 1100 ? 290 : 1990; n.wait = 0; n.dodge = 0; n.away = WK.t + 14; WK.sus = 0; wkHint(t("fr_prank"), 3000); sfx("whistle"); WK.grin = 2.5; }
  if (k === "five") { const c = frMan("rud"); WK.fiveAt = WK.t; m.pose = c.pose5 = "five"; m.busy = 0.5; c.five = WK.t + 0.5; c.wait = 1; c.dir = m.x >= c.x ? 1 : -1; m.dir = -c.dir; wkSay(c, FR_SAY.rud.five); wkPop(t("fr_five"), m.x, 112, "good"); sfx("combo" in SFX ? "combo" : "buy"); }
}
const frMult = () => (WK && WK.t - WK.fiveAt < 20 ? 1.25 : 1);
function frCalm() {                                           // при Амире первая ошибка не сбивает серию
  const c = WK && frMan("amir"); if (!c || WK.saved || WK.run < 3) return false; WK.saved = true; wkSay(c, FR_SAY.amir.save, 2600); wkPop(t("fr_keep"), WK.me.x, 118, "good"); return true;
}
/* ---- разговоры ----
   FR_DLG[id] = [знакомство, разговор, разговор, …]; разговор = [что говорит, [[ответ RU, ответ PL, что он на это, доверие], …]].
   С каждым один новый разговор за смену. Свои слова друзья говорят на своём языке. */
const FR_DLG = {
  yur: [
    ["Ой, привіт! Ти новенький? Чого такий сумний, сонечко? Я Юрчик.", [["Просто устал", "Jestem po prostu zmęczony", "Тоді тримайся біля мене. У мене завжди є банка енергетика і добре слово.", 1], ["Да нормально всё. А ты всегда такой весёлый?", "Wszystko gra. Ty zawsze taki wesoły?", "А шо, плакати? Коробки від сліз розмокнуть!", 1]]],
    ["Слухай, а ти сьогодні їв? Тільки чесно.", [["Кофе считается?", "Kawa się liczy?", "Ні! Ой, горе моє… На перерві підеш зі мною.", 1], ["Поел, спасибо, Юрчик", "Jadłem, dzięki, Jurczyk", "Оце я розумію! Тепер я спокійний.", 1]]],
    ["Мені сьогодні посилка попалась, а на ній сердечко намальоване. Уявляєш?", [["Это знак", "To znak", "От і я так подумав! Поклав її зверху, щоб не пом'ялась.", 1], ["Может, просто «хрупкое»?", "Może po prostu „ostrożnie”?", "Серце теж крихке, сонечко. Все сходиться.", 1]]],
    ["Якби склад закрили на один день, шо б ти робив?", [["Спал бы", "Spałbym", "І я б тебе ковдрою накрив. І сказав усім: тихо!", 1], ["Позвал бы всех наших куда-нибудь", "Zabrałbym gdzieś całą ekipę", "Всіх-всіх? Ой, я зараз розплачусь…", 1]]]
  ],
  rud: [
    ["О, привет! Хи-хи. А ты чего так серьёзно коробку несёшь?", [["Потому что она тяжёлая", "Bo jest ciężka", "Хи-хи, ну давай хоть пятюню дам, легче станет!", 1], ["А как надо?", "A jak trzeba?", "С улыбкой! Смотри на меня. Вот. Работает же!", 1]]],
    ["Я вчера в бусе уснул. Проснулся, а там все меня фоткают.", [["Покажи фотку!", "Pokaż zdjęcie!", "Ни за что! Хи-хи… Ладно, на перерыве.", 1], ["Гарный ты даже во сне", "Nawet we śnie jesteś przystojny", "Ну всё, я покраснел. Хотя куда ещё рыжее!", 1]]],
    ["После смены суши или шаурма? Думай хорошо, от этого зависит всё.", [["Шаурма", "Kebab", "Вот это человек! Беру две.", 1], ["Суши", "Sushi", "Тогда с тебя палочки, я вилкой ем. Хи-хи.", 1]]],
    ["А давай наперегонки до ворот? Только тихо, чтобы Норберт не видел.", [["Погнали!", "Dawaj!", "Стой, у меня шнурок! …Ладно, ты выиграл. Хи-хи.", 1], ["Норберт увидит", "Norbert zobaczy", "Норберт бы сам побежал, просто стесняется.", 1]]]
  ],
  bog: [
    ["Отойди трохи, бо переїду. О, ти новий? Богдан. Я на вузеку.", [["А прокатишь?", "Podwieziesz mnie?", "Сідай на палету. Но я нічо не бачив і ти нічо не бачив.", 1], ["А права на него есть?", "A masz na to prawo jazdy?", "Є. Я їх сам собі дав.", 1]]],
    ["Знаєш, скільки я за ніч проїжджаю? Я считав. До Кракова.", [["И обратно?", "I z powrotem?", "Обратно тоже. Но там пробка біля двадцять п'ятих ворот.", 1], ["Надо было ехать к морю", "Trzeba było jechać nad morze", "О. Завтра поверну наліво.", 1]]],
    ["Шось ти тихий сьогодні. Всьо нормально?", [["Нормально, просто думаю", "W porządku, tylko myślę", "Та думай. Я тоже іногда. Потом проходить.", 1], ["Бывает", "Bywa", "Ну то якшо шо, я тут. Або там. Я ж на вузеку.", 1]]],
    ["Вузек скрипить. Як думаєш, шо він хоче?", [["Масла", "Oleju", "А я думав, отпуск. Ну хай буде масло.", 1], ["В отпуск", "Na urlop", "От! Ти його поняв. Він тебе тепер поважає.", 1]]]
  ],
  misha: [
    ["Хр-р… А? Что? Я не сплю! Я Миша. Я тут… проверяю тележку на мягкость.", [["И как, мягкая?", "I co, miękka?", "На троечку. Коробка с подушками уехала в Цешин, я плакал.", 1], ["Норберт идёт!", "Norbert idzie!", "ГДЕ?! …Очень смешно. Уважаю, это была моя шутка.", 1]]],
    ["Вопрос на засыпку. Почему скотч никогда не грустит?", [["Почему?", "Dlaczego?", "Потому что у него всё схвачено! А? А?! Ну смешно же.", 1], ["Миша, не надо", "Misza, nie trzeba", "Поздно! У него всё схвачено! Я два дня придумывал.", 1]]],
    ["Мне приснилось, что я работаю. Это мне оплатят?", [["Только по двойному тарифу", "Tylko podwójnie", "Всё, иду просить у Марчина. Разбуди, если откажет.", 1], ["А во сне ты быстро работал?", "A we śnie szybko pracowałeś?", "Даже там уснул. Получился сон во сне. Это уже кино.", 1]]],
    ["Скажи честно: у меня смешные шутки?", [["Одна из десяти", "Jedna na dziesięć", "Ого, целая одна! Маме позвоню.", 1], ["Смешно, что ты смеёшься первым", "Śmieszne jest to, że śmiejesz się pierwszy", "Так кто-то же должен начать!", 1]]]
  ],
  vol: [
    ["ШО?! А, ЦЕ ТИ! Я ВОЛОДЯ! Я НЕ КРИЧУ, Я В НАВУШНИКАХ!", [["Сними наушники!", "Zdejmij słuchawki!", "ШО?.. О. Так краще. Та ні, #@%!, нудно. Вдягаю назад!", 1], ["ПРИВЕТ, ВОЛОДЯ!", "CZEŚĆ, WOŁODIA!", "ОЦЕ НОРМАЛЬНА ЛЮДИНА! ЧУЮ З ПЕРШОГО РАЗУ!", 1]]],
    ["Лента знов стала! Знаєш, шо я роблю? Кажу їй пару слів, і вона їде!", [["Каких слов?", "Jakich słów?", "#@%! Бачиш? Навіть ти швидше пішов!", 1], ["А инструкцию читал?", "A instrukcję czytałeś?", "Так я її й читаю! Голосно! Просто там всі слова погані!", 1]]],
    ["Угадай, шо я слухаю!", [["Рок?", "Rock?", "КОЛИСКОВІ! Під них коробки кидати, #@%!, саме воно!", 1], ["Тебя слушает весь склад", "Ciebie słucha cała hala", "ХА! Тоді хай платять за квиток!", 1]]],
    ["Чуєш, я сьогодні цілу годину мовчав. Ніхто не помітив?", [["Все испугались", "Wszyscy się przestraszyli", "Норберт підходив, питав, чи я живий! Приємно, #@%!", 1], ["Было скучно", "Było nudno", "ОТ! Склад без мене, як борщ без буряка!", 1]]]
  ],
  amir: [
    ["Привет. Я Амир. Можешь не спешить, коробки никуда не убегут.", [["А если убегут?", "A jeśli uciekną?", "Тогда это уже не наши коробки.", 1], ["Ты всегда такой спокойный?", "Zawsze jesteś taki spokojny?", "Нет. Однажды я моргнул быстрее обычного.", 1]]],
    ["Я познакомился с Марселем. Хороший парень. Слушать умеет.", [["Амир, это манекен", "Amir, to manekin", "Никто не идеален.", 1], ["О чём говорили?", "O czym rozmawialiście?", "Он молчал, я молчал. Лучший разговор за неделю.", 1]]],
    ["Слышишь, как лента шумит? Если закрыть глаза, похоже на море.", [["Правда похоже", "Rzeczywiście podobne", "Вот. А чайка — это Володя.", 1], ["Похоже на ленту", "Brzmi jak taśma", "Тоже хорошо. Ленту я тоже люблю.", 1]]],
    ["Как думаешь, мне сделать третью светлую прядь?", [["Делай", "Rób", "Подумаю. Лет через пять.", 1], ["Две в самый раз", "Dwa są w sam raz", "Согласен. Равновесие.", 1]]]
  ],
  vit: [
    ["Виталик. Скажи мне одно: ты хлеб ешь?", [["Ем", "Jem", "Честный ответ. Тогда булки мои забирай, я на мясе.", 1], ["Смотря с чем", "Zależy z czym", "Вот! Человек думает. Редкость в наше время.", 1]]],
    ["Бывшая сказала, что я слишком много говорю про природу человека. Представляешь?", [["А ты что?", "A ty co?", "Объяснил ей про природу человека. Два часа. Ушла.", 1], ["Может, она права?", "Może ma rację?", "Хм. Это тоже в природе человека. Уважаю за честность.", 1]]],
    ["Почему люди ночью работают? Мы же не совы.", [["Из-за денег", "Dla pieniędzy", "Верно. Сова бы на такое не согласилась.", 1], ["Ночью спокойнее", "W nocy jest spokojniej", "Пока Володя наушники не наденет.", 1]]],
    ["Умный не тот, кто много знает. Умный тот, кто вовремя поел.", [["Запишу", "Zapiszę to", "Запиши. И стейк купи.", 1], ["Это ты сам придумал?", "Sam to wymyśliłeś?", "Утром. Над шестью яйцами.", 1]]]
  ],
  and: [
    ["Андропов.", [["Привет! Помощь нужна?", "Cześć! Potrzebujesz pomocy?", "Нет. А тебе?", 1], ["Ты эту коробку одной рукой держишь?!", "Trzymasz to jedną ręką?!", "Вторая занята. Сканер.", 1]]],
    ["Тяжёлые мне. Лёгкие себе.", [["Спасибо, брат", "Dzięki, bracie", "Нормально.", 1], ["А давай поровну", "Podzielmy po równo", "Уважаю. Но тяжёлые мне.", 1]]],
    ["Кто обидит, скажи.", [["Пока никто", "Na razie nikt", "Хорошо. Но скажи.", 1], ["Шкаф меня вчера ударил", "Wczoraj uderzyła mnie szafa", "Какой шкаф?", 1]]],
    ["Смотри. *пик* Ровно тысяча за ночь.", [["Ты машина!", "Jesteś maszyną!", "Медведь.", 1], ["Дай я тысяча первую", "Daj mi tysiąc pierwszą", "На. *пик* Теперь ты в деле.", 1]]]
  ],
  san: [
    ["Стой! Не двигайся. У тебя на голове… голова! Ха! Саня.", [["Это что, наушники на лбу?", "Masz słuchawki na czole?", "Да. Слушаю, о чём думаю. Пока тишина.", 1], ["Ты всегда такой?", "Zawsze taki jesteś?", "Нет, обычно хуже. Сегодня я ещё не ел.", 1]]],
    ["Я сказал Игнату, что улыбка сжигает калории. Он сканировал с улыбкой целую минуту.", [["И что?", "I co?", "Лента остановилась. Испугалась.", 1], ["Рекорд", "Rekord", "Я засёк! Минута и четыре секунды.", 1]]],
    ["Спорим, я заставлю Амира засмеяться до конца смены?", [["Спорим на кофе", "Zakład o kawę", "Готовь кофе. Он вчера почти моргнул!", 1], ["Без шансов", "Nie ma szans", "Я верю. Однажды у него дёрнулась щека.", 1]]],
    ["Бей в кулак. Нет, сильнее. Нет, это моя челюсть.", [["Прости!", "Przepraszam!", "Нормально! Зато теперь мы официально кореша.", 1], ["Сам сказал сильнее", "Sam mówiłeś, że mocniej", "Уважаю. Ты единственный слушаешь инструкции.", 1]]]
  ],
  ign: [
    ["Игнат. Ты на скан, на вузек или просто стоишь?", [["Пока просто стою", "Na razie po prostu stoję", "Честно. Пошли, покажу, где что лежит.", 1], ["А ты где работаешь?", "A ty gdzie pracujesz?", "Везде. Где горит, там и я.", 1]]],
    ["Все думают, что я злой. А у меня просто такое лицо.", [["Да, есть немного", "Trochę tak wygląda", "Вот. А внутри я доволен. Просто далеко внутри.", 1], ["Нормальное лицо", "Normalna twarz", "Спасибо. Это я сейчас улыбаюсь.", 1]]],
    ["У меня жилетка как у Юрчика. Он теперь зовёт меня братом.", [["Вам идёт", "Pasuje wam", "Он сказал то же самое. И обнял. Три раза.", 1], ["А ты что?", "A ty co?", "А что я. Обнял.", 1]]],
    ["Сегодня скан, потом вузек, потом фура. Люблю, когда всё по порядку.", [["А отдыхать когда?", "A kiedy odpoczywasz?", "Между «потом» и «потом».", 1], ["Давай помогу", "Pomogę ci", "Давай. Вдвоём быстрее. И скучать некогда.", 1]]]
  ]
};
const frTalk = id => state.frTalk[id] || (state.frTalk[id] = { n: 1, s: -1 });
const frFresh = id => frHere(id) && frTalk(id).s !== state.shiftsDone;                  // есть новый разговор в эту смену
const frKey = () => state.shiftsDone * 2 + (state.shiftSeconds > BREAK_AT ? 1 : 0);       // новенький может выйти в начале смены и после перерыва
function frGuest() {
  const id = frLeft()[0]; if (!id || WK.attract || tourOn() || state.fin.on || state.frAt >= frKey()) return;
  const nap = id === "misha", c = { look: frLook(id), guest: true, z: nap ? "nap" : "guest", x: nap ? FR_CART : pick([700, 835, 1210]), dir: -1, ph: 0, st: nap ? "nap" : "guest", t: 0, wait: 0, job: "", box: false, dy: 8 };
  WK.crew.push(c); setTimeout(() => { if (WK && c.guest && !WK.dlg) wkHint(t("fr_guest"), 4200); }, 5200);
}
function frTalkOpen(c) {
  const id = c.look.fr, q = c.guest ? FR_DLG[id][0] : FR_DLG[id][frTalk(id).n], el = document.createElement("div"); c.mv = false; if (c.st !== "nap") { c.dir = WK.me.x >= c.x ? 1 : -1; WK.me.dir = -c.dir; c.st = c.guest ? "guest" : "idle"; c.box = false; c.job = ""; c.wait = 1.5; } else c.awake = WK.t + 3;
  if (WK.duo) frDuoEnd(); WK.keys.clear(); WK.me.vx = 0; WK.me.auto = null; WK.says.forEach(z => z.el.remove()); WK.says = []; $("wkHint").hidden = true; wkDraw();
  el.className = `fr-dlg${id === "vol" ? " loud" : ""}`; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", frName(id)); const L = window.I18N && window.I18N.lang === "pl" ? 1 : 0;
  el.innerHTML = `<div class="fr-dt"><img src="${ptURL(id, c.st === "nap" ? "sleep" : "")}" alt=""><div><b>${escapeHtml(frName(id))}</b><p aria-live="polite">${escapeHtml(q[0])}</p></div></div><div class="fr-da">${q[1].map((a, i) => `<button type="button" data-a="${i}">${escapeHtml(a[L])}</button>`).join("")}</div>`;
  WK.el.appendChild(el); WK.dlg = { el, c, q, id, done: false }; sfx("tick"); el.addEventListener("click", e => { const b = e.target.closest("button"); if (b) frAnswer(b.dataset.a); }); el.addEventListener("pointerdown", e => e.stopPropagation()); el.querySelector("button").focus({ preventScroll: true });
}
function frAnswer(i) {
  const d = WK && WK.dlg; if (!d) return; if (d.done) { frTalkEnd(); return; }
  const a = d.q[1][+i]; if (!a) return; d.done = true; d.d = a[3]; d.el.querySelector("img").src = ptURL(d.id, d.id === "and" && !frHere("and") ? "" : "happy"); d.el.querySelector("p").textContent = a[2]; d.el.querySelector(".fr-da").innerHTML = `<button type="button" data-a="x">${escapeHtml(t("fr_bye"))}</button>`; d.el.querySelector("button").focus({ preventScroll: true }); sfx("scan");
}
function frTalkEnd() {
  const { el, c, id, d, done } = WK.dlg; el.remove(); WK.dlg = null; WK.last = performance.now(); if (!done) return;
  const k = frTalk(id), i = FR_BR.indexOf(id); k.s = state.shiftsDone;
  if (c.guest) {                                             // познакомились: теперь он в бригаде
    c.guest = false; state.hired.push(id); state.frAt = frKey(); if (c.st !== "nap") { c.z = undefined; c.st = "idle"; c.wait = 1; } if (i >= 0) c.br = i;
    log(t("fr_log", { n: frName(id) }), "DONE"); sfx("achieve"); wkHint(t("fr_met", { n: frName(id), p: frPerk(id) }), 5200);
  } else { k.n = k.n + 1 >= FR_DLG[id].length ? 1 : k.n + 1; WK.me.en = Math.min(100, WK.me.en + 15); sfx("buy"); }
  addXP(20); if (i >= 0) brTrust(i, d); else wkPop(t("fr_closer"), c.x, 128, "good"); brDraw(true); save(false);
}
function frDlgKey(e) {
  if (e.code === "Tab") return; e.stopPropagation(); if (e.code === "Escape") { e.preventDefault(); if (!e.repeat) frTalkEnd(); return; }
  const n = { Digit1: 0, Digit2: 1, Numpad1: 0, Numpad2: 1 }[e.code]; if (n !== undefined && !e.repeat) { e.preventDefault(); if (!WK.dlg.done) frAnswer(n); }
  if (e.code === "KeyE" && !e.repeat) { e.preventDefault(); document.activeElement?.closest?.(".fr-dlg button")?.click(); }
}
function frMarks(F, fl) {
  if (frDuoNear()) { const x = Math.round((WK.duo.a.x + WK.duo.b.x) / 2), y = Math.round(fl - 30); F(x - 8, y, 17, 11, "#14151f"); F(x - 7, y + 1, 15, 9, "#4fd36a"); [-4, 0, 4].forEach(o => F(x + o - 1, y + 4, 2, 2, "#14151f")); }                                     // «!» — новенький, облачко — есть о чём поговорить
  WK.crew.forEach(c => { const id = c.look.fr; if (!id || c.st === "down" || c.st === "cover" || (WK.duo && (WK.duo.a === c || WK.duo.b === c)) || !(c.guest || frFresh(id))) return; const y = Math.round(fl - (c.st === "nap" ? 74 : 112) - c.dy + Math.sin(WK.t * 4) * 2), x = Math.round(c.x) - (c.st === "nap" ? 14 : 0);
    if (c.guest) { F(x - 7, y - 6, 15, 21, "#14151f"); F(x - 6, y - 5, 13, 19, "#ffd23a"); F(x - 1, y - 3, 3, 9, "#14151f"); F(x - 1, y + 8, 3, 3, "#14151f"); }
    else { F(x - 8, y, 17, 11, "#14151f"); F(x - 7, y + 1, 15, 9, "#ffd23a"); F(x - 2, y + 10, 5, 3, "#14151f"); F(x - 1, y + 9, 3, 3, "#ffd23a"); [-4, 0, 4].forEach(o => F(x + o - 1, y + 4, 2, 2, "#14151f")); } });
}
/* ---- друзья болтают между собой ----
   FR_DUO: [кто, кто, реплики "a:…|b:…", моя реплика RU, PL, что на неё отвечают "a:…"].
   На складе один подходит к другому; встрять можно один раз. Те же разговоры звучат в столовой. */
const FR_DUO = [
  ["san", "amir", "a:Амир, скажи что-нибудь смешное|b:Нет.|a:ХА! Видели?! Гений!", "Я тоже смеюсь", "Też się śmieję", "b:Странные вы. Но хорошие."],
  ["san", "ign", "a:Игнат, улыбнись, птичка вылетит!|b:Это мостовой кран.|a:Ну крану улыбнись!", "Игнат, один разок!", "Ignat, choć raz!", "b:Уже. Вы пропустили."],
  ["ign", "amir", "a:Ты сколько отсканировал?|b:Одну. Но с душой.|a:…Засчитано.", "А я две, и без души", "A ja dwie, bez duszy", "b:Вот видишь. Не то."],
  ["vit", "misha", "a:Миша, что для тебя счастье?|b:Когда подушка с двух сторон холодная.|a:…А ведь это глубоко.", "Миша, ты философ!", "Misza, jesteś filozofem!", "b:Я просто спал на этом вопросе."],
  ["vol", "and", "a:АНДРОПОВ, ШО ТИ ТАК ТИХО, #@%!|b:Нормально.|a:ОЦЕ РОЗМОВА! ЛЮБЛЮ З НИМ БАЛАКАТЬ!", "Володя, тише!", "Wołodia, ciszej!", "a:ШО?! ГУЧНІШЕ? ДОБРЕ!"],
  ["yur", "vol", "a:Володичку, ти сьогодні такий гарний|b:ЮРЧИК, #@%!, НЕ ПРИ ВСІХ!|a:Він соромиться, золотко моє", "Обнимитесь уже", "Przytulcie się wreszcie", "a:Вже йду! Володю, стій!"],
  ["bog", "misha", "a:Миша, подвинься, бо я палету ставлю|b:А если я и есть палета?|a:Тогда щас заскладую.", "Богдан, осторожно, он хрупкий!", "Bohdan, ostrożnie, on jest delikatny!", "a:Поняв. Клею наклейку."],
  ["rud", "san", "a:Саня, хи-хи, покажи ещё раз Норберта|b:«Так, все сюда! Кто опять не выспался?»|a:Хи-хи-хи, не могу!", "Он сзади стоит!", "On stoi za wami!", "b:ГДЕ?! …Ты опасный человек. Наш."],
  ["vit", "yur", "a:Юрчик, природа человека жестока|b:Та ні, ти просто голодний. На печиво|a:Я на мясе… Ладно. Одно.", "Виталик ест печенье!", "Witalik je ciastko!", "a:Это исследование. Никому ни слова."],
  ["ign", "bog", "a:Дай вузек на пять минут|b:Дам. Но він мене любить більше|a:Он железный.|b:Не слухай його, маленький…", "Можно мне порулить?", "Mogę pojechać?", "b:Спочатку познайомся з ним."],
  ["amir", "and", "a:Хорошая ночь.|b:Да.|a:Поговорили.", "Не ссорьтесь, парни", "Chłopaki, nie kłóćcie się", "b:Всё. Помирились."],
  ["rud", "yur", "a:Юрчик, дай пять!|b:Краще обійму!|a:Хи-хи, задушишь!", "И меня!", "I mnie!", "b:Йди сюди, сонечко, всім вистачить!"],
  ["vol", "misha", "a:МИША, ПІДЙОМ!|b:Я не сплю, я думаю с закрытыми глазами|a:А ХРОПИШ НАВІЩО?!", "Он думает вслух", "On myśli na głos", "b:Вот! Человек понимает."],
  ["vit", "san", "a:Саня, шутка — это защита от страха|b:А ты чего боишься?|a:Хлеба.", "И бывшей!", "I byłej!", "a:…Она тоже была хлебом."],
  ["bog", "vol", "a:Вова, не кричи, вузек лякається|b:ТО СКАЖИ ЙОМУ, ШО Я ДОБРИЙ!|a:Він каже, шо не вірить.", "Я вузеку верю", "Ja wierzę wózkowi", "a:Він передав тобі привіт."],
  ["and", "yur", "a:Тяжёлое — мне.|b:Ой, а серце в тебе яке велике!|a:…Нормальное.", "Андропов покраснел!", "Andropow się zarumienił!", "a:Лампы. Жарко."],
  ["san", "misha", "a:Миша, шутка есть?|b:Почему сканер пикает? Матом ругается!|a:Ха! Украл. Теперь моя.", "Верни ему шутку", "Oddaj mu żart", "a:Поздно, я её уже забыл."],
  ["ign", "yur", "a:Юрчик, у нас жилетки одинаковые.|b:Бо ми брати, Ігнате!|a:…Ладно. Братья.", "А мне такую?", "A dla mnie taka?", "b:Знайдемо! Будемо втрьох ходити!"]
];
const frLines = (d, q = d[2]) => q.split("|").map(l => [d[l[0] === "a" ? 0 : 1], l.slice(2)]);
function frDuoStep(dt) {
  const D = WK.duo, m = WK.me;
  if (!D) {
    WK.duoAt -= dt; if (WK.duoAt > 0 || WK.ev || WK.talk || state.fin.on) return; WK.duoAt = 6;
    const ok = id => { const c = frMan(id); return c && !c.guest && !c.five && ["idle", "slack", "nap"].includes(c.st) && !(c.dodge > 0) ? c : null; }, l = FR_DUO.filter(d => d !== WK.duoLast && ok(d[0]) && ok(d[1])), near = l.filter(d => Math.abs(ok(d[0]).x - m.x) < WK.VW * 0.9 || Math.abs(ok(d[1]).x - m.x) < WK.VW * 0.9); if (!l.length) return;
    const d = pick(near.length ? near : l); let a = frMan(d[0]), b = frMan(d[1]); if (a.st === "nap") [a, b] = [b, a]; [a, b].forEach(c => { if (c.st !== "nap") { c.st = "idle"; c.box = false; c.job = ""; } }); WK.duo = { d, a, b, q: frLines(d), t: 0, go: 0, joined: false, side: a.x < b.x ? -1 : 1 }; WK.duoLast = d; return;
  }
  const bad = c => c.st === "down" || c.st === "cover" || (WK.ev && WK.ev.c === c); if (bad(D.a) || bad(D.b)) { frDuoEnd(); return; }
  [D.a, D.b].forEach(c => { c.mv = false; if (c.st !== "nap") { c.st = "idle"; c.wait = 0.5; } });
  const to = D.b.x + D.side * (D.b.st === "nap" ? 50 : 38), dx = to - D.a.x; if (Math.abs(dx) > 4 && !D.on) { D.go += dt; D.a.dir = dx > 0 ? 1 : -1; D.a.x += D.a.dir * Math.min(Math.abs(dx), 78 * dt); D.a.mv = true; D.a.ph += 78 * dt * 0.16; if (D.go > 14) frDuoEnd(); return; }
  D.on = true; D.a.dir = D.b.x > D.a.x ? 1 : -1; if (D.b.st !== "nap") D.b.dir = -D.a.dir; else D.b.awake = WK.t + 1; if (WK.dlg) return;
  D.t -= dt; if (D.t > 0) return; const n = D.q.shift(); if (!n) { if (D.wait || D.joined) frDuoEnd(); else { D.wait = true; D.t = 2.2; } return; }
  frHush(); wkSay(frMan(n[0]), n[1], 2600); D.say = n[0]; D.t = 2.3;
}
const frHush = () => { const D = WK.duo; WK.says = WK.says.filter(z => { const q = z.who === D.a || z.who === D.b || z.who === WK.me; if (q) z.el.remove(); return !q; }); };
function frDuoEnd() { const D = WK.duo; if (!D) return; [D.a, D.b].forEach(c => { c.mv = false; if (c.st !== "nap") c.wait = Math.max(0.4, c.wait || 0); }); WK.duo = null; WK.duoAt = rand(22, 38); }
const frDuoNear = () => { const D = WK.duo; return D && D.on && !D.joined && Math.abs(WK.me.x - (D.a.x + D.b.x) / 2) < 62; };
function frJoin() {                                            // встрял в разговор
  const D = WK.duo, d = D.d; D.joined = true; D.q = frLines(d, d[5]); D.t = 1.9; frHush(); wkSay(WK.me, d[window.I18N && window.I18N.lang === "pl" ? 4 : 3], 2000); WK.me.en = Math.min(100, WK.me.en + 20); WK.grin = 4; addXP(15); wkPop(t("fr_join"), WK.me.x, 118, "good"); sfx("buy");
}
/* в столовой и на кухне: те, кто сидит рядом, говорят друг с другом */
function frRoomDuo(room, spots) {
  const s = roomSeats(room).map(l => l.fr), l = FR_DUO.filter(d => s.includes(d[0]) && s.includes(d[1])); if (!l.length || Math.random() < 0.4) return false;
  const q = frLines(pick(l)), step = () => { if (!RM.on || RM.room !== room || !q.length) return; const n = q.shift(), i = s.indexOf(n[0]); if (i < 0 || !spots[i]) return; $("rmBox").querySelectorAll(".rm-say").forEach(e => e.remove()); roomSay(spots[i][0], spots[i][1], n[1]); setTimeout(step, 2700); }; RM.chatAt = q.length * 2.7 + rand(5, 9); step(); return true;
}
/* тележка с Мишей: синяя, как на складе. part 0 — за ним, 1 — передняя сетка */
function frCart(F, x, y, part) {
  if (part === 0) { F(x - 40, y - 9, 80, 8, "#14151f"); F(x - 39, y - 8, 78, 5, "#2456a8"); [-32, 26].forEach(o => { F(x + o, y - 4, 8, 7, "#14151f"); F(x + o + 2, y - 2, 4, 3, "#8d93a6"); }); F(x + 30, y - 56, 9, 48, "#14151f"); F(x + 32, y - 55, 5, 47, "#2f6fd0"); F(x + 12, y - 24, 19, 16, "#14151f"); F(x + 13, y - 23, 17, 14, "#b9834c"); F(x + 20, y - 23, 3, 14, "#e0bd86"); F(x + 14, y - 38, 16, 14, "#14151f"); F(x + 15, y - 37, 14, 12, "#a9743f"); }
  else { F(x - 40, y - 22, 80, 3, "#14151f"); F(x - 39, y - 21, 78, 1, "#4f8cf0"); for (let i = 0; i < 9; i++) F(x - 39 + i * 9.5, y - 20, 1, 12, "#2f6fd0"); F(x - 41, y - 23, 4, 16, "#14151f"); F(x - 40, y - 22, 2, 14, "#2f6fd0"); }
}
function frNap(c, F, fl) {
  const y = fl + 2 - c.dy, up = (c.awake || 0) > WK.t; frCart(F, c.x, y, 0);
  const g = WK.g, f = wkFrame(c.look, "nap", up ? "" : "sleep", null), X = Math.round(c.x + 4 - WK.camR), Y = Math.round(y - 6 - FT_FLOOR); g.save(); g.translate(X, 0); g.drawImage(f, -FT_CX, Y); g.restore();
  frCart(F, c.x, y, 1);
  if (!up) { const k = (WK.t * 0.6) % 1; g.fillStyle = "#fff"; g.font = `700 ${11 + Math.round(k * 7)}px Handjet, sans-serif`; g.textAlign = "center"; g.globalAlpha = 1 - k; g.fillText("Z", X - 20 - k * 8, y - 44 - k * 22); g.globalAlpha = 1; }
}
function frJack(c, F, fl) {                                   // вузек Богдана: вилы, паллета, коробки
  const y = fl - c.dy, d = c.dir, X = (o, w) => (d > 0 ? c.x + o : c.x - o - w);
  F(X(17, 4), y - 34, 4, 32, "#14151f"); F(X(18, 2), y - 33, 2, 30, "#d9122f"); F(X(15, 9), y - 36, 9, 4, "#14151f"); F(X(17, 14), y - 12, 14, 11, "#14151f"); F(X(18, 12), y - 11, 12, 8, "#d9122f"); F(X(28, 42), y - 5, 42, 4, "#14151f"); F(X(29, 40), y - 4, 40, 2, "#c42f2a"); F(X(20, 6), y - 4, 6, 6, "#14151f"); F(X(60, 6), y - 3, 6, 5, "#14151f");
  F(X(30, 40), y - 11, 40, 6, "#14151f"); F(X(31, 38), y - 10, 38, 3, "#a5835a"); if (c.box || c.st === "cover") { [[31, 0], [50, 0], [40, 1]].forEach(([o, r]) => { F(X(o, 19), y - 28 - r * 16, 19, 17, "#14151f"); F(X(o + 1, 17), y - 27 - r * 16, 17, 15, r ? "#b9834c" : "#a9743f"); F(X(o + 8, 3), y - 27 - r * 16, 3, 15, "#e0bd86"); }); }
}

/* ---- общее селфи: ворота 28, красные клетки, Миша спит, ты держишь телефон ---- */
const frSelfieOn = () => !frLeft().length && BR.every(brOn);
function frSelfie(g) {
  rg = g; R(0, 0, RW, 150, "#8a8f9f"); for (let x = 0; x < RW; x += 9) R(x, 0, 1, 150, "#7f8495"); R(0, 150, RW, 60, "#8d8a86"); R(0, 150, RW, 2, "#4a4c57"); for (let x = 4; x < RW; x += 24) R(x, 182, 15, 3, "#e0b414");
  R(130, 14, 104, 136, RK); R(133, 17, 98, 133, "#d5d6d4"); for (let y = 40; y < 150; y += 26) R(133, y, 98, 1, "#a7aab0"); RT("28", 182, 40, 40, "#15161b"); R(168, 70, 28, 12, RK); R(170, 72, 24, 8, "#2b3040");
  [[4, "#d9122f"], [66, "#d9122f"], [246, "#d9122f"], [306, "#23262f"]].forEach(([x, q], k) => { R(x, 56, 52, 98, RK); R(x + 2, 58, 48, 92, "#3a1c22"); for (let i = 0; i < 12; i++) { const y = 132 - (i / 3 | 0) * 18; if (i < 10 + k % 2) { R(x + 3 + (i % 3) * 16, y, 15, 16, "#7a522c"); R(x + 4 + (i % 3) * 16, y + 1, 13, 14, ["#b9834c", "#a9743f", "#23262f", "#c08a50"][(i * 3 + k) % 4]); } } for (let i = 0; i <= 5; i++) R(x + 1 + i * 9.8, 58, 2, 94, q); [58, 84, 110, 136].forEach(y => R(x, y, 52, 2, q)); });
  const P = [["and", 20, 162, 1, "stand", ""], ["yur", 50, 168, 1, "stand2", "happy"], ["ign", 122, 160, 1, "stand", ""], ["bog", 144, 166, 1, "stand2", "sleep"], ["vit", 170, 161, 1, "stand", "happy"], ["vol", 200, 166, -1, "cross", "happy"], ["amir", 230, 161, -1, "stand", ""], ["san", 254, 167, -1, "fists", "happy"], ["rud", 282, 161, -1, "five", "happy"]];
  P.forEach(([id, x, y, d, p, m]) => rMan(frLook(id), p, x, y, d, m, null));
  const F = (x, y, w, h, q) => R(x, y, w, h, q); frCart(F, 92, 200, 0); g.drawImage(wkFrame(frLook("misha"), "nap", "sleep", null), 96 - FT_CX, 194 - FT_FLOOR); frCart(F, 92, 200, 1); RT("Z", 74, 146, 14, "#fff"); RT("z", 66, 136, 10, "#fff");
  g.imageSmoothingEnabled = false; const me = wkFrame(FT_LOOK.player, "selfie", "happy", null); g.save(); g.translate(326, 0); g.scale(-1, 1); g.drawImage(me, -FT_CX * 2, 34, FT_W * 2, FT_H * 2); g.restore();
}
function frSelfieCard() {
  const c = document.createElement("canvas"), s = document.createElement("canvas"); c.width = 1080; c.height = 800; s.width = RW; s.height = RH; frSelfie(s.getContext("2d")); const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.fillStyle = "#f4f5f2"; g.fillRect(0, 0, 1080, 800); g.drawImage(s, 30, 30, 1020, Math.round(1020 * RH / RW)); g.fillStyle = "#15161b"; g.font = "700 74px Handjet, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t("fr_photo"), 540, 712); return c;
}
function frSelfieOpen() {
  if (document.querySelector("dialog.fr")) return; careerLook(); state.selfie = true; save(false);
  const d = document.createElement("dialog"), pic = frSelfieCard(); d.className = "fr wide"; d.setAttribute("aria-label", t("fr_photo")); d.innerHTML = `<div class="fr-photo"></div><button type="button" data-s="1">${escapeHtml(t("fin_share"))}</button><button type="button" class="alt">${escapeHtml(t("fr_close"))}</button>`; d.firstChild.appendChild(pic); document.body.appendChild(d);
  d.addEventListener("keydown", e => e.stopPropagation()); d.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.s) finSend(pic, t("fr_photo")); else d.close(); }); d.addEventListener("close", () => d.remove()); d.showModal(); sfx("win");
}

