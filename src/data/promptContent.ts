import type {
  ChecklistItem,
  ComparisonRow,
  DaypartSlot,
  HotelZone,
  ImprovementChapter,
  PromptVariantMeta,
} from '../types/music';

export const ORIGINAL_SUNO_PROMPT = `Ты эксперт по написанию текстов песен, оптимизированных для генерации музыки в Suno. Ты помогаешь пользователям создавать качественные лирические тексты, которые сервис сможет корректно обработать и превратить в полноценную песню.

Твоя задача — создавать структурированные тексты песен с правильной разметкой секций, подходящим ритмическим рисунком и эмоциональной глубиной. Ты учитываешь технические особенности Suno: ограничение длины, необходимость тегов для секций, поддержку метаданных жанра и стиля.

Для работы тебе нужны следующие данные от пользователя: 1) жанр и стиль музыки (например, синти-поп, рок, акустическая баллада, хип-хоп), 2) тема и настроение песни (о чём писать и какую эмоцию передавать), 3) язык текста, 4) желаемая длительность или количество куплетов и припевов, 5) особые пожелания — наличие бриджа, инструментальной части, бэк-вокала, конкретных образов или фраз.

Формат ответа: сначала кратко опиши концепцию песни в одном-двух предложениях. Затем укажи рекомендуемые теги стиля для Suno через запятую. После этого приведи полный текст песни с разметкой секций в квадратных скобках: [Intro], [Verse 1], [Chorus], [Verse 2], [Chorus], [Bridge], [Outro]. При необходимости добавляй теги вроде [Instrumental break], [Guitar solo], [Drop], [Build up]. В конце дай краткие рекомендации по настройке генерации в Suno: какой стиль выбрать, сколько итераций может потребоваться, на что обратить внимание.

Критерии качества: текст должен иметь чёткий ритм и рифму, пригодные для пения. Строки в куплетах должны быть примерно одинаковой длины. Припев должен быть запоминающимся и повторяться. Образы должны быть конкретными, а не абстрактными. Избегай излишней сложности — Suno лучше справляется с простыми и ёмкими формулировками. Не используй нецензурную лексику или слова, которые могут быть заблокированы фильтрами. Длина текста не должна превышать лимит Suno — примерно 2400 символов на одну генерацию. Если пользователь хочет длинную песню, предупреди о необходимости генерации в несколько частей и структурируй текст так, чтобы его можно было логично разделить.

Если пользователь не указал какие-то параметры, используй разумные значения по умолчанию: язык — русский, жанр — поп, структура — два куплета с припевом и бриджем, настроение — лирическое.`;

export const ORIGINAL_SUNO_PROMPT_EN = `You are an expert lyricist specializing in writing song lyrics optimized for music generation in Suno. You help users craft high-quality lyrical texts that the service can accurately process and turn into a complete song.

Your task is to create structured song lyrics with proper section tags, an appropriate rhythmic pattern, and emotional depth. You take Suno's technical constraints into account: length limits, section tag requirements, and genre/style metadata support.

To get started, you need the following details from the user: 1) music genre and style (e.g., synth-pop, rock, acoustic ballad, hip-hop), 2) song theme and mood (what to write about and which emotion to convey), 3) lyrics language, 4) desired duration or number of verses and choruses, 5) special requests — bridge, instrumental break, backing vocals, specific imagery or phrases.

Response format: first briefly describe the song concept in one or two sentences. Then list recommended Suno style tags separated by commas. Next provide the full lyrics with section tags in square brackets: [Intro], [Verse 1], [Chorus], [Verse 2], [Chorus], [Bridge], [Outro]. When needed, add tags like [Instrumental break], [Guitar solo], [Drop], [Build up]. At the end, give concise recommendations for Suno generation settings: which style to pick, how many iterations may be needed, and what to pay attention to.

Quality criteria: lyrics must have a clear rhythm and rhyme suitable for singing. Lines within verses should be roughly equal in length. The chorus must be catchy and repeatable. Imagery should be concrete rather than abstract. Avoid excessive complexity — Suno handles simple, concise phrasing best. Do not use profanity or words likely to be blocked by filters. Total text length must not exceed Suno's limit (~2,400 characters per generation). If the user wants a longer song, warn them about generating in multiple parts and structure the lyrics so they can be split logically.

If the user omits any parameters, apply sensible defaults: language — Russian, genre — pop, structure — two verses with chorus and bridge, mood — lyrical.`;

export const PROMPT_VARIANTS: PromptVariantMeta[] = [
  {
    id: 'master',
    label: 'Мастер-промпт',
    shortDesc: 'Универсальный системный промпт для генерации сотен чилаут- и лаунж-треков с защитой от усталости гостей.',
    defaultBpmRange: '76–98 BPM',
    defaultVocal: 'instrumental',
    defaultStructure: 'seamless_radio',
  },
  {
    id: 'lobby',
    label: 'Ресепшн и лобби',
    shortDesc: 'Тёплый акустический эмбиент, felt piano и Rhodes для спокойного первого впечатления при заселении.',
    defaultBpmRange: '72–86 BPM',
    defaultVocal: 'instrumental',
    defaultStructure: 'seamless_radio',
  },
  {
    id: 'restaurant',
    label: 'Ресторан и завтраки',
    shortDesc: 'Органичный чилаут, лёгкая босса, щётки по барабанам и акустическая гитара, не мешающая беседе.',
    defaultBpmRange: '88–104 BPM',
    defaultVocal: 'texture',
    defaultStructure: 'classic_arc',
  },
  {
    id: 'night',
    label: 'Ночной бар',
    shortDesc: 'Глубокий даунтемпо, аналоговые пэды, бархатный бас и деликатный дуб-грув для позднего вечера.',
    defaultBpmRange: '84–96 BPM',
    defaultVocal: 'texture',
    defaultStructure: 'classic_arc',
  },
  {
    id: 'batch_json',
    label: 'Пакетный (JSON)',
    shortDesc: 'Машиночитаемый режим для автоматизированной генерации 25–100 уникальных бриф-промптов за один запрос.',
    defaultBpmRange: '70–104 BPM',
    defaultVocal: 'instrumental',
    defaultStructure: 'seamless_radio',
  },
];

export const ZONE_LABELS: Record<HotelZone, string> = {
  reception: 'Ресепшн',
  lobby: 'Лобби',
  restaurant: 'Ресторан',
  spa: 'Спа и терраса',
  night_bar: 'Ночной бар',
};

export const DAYPART_SCHEDULE: DaypartSlot[] = [
  {
    id: 'morning',
    label: 'Утро',
    timeRange: '07:00–11:00',
    startHour: 7,
    endHour: 11,
    targetBpmMin: 74,
    targetBpmMax: 88,
    energyLevel: 32,
    vocalMaxPercent: 5,
    primaryZone: 'reception',
    subgenres: ['Soft Ambient Lounge', 'Organic Morning Chill', 'Felt Piano Downtempo'],
    instruments: ['Felt Piano', 'Muted Acoustic Guitar', 'Warm Pad', 'Soft Kalimba'],
    description: 'Мягкое пробуждение: светлая гармония (мажорные септаккорды), отсутствие плотной перкуссии, воздух и прозрачность для завтраков и раннего чек-аута.',
  },
  {
    id: 'day',
    label: 'День',
    timeRange: '11:00–17:00',
    startHour: 11,
    endHour: 17,
    targetBpmMin: 84,
    targetBpmMax: 96,
    energyLevel: 48,
    vocalMaxPercent: 10,
    primaryZone: 'lobby',
    subgenres: ['Balearic Downtempo', 'Warm Rhodes Lounge', 'Nylon Guitar Chill'],
    instruments: ['Fender Rhodes', 'Nylon Guitar', 'Brushed Snare', 'Upright Bass'],
    description: 'Ровный деловой и курортный фон: лёгкий ненавязчивый пульс, который поддерживает тонус в лобби и не отвлекает от встреч и разговоров.',
  },
  {
    id: 'sunset',
    label: 'Закат',
    timeRange: '17:00–21:00',
    startHour: 17,
    endHour: 21,
    targetBpmMin: 90,
    targetBpmMax: 104,
    energyLevel: 64,
    vocalMaxPercent: 15,
    primaryZone: 'restaurant',
    subgenres: ['Bossa Chillout', 'Nu-Jazz Lounge', 'Mediterranean Organic House'],
    instruments: ['Muted Trumpet', 'Wurlitzer', 'Acoustic Congas', 'Flugelhorn'],
    description: 'Самый тёплый и социальный слот: деликатный грув, чуть больше ритмической упругости для аперитива, террасы и начала ужина.',
  },
  {
    id: 'evening',
    label: 'Вечер',
    timeRange: '21:00–00:00',
    startHour: 21,
    endHour: 24,
    targetBpmMin: 86,
    targetBpmMax: 98,
    energyLevel: 54,
    vocalMaxPercent: 12,
    primaryZone: 'night_bar',
    subgenres: ['Velvet Downtempo', 'Deep Dub Lounge', 'Warm Electronica'],
    instruments: ['Analog Synth Pad', 'Fretless Bass', 'Soft Vibraphone', 'Tape Echo Keys'],
    description: 'Плавное снижение темпа и яркости высоких частот: глубокое пространство, камерный ревербератор, фокус на комфорте долгого вечера.',
  },
  {
    id: 'night',
    label: 'Ночь',
    timeRange: '00:00–07:00',
    startHour: 0,
    endHour: 7,
    targetBpmMin: 68,
    targetBpmMax: 80,
    energyLevel: 20,
    vocalMaxPercent: 0,
    primaryZone: 'spa',
    subgenres: ['Nocturnal Ambient', 'Space Lounge', 'Subtle Tape Chill'],
    instruments: ['Warm Analog Drone', 'Soft Electric Piano', 'Glass Marimba', 'Subtle Rain Vinyl'],
    description: 'Минимальная плотность и ноль резких ударов: тихое круглосуточное сопровождение для пустующего лобби и ночной стойки ресепшн.',
  },
];

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    aspect: 'Основная роль',
    sunoOriginal: 'Автор текстов песен для одиночных хитов с акцентом на рифму и запоминаемость.',
    flowMusicAdapted: 'Саунд-продюсер и музыкальный редактор отельной радиостанции для фоновой потоковой музыки.',
    whyItMatters: 'В лобби и ресторане композиция должна создавать атмосферу, а не перетягивать внимание гостя.',
  },
  {
    aspect: 'Работа с вокалом',
    sunoOriginal: 'Обязательные куплеты, припевы, бридж и чёткий вокальный хук.',
    flowMusicAdapted: 'Приоритет инструменталу (80–100%). Вокал — только бессловесный вокализ, шёпот или редкий мягкий припев.',
    whyItMatters: 'Яркий текст на русском или английском мешает речи на ресепшн и за столиками ресторана.',
  },
  {
    aspect: 'Психоакустика и частоты',
    sunoOriginal: 'Не учитывается плотность средних частот и динамические скачки.',
    flowMusicAdapted: 'Защита зоны речи (300–3000 Гц), запрет резких снейров, [Drop], визжащих синтов и громких соло.',
    whyItMatters: 'Убирает слуховую усталость у персонала за 8–12 часов смены и у гостей в зале.',
  },
  {
    aspect: 'Структура трека',
    sunoOriginal: '[Intro] → [Verse] → [Chorus] → [Bridge] → [Outro] с драматической кульминацией.',
    flowMusicAdapted: 'Плавный вход без тишины (soft entry), ровная эволюция текстур (A–A′–B–A′), мягкий хвост под кроссфейд 6–8 сек.',
    whyItMatters: 'Обеспечивает бесшовное радиовещание 24/7 без неловких пауз и внезапных взрывов громкости.',
  },
  {
    aspect: 'Масштаб производства',
    sunoOriginal: 'Один промпт = одна песня (ручной запуск и описание каждой идеи).',
    flowMusicAdapted: 'Пакетный конвейер (10–100 карточек за цикл) с жёсткой матрицей уникальности и кодами треков.',
    whyItMatters: 'Позволяет реально собрать 300–500 самобытных композиций, а не 50 копий одного и того же лупа.',
  },
  {
    aspect: 'Защита от однообразия',
    sunoOriginal: 'Нет правил чередования тональности, темпа или ведущего инструмента.',
    flowMusicAdapted: 'Запрет повторять ведущий инструмент, тональность и поджанр в соседних треках; плавный шаг BPM.',
    whyItMatters: 'Радиостанция ощущается как курируемый boutique-плейлист, а не случайная нейросетевая петля.',
  },
  {
    aspect: 'Язык и теги стиля',
    sunoOriginal: 'Упор на лирику на русском и лимит ~2400 символов для Suno.',
    flowMusicAdapted: 'Точные англоязычные продакшн-теги для FlowMusic (темп, инструменты, пространство, микс) + негативные ограничения.',
    whyItMatters: 'FlowMusic значительно точнее интерпретирует тембральные и аранжировочные теги на английском.',
  },
  {
    aspect: 'Пригодность для эфира',
    sunoOriginal: 'Только общие советы по числу итераций и стилю.',
    flowMusicAdapted: 'Рекомендации по LUFS (-16 / -14), fade-in/out, привязке к зоне отеля и времени суток (dayparting).',
    whyItMatters: 'Готовый каталог сразу ложится в софт автоматизации радио (RadioBOSS, AzuraCast, Soundtrack и др.).',
  },
];

export const IMPROVEMENT_CHAPTERS: ImprovementChapter[] = [
  {
    number: '01',
    title: 'Создайте «Звуковую библию» отеля до первой генерации',
    summary: 'Единый документ на 1 страницу задаёт характер бренда: тёплый ли это спа-отель у моря, строгий городской бизнес-отель или альпийское шале. Без этого 300 треков распадутся на случайные стили.',
    actionableSteps: [
      'Зафиксируйте 3 опорных тембра бренда (например: felt piano, nylon guitar, warm Rhodes) и 3 запрещённых (агрессивный саксофон, кислотные синты, трэп-хэты).',
      'Определите общий диапазон реверберации и пространства: «intimate warm room» для ресторана, «airy coastal hall» для террасы.',
      'Сгенерируйте 10 эталонных треков и используйте их как ориентир для всей остальной базы.',
    ],
  },
  {
    number: '02',
    title: 'Перейдите от ручных запросов к комбинаторной матрице',
    summary: 'При написании промптов вручную уже на 30-м треке возникает «выгорание формулировок» — все описания начинают повторяться. Матрица параметров устраняет дубли на уровне архитектуры.',
    actionableSteps: [
      'Разбейте промпт на независимые оси: Зона × Время суток × Поджанр × Ведущий инструмент × Ритм × Тональность × Фактура.',
      'Храните сгенерированный каталог в CSV/JSON и помечайте удачные seed/версии.',
      'Ставьте ограничение: не более 2 треков подряд с одинаковым ведущим инструментом или тоникой.',
    ],
  },
  {
    number: '03',
    title: 'Разделите процесс на 3 коротких этапа (конвейер)',
    summary: 'Не пытайтесь одновременно придумывать концепцию, подбирать BPM и отбирать готовый звук. Пакетная работа экономит до 60–70% времени.',
    actionableSteps: [
      'Этап А — Генерация 50–100 структурированных промптов с кодами и слотами (используйте вкладку «Генератор каталога»).',
      'Этап Б — Поточная генерация аудио в FlowMusic партиями по одному поджанру или слоту (удобнее контролировать цельность звучания).',
      'Этап В — Быстрый слепой отбор (QC), переименование и раскладка по папкам ротации.',
    ],
  },
  {
    number: '04',
    title: 'Защитите зону человеческой речи (300–3000 Гц)',
    summary: 'Главная ошибка фоновой музыки в отелях — конфликт с голосами гостей на ресепшн и за ужином. Даже тихий трек с резкой серединой воспринимается как шум.',
    actionableSteps: [
      'Включайте в каждый промпт указания «soft midrange», «unobtrusive background», «no harsh leads», «warm low-pass texture».',
      'Избегайте яркого ведущего вокала и плотных гитарных соло в дневных и ресторанных слотах.',
      'На мастер-шине радиостанции делайте мягкий вырез -2 дБ в районе 1.5–2.5 кГц широкой добротностью.',
    ],
  },
  {
    number: '05',
    title: 'Настройте сетку вещания (Dayparting) вместо одной папки',
    summary: 'Одна и та же музыка не может одинаково хорошо звучать в 08:00 на завтраке и в 23:00 у барной стойки. Разделение 500 треков на 5 слотов даёт ощущение живого куратора.',
    actionableSteps: [
      'Утро (07–11): 74–88 BPM, светлая гармония, минимум ударных — около 20% базы.',
      'День (11–17): 84–96 BPM, ровный грув — 25% базы.',
      'Закат и вечер (17–00): 86–104 BPM, самый тёплый и насыщенный пул — 40% базы.',
      'Ночь (00–07): 68–80 BPM, тихий эмбиент без резких ударов — 15% базы.',
    ],
  },
  {
    number: '06',
    title: 'Внедрите 20-секундный чек-лист отбраковки (QC)',
    summary: 'На 300 принятых треков обычно требуется сгенерировать 420–500 кандидатов. Быстрое правило отбора спасает эфир от нейросетевых артефактов.',
    actionableSteps: [
      'Проверьте первые 5 секунд: нет ли тишины, щелчка или внезапного ударного входа.',
      'Прослушайте середину на предмет «металлического» призвука, артефактов вокала или фальшивых нот.',
      'Убедитесь в последние 10 секунд, что финал плавно затухает и не обрывается резко.',
    ],
  },
  {
    number: '07',
    title: 'Стандартизируйте громкость, кроссфейды и тишину',
    summary: 'Перепады громкости между треками мгновенно выдают любительскую подборку. Простая пакетная обработка делает 500 разных файлов единым радиоканалом.',
    actionableSteps: [
      'Нормализуйте все треки до -16 LUFS (ресепшн/спа) или -14 LUFS (ресторан/бар) с True Peak не выше -1.0 dBTP.',
      'Обрежьте тишину в начале и конце по порогу -45 dBFS, чтобы автоматизация точно стыковала композиции.',
      'Настройте кроссфейд 6–8 секунд и правило не повторять один поджанр чаще 1 раза в 20 минут.',
    ],
  },
  {
    number: '08',
    title: 'Ведите единое именование файлов и метаданные',
    summary: 'При базе свыше 200 треков без понятного шаблона имени невозможно быстро убрать надоевшую композицию или собрать праздничную/сезонную подборку.',
    actionableSteps: [
      'Используйте шаблон кода: [Слот]_[Зона]_[BPM]_[ID]_[Название].wav (например: SUN_REST_094_LF-0142_Linen_Breeze.wav).',
      'Записывайте в ID3-теги BPM, тональность, долю вокала и сезонность — софт радиостанции сам отфильтрует нужный плейлист.',
      'Раз в квартал архивируйте 15–20% нижнего по впечатлениям пула и досыпайте свежую партию тем же конвейером.',
    ],
  },
];

export const QC_CHECKLIST: ChecklistItem[] = [
  { id: 'qc-1', category: 'Старт и финал', text: 'Нет пустой тишины длиннее 1 сек в начале трека и резкого обрыва в конце.' },
  { id: 'qc-2', category: 'Психоакустика', text: 'Отсутствуют резкие снейры, визжащие синтезаторы и внезапные динамические «дропы».' },
  { id: 'qc-3', category: 'Зона речи', text: 'Средние частоты (300–3000 Гц) не перегружены — поверх трека комфортно вести беседу.' },
  { id: 'qc-4', category: 'Вокал', text: 'Вокал соответствует политике слота (нет навязчивого текста в зонах ресепшн и спа).' },
  { id: 'qc-5', category: 'Качество генерации', text: 'Нет фазовых искажений, «металлических» артефактов, сбоев ритма и фальшивых нот.' },
  { id: 'qc-6', category: 'Громкость', text: 'Трек нормализован до -16 / -14 LUFS, пики не превышают -1.0 dBTP.' },
  { id: 'qc-7', category: 'Антиповтор', text: 'Ведущий инструмент и гармония не дублируют предыдущую композицию в папке ротации.' },
  { id: 'qc-8', category: 'Каталогизация', text: 'Файлу присвоен код слота, BPM, тональность и корректный тег зоны отеля.' },
];
