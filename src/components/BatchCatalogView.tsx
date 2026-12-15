import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Music2,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
import { DAYPART_SCHEDULE, ZONE_LABELS } from '../data/promptContent';
import {
  TRACK_STATUS_LABELS,
  calculateCatalogStats,
  exportCatalogToCSV,
  exportCatalogToJSON,
  exportCatalogToM3U8,
  exportCatalogToMarkdown,
  formatDuration,
} from '../utils/promptEngine';
import { copyToClipboard, downloadTextFile } from '../utils/clipboard';
import { TrackProductionDrawer } from './TrackProductionDrawer';
import { BatchAudioModal } from './BatchAudioModal';
import type {
  AttachedAudioEntry,
  CatalogOptions,
  DaypartId,
  HotelZone,
  TrackBlueprint,
  TrackProductionRecord,
  TrackStatus,
} from '../types/music';

interface BatchCatalogViewProps {
  options: CatalogOptions;
  tracks: TrackBlueprint[];
  onChangeOptions: (next: CatalogOptions) => void;
  onRegenerate: (next: CatalogOptions) => void;
  savedTrackIds: Set<string>;
  onToggleSaveTrack: (track: TrackBlueprint) => void;
  productionMap: Record<string, TrackProductionRecord>;
  audioMap: Record<string, AttachedAudioEntry>;
  onUpdateStatus: (code: string, status: TrackStatus) => void;
  onUpdateNote: (code: string, note: string) => void;
  onToggleTrackQc: (code: string, qcId: string) => void;
  onAttachAudio: (track: TrackBlueprint, file: File) => void;
  onAttachBatchFiles: (items: Array<{ track: TrackBlueprint; file: File }>) => void;
  onRemoveAudio: (code: string) => void;
  onUpdateAudioDuration: (code: string, durationSec: number) => void;
}

const COUNT_PRESETS = [50, 100, 200, 300, 500];
const PAGE_SIZE = 25;

const DEFAULT_RECORD: TrackProductionRecord = {
  status: 'pending',
  note: '',
  qcChecks: {},
  updatedAt: '',
};

const STATUS_SELECT_OPTIONS: TrackStatus[] = [
  'pending',
  'generated',
  'approved',
  'rejected',
  'on_air',
];

export function BatchCatalogView({
  options,
  tracks,
  onChangeOptions,
  onRegenerate,
  savedTrackIds,
  onToggleSaveTrack,
  productionMap,
  audioMap,
  onUpdateStatus,
  onUpdateNote,
  onToggleTrackQc,
  onAttachAudio,
  onAttachBatchFiles,
  onRemoveAudio,
  onUpdateAudioDuration,
}: BatchCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TrackStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [selectedTrackCode, setSelectedTrackCode] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [batchAudioOpen, setBatchAudioOpen] = useState(false);

  const stats = useMemo(() => calculateCatalogStats(tracks), [tracks]);

  const productionSummary = useMemo(() => {
    let readyCount = 0;
    let audioCount = 0;
    for (const t of tracks) {
      const rec = productionMap[t.code];
      if (rec?.status === 'approved' || rec?.status === 'on_air') {
        readyCount++;
      }
      if (audioMap[t.code] || rec?.attachedFileName) {
        audioCount++;
      }
    }
    return { readyCount, audioCount };
  }, [tracks, productionMap, audioMap]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      const rec = productionMap[t.code];
      const status = rec?.status ?? 'pending';
      if (statusFilter !== 'all' && status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.subgenre.toLowerCase().includes(q) ||
        t.leadInstrument.toLowerCase().includes(q) ||
        t.zoneLabel.toLowerCase().includes(q) ||
        t.daypartLabel.toLowerCase().includes(q) ||
        t.key.toLowerCase().includes(q) ||
        (rec?.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [tracks, searchQuery, statusFilter, productionMap]);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.code === selectedTrackCode) ?? null,
    [tracks, selectedTrackCode]
  );

  const totalPages = Math.max(1, Math.ceil(filteredTracks.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filteredTracks.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleCopyPrompt = async (track: TrackBlueprint) => {
    const ok = await copyToClipboard(track.flowPrompt);
    if (ok) {
      setCopiedId(track.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const handleExport = (format: 'csv' | 'json' | 'md' | 'm3u8') => {
    const source = filteredTracks.length > 0 ? filteredTracks : tracks;
    if (format === 'csv') {
      downloadTextFile(
        `lobbyflow-catalog-${source.length}.csv`,
        exportCatalogToCSV(source, productionMap),
        'text/csv;charset=utf-8'
      );
    } else if (format === 'json') {
      downloadTextFile(
        `lobbyflow-catalog-${source.length}.json`,
        exportCatalogToJSON(source, productionMap),
        'application/json;charset=utf-8'
      );
    } else if (format === 'm3u8') {
      downloadTextFile(
        `lobbyflow-radio-${source.length}.m3u8`,
        exportCatalogToM3U8(source, productionMap),
        'audio/x-mpegurl;charset=utf-8'
      );
    } else {
      downloadTextFile(
        `lobbyflow-catalog-${source.length}.md`,
        exportCatalogToMarkdown(source, productionMap),
        'text/markdown;charset=utf-8'
      );
    }
  };

  const handleOptionUpdate = (patch: Partial<CatalogOptions>) => {
    const next = { ...options, ...patch };
    onChangeOptions(next);
    setPage(1);
    onRegenerate(next);
  };

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-[#18191B]">
            Генератор каталога FlowMusic
          </h1>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-[#5A5D62]">
            Единый реестр: генерируйте карточки треков, прикрепляйте готовое аудио из FlowMusic для 20-секундной проверки (QC), отмечайте статусы и выгружайте переименованные файлы и плейлисты.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setBatchAudioOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4B43] px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#173A34] whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Привязать аудио</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('json')}
            className="rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
          >
            JSON
          </button>
          <button
            type="button"
            onClick={() => handleExport('m3u8')}
            className="rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
            title="Скачать плейлист для радиоавтоматизации"
          >
            .m3u8
          </button>
          <button
            type="button"
            onClick={() => handleExport('md')}
            className="rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
          >
            Markdown
          </button>
        </div>
      </div>

      {/* Controls Strip */}
      <section
        aria-label="Параметры генерации каталога"
        className="grid gap-4 rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] p-5 md:grid-cols-2 xl:grid-cols-5"
      >
        <div className="space-y-1.5 xl:col-span-2">
          <span className="block text-[12px] font-medium text-[#5A5D62]">
            Количество композиций
          </span>
          <div className="grid grid-cols-5 gap-1 rounded-md bg-[#F0F0EC] p-1">
            {COUNT_PRESETS.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleOptionUpdate({ count: num })}
                className={`rounded px-2 py-1.5 font-mono text-[13px] tabular-nums font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  options.count === num
                    ? 'bg-[#FFFFFF] text-[#18191B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-[#5A5D62] hover:text-[#18191B]'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="zone-filter" className="block text-[12px] font-medium text-[#5A5D62]">
            Зона отеля
          </label>
          <select
            id="zone-filter"
            value={options.zoneFilter}
            onChange={(e) =>
              handleOptionUpdate({ zoneFilter: e.target.value as HotelZone | 'all' })
            }
            className="w-full rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#18191B] focus:border-[#1F4B43]"
          >
            <option value="all">Все зоны</option>
            {(Object.keys(ZONE_LABELS) as HotelZone[]).map((z) => (
              <option key={z} value={z}>
                {ZONE_LABELS[z]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="daypart-filter" className="block text-[12px] font-medium text-[#5A5D62]">
            Время суток
          </label>
          <select
            id="daypart-filter"
            value={options.daypartFilter}
            onChange={(e) =>
              handleOptionUpdate({ daypartFilter: e.target.value as DaypartId | 'all' })
            }
            className="w-full rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#18191B] focus:border-[#1F4B43]"
          >
            <option value="all">Все слоты (24ч)</option>
            {DAYPART_SCHEDULE.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label} ({slot.timeRange})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col justify-between space-y-1.5">
          <label htmlFor="vocal-range" className="flex items-center justify-between text-[12px] font-medium text-[#5A5D62]">
            <span>Доля вокала</span>
            <span className="font-mono tabular-nums text-[#18191B]">{options.vocalPercent}%</span>
          </label>
          <div className="flex items-center gap-3">
            <input
              id="vocal-range"
              type="range"
              min={0}
              max={25}
              step={5}
              value={options.vocalPercent}
              onChange={(e) =>
                handleOptionUpdate({ vocalPercent: Number(e.target.value) })
              }
              className="flex-1 accent-[#1F4B43]"
            />
            <button
              type="button"
              onClick={() => handleOptionUpdate({ seed: options.seed + 137 })}
              className="inline-flex items-center justify-center rounded-md border border-[#D7D7D0] bg-[#FFFFFF] p-2 text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer shrink-0"
              aria-label="Сгенерировать новую комбинацию каталога"
              title="Новая комбинация"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section
        aria-label="Сводка по каталогу"
        className="grid grid-cols-2 gap-4 rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] px-5 py-4 lg:grid-cols-4"
      >
        <div>
          <p className="text-[12px] text-[#6B6E73]">Уникальных промптов</p>
          <p className="mt-1 font-mono text-[22px] font-medium tabular-nums text-[#18191B]">
            {stats.uniquePromptCount}
            <span className="text-[13px] text-[#7A7D82]"> / {stats.totalTracks}</span>
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#6B6E73]">Диапазон темпа</p>
          <p className="mt-1 font-mono text-[22px] font-medium tabular-nums text-[#18191B]">
            {stats.avgBpm}
            <span className="text-[13px] text-[#7A7D82]"> BPM ({stats.minBpm}–{stats.maxBpm})</span>
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#6B6E73]">Принято и в эфире</p>
          <p className="mt-1 font-mono text-[22px] font-medium tabular-nums text-[#18191B]">
            {productionSummary.readyCount}
            <span className="text-[13px] text-[#7A7D82]"> · аудио {productionSummary.audioCount}</span>
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#6B6E73]">Оценка объёма эфира</p>
          <p className="mt-1 font-mono text-[22px] font-medium tabular-nums text-[#18191B]">
            {stats.totalHoursFormatted}
          </p>
        </div>
      </section>

      {/* Table + Search + Status Filter */}
      <section className="overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]">
        <div className="flex flex-col gap-3 border-b border-[#E2E2DC] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7D82]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Поиск по коду, названию, заметке..."
                aria-label="Поиск по каталогу"
                className="w-full rounded-md border border-[#D7D7D0] bg-[#FAFAF8] py-1.5 pl-9 pr-3 text-[13px] text-[#18191B] placeholder:text-[#8E9196] focus:border-[#1F4B43] focus:bg-[#FFFFFF]"
              />
            </div>

            <select
              aria-label="Фильтр по статусу"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as TrackStatus | 'all');
                setPage(1);
              }}
              className="rounded-md border border-[#D7D7D0] bg-[#FAFAF8] px-3 py-1.5 text-[13px] text-[#18191B] focus:border-[#1F4B43] focus:bg-[#FFFFFF]"
            >
              <option value="all">Все статусы</option>
              {STATUS_SELECT_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {TRACK_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <p className="text-[12px] text-[#6B6E73] tabular-nums whitespace-nowrap">
            Показано {visibleRows.length} из {filteredTracks.length} · стр. {currentPage} / {totalPages}
          </p>
        </div>

        {visibleRows.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-[15px] font-medium text-[#18191B]">
              По вашему запросу композиции не найдены
            </p>
            <p className="mt-1 text-[13px] text-[#6B6E73]">
              Попробуйте сбросить поиск, статус или выбрать другую зону отеля.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                handleOptionUpdate({ zoneFilter: 'all', daypartFilter: 'all' });
              }}
              className="mt-4 rounded-md border border-[#D7D7D0] px-4 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E2DC] bg-[#FAFAF8] text-[12px] font-medium text-[#6B6E73]">
                  <th className="py-2.5 pl-4 pr-2.5">Код</th>
                  <th className="px-2.5 py-2.5">Название</th>
                  <th className="px-2.5 py-2.5">Статус</th>
                  <th className="px-2.5 py-2.5">Зона / слот</th>
                  <th className="px-2.5 py-2.5">Поджанр</th>
                  <th className="px-2.5 py-2.5">Темп / лад</th>
                  <th className="px-2.5 py-2.5">Ведущий тембр</th>
                  <th className="px-2.5 py-2.5 text-right">Длит.</th>
                  <th className="py-2.5 pl-2.5 pr-4 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE7] text-[13px]">
                {visibleRows.map((track) => {
                  const isSaved = savedTrackIds.has(track.id);
                  const rec = productionMap[track.code] ?? DEFAULT_RECORD;
                  const hasAudio = Boolean(audioMap[track.code] || rec.attachedFileName);
                  const displayDuration = rec.attachedDurationSec ?? track.durationSec;

                  return (
                    <tr
                      key={track.id}
                      onClick={() => setSelectedTrackCode(track.code)}
                      className={`cursor-pointer transition-colors hover:bg-[#F6F6F2] ${
                        selectedTrack?.code === track.code ? 'bg-[#F0F4F2]' : ''
                      }`}
                    >
                      <td className="py-2.5 pl-4 pr-2.5 font-mono text-[12px] tabular-nums text-[#5A5D62] whitespace-nowrap">
                        {track.code}
                      </td>
                      <td className="px-2.5 py-2.5 font-medium text-[#18191B] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{track.title}</span>
                          {hasAudio && (
                            <Music2
                              className="h-3.5 w-3.5 text-[#1F4B43]"
                              aria-label="Аудио прикреплено"
                            />
                          )}
                        </span>
                      </td>
                      <td
                        className="px-2.5 py-2 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Статус для ${track.code}`}
                          value={rec.status}
                          onChange={(e) =>
                            onUpdateStatus(track.code, e.target.value as TrackStatus)
                          }
                          className={`rounded border px-2 py-1 text-[12px] font-medium cursor-pointer ${
                            rec.status === 'approved' || rec.status === 'on_air'
                              ? 'border-[#1F4B43]/35 bg-[#F0F4F2] text-[#1F4B43]'
                              : rec.status === 'rejected'
                                ? 'border-[#B42318]/35 bg-[#FEF3F2] text-[#B42318]'
                                : rec.status === 'generated'
                                  ? 'border-[#B47A18]/35 bg-[#FFF9ED] text-[#8A5A08]'
                                  : 'border-[#D7D7D0] bg-[#FFFFFF] text-[#5A5D62]'
                          }`}
                        >
                          {STATUS_SELECT_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {TRACK_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2.5 py-2.5 text-[#4A4D52] whitespace-nowrap">
                        {track.zoneLabel}
                        <span className="text-[#B4B6B8]" aria-hidden="true">{' · '}</span>
                        <span className="text-[#6B6E73]">{track.daypartLabel}</span>
                      </td>
                      <td className="max-w-[165px] truncate px-2.5 py-2.5 text-[#4A4D52]" title={track.subgenre}>
                        {track.subgenre}
                      </td>
                      <td className="px-2.5 py-2.5 font-mono text-[12px] tabular-nums text-[#18191B] whitespace-nowrap">
                        <span>{track.bpm}</span>
                        <span className="text-[#9A9D9E]" aria-hidden="true">{' · '}</span>
                        <span className="text-[#5A5D62]">{track.key}</span>
                      </td>
                      <td className="max-w-[155px] truncate px-2.5 py-2.5 text-[#4A4D52]" title={track.leadInstrument}>
                        {track.leadInstrument}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono text-[12px] tabular-nums text-[#5A5D62] whitespace-nowrap">
                        {formatDuration(displayDuration)}
                      </td>
                      <td
                        className="py-2.5 pl-2.5 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyPrompt(track)}
                            className="rounded p-1.5 text-[#5A5D62] hover:bg-[#EAEAE4] hover:text-[#18191B] cursor-pointer"
                            aria-label={`Скопировать промпт ${track.title}`}
                            title="Копировать промпт"
                          >
                            {copiedId === track.id ? (
                              <Check className="h-3.5 w-3.5 text-[#1F4B43]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSaveTrack(track)}
                            className={`rounded p-1.5 hover:bg-[#EAEAE4] cursor-pointer ${
                              isSaved ? 'text-[#1F4B43]' : 'text-[#5A5D62] hover:text-[#18191B]'
                            }`}
                            aria-label={
                              isSaved
                                ? `Удалить ${track.title} из библиотеки`
                                : `Сохранить ${track.title} в библиотеку`
                            }
                            title={isSaved ? 'В библиотеке' : 'В библиотеку'}
                          >
                            <Bookmark
                              className="h-3.5 w-3.5"
                              fill={isSaved ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E2E2DC] px-5 py-3">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-[#D7D7D0] px-3 py-1.5 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Назад</span>
            </button>
            <span className="font-mono text-[12px] tabular-nums text-[#5A5D62]">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-md border border-[#D7D7D0] px-3 py-1.5 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <span>Далее</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>

      {selectedTrack && (
        <TrackProductionDrawer
          track={selectedTrack}
          record={productionMap[selectedTrack.code] ?? DEFAULT_RECORD}
          audioEntry={audioMap[selectedTrack.code]}
          isSaved={savedTrackIds.has(selectedTrack.id)}
          onClose={() => setSelectedTrackCode(null)}
          onToggleSave={onToggleSaveTrack}
          onUpdateStatus={onUpdateStatus}
          onUpdateNote={onUpdateNote}
          onToggleTrackQc={onToggleTrackQc}
          onAttachAudio={onAttachAudio}
          onRemoveAudio={onRemoveAudio}
          onUpdateAudioDuration={onUpdateAudioDuration}
        />
      )}

      {batchAudioOpen && (
        <BatchAudioModal
          tracks={tracks}
          productionMap={productionMap}
          onClose={() => setBatchAudioOpen(false)}
          onApplyBatchFiles={onAttachBatchFiles}
        />
      )}
    </div>
  );
}
