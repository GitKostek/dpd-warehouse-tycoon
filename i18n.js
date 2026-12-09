/* DPD Warehouse Tycoon — languages: русский / polski (build 1.6.0)
 * window.I18N.t(key, vars) — перевод строки, {name} в строке заменяется на vars.name.
 * В HTML: data-i18n="key" (текст), data-i18n-html="key" (разметка), data-i18n-attr="aria-label:key;title:key".
 * Кнопки с data-lang="ru|pl" переключают язык. Выбор хранится в localStorage отдельно от сохранения игры.
 */
(() => {
  "use strict";
  const KEY = "dpd-lang";

  // key: [русский, polski]
  const S = {
    // ---- шапка, меню, панели ----
    skip_link: ["К сортировочной линии", "Do linii sortowania"],
    brand_aria: ["DPD Warehouse Tycoon — наверх", "DPD Warehouse Tycoon — do góry"],
    status_active: ["СКЛАД АКТИВЕН", "MAGAZYN AKTYWNY"],
    status_stopped: ["ЛИНИЯ ОСТАНОВЛЕНА", "LINIA ZATRZYMANA"],
    in_wh: ["НА СКЛАДЕ", "W MAGAZYNIE"],
    sound: ["Звук", "Dźwięk"],
    save: ["Сохранить", "Zapisz"],
    settings: ["Настройки", "Ustawienia"],
    settings_aria: ["Настройки и сохранения", "Ustawienia i zapisy"],
    lang_aria: ["Язык", "Język"],
    nav_aria: ["Навигация по складу", "Nawigacja po magazynie"],
    nav_overview: ["ОБЗОР", "PRZEGLĄD"],
    nav_production: ["ПРОИЗВОДСТВО", "PRODUKCJA"],
    nav_upgrades: ["МОДЕРНИЗАЦИЯ", "MODERNIZACJA"],
    nav_goals: ["ЦЕЛИ", "CELE"],
    nav_stats: ["ПОКАЗАТЕЛИ", "WSKAŹNIKI"],
    nav_name: ["Ночная смена · {name}", "Nocna zmiana · {name}"],
    hero_tag: ["Ночная смена. Сотни посылок. Один очень уставший начальник.", "Nocna zmiana. Setki paczek. Jeden bardzo zmęczony kierownik."],
    stats_aria: ["Основные показатели", "Główne wskaźniki"],
    balance_html: ["БАЛАНС СКЛАДА <span>PLN</span>", "SALDO MAGAZYNU <span>PLN</span>"],
    processed: ["ОБРАБОТАНО", "PRZETWORZONO"],
    parcels_all: ["Посылок за всё время", "Paczek od początku"],
    wh_level: ["УРОВЕНЬ СКЛАДА", "POZIOM MAGAZYNU"],
    xp_aria: ["Опыт", "Doświadczenie"],
    staff: ["СОТРУДНИКИ", "PRACOWNICY"],
    automation_html: ["Автоматизация: <span id=\"autoRate\">0</span> / сек", "Automatyka: <span id=\"autoRate\">0</span> / s"],
    main_zone: ["ОСНОВНАЯ ЗОНА / A-01", "STREFA GŁÓWNA / A-01"],
    sort_line: ["Сортировочная линия", "Linia sortująca"],
    night_pill_html: ["<span class=\"live-dot\"></span> НОЧНАЯ СМЕНА", "<span class=\"live-dot\"></span> NOCNA ZMIANA"],
    safe_sign_html: ["СМЕН БЕЗ<br>АВАРИЙ", "ZMIAN BEZ<br>AWARII"],
    report_aria: ["Отчитаться начальнику", "Zdaj raport szefowi"],
    coffee: ["КОФЕ-ПАУЗА", "PRZERWA NA KAWĘ"],
    rush_aria: ["Поймать срочную посылку", "Złap pilną paczkę"],
    urgent: ["СРОЧНО!", "PILNE!"],
    inbound_html: ["INBOUND<br><b>ЗОНА ПРИЁМА</b>", "INBOUND<br><b>STREFA PRZYJĘĆ</b>"],
    outbound_html: ["OUTBOUND<br><b>ОТГРУЗКА</b>", "OUTBOUND<br><b>WYSYŁKA</b>"],
    scene_code: ["LINE 04 · PL-BB · ПАЛЛЕТ: {n}", "LINE 04 · PL-BB · PALETY: {n}"],
    current_task: ["ТЕКУЩЕЕ ЗАДАНИЕ", "BIEŻĄCE ZADANIE"],
    combo: ["КОМБО", "COMBO"],
    scan_btn: ["СКАНИРОВАТЬ ПОСЫЛКУ", "SKANUJ PACZKĘ"],
    report_btn: ["ОТЧИТАТЬСЯ НАЧАЛЬНИКУ", "ZDAJ RAPORT SZEFOWI"],
    key_hint_html: ["Можно жать <kbd>Пробел</kbd>", "Możesz wciskać <kbd>Spację</kbd>"],
    shift_progress: ["ПРОГРЕСС СМЕНЫ", "POSTĘP ZMIANY"],
    alerts: ["СИСТЕМНЫЕ ОПОВЕЩЕНИЯ", "KOMUNIKATY SYSTEMOWE"],
    situation: ["Ситуация на складе", "Sytuacja w magazynie"],
    ev_normal: ["НОРМА", "W NORMIE"],
    ev_active: ["АКТИВНО", "AKTYWNE"],
    ev_bad: ["АВАРИЯ", "AWARIA"],
    ev_ok_title: ["Все линии работают штатно", "Wszystkie linie działają normalnie"],
    ev_ok_desc: ["Пока что никто не уронил палету. Наслаждайся моментом.", "Na razie nikt nie upuścił palety. Ciesz się chwilą."],
    repair_html: ["ПОЧИНИТЬ <b id=\"repairLeft\">8</b>", "NAPRAW <b id=\"repairLeft\">8</b>"],
    perf: ["ПРОИЗВОДСТВЕННЫЕ ПОКАЗАТЕЛИ", "WSKAŹNIKI PRODUKCJI"],
    shift_log: ["Журнал смены", "Dziennik zmiany"],
    this_shift: ["ЭТА СМЕНА", "TA ZMIANA"],
    parcels_word: ["посылок", "paczek"],
    earned_shift: ["ЗАРАБОТАНО ЗА СМЕНУ", "ZAROBIONO NA ZMIANIE"],
    bonus_end_html: ["премия в конце: <em id=\"shiftBonus\">0 zł</em>", "premia na koniec: <em id=\"shiftBonus\">0 zł</em>"],
    best_shift: ["ЛУЧШАЯ СМЕНА", "NAJLEPSZA ZMIANA"],
    dev: ["РАЗВИТИЕ", "ROZWÓJ"],
    upgrades_h: ["Модернизация", "Modernizacja"],
    buy_aria: ["Сколько покупать", "Ile kupić"],
    check_perf: ["ПРОВЕРКА ПРОИЗВОДИТЕЛЬНОСТИ", "KONTROLA WYDAJNOŚCI"],
    bosses_h: ["Начальство", "Kierownictwo"],
    boss_patience: ["Терпение начальника", "Cierpliwość szefa"],
    goals_eyebrow: ["ЦЕЛИ И ДОСТИЖЕНИЯ", "CELE I OSIĄGNIĘCIA"],
    goals_h: ["План на смену", "Plan na zmianę"],
    local_rank: ["ЛОКАЛЬНЫЙ РЕЙТИНГ", "RANKING LOKALNY"],
    records_h: ["Личные рекорды", "Rekordy osobiste"],
    rec_parcels: ["Рекорд посылок", "Rekord paczek"],
    rec_earned: ["Заработано всего", "Zarobiono łącznie"],
    rec_upg: ["Улучшений куплено", "Kupione ulepszenia"],
    rec_shifts: ["Смен отработано", "Przepracowane zmiany"],
    rec_boss: ["Проверок пройдено", "Zaliczone kontrole"],
    rec_sorted: ["Рассортировано бригадой", "Posortowane przez brygadę"],
    rec_combo: ["Лучшее комбо", "Najlepsze combo"],
    rec_time: ["Время в игре", "Czas gry"],
    rec_note: ["Рекорды хранятся на этом устройстве. Перенести прогресс можно через код сохранения в настройках.", "Rekordy są zapisane na tym urządzeniu. Postęp przeniesiesz kodem zapisu w ustawieniach."],
    reset_btn: ["СБРОСИТЬ ПРОГРЕСС", "RESETUJ POSTĘP"],

    // ---- игра ----
    dur_h: ["{h} ч {m} мин", "{h} godz. {m} min"],
    dur_m: ["{m} мин", "{m} min"],
    dur_s: ["{s} сек", "{s} s"],
    intern_name: ["Стажёр", "Stażysta"],
    rank_dir: ["DYREKTOR", "DYREKTOR"],
    rank_boss: ["НАЧАЛЬНИК", "KIEROWNIK"],
    rank_brig: ["БРИГАДИР", "BRYGADZISTA"],
    rank_senior: ["СТАРШИЙ", "STARSZY"],
    rank_intern: ["СТАЖЁР", "STAŻYSTA"],
    ok: ["ПОНЯТНО", "ROZUMIEM"],
    upg_lvl_label: ["{name} · ур. {lvl}", "{name} · poz. {lvl}"],
    new_worker: ["+ НОВЫЙ СОТРУДНИК", "+ NOWY PRACOWNIK"],
    worker_more: ["+ СОТРУДНИК · В БРИГАДЕ {n}", "+ PRACOWNIK · W BRYGADZIE {n}"],
    log_rush: ["Срочная посылка поймана · +{m}", "Pilna paczka złapana · +{m}"],
    toast_level: ["Новый уровень {l}! Премия {m}", "Nowy poziom {l}! Premia {m}"],
    log_level: ["Получен уровень {l}. Премия {m}", "Osiągnięto poziom {l}. Premia {m}"],
    log_unlock: ["Открыто улучшение: {n}", "Odblokowano ulepszenie: {n}"],
    log_parcel: ["{p} обработана · +{m}", "Przetworzono: {p} · +{m}"],
    log_bought: ["Куплено: {n}", "Kupiono: {n}"],
    log_event: ["Событие: {t}", "Zdarzenie: {t}"],
    log_event_end: ["Событие завершилось", "Zdarzenie zakończone"],
    toast_repaired: ["Конвейер починен! +20 XP", "Taśma naprawiona! +20 XP"],
    log_repaired: ["Конвейер починен вручную", "Taśma naprawiona ręcznie"],
    log_boss_start: ["{b} вышел на линию с проверкой", "{b} wchodzi na linię z kontrolą"],
    not_counted: ["НЕ ЗАСЧИТАНО", "NIE ZALICZONO"],
    task_aria: ["Поймать задание", "Złap zadanie"],
    plus2: ["+2 СЕК", "+2 S"],
    minus3: ["−3 СЕК", "−3 S"],
    toast_boss_win: ["{b}: проверка пройдена! Премия {m}", "{b}: kontrola zaliczona! Premia {m}"],
    log_boss_win: ["{b}: проверка пройдена · +{m}", "{b}: kontrola zaliczona · +{m}"],
    toast_boss_fail: ["{b} недоволен. Следующая попытка через 20 секунд", "{b} jest niezadowolony. Kolejna próba za 20 sekund"],
    log_boss_fail: ["{b}: проверка провалена", "{b}: kontrola oblana"],
    log_shift_closed: ["Смена {n} закрыта · премия {m}", "Zmiana {n} zamknięta · premia {m}"],
    log_shift_start: ["Смена {n} началась", "Zmiana {n} rozpoczęta"],
    report_eyebrow: ["ОТЧЁТ · SHIFT {n}", "RAPORT · SHIFT {n}"],
    report_title: ["Смена закрыта, {name}", "Zmiana zamknięta, {name}"],
    report_intro: ["06:00, ворота закрываются. Вот как прошла ночь:", "06:00, bramy się zamykają. Tak minęła noc:"],
    lbl_parcels: ["ПОСЫЛОК", "PACZEK"],
    lbl_earned: ["ЗАРАБОТАНО", "ZAROBIONO"],
    lbl_bonus: ["ПРЕМИЯ 10%", "PREMIA 10%"],
    lbl_best: ["ЛУЧШАЯ СМЕНА", "NAJLEPSZA ZMIANA"],
    report_next: ["Следующая смена уже началась — склад не спит.", "Kolejna zmiana już się zaczęła — magazyn nie śpi."],
    btn_new_shift: ["В НОВУЮ СМЕНУ", "NA NOWĄ ZMIANĘ"],
    toast_ach: ["Достижение: {n}", "Osiągnięcie: {n}"],
    log_ach: ["Достижение «{n}»", "Osiągnięcie „{n}”"],
    lvl_short: ["УР. {n}", "POZ. {n}"],
    locked_aria: ["{n}: откроется на уровне {l}", "{n}: odblokowane na poziomie {l}"],
    locked_text: ["Откроется на {l} уровне · {e}", "Odblokowane na poziomie {l} · {e}"],
    buy_btn_aria: ["Купить {n} за {m}", "Kup {n} za {m}"],
    upg_level: ["УР. {l} · {e}", "POZ. {l} · {e}"],
    ach_done: ["{d} · выполнено", "{d} · wykonano"],
    sec: ["{n} сек", "{n} s"],
    chip_boss: ["{b} · {n} СЕК", "{b} · {n} S"],
    chip_stopped: ["КОНВЕЙЕР ОСТАНОВЛЕН", "TAŚMA ZATRZYMANA"],
    chip_income: ["ДОХОД ×{x} · {n} СЕК", "DOCHÓD ×{x} · {n} S"],
    roster_beaten: ["ПРОЙДЕН", "ZALICZONY"],
    roster_current: ["НА ОЧЕРЕДИ", "TERAZ"],
    roster_next: ["ДАЛЕЕ", "DALEJ"],
    boss_tag: ["ПРОВЕРКА {n}", "KONTROLA {n}"],
    boss_btn_hit: ["ОТЧИТАТЬСЯ · −{d} HP", "RAPORT · −{d} HP"],
    boss_hint_active: ["Осталось {n} сек. Бей большой кнопкой, Пробелом или кликом по начальнику.", "Zostało {n} s. Bij dużym przyciskiem, Spacją albo klikając w szefa."],
    boss_hint_passive: [" Бригада снимает {v} HP/сек.", " Brygada zbija {v} HP/s."],
    boss_over: ["ПРОВЕРКА ЗАКОНЧЕНА", "KONTROLA ZAKOŃCZONA"],
    boss_cd: ["СЛЕДУЮЩАЯ ПРОВЕРКА ЧЕРЕЗ {n} СЕК", "NASTĘPNA KONTROLA ZA {n} S"],
    boss_cd_hint: ["Начальство совещается в курилке.", "Kierownictwo naradza się w palarni."],
    boss_call: ["ВЫЗВАТЬ {b} · {n} СЕК", "WEZWIJ: {b} · {n} S"],
    boss_reward_hint: ["Победа: {m} и опыт. Премия растёт вместе с твоим складом.", "Wygrana: {m} i doświadczenie. Premia rośnie razem z magazynem."],
    boss_ready: ["{b} ЖДЁТ ОТЧЁТ →", "{b} CZEKA NA RAPORT →"],
    rev_both: [" Реванш: теперь ещё и задания, и кофе-паузы.", " Rewanż: teraz także zadania i przerwy na kawę."],
    rev_tasks: [" Реванш: теперь с заданиями.", " Rewanż: teraz z zadaniami."],
    rate: ["{v} zł / сек", "{v} zł / s"],
    rate_stopped: ["0 zł / сек · линия стоит", "0 zł / s · linia stoi"],
    combo_streak: ["{n} подряд", "{n} z rzędu"],
    toast_saved: ["Прогресс сохранён на этом устройстве", "Postęp zapisany na tym urządzeniu"],
    toast_save_fail: ["Не удалось сохранить прогресс в браузере", "Nie udało się zapisać postępu w przeglądarce"],
    toast_catchup: ["Пока вкладка была свёрнута, линия заработала {m}", "Gdy karta była w tle, linia zarobiła {m}"],
    set_eyebrow: ["НАСТРОЙКИ", "USTAWIENIA"],
    set_title: ["Сохранения", "Zapisy"],
    set_text: ["Прогресс хранится в этом браузере. Чтобы перенести его на телефон или другой компьютер, скопируй код и вставь его там.", "Postęp jest zapisany w tej przeglądarce. Aby przenieść go na telefon lub inny komputer, skopiuj kod i wklej go tam."],
    set_lang: ["ЯЗЫК", "JĘZYK"],
    set_name: ["ИМЯ СОТРУДНИКА", "IMIĘ PRACOWNIKA"],
    name_ph: ["Твоё имя", "Twoje imię"],
    btn_save: ["СОХРАНИТЬ", "ZAPISZ"],
    btn_replay: ["ПОСМОТРЕТЬ ВСТУПЛЕНИЕ", "OBEJRZYJ WSTĘP"],
    set_code: ["ТВОЙ КОД СОХРАНЕНИЯ", "TWÓJ KOD ZAPISU"],
    btn_copy: ["СКОПИРОВАТЬ КОД", "KOPIUJ KOD"],
    set_load: ["ЗАГРУЗИТЬ КОД", "WCZYTAJ KOD"],
    import_ph: ["Вставь сюда код, начинающийся с {p}", "Wklej tu kod zaczynający się od {p}"],
    btn_import: ["ЗАГРУЗИТЬ ПРОГРЕСС", "WCZYTAJ POSTĘP"],
    btn_reset_all: ["СБРОСИТЬ ВСЁ", "RESETUJ WSZYSTKO"],
    btn_close: ["ЗАКРЫТЬ", "ZAMKNIJ"],
    toast_copied: ["Код скопирован", "Kod skopiowany"],
    toast_copy_manual: ["Код выделен — скопируй его вручную, если не получилось", "Kod zaznaczony — skopiuj go ręcznie, jeśli się nie udało"],
    toast_paste_first: ["Сначала вставь код сохранения", "Najpierw wklej kod zapisu"],
    log_loaded: ["Прогресс загружен из кода", "Postęp wczytany z kodu"],
    toast_loaded: ["Прогресс загружен", "Postęp wczytany"],
    toast_bad_code: ["Код не подходит. Проверь, что скопирован целиком", "Kod nie pasuje. Sprawdź, czy skopiowano go w całości"],
    toast_name_empty: ["Имя не может быть пустым", "Imię nie może być puste"],
    toast_renamed: ["Теперь тебя зовут {n}", "Teraz nazywasz się {n}"],
    reset_eyebrow: ["ОСТОРОЖНО", "UWAGA"],
    reset_title: ["Сбросить весь прогресс?", "Zresetować cały postęp?"],
    reset_html: ["<p>Деньги, улучшения, уровни, достижения и рекорды будут удалены с этого устройства. Отменить это нельзя.</p><p>Если хочешь сохранить копию — сначала скопируй код сохранения в настройках.</p>",
      "<p>Pieniądze, ulepszenia, poziomy, osiągnięcia i rekordy zostaną usunięte z tego urządzenia. Tego nie da się cofnąć.</p><p>Jeśli chcesz zachować kopię, najpierw skopiuj kod zapisu w ustawieniach.</p>"],
    btn_cancel: ["ОТМЕНА", "ANULUJ"],
    btn_reset_yes: ["ДА, СБРОСИТЬ", "TAK, RESETUJ"],
    log_reset: ["Новая смена началась. Склад пуст и полон надежд.", "Nowa zmiana się zaczęła. Magazyn pusty i pełen nadziei."],
    toast_reset: ["Прогресс сброшен", "Postęp zresetowany"],
    toast_sound_on: ["Звук включён", "Dźwięk włączony"],
    toast_sound_off: ["Звук выключен", "Dźwięk wyłączony"],
    log_boot: ["Смена {n} началась. Терминал готов к работе.", "Zmiana {n} rozpoczęta. Terminal gotowy do pracy."],
    log_new_worker: ["Новый сотрудник: {n}. Добро пожаловать на ночную смену!", "Nowy pracownik: {n}. Witamy na nocnej zmianie!"],
    toast_welcome: ["Добро пожаловать на смену, {n}!", "Witamy na zmianie, {n}!"],
    log_offline: ["Ночная смена без тебя: +{m}", "Nocna zmiana bez ciebie: +{m}"],
    off_eyebrow: ["ПОКА ТЕБЯ НЕ БЫЛО", "GDY CIĘ NIE BYŁO"],
    off_title: ["Склад работал без тебя", "Magazyn pracował bez ciebie"],
    off_text: ["Тебя не было {d}. Бригада держала линию на половине обычной скорости{cap}.", "Nie było cię {d}. Brygada utrzymywała linię na połowie zwykłej prędkości{cap}."],
    off_cap: [" (учитываются максимум 4 часа)", " (liczą się maksymalnie 4 godziny)"],
    btn_collect: ["ЗАБРАТЬ И РАБОТАТЬ", "ODBIERZ I DO PRACY"],
    toast_lang: ["Язык: русский", "Język: polski"],

    // ---- вступление ----
    intro_aria: ["Вступление: приём на работу", "Wstęp: przyjęcie do pracy"],
    intro_skip: ["ПРОПУСТИТЬ →", "POMIŃ →"],
    intro_parcel_aria: ["Взять посылку", "Weź paczkę"],
    intro_h: ["Тебя приняли на работу в DPD!", "Przyjęliśmy cię do pracy w DPD!"],
    intro_p1_html: ["Поздравляем! С этой ночи ты — сотрудник ночной смены сортировочного центра. Смена начинается в <b>22:00</b>. Начальник смены Norbid уже ждёт у сканера и, кажется, не в настроении.",
      "Gratulacje! Od tej nocy dołączasz do nocnej zmiany centrum sortowania. Zmiana zaczyna się o <b>22:00</b>. Kierownik zmiany Norbid już czeka przy skanerze i chyba nie ma humoru."],
    intro_p2: ["Впиши своё имя — так тебя будут звать на складе.", "Wpisz swoje imię — tak będą cię wołać w magazynie."],
    intro_name: ["Имя сотрудника", "Imię pracownika"],
    intro_sound: ["Звуки склада: сканер, начальство, события", "Dźwięki magazynu: skaner, szefowie, zdarzenia"],
    intro_sign: ["Подпись", "Podpis"],
    intro_submit: ["ПОДПИСАТЬ И ВЫЙТИ НА СМЕНУ", "PODPISZ I IDŹ NA ZMIANĘ"],
    intro_note: ["Фанатская игра. Это не настоящее предложение о работе.", "Gra fanowska. To nie jest prawdziwa oferta pracy."],
    intro_stamp_html: ["ПРИНЯТО<small>ZMIANA NOCNA</small>", "PRZYJĘTO<small>ZMIANA NOCNA</small>"],
    s_start: ["21:58. Обычный вечер. Ничего не предвещает…", "21:58. Zwykły wieczór. Nic nie zapowiada…"],
    b_start: ["НАЧАТЬ · СО ЗВУКОМ", "START · Z DŹWIĘKIEM"],
    s_ring: ["Кто-то звонит в дверь.", "Ktoś dzwoni do drzwi."],
    s_ring2: ["Звонят ещё раз. Настойчиво.", "Dzwonią jeszcze raz. Natarczywie."],
    b_open: ["ОТКРЫТЬ ДВЕРЬ", "OTWÓRZ DRZWI"],
    s_open: ["За дверью никого. Только маленькая посылка у порога.", "Za drzwiami nikogo. Tylko mała paczka na progu."],
    b_take: ["ВЗЯТЬ ПОСЫЛКУ", "WEŹ PACZKĘ"],
    s_close: ["На наклейке — твой адрес. Отправитель: сортировочный центр.", "Na naklejce twój adres. Nadawca: centrum sortowania."],
    b_unbox: ["ОТКРЫТЬ ПОСЫЛКУ", "OTWÓRZ PACZKĘ"],
    intro_welcome: ["Удачной смены, {n}!", "Udanej zmiany, {n}!"]
  };

  // Польские версии игровых данных (по id). Русские лежат прямо в game.js.
  const DATA_PL = {
    parcels: {
      standard: { name: "Paczka standardowa", info: "Zeskanuj i wyślij dalej" },
      fragile: { name: "Ładunek kruchy", info: "Ostrożnie! Tylko nie upuść" },
      heavy: { name: "Ciężka paczka", info: "Kręgosłup sam się nie oszczędzi" },
      express: { name: "Przesyłka ekspresowa", info: "Pilnie na linię sortującą" },
      lost: { name: "Zagubiona paczka", info: "Nikt nie wie, skąd się wzięła" }
    },
    upgrades: {
      scanner: { name: "Profesjonalny skaner", desc: "Więcej za ręczne sortowanie", effect: "+1 zł za klik", scene: "Wyświetlacz na bramce skanera" },
      belt: { name: "Taśma transportowa", desc: "Automatycznie przetwarza paczki", effect: "+1 paczka / s", scene: "Taśma kręci się szybciej" },
      worker: { name: "Pracownik na linii", desc: "Zatrudnij kolejnego magazyniera", effect: "+3 paczki / s", scene: "Nowa osoba w magazynie" },
      energy: { name: "Energetyk XXL", desc: "Wątpliwa, ale skuteczna motywacja", effect: "+5 zł za klik", scene: "Lodówka, brygada biega szybciej" },
      sorter: { name: "Automatyczny sorter", desc: "Przemysłowy system sortowania", effect: "+8 paczek / s", scene: "Maszyna na taśmie" },
      forklift: { name: "Wózek widłowy", desc: "Palety jeżdżą same. Prawie.", effect: "+20 paczek / s", scene: "Jeździ po magazynie" },
      ring: { name: "Skaner pierścieniowy", desc: "Skaner na palcu: ręce wolne, tempo wyższe", effect: "+20 zł za klik", scene: "Podwójna wiązka skanera" },
      brigadier: { name: "Doświadczony brygadzista", desc: "Rozdziela zadania tak, że linia nie stoi", effect: "+10% do automatyki", scene: "Dowodzi zmianą" },
      robot: { name: "Robot paletyzujący", desc: "Nie męczy się, nie spóźnia, nie bierze urlopu", effect: "+60 paczek / s", scene: "Układa palety" }
    },
    events: {
      truck: { title: "Przyjechała dodatkowa ciężarówka!", desc: "Wzrósł napływ zamówień. Dochód podwojony." },
      breakdown: { title: "Taśma się zepsuła", desc: "Automatyka stoi. Napraw taśmę ręcznie albo poczekaj na technika." },
      premium: { title: "Zmiana premiowa", desc: "Za każdą paczkę potrójna stawka." },
      rush: { title: "Pilne zamówienie", desc: "Paczki ekspresowe zalały magazyn. Bonus do dochodu ×2." },
      peak: { title: "Black Friday", desc: "Wolumeny jak w sezonie wyprzedaży. Dochód ×1,5." }
    },
    bosses: {
      norbid: {
        title: "Kierownik zmiany",
        trait: "Naciska na tempo i się czepia. Po prostu raportuj szybciej, niż zdąży marudzić.",
        lines: {
          intro: ["Szybciej, {name}! Co to za tempo?", "Dobra, {name}. Zobaczmy twoje liczby."],
          idle: ["W twoim wieku robiłem 200 paczek na godzinę.", "Gdzie są paczki, {name}?", "Skaner się nie grzeje? Czyli mało pracujesz.", "Szybciej, szybciej!", "Kto tak skanuje?"],
          low: ["Hmm… no niech będzie.", "Dobra, dobra. Widzę."],
          lose: ["No dobra, {name}. Premia twoja.", "Hm. Nieźle jak na nocną zmianę."],
          win: ["Premii nie będzie, {name}!", "Jutro pogadamy, {name}."]
        }
      },
      kacper: {
        title: "Kierownik regionalny",
        trait: "Rzuca pilne zadania. Łap je kliknięciem: +2 s i podwójne obrażenia. Przegapisz — minus 3 sekundy.",
        lines: {
          intro: ["{name}, masz tu stos zadań!", "Mam dla ciebie coś pilnego, {name}."],
          idle: ["Raport na rano!", "Kto to zostawił?!", "To też pilne. I to.", "Czemu tabela jest pusta?"],
          low: ["Kto cię nauczył tak szybko?", "Ok, ok, nie tak szybko."],
          lose: ["Ok, {name}… zaliczone.", "Dobra, udało się. Na razie."],
          win: ["Zadania same się nie zamkną!", "Jutro to samo."],
          task: ["Łap zadanie!", "{name}, pilne!", "Jeszcze jedno!"],
          miss: ["Za późno!", "Minus czas!"]
        }
      },
      marcin: {
        title: "Dyrektor logistyki",
        trait: "Robi przerwy na kawę: kiedy pije kawę, raporty się nie liczą. Poczekaj i bij potem.",
        lines: {
          intro: ["{name}, najpierw kawa. Potem liczby.", "Excel nie kłamie, {name}. Pokaż wynik."],
          idle: ["Excel nie kłamie!", "Pilnuję KPI.", "Gdzie tabela przestawna?", "Hmm…"],
          low: ["Kawa już nie pomaga…", "Niespodziewanie skutecznie."],
          lose: ["Dobra robota, {name}. Serio.", "Zapisuję w KPI: świetnie."],
          win: ["Jutro to samo.", "KPI niewykonane."],
          shield: ["Przerwa na kawę!", "Chwileczkę, piję kawę.", "Nie przeszkadzaj, mam przerwę."]
        }
      }
    },
    achievements: {
      first: { name: "Pierwsze pudełko", desc: "Przetwórz 1 paczkę" },
      p100: { name: "Pracownik miesiąca", desc: "Przetwórz 100 paczek" },
      p1k: { name: "Nie do zatrzymania", desc: "Przetwórz 1 000 paczek" },
      m10k: { name: "Mały biznes", desc: "Zarób 10 000 zł" },
      shift1: { name: "Pierwsza zmiana", desc: "Przepracuj całą zmianę" },
      boss1: { name: "Norbid zadowolony", desc: "Zalicz kontrolę Norbida" },
      boss3: { name: "Cała góra", desc: "Pokonaj Norbida, Kacpra i Marcina" },
      combo: { name: "W rytmie", desc: "Zrób combo 50" },
      rush10: { name: "Zręczne ręce", desc: "Złap 10 pilnych paczek" },
      sort500: { name: "Sortownik roku", desc: "Brygada posortowała 500 paczek" },
      pallet25: { name: "Mistrz palet", desc: "Wyślij 25 palet" },
      crew10: { name: "Własna brygada", desc: "Zatrudnij 10 pracowników" },
      lvl10: { name: "Awans", desc: "Osiągnij 10 poziom" },
      p10k: { name: "Hub regionalny", desc: "Przetwórz 10 000 paczek" },
      boss6: { name: "Rewanż", desc: "Zalicz 6 kontroli" },
      m250k: { name: "Poważny biznes", desc: "Zarób 250 000 zł" },
      p100k: { name: "Imperium logistyczne", desc: "Przetwórz 100 000 paczek" }
    }
  };

  let lang = (() => {
    try { const v = localStorage.getItem(KEY); if (v === "ru" || v === "pl") return v; } catch (e) { /* ignore */ }
    return /^pl/i.test(navigator.language || "") ? "pl" : "ru";
  })();
  const subs = [];

  function t(key, vars) {
    const e = S[key];
    let s = e ? (lang === "pl" ? e[1] : e[0]) : key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? vars[n] : m));
    return s;
  }
  function applyDom(root = document) {
    root.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll("[data-i18n-attr]").forEach(el => {
      el.dataset.i18nAttr.split(";").forEach(pair => {
        const [attr, k] = pair.split(":").map(x => x.trim());
        if (attr && k) el.setAttribute(attr, t(k));
      });
    });
    root.querySelectorAll("[data-lang]").forEach(b => {
      const on = b.dataset.lang === lang;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    document.documentElement.lang = lang;
  }
  function setLang(l) {
    if (l === lang || (l !== "ru" && l !== "pl")) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    applyDom();
    subs.forEach(fn => { try { fn(l); } catch (e) { console.error(e); } });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-lang]");
    if (b) setLang(b.dataset.lang);
  });

  window.I18N = { t, setLang, applyDom, onChange: fn => subs.push(fn), get lang() { return lang; }, dataPl: DATA_PL };
})();
