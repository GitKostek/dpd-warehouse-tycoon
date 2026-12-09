(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const SAVE_KEY = "dpd-warehouse-tycoon-v1";
  const fresh = () => ({
    money: 0, parcels: 0, level: 1, xp: 0, totalEarned: 0,
    auto: 0, clickPower: 1, workers: 0, shiftSeconds: 0,
    upgrades: [0,0,0,0,0], record: 0, bossLevel: 1,
    bossHp: 100, event: null, eventSeconds: 0, eventMultiplier: 1,
    eventAutoPaused: false, sound: false, lastSaved: Date.now()
  });
  let state = fresh();
  let currentParcel = null;
  let toastTimer;
  let logEntries = [];
  let soundOn = false;

  const parcels = [
    {name:"Стандартная посылка", icon:"📦", pay:1, xp:2, info:"Сканируй и отправляй дальше"},
    {name:"Хрупкий груз", icon:"🍷", pay:3, xp:5, info:"Осторожно! Не урони, пожалуйста"},
    {name:"Тяжёлая посылка", icon:"🧱", pay:6, xp:8, info:"Спина сама себя не побережёт"},
    {name:"Экспресс-доставка", icon:"🚀", pay:10, xp:12, info:"Срочно на сортировочную линию"},
    {name:"Потерянная посылка", icon:"❓", pay:20, xp:20, info:"Никто не знает, откуда она взялась"}
  ];
  const upgrades = [
    {name:"Профессиональный сканер",desc:"Увеличивает оплату за ручную сортировку",icon:"📟",base:35,effect:"+1 zł за клик",apply:()=>state.clickPower+=1},
    {name:"Конвейерная лента",desc:"Автоматически обрабатывает посылки",icon:"⚙️",base:90,effect:"+1 посылка / сек",apply:()=>state.auto+=1},
    {name:"Сотрудник на линии",desc:"Нанять ещё одного работника склада",icon:"👷",base:190,effect:"+3 посылки / сек",apply:()=>{state.workers++;state.auto+=3}},
    {name:"Энергетик XXL",desc:"Сомнительная, но эффективная мотивация",icon:"🥤",base:350,effect:"+5 zł за клик",apply:()=>state.clickPower+=5},
    {name:"Автоматический сортировщик",desc:"Промышленная система сортировки",icon:"🏗️",base:700,effect:"+8 посылок / сек",apply:()=>state.auto+=8}
  ];
  const events = [
    {title:"Прибыла дополнительная фура!",desc:"Поток заказов вырос. Доход увеличен вдвое.",icon:"🚛",duration:20,multiplier:2},
    {title:"Конвейер вышел из строя",desc:"Автоматическая линия остановлена. Ручная работа продолжается.",icon:"🔧",duration:12,paused:true},
    {title:"Премиальная смена",desc:"За каждую посылку начисляется тройная оплата.",icon:"💰",duration:18,multiplier:3},
    {title:"Срочный заказ",desc:"Экспресс-посылки заполонили склад. Бонус к доходу x2.",icon:"🚨",duration:15,multiplier:2}
  ];
  const achievements = [
    {name:"Первая коробка",desc:"Обработать 1 посылку",goal:1,icon:"📦"},
    {name:"Работник месяца",desc:"Обработать 100 посылок",goal:100,icon:"🏅"},
    {name:"Поток не остановить",desc:"Обработать 1 000 посылок",goal:1000,icon:"⚡"},
    {name:"Маленький бизнес",desc:"Заработать 10 000 zł",goal:10000,icon:"💸"}
  ];
  const fmt = n => Math.floor(n).toLocaleString("pl-PL");
  const upgradeCost = i => Math.floor(upgrades[i].base * Math.pow(1.62, state.upgrades[i]));
  const rank = () => state.level >= 20 ? "DYREKTOR" : state.level >= 12 ? "НАЧАЛЬНИК" : state.level >= 7 ? "БРИГАДИР" : state.level >= 3 ? "СТАРШИЙ" : "СТАЖЁР";

  function toast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }
  function log(message, status="OK") {
    const seconds = state.shiftSeconds;
    const time = `${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
    logEntries.unshift({time,message,status}); logEntries = logEntries.slice(0,5);
    $("logList").innerHTML = logEntries.map(x => `<div class="log-row"><time>${x.time}</time><span>${escapeHtml(x.message)}</span><b class="log-ok">${x.status}</b></div>`).join("");
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function earn(amount) { state.money += amount; state.totalEarned += amount; }
  function addXP(amount) {
    state.xp += amount;
    while (state.xp >= state.level * 100) {
      state.xp -= state.level * 100; state.level++;
      const bonus = state.level * 25; earn(bonus);
      toast(`Новый уровень ${state.level}! Премия ${bonus} zł`);
      log(`Получен уровень ${state.level}. Премия ${bonus} zł`);
    }
  }
  function chooseParcel() {
    currentParcel = parcels[Math.floor(Math.random()*parcels.length)];
    $("parcelIcon").textContent = currentParcel.icon;
    $("parcelName").textContent = currentParcel.name;
    $("parcelInfo").textContent = currentParcel.info;
    updateClickReward();
  }
  function updateClickReward() {
    if (!currentParcel) return;
    $("clickReward").textContent = `+${fmt(currentParcel.pay * state.clickPower * state.eventMultiplier)} zł`;
  }
  function renderUpgrades() {
    $("upgradeList").innerHTML = upgrades.map((u,i) => {
      const cost = upgradeCost(i);
      return `<div class="upgrade"><div class="upgrade-icon">${u.icon}</div><div class="upgrade-info"><b>${u.name}</b><small>${u.desc}</small><div class="upgrade-level">УР. ${state.upgrades[i]} · ${u.effect}</div></div><button class="buy-btn" data-upgrade="${i}" ${state.money < cost ? "disabled" : ""}>${fmt(cost)} zł</button></div>`;
    }).join("");
    document.querySelectorAll("[data-upgrade]").forEach(btn => btn.addEventListener("click", () => buyUpgrade(Number(btn.dataset.upgrade))));
  }
  function renderAchievements() {
    $("achievementList").innerHTML = achievements.map(a => {
      const value = a.goal === 10000 ? state.totalEarned : state.parcels;
      const done = value >= a.goal;
      return `<div class="achievement ${done?"done":""}"><div class="achievement-icon">${done?"✓":a.icon}</div><div><b>${a.name}</b><small>${a.desc} · ${fmt(Math.min(value,a.goal))}/${fmt(a.goal)}</small></div></div>`;
    }).join("");
  }
  function renderEvent() {
    if (state.event && state.eventSeconds > 0) {
      $("eventIcon").textContent = state.event.icon;
      $("eventTitle").textContent = state.event.title;
      $("eventDesc").textContent = state.event.desc;
      $("eventTimer").textContent = `${state.eventSeconds} сек`;
      $("eventStatus").textContent = "АКТИВНО";
      $("eventStatus").style.color = "#f4bd45";
    } else {
      $("eventIcon").textContent = "✓"; $("eventTitle").textContent = "Все линии работают штатно";
      $("eventDesc").textContent = "Пока что никто не уронил палету. Наслаждайся моментом.";
      $("eventTimer").textContent = "—"; $("eventStatus").textContent = "НОРМА";
      $("eventStatus").style.color = "";
    }
  }
  function render() {
    $("money").innerHTML = `${fmt(state.money)} <small>zł</small>`;
    $("parcels").textContent = fmt(state.parcels);
    $("level").textContent = String(state.level).padStart(2,"0");
    $("rank").textContent = rank();
    $("workers").textContent = fmt(state.workers);
    $("autoRate").textContent = fmt(state.auto);
    $("incomeRate").textContent = `${fmt(state.auto * state.eventMultiplier)} zł / сек`;
    $("xpBar").style.width = `${Math.min(100,state.xp/(state.level*100)*100)}%`;
    $("xpText").textContent = `${fmt(state.xp)} / ${fmt(state.level*100)} XP`;
    const shift = state.shiftSeconds % 28800;
    $("shiftTime").textContent = `${String(Math.floor(shift/3600)).padStart(2,"0")}:${String(Math.floor(shift%3600/60)).padStart(2,"0")} / 08:00`;
    $("shiftBar").style.width = `${shift/28800*100}%`;
    $("totalEarned").textContent = `${fmt(state.totalEarned)} zł`;
    $("record").textContent = `${fmt(Math.max(state.record,state.parcels))} посылок`;
    $("upgradeCount").textContent = state.upgrades.reduce((a,b)=>a+b,0);
    const maxHp = 100 * state.bossLevel;
    $("bossName").textContent = ["Проверяющий №1","Региональный менеджер","Директор логистики","Главный аудитор"][Math.min(3,state.bossLevel-1)];
    $("bossHp").textContent = `${fmt(state.bossHp)} / ${fmt(maxHp)} HP`;
    $("bossBar").style.width = `${Math.max(0,state.bossHp/maxHp*100)}%`;
    $("bossHint").textContent = "Победа приносит премию и опыт.";
    $("soundBtn").style.color = soundOn ? "#f4bd45" : "";
    renderUpgrades(); renderAchievements(); renderEvent(); updateClickReward();
  }
  function buyUpgrade(i) {
    const cost = upgradeCost(i);
    if (state.money < cost) return;
    state.money -= cost; state.upgrades[i]++; upgrades[i].apply();
    toast(`${upgrades[i].name}: улучшение куплено`);
    log(`Куплено улучшение: ${upgrades[i].name}`);
    render(); save(false);
  }
  function processParcel() {
    if (!currentParcel) chooseParcel();
    const reward = currentParcel.pay * state.clickPower * state.eventMultiplier;
    earn(reward); state.parcels++; state.record = Math.max(state.record,state.parcels);
    addXP(currentParcel.xp);
    log(`${currentParcel.name} обработана · +${fmt(reward)} zł`);
    chooseParcel(); render();
  }
  function fightBoss() {
    if (state.bossHp <= 0) return;
    const damage = Math.max(1,state.clickPower*3);
    state.bossHp = Math.max(0,state.bossHp-damage);
    if (state.bossHp === 0) {
      const reward = 200 * state.bossLevel;
      earn(reward); addXP(60); toast(`Проверка пройдена! Премия ${fmt(reward)} zł`);
      log("Проверка начальника пройдена", "DONE");
      state.bossLevel++; state.bossHp = 100*state.bossLevel;
    } else {
      $("bossHint").textContent = `Нанесено ${fmt(damage)} урона. Начальник явно недоволен.`;
    }
    render(); save(false);
  }
  function triggerEvent() {
    const e = events[Math.floor(Math.random()*events.length)];
    state.event = e; state.eventSeconds = e.duration;
    state.eventMultiplier = e.multiplier || 1; state.eventAutoPaused = !!e.paused;
    toast(e.title); log(`Событие: ${e.title}`, "EVENT"); renderEvent(); updateClickReward();
  }
  function save(showToast=true) {
    try {
      state.record = Math.max(state.record,state.parcels);
      state.lastSaved = Date.now();
      localStorage.setItem(SAVE_KEY,JSON.stringify(state));
      if(showToast) toast("Прогресс сохранён на этом устройстве");
    } catch(e) { if(showToast) toast("Не удалось сохранить прогресс в браузере"); }
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if(saved && Array.isArray(saved.upgrades) && saved.upgrades.length===upgrades.length) {
        state = {...fresh(),...saved};
        // Rebuild derived stats from purchased upgrade levels, avoiding stale saved derived values.
        state.auto=0; state.clickPower=1; state.workers=0;
        upgrades.forEach((u,i)=>{for(let n=0;n<state.upgrades[i];n++)u.apply()});
        // Offline progress is intentionally disabled to keep event and balance calculations fair.
      }
    } catch(e) { state = fresh(); }
  }
  $("workBtn").addEventListener("click",processParcel);
  $("bossBtn").addEventListener("click",fightBoss);
  $("saveBtn").addEventListener("click",()=>save(true));
  $("soundBtn").addEventListener("click",()=>{soundOn=!soundOn;toast(soundOn?"Звук интерфейса включён (демо)":"Звук выключен");render()});
  $("resetBtn").addEventListener("click",()=>{
    if(!confirm("Точно сбросить весь прогресс? Это действие нельзя отменить.")) return;
    state=fresh();logEntries=[];localStorage.removeItem(SAVE_KEY);chooseParcel();render();log("Новая смена началась");
    toast("Прогресс сброшен");
  });
  let seconds=0;
  setInterval(()=>{
    seconds++; state.shiftSeconds++;
    if(state.auto>0 && !state.eventAutoPaused) {
      const produced=state.auto;
      state.parcels+=produced; state.record=Math.max(state.record,state.parcels);
      earn(produced*state.eventMultiplier); addXP(produced);
    }
    if(state.eventSeconds>0) {
      state.eventSeconds--;
      if(state.eventSeconds===0) {
        state.event=null;state.eventMultiplier=1;state.eventAutoPaused=false;
        log("Событие завершилось");
      }
    }
    if(seconds%32===0) triggerEvent();
    if(seconds%5===0) render();
    if(seconds%20===0) save(false);
    const now=new Date();$("clock").textContent=now.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"});
  },1000);
  load();chooseParcel();render();log("Смена началась. Терминал готов к работе.");
  window.addEventListener("beforeunload",()=>save(false));
})();