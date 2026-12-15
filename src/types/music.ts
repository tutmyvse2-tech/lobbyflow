export type PromptVariantId =
  | 'master'
  | 'lobby'
  | 'restaurant'
  | 'night'
  | 'batch_json';

export type PromptLanguage = 'ru' | 'en';

export type VocalPolicy = 'instrumental' | 'texture' | 'soft_vocal';

export type StructureProfile = 'seamless_radio' | 'classic_arc' | 'short_loop';

export type HotelZone =
  | 'reception'
  | 'lobby'
  | 'restaurant'
  | 'spa'
  | 'night_bar';

export type DaypartId =
  | 'morning'
  | 'day'
  | 'sunset'
  | 'evening'
  | 'night';

export type ActiveSection =
  | 'architect'
  | 'batch'
  | 'compare'
  | 'playbook'
  | 'library';

export type TrackStatus =
  | 'pending'
  | 'generated'
  | 'approved'
  | 'rejected'
  | 'on_air';

export interface TrackProductionRecord {
  status: TrackStatus;
  note: string;
  qcChecks: Record<string, boolean>;
  attachedFileName?: string;
  attachedFileSize?: number;
  attachedDurationSec?: number;
  updatedAt: string;
}

export interface AttachedAudioEntry {
  code: string;
  fileName: string;
  mimeType: string;
  size: number;
  durationSec?: number;
  objectUrl: string;
  blob: Blob;
}

export interface PromptConfig {
  variantId: PromptVariantId;
  language: PromptLanguage;
  vocalPolicy: VocalPolicy;
  batchSize: number;
  structureProfile: StructureProfile;
  avoidTransients: boolean;
  protectSpeechBand: boolean;
  brandNote: string;
}

export interface TrackBlueprint {
  id: string;
  code: string;
  title: string;
  zone: HotelZone;
  zoneLabel: string;
  daypart: DaypartId;
  daypartLabel: string;
  subgenre: string;
  bpm: number;
  key: string;
  durationSec: number;
  leadInstrument: string;
  rhythmLayer: string;
  textureLayer: string;
  mood: string;
  vocalLabel: string;
  isInstrumental: boolean;
  endingStyle: string;
  flowPrompt: string;
  negativeCues: string;
  arrangementCues: string;
  crossfadeSec: number;
  /** Путь объекта в R2 — обязателен для экспорта playlist.json (mixrender). */
  audioKey?: string;
  /** Публичный URL файла (опционально; для локального режима / без S3). */
  audioUrl?: string;
}

export interface CatalogOptions {
  count: number;
  zoneFilter: HotelZone | 'all';
  daypartFilter: DaypartId | 'all';
  vocalPercent: number;
  seed: number;
}

export interface CatalogStats {
  totalTracks: number;
  uniquePromptCount: number;
  avgBpm: number;
  minBpm: number;
  maxBpm: number;
  instrumentalPercent: number;
  totalMinutes: number;
  totalHoursFormatted: string;
  zoneBreakdown: Record<HotelZone, number>;
}

export interface DaypartSlot {
  id: DaypartId;
  label: string;
  timeRange: string;
  startHour: number;
  endHour: number;
  targetBpmMin: number;
  targetBpmMax: number;
  energyLevel: number;
  vocalMaxPercent: number;
  primaryZone: HotelZone;
  subgenres: string[];
  instruments: string[];
  description: string;
}

export interface SavedPromptItem {
  id: string;
  title: string;
  variantId: PromptVariantId;
  language: PromptLanguage;
  content: string;
  createdAt: string;
  config: PromptConfig;
}

export interface PromptVariantMeta {
  id: PromptVariantId;
  label: string;
  shortDesc: string;
  defaultBpmRange: string;
  defaultVocal: VocalPolicy;
  defaultStructure: StructureProfile;
}

export interface ComparisonRow {
  aspect: string;
  sunoOriginal: string;
  flowMusicAdapted: string;
  whyItMatters: string;
}

export interface ImprovementChapter {
  number: string;
  title: string;
  summary: string;
  actionableSteps: string[];
}

export interface ChecklistItem {
  id: string;
  category: string;
  text: string;
}
