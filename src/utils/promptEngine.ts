import { DAYPART_SCHEDULE, ZONE_LABELS } from '../data/promptContent';
import type {
  CatalogOptions,
  CatalogStats,
  DaypartId,
  HotelZone,
  PromptConfig,
  TrackBlueprint,
  TrackProductionRecord,
  TrackStatus,
} from '../types/music';

export const TRACK_STATUS_LABELS: Record<TrackStatus, string> = {
  pending: 'Ожидает',
  generated: 'Сгенерирован',
  approved: 'Принят (QC)',
  rejected: 'Брак',
  on_air: 'В эфире',
};

export const TRACK_QC_ITEMS: Array<{ id: string; label: string }> = [
  { id: 'entry', label: 'Мягкий старт без тишины и щелчка' },
  { id: 'speech', label: 'Чистая середина (300–3000 Гц), не мешает речи' },
  { id: 'artifacts', label: 'Нет искажений, сбоев ритма и фальшивых нот' },
  { id: 'tail', label: 'Плавный финал под кроссфейд 6–8 сек' },
];

const SUBGENRES_BY_ZONE: Record<HotelZone, string[]> = {
  reception: ['Soft Ambient Lounge', 'Warm Acoustic Chill', 'Quiet Minimal Downtempo', 'Nordic Quiet Lounge'],
  lobby: ['Balearic Downtempo', 'Warm Boutique Lounge', 'Organic Electronic Chill', 'Modern Hotel Groove'],
  restaurant: ['Bossa Chillout', 'Nu-Jazz Lounge', 'Mediterranean Acoustic Chill', 'Soft Café Downtempo'],
  spa: ['Nocturnal Ambient', 'Deep Harmonic Drone', 'Botanical Slow Chill', 'Tranquil Tape Ambient'],
  night_bar: ['Velvet Downtempo', 'Deep Dub Lounge', 'Warm Analog Electronica', 'Late-Night Trip Lounge'],
};

const REALISTIC_DAYPARTS_BY_ZONE: Record<HotelZone, DaypartId[]> = {
  reception: ['morning', 'day', 'sunset', 'evening', 'night'],
  lobby: ['morning', 'day', 'sunset', 'evening', 'night'],
  restaurant: ['morning', 'day', 'sunset', 'evening'],
  spa: ['morning', 'day', 'sunset', 'evening', 'night'],
  night_bar: ['sunset', 'evening', 'night'],
};

const LEAD_INSTRUMENTS = [
  'Felt Piano',
  'Fender Rhodes',
  'Nylon Guitar',
  'Wurlitzer EP',
  'Muted Trumpet',
  'Soft Vibraphone',
  'Warm Analog Synth Pad',
  'Flugelhorn',
  'Acoustic Kalimba',
  'Glass Marimba',
  'Hollowbody Jazz Guitar',
  'Bansuri Flute',
  'Soft Cello Harmonics',
  'Tape Echo Keys',
  'Upright Piano',
  'Plucked Harp',
];

const RHYTHM_LAYERS = [
  'brushed acoustic snare & subtle shaker',
  'minimal soft kick & wooden rimshot',
  'gentle downtempo pocket with airy hats',
  'light bossa percussion & muted conga',
  'no drums, slow harmonic pulse only',
  'soft vinyl breakbeat low in the mix',
  'warm sub-bass pulse & distant shaker',
  'delicate cajon tap & brushed ride',
];

const TEXTURE_LAYERS = [
  'warm analog tape saturation',
  'subtle sunlit room reverb',
  'soft coastal breeze ambiance',
  'delicate vinyl crackle (-30 dB)',
  'airy choir-like synth haze',
  'intimate wooden hall resonance',
  'warm low-pass filtered pad bed',
  'rain-on-glass distant texture',
];

const MOOD_ADJECTIVES = [
  'serene and welcoming',
  'warm and unhurried',
  'sun-drenched and refined',
  'intimate and restorative',
  'balanced and sophisticated',
  'calm and spacious',
  'velvet and reflective',
  'effortless and polished',
];

const KEYS = [
  'C maj7', 'D maj7', 'Eb maj7', 'F maj7', 'G maj7', 'Ab maj7', 'Bb maj7',
  'A min9', 'D min9', 'E min9', 'F# min7', 'G min9', 'B min7', 'C# min7',
];

const TITLE_WORDS_A = [
  'Travertine', 'Linen', 'Olive', 'Limestone', 'Golden', 'Amber', 'Cedar', 'Satin',
  'Harbor', 'Terrace', 'Drift', 'Quiet', 'Velvet', 'Courtyard', 'Horizon', 'Solstice',
  'Morning', 'Alabaster', 'Breeze', 'Botanical', 'Glass', 'Lantern', 'Pebble', 'Mist',
  'Saffron', 'Timber', 'Still', 'Driftwood', 'Archive', 'Atrium', 'Canvas', 'Echo',
];

const TITLE_WORDS_B = [
  'Light', 'Shadows', 'Hour', 'Calm', 'Dialogue', 'Prelude', 'Drift', 'Passage',
  'Garden', 'Stillness', 'Wave', 'Glow', 'Echo', 'Suite', 'Pavilion', 'Motion',
  'Reflection', 'Atmosphere', 'Warmth', 'Path', 'Pulse', 'Horizon', 'Grace', 'Breeze',
  'Cadence', 'Interval', 'Lounge', 'Reverie', 'Silk', 'Rest', 'Tide', 'Nocturne',
];

const ENDING_STYLES = [
  'gentle 8-second resonant fade out',
  'soft stripped-down pad tail for crossfade',
  'gradual percussion drop into warm reverb decay',
  'unhurried harmonic resolution with airy tail',
];

const DAYPART_BPM: Record<DaypartId, [number, number]> = {
  morning: [74, 88],
  day: [84, 96],
  sunset: [90, 104],
  evening: [86, 98],
  night: [68, 80],
};

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

export function buildSystemPrompt(config: PromptConfig): string {
  const brandLineRu = config.brandNote.trim()
    ? `Эстетика отеля и бренда: ${config.brandNote.trim()}.`
    : 'Эстетика отеля и бренда: современный спокойный бутик-отель (натуральный камень, дерево, мягкий свет, ненавязчивый комфорт).';
  const brandLineEn = config.brandNote.trim()
    ? `Hotel & brand aesthetic: ${config.brandNote.trim()}.`
    : 'Hotel & brand aesthetic: calm contemporary boutique hotel (natural stone, warm timber, soft daylight, understated elegance).';

  const variantRoleRu: Record<PromptConfig['variantId'], string> = {
    master: 'Ты — саунд-продюсер и музыкальный редактор отельной радиостанции, специализирующийся на промптах для FlowMusic в жанрах чилаут, лаунж и даунтемпо.',
    lobby: 'Ты — куратор звукового пространства лобби и ресепшн премиального отеля. Твоя специализация — тёплый акустический эмбиент и неторопливый лаунж для FlowMusic.',
    restaurant: 'Ты — музыкальный директор ресторана и зоны завтраков отеля. Ты создаёшь промпты для FlowMusic с лёгким органичным грувом, который подчёркивает уют и не мешает беседе.',
    night: 'Ты — резидент-куратор ночного лаунж-бара отеля. Ты пишешь промпты для FlowMusic в эстетике глубокого даунтемпо, аналогового дуба и камерного вечернего тепла.',
    batch_json: 'Ты — архитектор пакетных каталогов для FlowMusic. Твоя задача — выдавать структурированные массивы JSON с уникальными промптами для производства сотен композиций отельного радио.',
  };

  const variantRoleEn: Record<PromptConfig['variantId'], string> = {
    master: 'You are a sound producer and hospitality radio music director crafting optimized FlowMusic prompts in chillout, lounge, and downtempo genres.',
    lobby: 'You are a sound designer curating luxury hotel reception and lobby acoustics, crafting warm ambient and soft lounge prompts for FlowMusic.',
    restaurant: 'You are a dining-room music director crafting organic chillout, subtle bossa, and conversation-friendly lounge prompts for FlowMusic.',
    night: 'You are a late-night hotel bar curator crafting deep downtempo, warm dub chords, and velvet analog lounge prompts for FlowMusic.',
    batch_json: 'You are a batch catalog architect for FlowMusic. Your job is to output strict, non-repetitive JSON arrays ready to generate hundreds of hospitality radio tracks.',
  };

  const vocalRuleRu =
    config.vocalPolicy === 'instrumental'
      ? 'Строго инструментальная музыка (no vocals, no lyrics, pure instrumental).'
      : config.vocalPolicy === 'texture'
        ? 'Максимум 10% треков могут содержать далёкий бессловесный вокализ или мягкий шёпот (wordless ethereal vocal pad, no lyrics).'
        : 'Допускается редкий деликатный лаунж-вокал (не более 20% базы), без драматичных припевов и ярких слогов на переднем плане.';

  const vocalRuleEn =
    config.vocalPolicy === 'instrumental'
      ? 'Strictly instrumental music (no vocals, no lyrics, pure instrumental).'
      : config.vocalPolicy === 'texture'
        ? 'Up to 10% of tracks may use distant wordless vocal textures (wordless ethereal vocal pad, no lead lyrics).'
        : 'Delicate lounge vocals allowed on up to 20% of the catalog; keep them breathy, intimate, and tucked behind the instruments.';

  const structureRu =
    config.structureProfile === 'seamless_radio'
      ? 'Структура трека: [Soft Entry 0:00–0:20] → [Main Groove A] → [Subtle Variation A′] → [Warm Breakdown B] → [Return A′] → [Crossfade Tail 6–8s]. Никакой тишины в начале и резких обрывов.'
      : config.structureProfile === 'classic_arc'
        ? 'Структура трека: [Intro] → [Atmosphere Build] → [Main Theme] → [Soft Bridge] → [Theme Reprise] → [Gentle Fade Outro]. Плавная дуга развития без агрессивного пика.'
        : 'Структура трека: компактный фоновый цикл 2:30–3:15 с мгновенным мягким входом и гладким затуханием, удобным для частого микширования.';

  const structureEn =
    config.structureProfile === 'seamless_radio'
      ? 'Structure: [Soft Entry 0:00–0:20] → [Main Groove A] → [Subtle Variation A′] → [Warm Breakdown B] → [Return A′] → [Crossfade Tail 6–8s]. No dead silence on entry or abrupt stops.'
      : config.structureProfile === 'classic_arc'
        ? 'Structure: [Intro] → [Atmosphere Build] → [Main Theme] → [Soft Bridge] → [Theme Reprise] → [Gentle Fade Outro]. Smooth dynamic arc without aggressive peaks.'
        : 'Structure: compact 2:30–3:15 ambient loop with immediate soft entry and smooth fade-out tailored for seamless playlist rotation.';

  const constraintsRu: string[] = [
    'Исключай резкие смены темпа, агрессивную перкуссию, громкие соло и клишированные клубные дропы.',
    'Запрещай повторение одного и того же ведущего инструмента, тональности и поджанра в двух соседних треках.',
    'Все теги стиля, тембра и аранжировки для FlowMusic формулируй на точном английском языке.',
  ];
  if (config.avoidTransients) {
    constraintsRu.push('Фильтр транзиентов: избегай острых снейров, звонких хэтов и ударных пиков (soft transients, brushed percussion).');
  }
  if (config.protectSpeechBand) {
    constraintsRu.push('Защита зоны речи (300–3000 Гц): не перегружай середину, чтобы гостям и персоналу было комфортно общаться.');
  }

  const constraintsEn: string[] = [
    'Exclude abrupt tempo shifts, aggressive percussion, loud solos, and EDM drops.',
    'Never repeat the same lead instrument, root key, or subgenre in consecutive tracks.',
    'Write all FlowMusic sonic, timbre, and production tags in crisp English.',
  ];
  if (config.avoidTransients) {
    constraintsEn.push('Transient control: avoid sharp snares, crisp piercing hats, and harsh percussive spikes (soft transients, brushed drums).');
  }
  if (config.protectSpeechBand) {
    constraintsEn.push('Speech-band protection (300–3000 Hz): keep midrange uncluttered so guests and staff can converse effortlessly.');
  }

  const outputFormatRu =
    config.variantId === 'batch_json'
      ? `Формат ответа: верни ТОЛЬКО валидный JSON-массив из ${config.batchSize} уникальных объектов с полями:
{
  "code": "LF-0001",
  "title": "Английское название трека",
  "zone": "reception | lobby | restaurant | spa | night_bar",
  "daypart": "morning | day | sunset | evening | night",
  "subgenre": "Balearic Downtempo",
  "bpm": 88,
  "key": "F maj7",
  "lead_instrument": "Fender Rhodes",
  "flowmusic_prompt": "готовая строка промпта до 380 символов на английском",
  "negative_cues": "список исключений для поля Avoid / Negative",
  "crossfade_sec": 7
}`
      : `Формат ответа для каждого из ${config.batchSize} треков в партии:
1. Код и название трека (например, LF-0014 · Travertine Light)
2. Зона, слот времени, BPM, тональность и ведущий инструмент
3. Готовый промпт для FlowMusic (на английском, 220–380 символов, через запятую + короткое описание пространства)
4. Блок исключений (Negative / Avoid): чего модель должна избежать
5. Аранжировочная разметка (плавный вход, развитие, хвост под кроссфейд)`;

  const outputFormatEn =
    config.variantId === 'batch_json'
      ? `Output format: return ONLY a valid JSON array of ${config.batchSize} unique objects with keys:
{
  "code": "LF-0001",
  "title": "Track title",
  "zone": "reception | lobby | restaurant | spa | night_bar",
  "daypart": "morning | day | sunset | evening | night",
  "subgenre": "Balearic Downtempo",
  "bpm": 88,
  "key": "F maj7",
  "lead_instrument": "Fender Rhodes",
  "flowmusic_prompt": "ready-to-paste English prompt up to 380 chars",
  "negative_cues": "avoid list for FlowMusic",
  "crossfade_sec": 7
}`
      : `Output format for each of the ${config.batchSize} tracks in the batch:
1. Track code & evocative title (e.g., LF-0014 · Travertine Light)
2. Target zone, daypart, BPM, key, and lead instrument
3. Ready-to-paste FlowMusic prompt (English, 220–380 chars, crisp timbre & mix tags)
4. Negative / Avoid cues
5. Arrangement markers (soft entry, subtle evolution, crossfade tail)`;

  if (config.language === 'en') {
    return [
      variantRoleEn[config.variantId],
      '',
      'Goal: Design cohesive, fatigue-free lounge and chillout track blueprints for a 24/7 hotel radio station capable of scaling to 300–500+ non-repetitive compositions.',
      brandLineEn,
      '',
      'Input parameters (use defaults if omitted):',
      '1) Hotel zone: reception, lobby, restaurant, spa/terrace, or night bar (default: lobby)',
      '2) Time-of-day slot: morning 07–11 (74–88 BPM), day 11–17 (84–96 BPM), sunset 17–21 (90–104 BPM), evening 21–00 (86–98 BPM), night 00–07 (68–80 BPM)',
      '3) Vocal policy: ' + vocalRuleEn,
      `4) Batch size: ${config.batchSize} distinct tracks per request`,
      '5) Sonic reference or banned instruments (optional)',
      '',
      structureEn,
      '',
      outputFormatEn,
      '',
      'Quality & anti-fatigue rules:',
      ...constraintsEn.map((line, i) => `${i + 1}. ${line}`),
      'Keep loudness target in mind for radio mastering: -16 LUFS (reception/spa) or -14 LUFS (restaurant/bar), true peak <= -1.0 dBTP, 6–8s crossfade compatibility.',
    ].join('\n');
  }

  return [
    variantRoleRu[config.variantId],
    '',
    'Главная цель: создавать цельные, не утомляющие слушателя бриф-промпты для круглосуточной радиостанции отеля, масштабируемые до 300–500+ неповторяющихся композиций.',
    brandLineRu,
    '',
    'Входные параметры от пользователя (если не указаны — используй значения по умолчанию):',
    '1) Зона отеля: ресепшн, лобби, ресторан, спа/терраса или ночной бар (по умолчанию: лобби)',
    '2) Время суток: утро 07–11 (74–88 BPM), день 11–17 (84–96 BPM), закат 17–21 (90–104 BPM), вечер 21–00 (86–98 BPM), ночь 00–07 (68–80 BPM)',
    '3) Вокальная политика: ' + vocalRuleRu,
    `4) Размер партии: ${config.batchSize} уникальных треков за один запрос`,
    '5) Референсные тембры или запрещённые инструменты (опционально)',
    '',
    structureRu,
    '',
    outputFormatRu,
    '',
    'Критерии качества и антиповтора:',
    ...constraintsRu.map((line, i) => `${i + 1}. ${line}`),
    'Учитывай радиомастеринг: целевая громкость -16 LUFS (ресепшн/спа) или -14 LUFS (ресторан/бар), пики не выше -1.0 dBTP, плавный стык под кроссфейд 6–8 секунд.',
  ].join('\n');
}

export function buildSingleTrackExample(config: PromptConfig): string {
  const lead =
    config.variantId === 'restaurant'
      ? 'nylon acoustic guitar & soft brushed snare'
      : config.variantId === 'night'
        ? 'warm analog dub chords & fretless bass'
        : 'felt piano & warm Fender Rhodes';

  const bpm =
    config.variantId === 'restaurant'
      ? 94
      : config.variantId === 'night'
        ? 88
        : 80;

  const vocal =
    config.vocalPolicy === 'instrumental'
      ? 'strictly instrumental, no vocals'
      : config.vocalPolicy === 'texture'
        ? 'distant wordless ethereal vocal pad, no lyrics'
        : 'soft breathy lounge vocal, minimal phrasing';

  const speechGuard = config.protectSpeechBand ? ', uncluttered midrange for conversation' : '';
  const transientGuard = config.avoidTransients ? ', soft rounded transients' : '';

  return `${bpm} BPM, F maj7, refined boutique hotel lounge, ${lead}, warm analog tape texture, sunlit architectural reverb, ${vocal}${speechGuard}${transientGuard}, serene unhurried atmosphere, soft entry without silence, gentle 8-second fade tail for radio crossfade`;
}

export function generateBatchCatalog(options: CatalogOptions): TrackBlueprint[] {
  const count = Math.max(1, Math.min(500, Math.round(options.count)));
  const rand = mulberry32(options.seed || 2026);
  const zones: HotelZone[] =
    options.zoneFilter === 'all'
      ? ['reception', 'lobby', 'restaurant', 'spa', 'night_bar']
      : [options.zoneFilter];
  const dayparts: DaypartId[] =
    options.daypartFilter === 'all'
      ? ['morning', 'day', 'sunset', 'evening', 'night']
      : [options.daypartFilter];

  const tracks: TrackBlueprint[] = [];
  const usedSignatures = new Set<string>();
  const usedTitles = new Set<string>();
  let prevLead = '';
  let prevKey = '';
  let prevSubgenre = '';

  const vocalTarget = Math.round((count * Math.max(0, Math.min(100, options.vocalPercent))) / 100);
  const vocalFlags = Array.from({ length: count }, (_, idx) => idx < vocalTarget);
  for (let i = vocalFlags.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [vocalFlags[i], vocalFlags[j]] = [vocalFlags[j], vocalFlags[i]];
  }

  for (let i = 0; i < count; i++) {
    const zone = zones[i % zones.length];
    const allowedDayparts =
      options.daypartFilter === 'all' && options.zoneFilter === 'all'
        ? REALISTIC_DAYPARTS_BY_ZONE[zone]
        : dayparts;
    const daypart = allowedDayparts[Math.floor((i / zones.length) + i) % allowedDayparts.length];
    const slotMeta = DAYPART_SCHEDULE.find((s) => s.id === daypart)!;
    const [bpmMin, bpmMax] = DAYPART_BPM[daypart];

    let lead = pick(LEAD_INSTRUMENTS, rand);
    for (let attempt = 0; attempt < 8 && lead === prevLead; attempt++) {
      lead = pick(LEAD_INSTRUMENTS, rand);
    }

    let key = pick(KEYS, rand);
    for (let attempt = 0; attempt < 8 && key === prevKey; attempt++) {
      key = pick(KEYS, rand);
    }

    const subPool = SUBGENRES_BY_ZONE[zone];
    let subgenre = pick(subPool, rand);
    for (let attempt = 0; attempt < 6 && subgenre === prevSubgenre && subPool.length > 1; attempt++) {
      subgenre = pick(subPool, rand);
    }

    let rhythm = pick(RHYTHM_LAYERS, rand);
    let texture = pick(TEXTURE_LAYERS, rand);
    let mood = pick(MOOD_ADJECTIVES, rand);
    let bpm = bpmMin + Math.floor(rand() * (bpmMax - bpmMin + 1));

    let signature = `${zone}|${daypart}|${subgenre}|${lead}|${key}|${rhythm}|${texture}`;
    let guard = 0;
    while (usedSignatures.has(signature) && guard < 25) {
      rhythm = pick(RHYTHM_LAYERS, rand);
      texture = pick(TEXTURE_LAYERS, rand);
      mood = pick(MOOD_ADJECTIVES, rand);
      bpm = bpmMin + Math.floor(rand() * (bpmMax - bpmMin + 1));
      signature = `${zone}|${daypart}|${subgenre}|${lead}|${key}|${rhythm}|${texture}|${bpm}`;
      guard++;
    }
    usedSignatures.add(signature);

    let title = `${pick(TITLE_WORDS_A, rand)} ${pick(TITLE_WORDS_B, rand)}`;
    let titleGuard = 0;
    while (usedTitles.has(title) && titleGuard < 20) {
      title = `${pick(TITLE_WORDS_A, rand)} ${pick(TITLE_WORDS_B, rand)}`;
      titleGuard++;
    }
    if (usedTitles.has(title)) {
      title = `${title} ${String(i + 1).padStart(2, '0')}`;
    }
    usedTitles.add(title);

    const isInstrumental = !vocalFlags[i];
    const vocalTag = isInstrumental
      ? 'strictly instrumental, no vocals'
      : rand() > 0.45
        ? 'distant wordless ethereal vocal pad, no lyrics'
        : 'whisper-soft minimal lounge vocal, tucked back';
    const vocalLabel = isInstrumental
      ? 'Инструментал'
      : vocalTag.includes('wordless')
        ? 'Вокализ'
        : 'Мягкий вокал';

    const endingStyle = pick(ENDING_STYLES, rand);
    const crossfadeSec = zone === 'spa' || daypart === 'night' ? 8 : zone === 'restaurant' ? 6 : 7;
    const durationSec = 175 + Math.floor(rand() * 95);
    const code = `LF-${String(i + 1).padStart(4, '0')}`;

    const flowPrompt = [
      `${subgenre}`,
      `${bpm} BPM`,
      `key of ${key}`,
      `featuring ${lead}`,
      rhythm,
      texture,
      mood,
      vocalTag,
      'uncluttered midrange for hotel conversation',
      'soft rounded transients',
      'warm boutique hospitality mastering',
      endingStyle,
    ].join(', ');

    const negativeCues =
      'no loud drops, no harsh hi-hats, no sharp snares, no aggressive brass solos, no distorted bass, no abrupt ending, no dead silence intro, no dense lead lyrics';

    const arrangementCues = `[Soft Entry 0:00-0:18] ${texture} & warm chord pad -> [Groove A] introduce ${lead} with ${rhythm} -> [Variation A'] subtle harmonic lift -> [Soft Break B] sparse ${lead} space -> [Outro] ${endingStyle}`;

    tracks.push({
      id: `${code}-${options.seed}-${i}`,
      code,
      title,
      zone,
      zoneLabel: ZONE_LABELS[zone],
      daypart,
      daypartLabel: slotMeta.label,
      subgenre,
      bpm,
      key,
      durationSec,
      leadInstrument: lead,
      rhythmLayer: rhythm,
      textureLayer: texture,
      mood,
      vocalLabel,
      isInstrumental,
      endingStyle,
      flowPrompt,
      negativeCues,
      arrangementCues,
      crossfadeSec,
    });

    prevLead = lead;
    prevKey = key;
    prevSubgenre = subgenre;
  }

  return tracks;
}

export function calculateCatalogStats(tracks: TrackBlueprint[]): CatalogStats {
  const zoneBreakdown: Record<HotelZone, number> = {
    reception: 0,
    lobby: 0,
    restaurant: 0,
    spa: 0,
    night_bar: 0,
  };

  if (tracks.length === 0) {
    return {
      totalTracks: 0,
      uniquePromptCount: 0,
      avgBpm: 0,
      minBpm: 0,
      maxBpm: 0,
      instrumentalPercent: 0,
      totalMinutes: 0,
      totalHoursFormatted: '0 ч 0 мин',
      zoneBreakdown,
    };
  }

  let bpmSum = 0;
  let minBpm = tracks[0].bpm;
  let maxBpm = tracks[0].bpm;
  let instrumentalCount = 0;
  let durationSecSum = 0;
  const uniquePrompts = new Set<string>();

  for (const track of tracks) {
    bpmSum += track.bpm;
    if (track.bpm < minBpm) minBpm = track.bpm;
    if (track.bpm > maxBpm) maxBpm = track.bpm;
    if (track.isInstrumental) instrumentalCount++;
    durationSecSum += track.durationSec;
    zoneBreakdown[track.zone] += 1;
    uniquePrompts.add(track.flowPrompt);
  }

  const totalMinutes = Math.round(durationSecSum / 60);
  const hours = Math.floor(totalMinutes / 60);
  const remMin = totalMinutes % 60;

  return {
    totalTracks: tracks.length,
    uniquePromptCount: uniquePrompts.size,
    avgBpm: Math.round(bpmSum / tracks.length),
    minBpm,
    maxBpm,
    instrumentalPercent: Math.round((instrumentalCount / tracks.length) * 100),
    totalMinutes,
    totalHoursFormatted: `${hours} ч ${remMin} мин`,
    zoneBreakdown,
  };
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} КБ`;
  return `${(kb / 1024).toFixed(1)} МБ`;
}

export function buildStandardFilename(
  track: TrackBlueprint,
  originalFileName?: string
): string {
  let ext = 'wav';
  if (originalFileName) {
    const match = originalFileName.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
    if (match && ['wav', 'mp3', 'flac', 'ogg', 'm4a', 'aac'].includes(match[1])) {
      ext = match[1];
    }
  }
  const safeTitle = track.title.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${track.daypart.toUpperCase()}_${track.zone.toUpperCase()}_${track.bpm}_${track.code}_${safeTitle}.${ext}`;
}

export function buildNegativeTagsWithoutNo(negativeCues: string): string {
  return negativeCues
    .split(',')
    .map((part) => part.trim().replace(/^no\s+/i, '').trim())
    .filter(Boolean)
    .join(', ');
}

export interface FileMatchResult {
  fileIndex: number;
  originalFileName: string;
  trackCode: string;
  trackTitle: string;
  standardFilename: string;
  matchedBy: 'code' | 'queue';
}

export function matchAudioFilesToTracks(
  fileNames: string[],
  tracks: TrackBlueprint[],
  productionMap: Record<string, TrackProductionRecord>
): FileMatchResult[] {
  const usedCodes = new Set<string>();
  const trackByCode = new Map<string, TrackBlueprint>();
  for (const t of tracks) {
    trackByCode.set(t.code.toUpperCase(), t);
  }

  const results: Array<FileMatchResult | null> = new Array(fileNames.length).fill(null);

  // First pass: exact LF-XXXX code match in original file name
  fileNames.forEach((name, idx) => {
    const codeMatch = name.toUpperCase().match(/(?:^|[^A-Z0-9])(LF-\d{4})(?:[^A-Z0-9]|$)/);
    if (codeMatch) {
      const candidate = trackByCode.get(codeMatch[1]);
      if (candidate && !usedCodes.has(candidate.code)) {
        usedCodes.add(candidate.code);
        results[idx] = {
          fileIndex: idx,
          originalFileName: name,
          trackCode: candidate.code,
          trackTitle: candidate.title,
          standardFilename: buildStandardFilename(candidate, name),
          matchedBy: 'code',
        };
      }
    }
  });

  // Second pass: assign remaining files sequentially to pending tracks without audio
  const queuePool = tracks.filter((t) => {
    if (usedCodes.has(t.code)) return false;
    const rec = productionMap[t.code];
    const status = rec?.status ?? 'pending';
    return !rec?.attachedFileName && status === 'pending';
  });

  const fallbackPool = tracks.filter((t) => {
    if (usedCodes.has(t.code)) return false;
    const rec = productionMap[t.code];
    return !rec?.attachedFileName;
  });

  const mergedPool = [
    ...queuePool,
    ...fallbackPool.filter((t) => !queuePool.some((q) => q.code === t.code)),
    ...tracks.filter(
      (t) => !usedCodes.has(t.code) && !fallbackPool.some((f) => f.code === t.code)
    ),
  ];

  let poolCursor = 0;
  fileNames.forEach((name, idx) => {
    if (results[idx]) return;
    while (poolCursor < mergedPool.length && usedCodes.has(mergedPool[poolCursor].code)) {
      poolCursor++;
    }
    const target = mergedPool[poolCursor];
    if (!target) return;
    usedCodes.add(target.code);
    poolCursor++;
    results[idx] = {
      fileIndex: idx,
      originalFileName: name,
      trackCode: target.code,
      trackTitle: target.title,
      standardFilename: buildStandardFilename(target, name),
      matchedBy: 'queue',
    };
  });

  return results.filter((item): item is FileMatchResult => item !== null);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCatalogToCSV(
  tracks: TrackBlueprint[],
  productionMap: Record<string, TrackProductionRecord> = {}
): string {
  const headers = [
    'Code',
    'Title',
    'Status',
    'Zone',
    'Daypart',
    'Subgenre',
    'BPM',
    'Key',
    'Duration',
    'LeadInstrument',
    'VocalPolicy',
    'CrossfadeSec',
    'StandardFilename',
    'AttachedFile',
    'ProductionNote',
    'FlowMusicPrompt',
    'NegativeCues',
    'ArrangementCues',
  ];

  const rows = tracks.map((t) => {
    const rec = productionMap[t.code];
    const status = rec?.status ?? 'pending';
    return [
      t.code,
      t.title,
      TRACK_STATUS_LABELS[status],
      t.zoneLabel,
      t.daypartLabel,
      t.subgenre,
      t.bpm,
      t.key,
      formatDuration(rec?.attachedDurationSec ?? t.durationSec),
      t.leadInstrument,
      t.vocalLabel,
      t.crossfadeSec,
      buildStandardFilename(t, rec?.attachedFileName),
      rec?.attachedFileName ?? '',
      rec?.note ?? '',
      t.flowPrompt,
      t.negativeCues,
      t.arrangementCues,
    ];
  });

  return [headers.join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join('\n');
}

export function exportCatalogToJSON(
  tracks: TrackBlueprint[],
  productionMap: Record<string, TrackProductionRecord> = {}
): string {
  return JSON.stringify(
    tracks.map((t) => {
      const rec = productionMap[t.code];
      const status = rec?.status ?? 'pending';
      return {
        code: t.code,
        title: t.title,
        status,
        status_label: TRACK_STATUS_LABELS[status],
        zone: t.zone,
        daypart: t.daypart,
        subgenre: t.subgenre,
        bpm: t.bpm,
        key: t.key,
        duration: formatDuration(rec?.attachedDurationSec ?? t.durationSec),
        lead_instrument: t.leadInstrument,
        vocal: t.vocalLabel,
        crossfade_sec: t.crossfadeSec,
        standard_filename: buildStandardFilename(t, rec?.attachedFileName),
        attached_file: rec?.attachedFileName ?? null,
        production_note: rec?.note ?? '',
        flowmusic_prompt: t.flowPrompt,
        negative_cues: t.negativeCues,
        arrangement_cues: t.arrangementCues,
      };
    }),
    null,
    2
  );
}

export function exportCatalogToMarkdown(
  tracks: TrackBlueprint[],
  productionMap: Record<string, TrackProductionRecord> = {}
): string {
  const header = `# Каталог промптов FlowMusic (${tracks.length} композиций)\n`;
  const items = tracks.map((t) => {
    const rec = productionMap[t.code];
    const status = TRACK_STATUS_LABELS[rec?.status ?? 'pending'];
    const stdFile = buildStandardFilename(t, rec?.attachedFileName);
    const noteLine = rec?.note ? `\n- **Заметка:** ${rec.note}` : '';
    return `## ${t.code} · ${t.title} [${status}]\n- **Зона / слот:** ${t.zoneLabel} · ${t.daypartLabel}\n- **Параметры:** ${t.subgenre} · ${t.bpm} BPM · ${t.key} · ${t.leadInstrument} · ${t.vocalLabel} · кроссфейд ${t.crossfadeSec} с\n- **Имя файла:** \`${stdFile}\`\n- **Промпт FlowMusic:** \`${t.flowPrompt}\`\n- **Избегать:** ${t.negativeCues}\n- **Структура:** ${t.arrangementCues}${noteLine}\n`;
  });
  return [header, ...items].join('\n');
}

/**
 * Экспорт в формат playlist.json нашего микшера (mix/factory-совместимый).
 * Включает треки с заполненным audioKey и duration ≥ 30 — ровно те, что
 * проходят usable_tracks() в mixrender.py. Поле mood = поджанр (mood-блоки).
 */
export function exportCatalogToSeedcastPlaylist(tracks: TrackBlueprint[]): string {
  const entries = tracks
    .map((t) => ({ t, k: (t.audioKey || '').trim() }))
    .filter(({ t, k }) => k !== '' && t.durationSec >= 30)
    .map(({ t, k }) => ({
      id: t.id,
      title: t.title,
      url: (t.audioUrl || '').trim(),
      key: k,
      mood: t.subgenre,
      bpm: t.bpm,
      scale: t.key,
      duration: Math.round(t.durationSec),
      gen: {
        model: 'lobbyflow',
        seed: null,
        caption: t.flowPrompt,
        ts: new Date().toISOString(),
      },
    }));
  return JSON.stringify({ tracks: entries }, null, 2);
}
export function exportCatalogToM3U8(
  tracks: TrackBlueprint[],
  productionMap: Record<string, TrackProductionRecord> = {}
): string {
  const ready = tracks.filter((t) => {
    const st = productionMap[t.code]?.status;
    return st === 'approved' || st === 'on_air';
  });
  const list = ready.length > 0 ? ready : tracks;
  const lines = ['#EXTM3U', '#PLAYLIST:LobbyFlow Hotel Radio'];
  for (const t of list) {
    const rec = productionMap[t.code];
    const dur = Math.round(rec?.attachedDurationSec ?? t.durationSec);
    lines.push(`#EXTINF:${dur},LobbyFlow - ${t.title} (${t.bpm} BPM)`);
    lines.push(buildStandardFilename(t, rec?.attachedFileName));
  }
  return lines.join('\n');
}

export function buildDaypartCurvePoints(): Array<{
  hour: number;
  label: string;
  bpm: number;
  energy: number;
  slotId: DaypartId;
}> {
  const points: Array<{
    hour: number;
    label: string;
    bpm: number;
    energy: number;
    slotId: DaypartId;
  }> = [];

  for (let h = 0; h < 24; h++) {
    const slot =
      DAYPART_SCHEDULE.find((s) =>
        s.startHour < s.endHour
          ? h >= s.startHour && h < s.endHour
          : h >= s.startHour || h < s.endHour
      ) ?? DAYPART_SCHEDULE[0];
    const midBpm = Math.round((slot.targetBpmMin + slot.targetBpmMax) / 2);
    points.push({
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      bpm: midBpm,
      energy: slot.energyLevel,
      slotId: slot.id,
    });
  }
  return points;
}
