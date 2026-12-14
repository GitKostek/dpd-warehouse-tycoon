# DPD Warehouse Tycoon

A fan-made industrial-style warehouse clicker game. Static website, no server required for the local version.

## 1.76.0 — один масштаб на весь склад (этап 2 из 2)
- Выгрузка и отгрузка — в масштабе линии (сетка 2×2: человек 22 точки = 4.05 % ширины сцены). Люди зон стали вдвое меньше и теперь того же роста, что на линии; ворота и прицепы (рисованы попиксельно) при этом ≈ 3 м — их не трогали.
- Вузек перерисован под этот масштаб: кадр 80 точек (≈ 2.9 м с вилами 1150 мм), на вилах — евро-паллета 1200 мм (32 точки, высота ≈ 18 см) с посылками по 40 см тремя рядами по три. Водитель — того же роста, что люди. Места паллет на полу наполняются и разбираются по одной посылке до 9.
- Паллета линии рисуется тем же спрайтом, что паллета на вилах: при передаче вузеку картинка совпадает точка в точку.
- Ленты выгрузки и спуски из прицепов — текстуры 2×2 в натуральную величину (центры спусков у ворот 56/57 прежние), посылки на них — те же, что на линии. Поддоны выгрузки (габариты) и чёрный поддон — евро-размер (`tools/make_props.py`). Клетки у ворот 24–26 — размером с клетки линии; тележка и коробка на отгрузке — в масштабе.
- Исправлено: пост скана и SORT с моста линии были видны поверх зон выгрузки и отгрузки.

## 1.75.0 — линия как настоящая сортировня (этап 1 из 2)
- Линия перестроена в двухуровневую систему (рисунок — `tools/make_line.py`, сетка 2×2 px: люди, клетки и посылки в одном масштабе, места на полу заметно больше). Мост с верхней лентой: посылки из выгрузки въезжают через приёмник в стене, проходят пост сканирования (ты стоишь на мосту за лентой, лента на уровне пояса) и тоннель SORT, по спирали спускаются на нижнюю кольцевую ленту. Ленты — передний план: люди за ними закрыты ими.
- У каждой посылки есть место и адрес: при скане — клетка (цвет наклейки: красная KRAKÓW, синяя KATOWICE, зелёная WROCŁAW) или белая «паллета» (крупные, тяжёлые, проблемные, прочие регионы). Кольцо замкнутое: что не сняли — едет на следующий круг. Пропустили дважды (или кольцо забито) — посылка падает на пол за лентой и лежит, пока её не поднимут; пол полон — уезжает на паллету. Белые съезжают с ближней ветки по роликовому жёлобу на евро-паллету линии — счётчик паллет и задания как раньше.
- Сортировщики: у каждого своя клетка и своё место у дальней ветки, стоят лицом к ленте, свою посылку встречают шагом навстречу, наклоняются, снимают и несут в свою клетку; свободны — поднимают упавшие с пола и несут в их клетки. Коллеги из других бригад сканируют проезжающие посылки (контроль качества).
- Падения — только картинка, на счётчики не влияют. Этап 2: масштаб зон выгрузки и отгрузки, большие паллеты и вузеки в том же масштабе.

## 1.74.0
- Камера: убран параллакс — от мыши (и наклона телефона на Android) слои сцены сдвигались по-разному (стены на 3 px, люди на 6, лента на 10, вузеки на 13) и пол перекашивался. Теперь склад неподвижен, все слои стоят ровно.
- Работники на линии: у каждого своя клетка (по двое на клетку). Посылки для клеток выдаёт SORT на два лотка по бокам — посылка видимо выезжает из машины, первый в очереди её берёт, остальные стоят за ним (до 4), SORT сразу выдаёт следующую. Носят только в свою клетку и коротким путём; у клетки сверяют наклейку. С ленты снимают, только когда она забита и коробка проходит рядом с их клеткой — остальные коробки снова доезжают до паллеты (в 1.73 работники перехватывали почти все и паллеты линии почти не собирались). Без коробок на ленте: работники заняты ~98 % времени, ~22 посылки в клетки в минуту.
- Коллеги из других бригад — контроль качества: встают у ленты и сканируют проезжающие посылки, иногда проверяют клетки (коробки не берут, счётчики игры не меняются).
- Роллконтейнеры нарисованы заново (`tools/make_line.py`, сетка 3×3): вид чуть сбоку — трубчатые стойки со светом и тенью, тонкая сетка полупрозрачным слоем (коробки видны), боковина в перспективе, полка-перемычка, стальное дно, четыре колеса на вилках, табличка на хомутах. Те же размеры и строки заполнения — `--fill` работает как раньше.

## 1.73.0
- Вузеки работают по всему складу — выгрузка, линия, отгрузка: у каждого задания свой маршрут, между зонами едут через край экрана, в глубину пола заезжают под углом (дальше — выше и мельче). Паллеты — настоящие предметы на местах: подъехать, развернуться вилами к паллете, заехать вилами в карманы, поднять (паллета едет вверх вместе с вилами), отвезти, опустить, сдать назад. Задания: готовая паллета линии — первой; полные с выгрузки — на отгрузку; пустые — обратно на выгрузку или во двор (за левым краем); полные — в рампу к бусам (за правым краем). Ближние задания вероятнее, одно и то же подряд реже, между заданиями — паузы и перерывы.
- Готовая паллета линии больше не «улетает»: её выдвигают вперёд на место, откуда забирает вузек (если вузека нет — как раньше).
- Люди больше ничего не берут из воздуха. На линии человек выбирает конкретную коробку на ленте, идёт туда, где её встретит, ждёт и снимает — коробка летит с ленты в руки (только там, где она видна, не под SCAN/SORT). Без коробок ждёт у ленты. На выгрузке у 55 носят из прицепа на настоящую паллету — она наполняется по коробке. На отгрузке грузчики снимают коробки с паллет, привезённых вузеками, и несут в бусы 22/23. Коллеги из других бригад больше не «поднимают» пустое место.
- Исправлено: сетку листа вузека задаёт JS (как у людей) — CSS не может с ней разойтись.

## 1.72.0
- Вузек (электротележка с площадкой) собран заново как игровой спрайт: рисуется в коде (`fkSheetURL` в `game/01-core.js`) в той же пиксельной сетке, что люди, — чёткий, без размытой картинки с макета. Тот же облик: оранжевый корпус с белой надписью dpd, чёрный капот, рукоять с красной кнопкой, площадка с жёлтой кромкой; добавлены упор для груза, маячок, фары, ведущее колесо и ролики под вилами.
- Водитель — тот же «скелет», что люди в зале (того же размера), держит рукоять; внешность перекрашивается и с `file://`.
- Анимации: колёса крутятся по пройденному пути (назад — в обратную сторону), маячок мигает, водитель наклоняется на ходу и дышит на месте, при заднем ходе оглядывается через плечо и горит белый задний фонарь; разворот — через вид сзади. С паллетой вилы приподняты.
- Чужие вузеки ездят по-настоящему: разгон, торможение, у края берут или ставят паллету, сдают назад, разворачиваются. Второй едет по дальней полосе — не проезжают друг сквозь друга.
- Исправлено: надпись на ящике отдельным слоем зеркалилась по таймеру и могла разъехаться с машиной; человек вырезался из картинки по цвету; вузек мгновенно переворачивался на краю. `sprites/jack.png` и `jack-lbl.png` больше не нужны.

## 1.71.1
- Исправлено: люди превращались в тонкие чёрные полосы / огромные куски лица. Причина — браузер собирал страницу из файлов разных версий (старый `game/01-core.js` из кеша + новый `pixel.css`, или наоборот): новый CSS растягивал старый лист 3 кадра на сетку 19×3. Теперь лист «скелета» помечен классом `.rg`, правила 1.71 действуют только на него (старый лист рисуется по старым правилам), размер листа JS задаёт сам, а при запуске сверяет метку `--rig-sheet` в CSS и, если `pixel.css` устарел, сам подгружает свежий.
- Исправлено: в зале не играли анимации шага, подъёма, переноски и укладки коробки — правило с `#scene` перебивало состояния. Проверено на всех состояниях и направлениях: кадры точно в сетке, состояния совпадают с действиями людей.

## 1.71.0
- Люди на складе собраны заново на «скелете» (`rgFrame` в `game/01-core.js`): реалистичнее пропорции (голова меньше, корпус и ноги длиннее), объёмный жилет с двумя светоотражающими полосами, ботинки с подошвой, тень на полу. Кадр прежний — 22×47, плотность пикселей как у фона.
- Анимации: шаг из 4 кадров с размахом рук, дыхание на месте (не в такт), наклон и присед к ленте, коробка в руках (видна спереди, сбоку и из-за спины), шаг с коробкой, присед — поставить в клетку, ремонт, напиток, радость, взмах сканером.
- Повороты: идёт вбок — профиль, вглубь — спиной, к нам — лицом; у клетки и холодильника стоит спиной; смена стороны — короткий разворот, а не мгновенное зеркало.
- Посылки: все пять видов — пиксельные картинки из `python3 tools/make_boxes.py` (раньше тяжёлая, хрупкая, экспресс и потерянная были плоскими CSS-коробками); обычная перерисована чётко.

## 1.70.0
- Отгрузка: чёрный поддон — нарисованный пластиковый (`sprites/pallet-black.png`); подписи городов на клетках узким шрифтом, «KATOWICE» не упирается в края.
- Поддоны `pallet-a/b.png` перерисованы в стиле линии (`python3 tools/make_props.py`, сетка 3×3).
- Телефон: плашка «Задача» одной строкой внизу сцены (на компьютере — тонкая полоса сверху), не закрывает ворота и стену; коды мест на полу выше неё.
- Линия: SCAN и SORT — запретные зоны для людей, обход сзади по дальнему ряду; перед шагом проверка столкновений, смена ряда глубины или короткое ожидание (`botGo`, `walkBlocked`, `spotFix` в `game/02-scene.js`).
- Инструменты: `tools/shot.py`, `tools/shot_scenes.py` (скриншоты зон и экранов), `tools/overlap.py` (замер пересечений).

## 1.69.0
- Линия: вместо склеенного макета — стена и пол из бесшовных текстур и отдельные нарисованные объекты (`python3 tools/make_line.py`).
- SCAN стоит за лентой: посылки едут перед стойками. SORT — закрытый туннель.
- Работники не останавливаются за SCAN и SORT и не стоят на спуске в выгрузке.
- `tools/fix_line.py` больше не запускать — вернёт старые картинки.

## 1.68.1
- Ноутбук: панель «Текущее задание» + «Сканировать» закреплена внизу экрана на невысоких окнах (проверено на 1366×650), на высоких — как раньше.
- «Можно купить»: значок на пункте меню и на вкладке мигает жёлтым, пункт «Модернизация» подсвечивается, а в заголовке вкладки браузера появляется число — `(2) 60 zł · DPD Warehouse Tycoon`.
- Файлы для загрузки: `index.html`, `pixel.css`, `game/10-main.js`, `version.json`, `README.md`.

## 1.68.0
- Кнопки улучшений: пока денег не хватает, на кнопке растёт красная полоска «накоплено» и цена читается белым; когда хватает — кнопка становится жёлтой.
- Ноутбук с невысоким экраном (до 900 px по высоте): шапка и карточки показателей ужаты, кнопка «Сканировать» помещается на первый экран (проверено на 1280×800).
- Номер версии в шапке теперь берётся из `BUILD` и больше не отстаёт (там был зашит «v1.35»).
- Файлы для загрузки: `index.html`, `pixel.css`, `game/10-main.js`, `version.json` (остальное не менялось).

## 1.67.0
- Меньше «нейросетевых» дефектов, вид прежний. Линия: пол — ровные плиты тех же цветов с прямыми швами вместо разводов и кривых линий; жёлтая разметка прямая и ровной толщины.
- Линия: вверху слева на стене был вклеен светлый прямоугольник — закрыт той же стеной (лампы и колонна на своих местах), красная труба доходит до потолка.
- Стена и пол на выгрузке, отгрузке, кухне и в бюро нарисованы заново: ровные бетонные блоки, балка под потолком, красная полоса и цоколь; пол — плиты с прямыми швами (раньше — зеркальные разводы и кривые дуги). Размер и цвета те же, раскладка не сдвинулась.
- Фон линии теперь собирается из нетронутого макета (`tools/src/line-mockup.webp`, `tools/src/sort-mockup.png`) скриптом `tools/fix_line.py`; стену и пол рисует `tools/make_tex.py`.

## 1.66.0
- Новые люди, нарисованные по фото со склада, вместо вырезанных из макета: на смене все в своей одежде (худи, пуховики, джинсы или чёрные спортивные штаны с полоской) и в оранжевых жилетах с двумя серыми полосами; у кого-то наушники, перчатки, шапка или капюшон.
- Ты — тоже в оранжевом жилете (раньше был жёлтый), в красных наушниках и со сканером в руках.
- Курьеры (с 05:30, у ворот отгрузки) — в красно-чёрных куртках. После смены, на остановке, все в своей одежде без жилетов.
- Люди рисуются прямо в коде по точкам и увеличиваются без сглаживания — чёткие и на телефоне; перекраска работает даже без сервера.
- Начальники в бюро и люди на вузеках пока прежние.

## 1.65.0
- Выгрузка: спуски из прицепов 56 и 57 снова прямые — сверху у них были красные «юбки» (старая обрезка трапецией поверх картинки с прямыми бортами). Спуск теперь кончается на сборной ленте, а не торчит из-под неё.
- Выгрузка: у сборной ленты слева — красный упор вместо обрыва в воздухе; средний поддон стоял под лентой — переехал на свободный пол.
- Отгрузка: чёрный пластиковый поддон лежит на полу целиком, а не стоит наискось за краем экрана.

## 1.64.0
- Линия снова в прежней красивой картинке из макета, но без поломок: лента от спуска до конца — прямая, на одной высоте (раньше перед SORT она «проваливалась» и сужалась), за SORT — ровный конец с упором вместо обрубка с лишним колесом.
- Лента собрана из её же прямого куска (`sprites/belt.png`), поэтому ролики, борта и тени — те же, что в макете; ножки стоят через равный шаг.
- Из автомата SORT убрана вклеенная коробка: лента уходит в туннель и выходит из него.
- Живая лента — тот же кусок ленты, едет ровно на шаг ролика и совпадает с фоном до пикселя. Спуск слева без анимации: кадры спуска из 1.60 ломали ролики.
- Чинит фон скрипт `tools/fix_line.py` (меняет `sprites/line-bg.webp` и `sprites/sort.png`).
- Пробная 1.63 (линия, нарисованная с нуля) отменена: она вышла проще и беднее макета.

## 1.62.0
- Телефон, кухня: кнопка «Вернуться раньше» — в левом верхнем углу, над табличкой «AUTOMATY», и больше её не закрывает; плашка «Перерыв · ещё N мин» — справа сверху. Часы и доска на стене открыты.

## 1.61.0
- «После смены» в стиле макета: на остановке те же люди, что в зале, только в своей одежде — куртки разных цветов, свои штаны, без красных рукавов формы. Идут лицом туда, куда идут.
- Бус — тот же, но без сглаживания краёв и с тёмной обводкой, как на макете; дверь, окна и тень — ровные.
- Стена склада — профлист в цветах стен макета, с тёмным карнизом и цоколем; ночью темнее, к утру светлеет. Вывеска SORTOWNIA, окна, дверь EXIT и фонарь — с обводкой. Небо полосами, снег — квадратными пикселями.
- Дорога — асфальт с крошкой (`sprites/asphalt.png`, рисует `tools/make_docks.py`), тротуар — плитка из пола склада.
- Телефон: часы «ждём буса» и кнопка «Пропустить» переехали на небо и больше не закрывают вывеску и дверь.

## 1.60.0
- Изогнутый спуск слева тоже живой: ролики едут вниз от приёмника к красному ящику и дальше по завороту к SCAN — теперь лента движется целиком, от спуска до SORT.
- Ролики на спуске собраны по их местам в фоне, с той же перспективой (внизу шире и реже), поэтому крутятся без рывка и не выбиваются из рисунка. Скорость, остановка при поломке и рывки в экономной графике — как у остальной ленты.
- Новые картинки `sprites/belt-chute.png` и `sprites/belt-bend.png` (собирает `tools/make_belt.py`) — их тоже нужно загрузить.

## 1.59.0
- Телефон, кухня: плашка «Перерыв · ещё N мин» переехала наверх по центру и больше не налезает на кнопку «Вернуться раньше».
- Телефон, кухня: джойстик чуть меньше и полупрозрачный, пока его не держишь, — сквозь него видно автомат и лоток с банкой; когда ведёшь — снова яркий.
- Телефон, бюро: плашка с таймером начальника — в правом верхнем углу, имя и полоска терпения над начальником больше не закрыты.

## 1.58.0
- Бюро в стиле макета: окно с жалюзи, табличка BIURO ZMIANY, доска PLAN / KPI, часы и мониторы камер — с тёмной обводкой, тенями ступенькой, без скруглений.
- Стол — дерево, как стол на кухне, с ровной тенью на полу; вещи на столе (бумаги, кружка, монитор, телефон) и график на доске — без сглаживания краёв.
- Новый цветок в горшке — пиксельный, `sprites/plant.png` (рисует `tools/make_docks.py`); под стеной — тёмно-красный плинтус, как на складе.

## 1.57.0
- Кухня в стиле макета: стена та же, что на складе, тёмный потолок с лампами, таблички «POKÓJ SOCJALNY» и «AUTOMATY» как таблички клеток.
- Автоматы: напитки — красный, как ENERGY на линии; снеки — тёмный; два кофейных — сталь. Стёкла тёмные с полками, у всех тёмная обводка и бок ступенькой.
- Часы, доска с записками, телевизор, двери, урна, стол и красные стулья — плоские цвета с обводкой и тенями без размытия, без скруглений. Ёлка и Санта — без сглаживания краёв, как пиксели.
- Всё стоит на прежних местах: автомат, лоток для банки, часы и ёлка с подарком работают как раньше.

## 1.56.0
- Ворота в выгрузке и отгрузке перерисованы пиксель-артом в стиле макета: стальная рама с тёмной обводкой, резиновые уплотнители, порог с жёлтой кромкой, светлые секционные ворота с окошками; при подъёме видна нижняя кромка ворот.
- Прицепы в выгрузке: светлая задняя рама, внутри стена коробок с макета до потолка; пустой прицеп — тёмный кузов с гофрой. Бусы курьеров в отгрузке: открытые задние двери, полка и коробки, фонари.
- Столбики, лампы и таблички ворот — с обводкой, без свечения. Ворота больше не растягиваются на телефоне.
- Игра «Выгрузка» (прицеп вблизи) — в том же стиле: стальная рама, стена с макета, светлая рама прицепа, тени без размытия.
- Над воротами отгрузки снова видна очередь курьеров «+N» (с 1.47 её закрывала полоса на стене).
- Новые картинки в `sprites/`: `dock-frame.png`, `dock-door.png`, `dock-win.png`, `trailer.png`, `trailer-empty.png`, `van.png` (рисует `tools/make_docks.py`).

## 1.55.0
- Живая лента: ролики на линии едут — от SCAN до SORT и после SORT, с той же скоростью, что растёт с улучшением ленты. При поломке лента стоит. В выгрузке едут ролики сборной ленты (к линии) и спусков из прицепов (вниз).
- На телефоне (экономная графика) ролики тоже едут, только рывками, как ноги и колёса, — так меньше нагрузка. С настройкой «уменьшить движение» ролики стоят.
- Вузеки разные: у рабочих с тележками свои волосы, кожа и телосложение (светлый худой и тёмный плотный в красном), а у тебя в роли «Вузек» — жёлтый жилет, как в зале.
- Новая картинка `sprites/belt-line.png` (кадры ленты, собраны из `belt.png` скриптом `tools/make_belt.py`) — её тоже нужно загрузить.

## 1.54.0
- Начальники собраны из того же человечка с макета, что и люди в зале: Norbid — в сером костюме, с пропуском на красном шнурке; Kacper — самый высокий, в синем костюме с оранжевым галстуком и планшетом, волосы чуть темнее, брекеты на месте; Marcin — лысый, с усами, в коричневом костюме с бордовым галстуком и кружкой.
- Все движения и реакции остались: ходьба, жесты в разговоре, удар, щит с кружкой, «стоп», звонок по телефону, злость, гарнитура на II круге и повязка «контроль» на III, лица по настроению (злой, довольный, нервничает, побеждён).
- Портреты (вкладка «Начальство» и плашка «… ждёт отчёт») — та же голова, что у нового начальника.
- Кухня: за столом сидят те же человечки, что в зале, видно по пояс; кто пьёт — подносит банку. Один стоит у автоматов спиной.
- Перекраска работает на сайте (http); если открыть `index.html` двойным щелчком, начальники и люди будут в исходной форме dpd — как и раньше с людьми в зале.

## 1.53.0
- Код игры разбит на 10 файлов в новой папке `game/` (вместо одного `game.js` на 7000 строк). Игра и её вид не изменились: это тот же код, разложенный по темам. Что в каком файле — в `DEV_NOTES.md`.
- Файлы — обычные скрипты, не модули, поэтому игра по-прежнему открывается двойным щелчком по `index.html` с компьютера.
- При обновлении сайта: загрузить папку `game/`, новые `index.html`, `i18n.js`, `version.json` и `tools/`, а старый `game.js` удалить из репозитория (он больше не подключается).

## 1.52.0
- Выгрузка и Отгрузка собраны из кусков макета: настоящая стена из блоков с полосой и цоколем, пол плиткой, лента с роликами и красным бортом (та же, что на линии), ножки ленты, спуски из прицепов с роликами, палеты с коробками dpd. Коробки на лентах и спусках — тоже с макета.
- В бюро стена и пол как на складе, а ты — тот же человечек в жёлтом жилете, что в зале.
- На кухне пол как на складе.

## 1.51.0
- Человечки шагают: у каждой позы с макета есть ещё два кадра — поднята левая нога и правая; на ходу кадры меняются.
- Клетки KRAKÓW / KATOWICE / WROCŁAW в зале снова заполняются: в фоне клетки пустые, коробки с макета появляются снизу вверх по мере заполнения, а когда клетку увозят — исчезают. Коробка «не в той клетке» мигает внутри, как раньше.
- В отгрузке у ворот 24–26 стоят те же клетки с макета (прутья, табличка), тоже заполняются коробками.
- Стена и пол в выгрузке и отгрузке — в цветах макета, пол без перспективы, как в зале.

## 1.50.0
- Линия теперь нарисована картинками прямо из макета: фон склада (стены, лампы, трубы, вывеска dpd, клетки, лента, спуск, SORT, арка SCAN, автомат ENERGY, палеты) — это сам макет, с которого убраны люди, вузеки и коробки.
- Люди в зале — 5 поз с макета (лицом, вполоборота, спиной, со сканером). Волосы, кожа и цвет верха перекрашиваются под каждого: блондины, рыжие, тёмные, красные куртки, жёлтый жилет у тебя, синяя куртка у бригадира. Плотнее/выше/ниже — как раньше.
- Вузеки внизу — с макета: человек толкает тележку с оранжевым ящиком dpd; надпись на ящике отдельной картинкой и не зеркалится на развороте.
- Коробки на ленте — с макета; едут по спуску слева, прячутся за приёмником, проходят через арку SCAN и под SORT.
- Сцена той же пропорции, что макет; карточка задачи лежит там же, где на макете; кнопки зон — под сценой и на компьютере.
- Картинки лежат в новой папке `sprites/` — её тоже нужно загрузить.

## 1.49.0
- Панель вузека как на макете: тёмная шапка с жёлтой полоской опыта, «Забери» жёлтой плашкой, схема в рамке.
- Схема склада перерисована в пиксельном стиле зала: пол плиткой, красные ленты с роликами, арка SCAN, сортер с решёткой, таблички ворот; клетки — спереди, с сеткой цвета города.
- Люди на схеме — маленькие пиксельные человечки (форма, волосы, смотрят туда, куда идут), а не кружки.
- Схема повторяет новую линию: лента, SCAN, SORT и клетки стоят там же, где в зале.
- Полоска зон под схемой — три кнопки, подсвечена зона, где ты сейчас; «Шире» — жёлтая кнопка.
- На телефоне в роли вузека большие кнопки зон под сценой скрыты (сцена сама едет за тобой), джойстик компактнее — сцена и схема помещаются на экран.
- Тёмная пиксельная шапка у всех ролей (фасовщик, выгрузка, вузек).

## 1.48.0
- Линия перерисована по макету: стена из бетонных блоков с лампами и трубами, боковая стена с вывеской dpd, пол плиткой с жёлтой разметкой (один фоновый рисунок).
- Клетки KRAKÓW / KATOWICE / WROCŁAW — плоские, с красной сеткой и табличкой сверху; стоят у стены, как на макете.
- Узкая лента с роликами и красным бортом, изогнутый спуск слева, приёмник, арка SCAN с жёлто-чёрными стойками, SORT на ленте, палеты справа.
- Люди мельче и ходят по всему полу между лентой и клетками; во время ходьбы больше не «раздуваются».
- Вузеки внизу компактные и всегда с оранжевым ящиком; надпись dpd на ящике не зеркалится.
- На коробках — красный кубик и «dpd».
- На телефоне сцена ниже (256 px), как на макете; на выборе роли и планёрке — прежние 340 px.
- Карточка задачи в две строки; плашка «… ждёт отчёт» — справа сверху.

## 1.47.0
- Выгрузка и Отгрузка в том же виде сверху, что и линия: пол в перспективе плиткой, стена из блоков, тёмные доки с жёлто-чёрными столбиками, палеты в пиксельном стиле.
- Бюро и кухня: стены из блоков и плиточный пол.
- На телефоне плашка «… ждёт отчёт» стоит под карточкой задачи и не наезжает на неё; на перерыве, планёрке и в конце смены карточка задачи скрыта.

## 1.46.0 — вид сверху

- Пол — наклонённая плоскость (`perspective + rotateX` на `.scene-floor`): плитка и жёлтые линии уменьшаются вдаль.
- Лента — широкая верхняя поверхность с роликами, задняя рейка и красный передний борт; посылки едут по самой поверхности.
- Клетки — коробки с решётчатой крышей и боковой гранью; арка сканера — с верхней гранью; у SORT и приёмного ящика крыша и бок (1.45).
- Клетки отодвинуты от стены на пол (52%, на телефоне 50% от низа), люди стоят между лентой и клетками (40–50%).
- Плашка «Задача» на телефоне — в одну строку, чтобы не закрывать таблички клеток.

## 1.45.0 — ещё ближе к макету

- Люди стройнее: голова меньше, ноги длиннее, чёрная футболка с красным воротником и значком; на линии на телефоне они мельче (×0.84), чтобы было видно больше пола.
- Объём сверху: у машины SORT и красного приёмного ящика — крыша и боковая грань, у ленты — задняя рейка.
- На телефоне стрелки со склада убраны: «Выгрузка / Линия / Отгрузка» — ряд кнопок под складом (`placeZoneTabs`, переносит `#zoneTabs`). Smoke-тест кликает эти кнопки.
- Таблички «Kostek / Стажёр» и реплики над людьми на складе спрятаны; логотип dpd на левой стене крупнее.
- Шапка: звук жёлтый, настройки — шестерёнка; на узких экранах текст «dpd» скрыт, чтобы деньги не обрезались.
- Нижнее меню с новыми иконками: здание, график, люди, мишень, планшет.
- Панель под складом на телефоне — в рамке, «Текущее задание» жёлтой плашкой, комбо справа.

## 1.44.0 — склад один в один с макетом

- Новые пиксельные детали зала (`.pxh` в index.html, стили в конце pixel.css): потолок с трубой и двумя лампами, левая стена в перспективе с красной полосой и логотипом-кубиком «dpd», красные трубы, автомат ENERGY у правой стены, машина SORT на ленте (посылки уходят в её тоннель), красный приёмный ящик у начала ленты, паллеты с коробками справа, наклонная лента из стены.
- Клетки — красная решётка с белыми табличками KRAKÓW / KATOWICE / WROCŁAW; лента — светлые ролики, красная рама и красные ноги; арка SCAN в жёлто-чёрную полоску с табличкой и тёмным экраном «✓ +N zł»; посылки — картон с крышкой и красным кубиком.
- Погрузчики в нижней полосе стали вузеками как на макете: работник толкает тележку с оранжевым ящиком dpd.
- Старые украшения сцены (полки, сидящий коллега, окна, дверь бюро, табло, старый холодильник и сортер) спрятаны через CSS — в разметке остались, логика не тронута.
- На телефоне шапка поджата, чтобы деньги не обрезались.

## 1.43.0 — зал как на макете

- Стена стала ниже (до 40% сцены), пол — больше, с плиткой и жёлтыми линиями.
- Клетки Kraków / Katowice / Wrocław стоят у стены и стали крупнее, лента со сканером и сортером — посередине пола.
- Люди ходят между лентой и клетками (глубина 44–56% от низа сцены), внизу остаётся полоса для вузеков.
- Задача поверх склада на компьютере — под вкладками зон.

## 1.42.0 — пиксельные человечки и склад

- Все люди (ты, кладовщики, коллеги, курьеры, начальство на линии, бюро, автобус) теперь пиксельные спрайты как на макете: крупная голова, чёрная или красная форма с красными рукавами, у тебя — жёлтая жилетка и красные наушники. При ходьбе ноги переставляются двумя кадрами.
- Стена склада из бетонных блоков, пол плиткой.
- Старые векторные человечки остались в коде: `PIXEL_PEOPLE = false` в game.js возвращает их.

## 1.41.0 — склад ближе к макету

- Поверх склада слева сверху плашка «Задача» с красным «!»: текущая задача смены и счёт (0 / 5).
- Рабочие и коллеги в форме склада: чёрные и красные футболки, без оранжевых жилеток (жёлтая жилетка — только у тебя).
- На телефоне стрелки «Выгрузка / Отгрузка» переехали в нижние углы склада, верх занят задачей.
- На стене вместо «SORTOWNIA» — красный кубик и «dpd» (на компьютере).

## 1.40.0 — шапка по новому дизайну

- Верхняя панель как в макете: красный кубик и «dpd», деньги с иконкой пачки купюр и доходом в секунду, отдельная плашка уровня с жёлтой шкалой опыта, кубок с числом побед над начальством, звук, настройки. На телефоне часы и кнопка «Сохранить» из шапки убраны (время смены есть ниже).

## Run locally

1. Unzip the project.
2. Open `index.html` in a modern browser.
3. Play. Progress is saved in browser `localStorage`.

For a local development server, you can use the VS Code Live Server extension, or run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Publish for free with Vercel

1. Create a GitHub account at https://github.com if you don't have one.
2. Create a new repository, for example `dpd-warehouse-tycoon`.
3. Upload the contents of this folder to the repository (not the ZIP file itself).
4. Create an account at https://vercel.com and choose **Add New → Project**.
5. Import your GitHub repository.
6. Framework preset: **Other**. Build command: leave empty. Output directory: `.`.
7. Click **Deploy**. Vercel will give you a public URL like `your-project.vercel.app`.

Whenever you update the files in GitHub, Vercel automatically redeploys the site.

## Publish with GitHub Pages

1. Open your repository on GitHub → **Settings → Pages**.
2. Source: **Deploy from a branch**, branch `main`, folder `/ (root)`. Save.
3. After a minute the site is live at `https://<your-name>.github.io/<repo-name>/`.

To update the site, replace `index.html`, `styles.css`, the `game/` folder and the `assets` folder in the repository with the new versions and commit.

## Fridge 1.39.4

- Energy cans no longer stick out from under the fridge; the sitting colleague has a floor shadow.

## Vibration switch and pallet trucks 1.39.3

- Settings: a switch for vibration (shown on phones that support it).
- A short vibration when your pallet truck bumps into someone.
- Another truck passing through yours in the hall turns see-through.

## Station on every visit 1.39.2

- When you come back to the site, the station picker opens again (once at least two stations are unlocked). The big button keeps your current station.

## Tap feedback 1.39.1

- Android phones give a short vibration on the scan button, purchases and zone arrows.

## Phone fixes 1.39.0

- Top bar on phones: money and the clock are no longer cut off; the level chip moved into the second line.
- Outbound: full cages now stand in front of the dock doors (they were hidden behind them, on computers too).
- Stations: the pop-up message no longer stretches over the whole screen.
- Zone arrows: hidden while choosing a station; the «ждёт отчёт» chip no longer sits under them; the duplicate corner hints are gone.
- Pallet truck: the minimap and the zoom button moved under the map, so they no longer cover it; the map is taller on phones.
- Small things: «Начальство» fits in the bottom tab, doubled text on tabs and the rank badge is gone, pixel headings are tighter, floor codes are not cut, the sitting colleague is beside the fridge instead of on it, «BIURO ZMIANY» is readable.

## Dev tools 1.38.1

- `DEV_NOTES.md`: how the files fit together, rules, where things live in `game.js`.
- `tools/`: `bump_version.py` (one command for the version), `map.py` (section map of game.js), `check.sh` (syntax check), `smoke.py` (phone smoke test with screenshots).

## Zone arrows 1.38.0

- On phones the zone tabs are replaced by two big arrow buttons with labels in the top corners of the scene: «◀ Выгрузка» / «Отгрузка ▶» (and «Линия» from the sides). The count of waiting parcels shows on the Outbound arrow.
- All three zones can be looked at from the very first shift (roles still unlock shift by shift).
- The orange colleague sitting by the cage and the platform trolley are visible on phones again.

## Font fix 1.37.1

- Pixelify Sans replaced: its Cyrillic letters were hard to read. Everything now uses Inter (clear Cyrillic); Press Start 2P is kept only for short headings (panel and window titles). The pixel look stays in the frames, buttons and bars.

## Mobile pass 1.37.0

- No more zoom on double tap or pinch (iPhone): `touch-action: manipulation`, locked viewport, gesture events blocked, inputs at 16px.
- Windows: fit the screen, the body scrolls, buttons stay at the bottom, a ✕ in the corner, swipe down on the header or tap outside to close.
- Pallet truck map: a «Ближе / Шире / Весь склад» button (phones start on «Шире»; the choice is remembered).
- Bigger tap targets on touch screens; long text uses a plain monospace font for readability.
- New files: `mobile.css`, `mobile.js`.

## Pixel skin 1.36.0

- New file `pixel.css`, linked after `styles.css`. It only restyles the interface: pixel font (Pixelify Sans, loaded from Google Fonts), square bevelled panels and buttons, red active tab in the bottom bar, segmented progress bars, a darker warm hall with a faint pixel grid over the scene.
- Game logic is untouched. To go back to the old look, remove the `pixel.css` link from `index.html`.
- Files to upload: `index.html`, `pixel.css`, `game.js`, `version.json` (`BUILD` and `build` are now 1.36.0).

## Called to the shift office 1.35.0

- A boss walks onto the line, calls you («Kostek, ко мне в бюро!») and the fight moves to the shift office (BIURO ZMIANY): window with blinds, KPI board, a wall of CCTV monitors, his desk with a PC. He stands behind the desk, you stand in front of it.
- While you are in the office it is a pure fight: the scanner only throws reports at him, no parcels are scanned, no urgent parcels appear, the role games (sorting, unloading, forklift) pause, and the crew no longer chips at his patience.
- New main move, «Разбор полётов» (2 times per fight in round I, 3 in II, 4 from III): he plays a camera clip on the big screen (you throwing a parcel, sitting on a pallet, on the phone, a parcel in the wrong cage, sleeping) or holds up one of your parcels with a defect (torn label, crushed corner, loose tape). You pick an excuse in a Detroit-style choice: options around a shrinking timer (6.5 s in round I, 5.2 s in II, 4.3 s from III), keys 1–4 or arrows work too. The fight clock stops while you answer.
- Each boss likes different excuses: Norbid values honesty (admit and fix), Kacper procedures and papers, Marcin numbers and KPI. «It wasn't me» on a clear recording is always the worst. Two clips clear you if you look closely: the time 04:12 is the break, or the man on the tape wears a beanie and you don't.
- Results: clear (+16 reports of damage), convinced (+12), so-so (+6), not convinced (0), excuse (he gets 5 back, −2 s), lie (9 back, −3 s), silence (6 back, −2 s).
- Round I shows three options, later rounds four. The boss panel explains what each boss values.
- Patience is now about 55–130 reports (no crew damage), so the excuses matter.

## Boss fights grow with the level 1.34.0

- Each boss has his own moves, and every new round (II, III, …) adds more:
  - Norbid: phone call from above (reports hit ×3 while he talks) → II adds STOP → III adds the recount.
  - Kacper: urgent tasks → II adds the recount → III adds STOP and the phone call.
  - Marcin: coffee break → II adds the open Excel → III adds tasks and the phone call. From round IV every boss uses all six moves.
- New moves: **STOP** (while he holds the sign, every report after the first 0.35 s gives him patience back — an autoclicker loses here), **recount** (boxes numbered 1–3 or 1–4 appear around the hall; tap them in order for a big hit and +3 s, a wrong number heals him, letting it expire costs 2 s), **open Excel** (a laptop next to him; while it is open his patience grows, three taps close it).
- From round II bosses get angry at 35% patience (round III+: at 50%): they blush and use moves more often.
- The boss panel lists the current boss's moves. The scan button shows «СТОП — не жми!», «Кофе-пауза — подожди» or «БЕЙ! УРОН ×3».
- Fights last longer (about 34–76 reports plus ~22 s of crew work instead of 16–40), so the moves have time to matter.
- Looks: Marcin is bald now; Kacper has a more detailed face, darker blond hair and new braces. Round II bosses wear a headset, round III+ a red armband.

## Different body types 1.34.0

- Warehouse workers, colleagues and couriers now come thin, normal, stocky or heavy (with a belly and a double chin), and short or tall (about 0.9–1.1 of normal height).

## Hands get tired 1.33.0

- Every counted click (scanner, Space/Enter, hit on the boss) uses 1 of 100 hand strength, shown as a thin bar at the bottom of the scan button. Strength comes back at 4 per second while you click and 12 per second after 1.5 s without clicking.
- At 0 the hands clog: for 8 seconds clicks do nothing (the button says «Руки забились · 8 с»), then the hands come back at half strength. A warning appears when strength drops below 25.
- A calm pace (about 4 clicks per second) never clogs the hands. Fast clicking clogs them after about 10–15 seconds. An autoclicker therefore earns about as much as a person who clicks steadily: in a 60-second test at ~13 clicks per second only about 6 per second counted.
- The Norbid check from 1.32 stays for autoclickers left running alone.

## Autoclicker protection 1.32.0

- Clicks made by a script (the browser marks them as not from a person) give nothing: scanner, Space/Enter and hits on the boss.
- At most 15 clicks per second count; faster clicks are ignored and the game says so.
- Norbid's check: the game opens it when clicks come at a machine-even pace (the gaps between 30 clicks almost identical), when 40 phone taps or 150 mouse clicks in a row land on the very same pixel, or after 7 minutes of clicking without a 20-second pause. The player taps the parcel with a star (or presses 1–4) within 10 seconds. The panel appears in a random spot every time, and a click on the exact pixel where the autoclicker stood does not count as an answer.
- While the check is open the scanner pays nothing and the line works at the away rate (5%). A wrong answer or no answer takes the scanner away for 30 seconds, then a new check.
- The test hooks (`?rtest`) now work only on the developer's own computer (localhost / file), not on the real site.
- The rating database still refuses impossible growth (1.30), so edited saves cannot flood the leaderboard.

## Phones run lighter 1.31.0

- People walk with compositor animations (translate + scale) instead of moving `left`/`bottom` every frame, so the browser no longer recalculates the page layout while they walk. This helps every device.
- New graphics setting (Settings → «Графика»: Авто / Экономная / Полная), stored per device. «Авто» picks the light mode on phones and touch devices, and on a computer that shows fewer than 40 frames per second during the first half-minute.
- Light mode: no tilt parallax (it restyled the whole scene on every phone movement), belt rollers stand still, legs, arms, wheels and robot arms move in a few steps instead of every frame, progress bars jump instead of sliding, forklifts drive by translate, and the briefing crowd is smaller.
- When the scene is scrolled out of view, its animations pause.
- On a phone emulated 6× slower the main thread is ~35% less busy in light mode (≈57 fps instead of 51–54).

## Live rating again 1.30.0

- Back to counting every złoty and every parcel: the rating (collection `score`, fresh start because income is now halved) shows what you earned since you joined it, in whole and unfinished shifts alike. Money and parcels are sent together once a minute and when the game is minimised, so they always match each other.
- No per-shift limits any more. The database only refuses impossible growth (more than 50 000 + 5·√(score) per second, new rows above 3 000 000), which honest play does not reach with the halved income.
- The rating panel shows your own score next to your nickname.
- A save code opened on another device still starts its own count from zero there; an account keeps one shared score.
- Income stays halved (1.29).

## Rating by shifts, half income 1.29.0

- Income is halved: every click, the automation, task, boss, rush and level rewards and offline income pay half as much money. Parcel counts stay the same. Upgrade labels show the new values (+0,5 / +2,5 / +10 zł per click).
- New rating (collection `rating`, starts from zero). It only changes when you finish a shift: the money and parcels earned during that shift go in, but not more than the shift limit. Your k-th shift in the rating can add up to k × 20 000 zł and k × 40 000 parcels (1st — 20 000 zł, 2nd — 40 000, 10th — 200 000). An unfinished shift does not count.
- The database accepts at most one shift every 7 minutes and checks the limit itself, so nobody can get millions in the first shift or type a score in the console.
- The shift report shows what went into the rating and, if it was cut, the limit. The rating panel shows the limit of your next shift.
- Shifts that could not be sent (no internet, or too early) wait and are sent later.

## Depth 1.28.0

- Unloading: people, the feed belt, the inclined belts and the pallets are drawn in depth order. Whoever works in a dock door stands behind the belt (the belt hides their legs); whoever is on the floor is in front of it. Nobody looks like they stand on the belt any more.
- The worker at dock 58 now takes boxes from the trailer and puts them straight onto the feed belt from behind it, instead of walking through the belt to a pallet.
- The feed belt is drawn as a box: rollers on top, a red side in front, legs with feet and a shadow on the floor. Pallets, cages, the trolley and boxes cast soft shadows; the floor is darker by the wall and lit under the ceiling lamps.
- The foreman wears the same jacket as the couriers, but black and blue instead of red and black.

## Step-by-step start 1.27.0

- New players get the warehouse one piece per shift: shift 1 is only the scanner; shift 2 opens the «Фасовщик» station and the Outbound tab; shift 3 opens Unloading; shift 4 opens the pallet truck and Norbid's reports.
- Each unlock is explained by a short card after the briefing, then you pick your station. Locked stations show in the picker with the shift they open in.
- Players who already finished a shift (or picked a station) before 1.27 keep everything open.

## Fair rating and cloud save 1.26.0

- The rating moved to a new list (`board`) and started from zero. A score only grows by what you earn after you join it, sent once a minute as an increment.
- Opening a save code on another device no longer copies your rating score: that device starts its own count from zero and only shows up after it earns something.
- The database refuses growth faster than 20 000 + 2·√(score) per second (counted over at most 15 minutes) and new rows above 300 000. Typing a billion into the console no longer works; the game itself never sends more than the limit.
- Accounts: login + password in Settings → "Аккаунт и облако". Creating one keeps your current progress and rating row; signing in on another device loads the progress from the account and removes that device's guest row.
- Cloud save every minute and when the game is minimised. If two devices changed it, the newer one wins automatically when it has at least as much money; otherwise the game asks which progress to keep.
- `firestore.rules` holds the database rules to paste into Firebase.

## Anti-AFK 1.25.0

- Income while you are away (game closed, tab in the background, computer asleep) counts at most 1 hour and runs at 5% speed. Before it was 4 hours at 50% (and a background tab earned at full speed for up to a day).
- A background tab is paused: the shift clock, events and income stop until you come back.
- 5 minutes without any click, key, scroll or mouse move puts the line at 5% with a yellow "АФК" note; any action brings full speed back.
- Every new visit starts a new shift from 00:00. An unfinished shift is dropped and cannot be finished by reloading. Shift number, money and upgrades stay.
- Max offline payout: 180 seconds of automation.

## Fixes 1.24.1

- Unload workers stand beside the pallets instead of on top of them; pallets are drawn in front of the crew.
- People in a zone you were not watching keep walking from where they really are when you switch back (no more walking in place or jumping).
- After the shift everyone waits for the bus in their own clothes: jackets and hoodies instead of vests and gloves.
- Four friends join you at the bus stop: a blond guy, a Korean guy with neck-length hair, a redhead with green eyes and freckles, and a guy with a big nose, brown eyes and straight medium black hair.
- Everyone stands in one spread-out row at the stop, you in the middle; your speech bubble no longer covers your name.

## Leaderboard 1.24.0

- New trophy button in the top bar opens the leaderboard of all players: top 50 by money earned over the whole game, or by parcels. Tap a row to see the nickname, parcels, money, level, shifts and when the score was last updated. Your row is highlighted, and you can change your nickname (up to 16 characters) right there or hide yourself from the leaderboard.
- Your score is sent by itself once a minute, at the end of a shift and when you leave the page. When the game is opened from a file on disk, nothing is sent.
- Storage: Firebase project `dpd-warehouse-tycoon` (Firestore, region europe-central2, free Spark plan). Every player signs in anonymously; the database rules let anyone read the top 50 but write only their own row, with a sane nickname and numbers, and not more often than every 20 seconds. The web API key in `game.js` is public by design; the rules protect the data.

## Three zones 1.23.0

- The warehouse is now three zones, switched with tabs at the top of the scene: Unloading (docks 55–58), Line, Outbound (docks 22–26). Your role opens its own zone; the tab with a dot is where you work. During the briefing everyone is on the line.
- Unloading: trailers stand in docks 55–58, workers carry boxes to pallets, inclined belts from docks 56 and 57 feed a belt along the wall that goes to the line. On the unloading station you stand in dock 57, and every box you take slides down the belt. Trailers come and go.
- Line: the roller line now starts with a curve that comes out of the wall (from unloading), and SCAN stands right at its start. The wall behind the line has windows and the shift office instead of docks.
- Outbound: full cages from the line are rolled here and wait at docks 24, 25, 26 for their city. From 05:30 couriers take parcels from these cages. Docks 22 and 23 get their own vans. The tab shows how many parcels are waiting.
- Pallet truck: the map is the whole warehouse, three screens wide; the view follows the truck, a minimap sits bottom left, an arrow at the edge points to targets off screen. Trips go between zones: pallets from unloading to the line, full cages to their docks, pallets from the robot to dock 22, and oversized parcels straight from unloading to dock 23. The hall view follows your truck from zone to zone.
- Parcels come in different sizes: foil mailers (flat soft bags, some black), small square boxes and very large boxes — on the belt, in the cages and on the sorter station.
- Dock code labels (A0545 and so on) are back above the doors.

## Real hall 1.22.0

Based on a short video from the night shift:

- Dock doors look like the real ones: white sectional doors with the number painted on the door and two windows. An open door is raised halfway, with the blue dock shelter and the van behind it. Yellow-black posts stand on both sides.
- Location codes are painted in yellow on the floor (A0542, 546, A0647) instead of hanging on the wall. The truck map has them too, under each dock.
- The belt is now a roller conveyor: silver rollers, red frame, and a second row of rollers underneath. The sorter station chute uses the same rollers.
- Cages are red roll containers with a metal base on castors; one is a dark mesh cage. They hold cardboard boxes with white labels, white boxes and black foil bags.
- New props: a blue platform trolley with boxes, a jacket hanging on the red cage, a black plastic pallet leaning by the shelf, more ceiling lamps.
- A colleague sits on the floor by the cage with headphones and a phone. He gets up and leaves when the boss comes, during the briefing and on the break.
- Unloading happens at dock 57: the trailer stands in the dock opening with the raised door, blue shelter and posts around it.

## Phone pass 1.21.1

- The SORT machine is now a closed tunnel standing on the belt: parcels go in through a rubber curtain and come out the other side instead of sliding through it. The diverter arm sits behind the belt.
- Pallet truck on phones: a joystick and a big horn button under the map, so your finger no longer covers the truck. Touching the map itself no longer steers on touch screens.
- On phones the chosen station scrolls fully into view (between the top bar and the bottom menu), also when the boss fight strip appears on the truck.
- Narrow phones (360 px): station headers, the unload top row and the truck job text no longer run off the edge.
- The long break hint on the bottom button wraps in two lines instead of being cut off; during the bus scene it shows 08:00 instead of a scan reward.
- Kitchen hint moved to the bottom right on phones so it doesn't cover colleagues' speech bubbles.
- Phones held sideways get a "turn your phone" note: the game is made for a vertical screen.

## New models 1.21.0

People, bosses, the driver, pallet trucks and cages are redrawn in the "detailed" style: real proportions, thin dark outlines, clothing details.

- **People** (your brigade, colleagues, the foreman, couriers, you; also in the kitchen and outside):
  - hoodie with the hood behind the neck, work trousers with a side pocket and knee pads, gloves, safety boots with thick soles;
  - hi-vis vests with reflective stripes and a shoulder strap; faces with an ear, eyebrows and stubble or a beard;
  - hairstyles: short, buzz cut, beanie, curls, bun, long hair, hood up.
  - Animations stay the same: walking, carrying a box, bending down, drinking an energy drink, scanning with a laser, sitting in the kitchen.
  - Only you wear the yellow vest with red headphones.
- **Bosses** keep their faces but get detailed bodies:
  - Norbid: jacket over a light shirt, lanyard with a pass;
  - Kacper: reflective vest over a hoodie;
  - Marcin: work shirt with a red collar, a pen in the pocket, a belt with a buckle.
  - All three have trousers with a crease and proper shoes.
- **The minibus driver**: eye whites, nose and cheek shading, ears, hair strands, a jacket with a zip.
- **Pallet trucks**: an electric pallet truck with a battery box, an angled tiller with an emergency button, an operator platform with a rail, a flashing beacon and rollers under the forks. The driver is the same model as the people in the hall. The trucks are bigger, and your own one has you at the tiller.
- **Cages**: a tubular frame with an outline, mesh over the parcels, a middle bar, a wooden pallet base and castors.
- **Conveyor**: tube legs with feet, a cross bar and a motor box. Thinner dark outlines on the belt, the scanner gate and the sorter.

## The whole shift on the floor 1.20.2

- The hall is never empty. Three colleagues from other brigades always walk between the belt and the cages, even before you hire anyone. They go to the kitchen at the break and come out to the minibus after the shift.
- The whole night shift comes to the briefing, about 11 people, not only your brigade. They walk in from the locker room on the left, stand around Norbid, and go back to their lines afterwards.
- The briefing can no longer be skipped. Norbid talks to the end; the button shows "Listening to Norbid…".
- The rule about phones was wrong: phones are allowed. The new rule is "Do not climb over the belt" (also on the plan sheet).
- The intro letter and the shift sticker now say the shift starts at 00:00.
- Pallet truck: the map is now a top view of the same hall. Docks are at the top, the cages are in front of them, then the people, the belt and the forklift lane at the bottom. Everyone on the map is a real person in the hall: your brigade, the colleagues, the foreman. The forklifts on the map are the real forklifts too.
  - Bump into someone and they shout "Ej!" in the hall as well. Honk and they step aside in the hall.
  - Driving behind the belt puts your truck among the people in the hall.
  - Taking a full cage rolls it away in the hall, and taking the robot's pallet ships it.
- The horn button moved to the job line, so the map is fully visible.

## Boss check on every station 1.20.1

- The boss check now works on every station, not only the scanner. You keep working: on the cages each correct parcel hits the report, in unloading each box does, and on the truck lifting and delivering a load do. Mistakes help the boss: a wrong cage, a collapse or a bump gives him back some HP.
- During the check the station shows a red strip with the boss's name, his report bar and the time left.
- Space and the report button only attack on the scanner, so you cannot leave your station and just click.
- On the pallet truck, reports now fly from your truck instead of from an invisible player.

## Stations, second pass 1.20.0

- **How to work** card: the first time you go to a station, a short card explains the rules. The **?** button in the station header opens it again.
- **Station bonuses** unlock at levels 3, 5 and 8 and are listed on that card:
  - Sorter: postcode-only labels pay ×1.5; a mistake halves the streak instead of resetting it; you see two parcels ahead.
  - Unloading: heavy boxes need only a 0.3 s hold; the wobble fades twice as fast; a collapse drops one box instead of two.
  - Pallet truck: 10% faster; the horn reaches further; +3 s on every job.
- The station picker shows your level progress and the next bonus.
- **Sorter**: the next parcel is shown on the left, and your accuracy and count for the shift on the right. A parcel you miss is no longer a complaint: it goes round the loop and comes back. Express parcels fall faster. Sometimes a wave arrives: 8 parcels in a row, faster, paying ×1.5.
- **Unloading**: a trailer is now 2 walls deep (3 from level 4), and the next wall waits behind the current one. A gold timer runs for each trailer: empty it in time for the full bonus. A collapse raises dust and makes a crash.
- **Pallet truck**: a horn (button, Space or H) makes nearby colleagues step aside. An arrow next to the truck points to the target. On-time trips build a streak with higher pay. What you deliver shows up in the hall: a pallet at the belt puts boxes on the line, a cage taken to its dock rolls away, and a pallet from the robot is shipped.
- New shift goals for each station, such as unloading trailers, keeping a streak at the cages or making trips on time. After the break, goals you can no longer do are swapped for ones that fit your new station.
- 6 new achievements for the stations.
- The shift report shows how each station went: cages with accuracy, trailers, trips and bumps.
- New sounds: a swoosh at the cages, the truck horn and the lift.

## Stations 1.19.0

You now choose where to work. Norbid hands out the stations at the briefing, and after the 04:00 break you can switch. The game clock waits while you choose.

- **Scanner**: the classic: scan parcels on the belt, keep the combo going.
- **Sorter (cages)**: parcels slide down a chute. Swipe each one (or press ← ↑ →) into the cage of its city: Kraków, Katowice or Wrocław. Unreadable labels (↓) go to the problem shelf. From level 3, some labels show only the postcode (30–31 Kraków, 40 Katowice, 50–54 Wrocław). The parcels really land in the cages in the hall, so couriers have more to take.
- **Unloading**: a wall of boxes in a trailer. Take boxes from the top. Pulling a box from underneath makes the wall wobble, and on the third wobble boxes fall (broken fragile boxes mean a complaint). Hold the 25 kg boxes. Empty the trailer fast for a bonus, then the next trailer backs in. The boxes you unload ride along the belt in the hall.
- **Pallet truck**: a top view of the hall. Drive with the arrow keys or WASD; on a phone, drag your finger anywhere on the map like a joystick. Jobs: a pallet from the inbound area to the belt, a full cage to its dock, a pallet from the robot to dock 26. Deliver on time for a bonus. Do not hit colleagues: the third bump in a shift is an accident, and the "shifts without accidents" board drops to 0. Your truck also drives in the hall, with your name above it.

Every station has its own level (up to 10, +5% pay per level). Each shift one station is short of people and pays ×1.5. During a boss check you report as usual, and the station waits. Wrong-cage and torn-label incidents only happen on the scanner.

## More depth 1.18.0

- People walk in depth: near the belt they are closer and bigger, at the cages and dock gates they are farther and smaller, and they overlap each other properly.
- The morning briefing stands in a real circle.
- Couriers come out of the dock gate at the back and walk forward to the cage.
- Parallax: move the mouse over the hall (or tilt an Android phone) and near layers shift more than far ones.
- Clothes have a shaded side, so figures look rounded.
- The conveyor shows its top surface with rollers; boxes stand on it.
- Room corners and the ceiling line are darker, in the hall and in the break room.

## Depth update 1.17.0

The view is still from the side, but the scene now has volume:

- The hall reads as a room: side walls on the left and right, concrete floor joints that run into the distance, a contact shadow where the wall meets the floor, and brighter patches under the lamps. The floor is darker than the walls, so the walls, floor and cages no longer blend together.
- Parcels on the conveyor, in the cages and on the pallet are drawn as boxes with a visible top and side. Mesh cages show their side, pillars cast a shadow on the wall, and the dock doors sit back into the wall.
- People, pallet trucks, bosses, the conveyor, the bus, the tree and Santa all cast shadows on the floor.
- In the break room the floor tiles run into the distance, and the vending machines, coffee machines and table have depth.

## Real warehouse look 1.16.0

The scene and the break room were redrawn from real photos of the warehouse.

- **Hall:** light sandwich-panel walls, sectional dock doors numbered 24, 25 and 26 with small dock codes and red/green traffic lights, concrete pillars with red sprinkler pipes, a green exit sign, a steel truss ceiling with LED lamps, and a red dot-matrix LED display on the pillar that shows the shift time. The floor is light concrete with yellow painted lines.
- **Cages:** black mesh cages with wooden floors and a red roll cage on wheels, packed with a mix of boxes, grey poly mailers, pink and black parcels. City names are on taped paper signs. Oversize goods sit on the left (big boxes, foil-wrapped rolls, tyres) and a red cage of mailers on the right.
- **Conveyor:** a roller conveyor on a red frame with silver rollers, plus a red scanner portal. Grey mailers and pink boxes travel on the line too.
- **Pallet trucks:** orange and black electric pallet trucks with the driver standing at the back replace the yellow forklifts.
- **People:** orange hi-vis vests over black hoodies, beanies, hoods, curly and bleached hair, track pants with a stripe. The foreman and the couriers wear red and black jackets.
- **Break room:** white walls, a ceiling with LED panels, grey tiles, a row of vending and coffee machines, a light table with red chairs and an Advent wreath with candles, a Christmas tree with Santa, a TV, a notice board and doors with round porthole windows.

## Sound update 1.15.0

All sounds are generated in the browser (Web Audio), with no audio files.

- **Warehouse background:** ventilation hum, the belt motor and rattling rollers (louder with more belt upgrades), distant scanner beeps from the crew, forklift reversing beepers (once you have forklifts), walkie-talkie chatter and the occasional metal clang somewhere in the hall.
- **Events:** a soft cardboard thud when a parcel lands in a cage, a rattling roll cage when a full cage leaves, the roller shutter going up and down for couriers, and a factory buzzer at the 04:00 break and at the end of the shift.
- **Kitchen:** the fridge, people murmuring at the table, the microwave beeping, chairs scraping, the kettle, your footsteps, and the vending machine (coin, motor, the item falling).
- **Outside:** wind, cars passing from left to right, snow crunching under the crew, the bus diesel idling and revving off, the sliding door, the slam, and the driver grumbling with every shout.
- **Settings:** the "Фон склада" switch (turn off only the background) and a volume slider. Levels were measured and balanced so the background stays quieter than the action sounds.

## Mistakes update 1.14.0

- **Mistakes on the shift:** every minute or two something goes wrong. Sometimes a parcel ends up in the wrong cage (it blinks, and the cage gets a dashed frame): tap the cage or the "Move it" button within 12 seconds and it flies to the right cage, otherwise you get a complaint and a small fine. Sometimes a label is torn: put the parcel aside "in wyjaśnienia" (safe, small reward) or scan it blind (a big reward or a complaint). The card with the timer sits under the scene, in place of the current parcel.
- New shift task "fix N mistakes", the achievement "Глаз-алмаз" (10 fixes), and records for fixed mistakes and complaints.
- **Short briefing:** the full briefing plays only on the first shift. After that Norbid says four lines (about 12 seconds instead of 20).
- **Share:** the shift report has a "Поделиться" button. On a phone it opens the share sheet, on a computer it copies the result (parcels, plan, earnings, best shift and the link) so you can paste it into the group chat.

## After-shift update 1.13.0

- **After the shift:** at 08:00 the crew walks out of the warehouse, and you wait in the snow for about half an hour (the clock runs 08:00 → 08:30 and everyone complains). A white minibus pulls up. The driver is a stocky, gloomy guy who yells in Georgian (with a translation underneath). Everyone squeezes in one by one, there is no room left for you, and he says "Ара, пешком!". You squeeze in anyway, the door slams, the bus drives off, and the screen fades to black before the shift report. You can skip it with the button.
- The shift report text now matches the 00:00–08:00 shift.

## 1.12.1

- **Auto-update:** the game checks `version.json` when it opens, when you come back to the tab and every few minutes. If a newer version is out, it saves and reloads itself, so an old tab or home-screen icon on a phone no longer stays stuck on an old version. When you publish a new version, change `BUILD` in `game.js` and `build` in `version.json` together.

## Phone & kitchen update 1.12.0

- **Phone layout:** a compact top bar shows your balance, income, in-game clock and level (with an XP line). Sections live in tabs at the bottom: Floor, Upgrades, Bosses, Goals, Log. One big scan button sits above the tabs on every tab. The scene now fills the full width and is taller, without the shelves, and the cages stand right in front of their gates. The break and briefings switch you to the Floor tab automatically.
- **Walk around on the break:** use the joystick (phone or mouse) or the arrow keys/WASD on a computer.
- **Vending machine in the break room:** an energy drink (4,99 zł, manual scan +25% until the end of the shift) and a poppy-seed bun (3,50 zł, the combo lasts longer). You can buy one of each per shift.
- **Christmas tree** with a light garland on the wall. Once per shift there is a gift under the tree with a small bonus.
- Fix: closed gate shutters no longer cover the cages in front of them.

## Night routine update 1.11.0

- The shift now runs **00:00–08:00** on the in-game clock.
- **04:00 break:** the whole crew leaves the floor and sits in the kitchen (pokój socjalny) for 30 game minutes. If everyone stays until the end, the crew works 15% faster for the rest of the shift. "Come back early" ends the break without the bonus.
- **From 05:30 couriers arrive** one after another: a van backs up to D1 (Kraków), D2 (Katowice) or D3 (Wrocław), the shutter goes up, and the courier takes parcels from that city's cage. You get paid for every parcel loaded. When a gate is busy, the next vans wait in line (the "+2" next to the gate).
- New shift task: send N couriers.

## Characters update 1.10.0

- Workers are redrawn **in profile** with a thin ink outline instead of flat front-facing clip-art. They turn to face the way they walk, look at Norbid during the briefing, and come in different heights and builds, with their own hoodies, trousers and vests (not everyone wears a vest).
- Your worker faces the scanner gate and reaches forward with the handheld scanner; the beam hits the parcel under the gate.
- Bosses, forklifts and the robot got the same outline so everything is drawn in one style.

## Design update 1.9.0

The interface was redrawn to look less like a generated dashboard and more like a real sorting hall:
- Flat concrete greys: no gradients, glows, pulsing dots, noise texture or background blobs.
- White "thermal label" paper only where something really is a label: the balance strip (with a barcode), the current parcel and the upgrade price tags.
- One loud element — the hi-vis yellow scan trigger (red during a boss check, green at the briefing).
- One typeface family, Archivo (wide for headings, narrow Archivo Narrow for numbers).
- Sentence case instead of SHOUTING CAPS on labels and buttons; no tracked-out labels above every heading; the shift log uses coloured edges instead of DONE/EVENT codes.
- Simpler title (no "24/7" stamp), the Bosses and Records panels moved to the left column so both columns are balanced.
- The warehouse scene itself is unchanged.

## Patch 1.8.1

- Script and style links now carry a version number (`?v=1.8.1`), so after an update browsers always load the matching files instead of mixing a new page with old cached scripts. **When you change the files yourself, bump this number in `index.html`.**

## Night shift life 1.8.0

- **No helmets** — like in a real sorting centre: everyone has normal hair, about half of the crew wear headphones. Marcin and the forklift drivers took theirs off too.
- **Proper scanning:** you hold a handheld scanner; every scan is a short flick of the wrist, a red laser hits the parcel, the LED blinks green, and the parcel appears right under the beam (not at the start of the belt). A yellow name tag shows which worker is you, and the crew no longer crowds your station.
- **Briefing moved** to the inbound area on the left, away from your scanner; you walk over to the circle and back.
- **Shift tasks:** three random tasks every shift (scan N fragile parcels, catch rush parcels, reach a combo, ship pallets, pass a check…) with rewards; all three done = double bonus. New achievement for 10 tasks.
- **Crew chatter:** workers say short lines while working ("Кто брал мой нож для скотча?", "Kawa się skończyła!").
- **Dawn:** in the last part of the shift warm morning light slowly fills the warehouse.

## Night briefing update 1.7.0

- **Fix:** from the second round of checks on (Norbid II and later) the game crashed every quarter-second, because some bosses had no lines for the new tricks; the boss then got stuck (endless coffee break). Every boss now has fallback lines, and the game loop can no longer be frozen by a single error.
- **Shift briefing:** every shift starts with the crew gathering in a circle. Norbid walks to the middle, announces today's plan in parcels and reminds everyone about long trousers, safety boots (buty ochronne), a buttoned-up vest and gloves, phones in the locker, and lifting with your legs. A checklist board ticks off each item. "Skip briefing", Space or the green "К РАБОТЕ!" button start the shift right away. Game time is paused during the briefing.
- **Shift plan:** progress is shown in the shift log ("из N по плану"). If you hit the plan, you get an extra +15% at the end of the shift, and the report shows whether the plan was met. New achievement "Ударник" (plan met on 5 shifts).
- Any boss without his own mug now drinks from a spare mug during a coffee break.
- **Phones:** a bottom bar with the balance and the scan button appears when the big button scrolls off-screen, so you can scan while browsing upgrades.
- A red badge on "Модернизация" in the menu shows how many upgrades you can afford right now.

## Patch 1.6.2

- On phones the roll cages stand a bit further left, so the ENERGY fridge is no longer hidden behind the WROCŁAW cage.

## Patch 1.6.1

- The shift boss is called **Norbid** again (everywhere, both languages).

## Languages 1.6.0

- **Polski / Русский.** RU | PL switch in the top bar, in the intro (top-left corner) and in Settings. The choice is remembered on the device; on the first visit the language follows the browser (Polish browser → Polish).
- Everything is translated: interface, upgrades, events, achievements, the intro letter, and the bosses' lines (in Polish mode Norwid, Kacper and Marcin speak Polish).
- New file: `i18n.js` (all texts in both languages; loaded first). To fix a translation, edit it there.

## Patch 1.5.3

- The shift boss is now called **Norwid** and has a new look: light skin, slim build, narrow face with a defined jaw, dark-blond wavy hair with a middle part, light eyes, thin mustache, light stubble, calm and serious.
- **Kacper**: no glasses, light blond hair, braces (visible when he is angry or grinning), and taller than the others.
- **Marcin** now wears the old shift-boss look (white helmet with a red stripe, mustache, dark jacket with a red collar) and still has his coffee mug.

## Patch 1.5.1

- **Sound on phones fixed.** The intro and the game now share one audio channel, it is unlocked on the first tap, and on iPhone the page switches to "playback" mode so sound works even with the silent switch on. (If you had sound off before 1.4, turn it on with the speaker button in the top bar.)
- **Own warehouse mark** — "NIGHT SHIFT · SORTOWNIA PL-BB": a red badge with an open parcel. It is on the wall, on parcels on the belt, shelves, pallets, roll cages, carried boxes, forklift loads and in the intro.

## Sorting update 1.5

- Three roll cages on the warehouse floor: **KRAKÓW**, **KATOWICE**, **WROCŁAW**, each with its own colour.
- Hired workers take a parcel straight off the belt (it disappears from the conveyor), carry it with a destination tag in the cage's colour and put it in the right cage.
- A full cage (9 parcels) rolls out to the dock and comes back empty.
- New record "Рассортировано бригадой" and achievement "Сортировщик года" (500 parcels).

## First shift update 1.4

- **Intro cutscene** on the first visit and after a progress reset: 21:58, a doorbell rings, you open the door, there is a small parcel on the threshold. Open it — inside is a letter saying you've been hired for the night shift. Type your name, sign, get stamped, and the shift begins.
- All intro sounds (doorbell, lock, door creak, tape rip, paper, signature, stamp, fanfare) are synthesized with Web Audio — no audio files. Because browsers block sound until the first click, the intro starts with a "Начать" button.
- Your **name** is used in the game: in the top bar, in the shift report, and the bosses address you by name.
- Settings: change the name, or replay the intro. Players who already had progress before 1.4 don't get the intro forced on them.
- "Пропустить" skips straight to the letter.

New file: `intro.js` (loaded before `game.js`).

## Live warehouse update 1.3

The warehouse now reacts to everything you buy:
- **Every upgrade is visible on the scene:** a display on the scanner gate (and a hazard-striped frame at level 5), a faster belt, an ENERGY fridge, a SORT machine with diverter arm, forklifts driving pallets (a second one at level 8), a double-beam ring scanner, a foreman with a clipboard, and a palletizing robot. Buying an upgrade highlights it on the scene.
- **Workers actually work:** hired workers (up to 6 on screen) walk to the belt, pick up boxes, carry them to the shelves or outbound, and grab an energy drink if the fridge is there. Energy drinks make them walk faster. During a breakdown they run to fix the belt, and they cheer when you beat a boss.
- **Boxes reach the outbound pallet**, which ships every 9 boxes ("ПАЛЛЕТ" counter, new achievement).
- **"Shifts without accidents"** sign that resets when the conveyor breaks.

New boss fight:
- Three bosses with their own look and lines: **Norwid** (shift manager), **Kacper** (regional manager), **Marcin** (logistics director). After all three they come back for a rematch (Norwid II, Kacper II…).
- The boss walks onto the line with an HP bar and speech bubbles. You throw reports at him with the big button, Space, or by clicking him. His face changes as he loses.
- **Kacper** throws urgent tasks: click them for +2 s and double damage, miss one and lose 3 s.
- **Marcin** takes coffee breaks: reports don't count while he drinks.
- Boss HP and reward scale with your warehouse, so fights stay ~15–30 seconds at every stage.
- Bosses panel with portrait, traits and a roster of who is beaten.

## Gameplay update 1.2

Gameplay:
- **Shifts.** One real second = one minute in the warehouse; a night shift (22:00–06:00) lasts 8 real minutes and ends with a report and a 10% shift bonus.
- **Timed supervisor check.** The boss now gives you 30 seconds; automation chips away at his HP too. Fail and he comes back in 20 seconds. Six named bosses, then endless auditors.
- **Combo.** Fast clicking builds a combo of up to +50% pay.
- **Rush parcels.** Every 40–85 seconds an urgent parcel pops up on the scene — catch it within 7 seconds for a big bonus.
- **Conveyor breakdown** can now be repaired by hand (8 clicks) instead of just waiting.
- **4 new upgrades** unlocked by level: forklift (lvl 5), ring scanner (lvl 6), experienced foreman +10% automation (lvl 8), palletizing robot (lvl 12).
- **Buy ×1 / ×10 / MAX.**
- **Offline income:** while you are away the crew keeps working at 50% speed, up to 4 hours.
- 14 achievements with progress bars (was 4), a new event "Black Friday", more personal records.
- **Save code:** export/import progress between devices in Settings.
- Real sound effects (Web Audio, off by default).
- Space / Enter scans a parcel.

Visual:
- Animated warehouse scene: boxes ride the belt, the scanner flashes on every scan, crew grows as you hire workers, the belt stops during a breakdown.
- Hand-drawn line icons instead of emoji.
- Larger, more readable text; floating "+zł" numbers; modal windows instead of browser `confirm()`.
- On phones the upgrades panel now sits right under the sorting line.
- New favicon (the old file was empty).

Fixes:
- The "Модернизация" menu link pointed to a missing anchor.
- Upgrade buttons were rebuilt every 5 seconds, which could swallow clicks; they also enabled late when money arrived.
- After buying an upgrade, pressing Space no longer buys it again.
- Income no longer stops when the browser tab is in the background.
- Horizontal scrolling on narrow phones removed.

Saves from 1.0–1.1 are migrated automatically (same `localStorage` key).

## Visual update 1.1

- Added a compact warehouse navigation rail.
- Refined the industrial dark theme, lighting, panels, controls and responsive layout.
- Improved warehouse scene depth and visual hierarchy.
- Kept the existing game mechanics and browser save format.

## What works in this version

- Responsive industrial warehouse interface.
- Click-to-sort gameplay and random parcel types.
- Upgrade shop and automatic production.
- XP, levels and employee ranks.
- Random warehouse events, rush parcels and click combos.
- Timed supervisor challenge / boss rewards.
- 8-minute shifts with end-of-shift reports.
- Achievements and local records.
- Browser-based autosave, small capped offline income and a save code for moving between devices.

## Important limitations

This is a complete playable **single-player MVP**, not yet a multi-user online game:
- Save data lives in the current browser on the current device.
- The leaderboard is local, not global.
- There is no account registration or cloud sync yet (the save code is a manual workaround).
- No game server is required for this version.

For accounts, cross-device saves and a global leaderboard, connect a backend such as Supabase. Do not put service-role keys or private secrets in browser JavaScript. Use only a public anon/publishable key with Row Level Security enabled, and validate important rewards server-side (for example with Supabase Edge Functions) before launching a competitive leaderboard.

## Project structure

```text
dpd-warehouse-tycoon/
├── index.html
├── styles.css
├── i18n.js
├── intro.js
├── game/                (логика игры, 10 файлов 01-core.js … 10-main.js, подключаются по порядку)
├── README.md
└── assets/
    ├── icon-32.png          (browser tab icon)
    ├── icon-192.png         (Android / large icon)
    ├── apple-touch-icon.png (iPhone home screen)
    └── avatar.png           (round avatar in the top bar)
```

## Branding note

This is an unofficial fan-made project and is not affiliated with, endorsed by, or sponsored by DPD. The DPD name and trademarks belong to their respective owners.
