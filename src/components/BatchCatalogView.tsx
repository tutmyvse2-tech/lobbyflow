import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { DAYPART_SCHEDULE, ZONE_LABELS } from '../data/promptContent';
import {
  calculateCatalogStats,
  exportCatalogToCSV,
  exportCatalogToJSON,
  exportCatalogToMarkdown,
  formatDuration,
} from '../utils/promptEngine';
import { copyToClipboard, downloadTextFile } from '../utils/clipboard';
import type {
  CatalogOptions,
  DaypartId,
  HotelZone,
  TrackBlueprint,
} from '../types/music';

interface BatchCatalogViewProps {
  options: CatalogOptions;
  tracks: TrackBlueprint[];
  onChangeOptions: (next: CatalogOptions) => void;
  onRegenerate: (next: CatalogOptions) => void;
  savedTrackIds: Set<string>;
  onToggleSaveTrack: (track: TrackBlueprint) => void;
}

const COUNT_PRESETS = [50, 100, 200, 300, 500];
const PAGE_SIZE = 25;

export function BatchCatalogView({
  options,
  tracks,
  onChangeOptions,
  onRegenerate,
  savedTrackIds,
  onToggleSaveTrack,
}: BatchCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedTrack, setSelectedTrack] = useState<TrackBlueprint | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stats = useMemo(() => calculateCatalogStats(tracks), [tracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.subgenre.toLowerCase().includes(q) ||
        t.leadInstrument.toLowerCase().includes(q) ||
        t.zoneLabel.toLowerCase().includes(q) ||
        t.daypartLabel.toLowerCase().includes(q) ||
        t.key.toLowerCase().includes(q)
    );
  }, [tracks, searchQuery]);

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

  const handleExport = (format: 'csv' | 'json' | 'md') => {
    const source = filteredTracks.length > 0 ? filteredTracks : tracks;
    if (format === 'csv') {
      downloadTextFile(
        `lobbyflow-catalog-${source.length}.csv`,
        exportCatalogToCSV(source),
        'text/csv;charset=utf-8'
      );
    } else if (format === 'json') {
      downloadTextFile(
        `lobbyflow-catalog-${source.length}.json`,
        exportCatalogToJSON(source),
        'application/json;charset=utf-8'
      );
    } else {
      downloadTextFile(
        `lobbyflow-catalog-${source.length}.md`,
        exportCatalogToMarkdown(source),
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
            Комбинаторная матрица создаёт уникальные карточки треков с чередованием ведущего инструмента, тональности и поджанра — готово для пакетного производства 300–500 композиций.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4B43] px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#173A34] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Экспорт CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('json')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
          >
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('md')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
          >
            <span>Markdown</span>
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

      {/* Metrics Strip (Full-Width Horizontal Rule Grid) */}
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
          <p className="text-[12px] text-[#6B6E73]">Инструментальных треков</p>
          <p className="mt-1 font-mono text-[22px] font-medium tabular-nums text-[#18191B]">
            {stats.instrumentalPercent}%
          </p>
        </div>
        <div>
          <p className="text-[12px] text-[#6B6E73]">Оценка объёма эфира</p>
          <p className="mt-1 font-mono text-[22px] font-medium tabular-nums text-[#18191B]">
            {stats.totalHoursFormatted}
          </p>
        </div>
      </section>

      {/* Table + Search */}
      <section className="overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]">
        <div className="flex flex-col gap-3 border-b border-[#E2E2DC] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7D82]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Поиск по названию, инструменту, зоне, тональности..."
              aria-label="Поиск по каталогу"
              className="w-full rounded-md border border-[#D7D7D0] bg-[#FAFAF8] py-1.5 pl-9 pr-3 text-[13px] text-[#18191B] placeholder:text-[#8E9196] focus:border-[#1F4B43] focus:bg-[#FFFFFF]"
            />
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
              Попробуйте сбросить поиск или выбрать другую зону отеля.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                handleOptionUpdate({ zoneFilter: 'all', daypartFilter: 'all' });
              }}
              className="mt-4 rounded-md border border-[#D7D7D0] px-4 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E2DC] bg-[#FAFAF8] text-[12px] font-medium text-[#6B6E73]">
                  <th className="px-4 py-2.5">Код</th>
                  <th className="px-4 py-2.5">Название</th>
                  <th className="px-4 py-2.5">Зона / слот</th>
                  <th className="px-4 py-2.5">Поджанр</th>
                  <th className="px-4 py-2.5 text-right">BPM</th>
                  <th className="px-4 py-2.5">Тональность</th>
                  <th className="px-4 py-2.5">Ведущий тембр</th>
                  <th className="px-4 py-2.5 text-right">Длит.</th>
                  <th className="px-4 py-2.5 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE7] text-[13px]">
                {visibleRows.map((track) => {
                  const isSaved = savedTrackIds.has(track.id);
                  return (
                    <tr
                      key={track.id}
                      onClick={() => setSelectedTrack(track)}
                      className={`cursor-pointer transition-colors hover:bg-[#F6F6F2] ${
                        selectedTrack?.id === track.id ? 'bg-[#F0F4F2]' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono text-[12px] tabular-nums text-[#5A5D62] whitespace-nowrap">
                        {track.code}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#18191B] whitespace-nowrap">
                        {track.title}
                      </td>
                      <td className="px-4 py-2.5 text-[#4A4D52] whitespace-nowrap">
                        {track.zoneLabel}
                        <span className="text-[#B4B6B8]" aria-hidden="true">{' · '}</span>
                        <span className="text-[#6B6E73]">{track.daypartLabel}</span>
                      </td>
                      <td className="px-4 py-2.5 text-[#4A4D52] whitespace-nowrap">
                        {track.subgenre}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#18191B] whitespace-nowrap">
                        {track.bpm}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-[#4A4D52] whitespace-nowrap">
                        {track.key}
                      </td>
                      <td className="px-4 py-2.5 text-[#4A4D52] whitespace-nowrap">
                        {track.leadInstrument}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-[12px] tabular-nums text-[#5A5D62] whitespace-nowrap">
                        {formatDuration(track.durationSec)}
                      </td>
                      <td
                        className="px-4 py-2.5 text-right whitespace-nowrap"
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

      {/* Track Detail Slide-Over / Drawer */}
      {selectedTrack && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#18191B]/30 backdrop-blur-[1px]"
          onClick={() => setSelectedTrack(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Карточка трека ${selectedTrack.title}`}
            className="flex h-full w-full max-w-lg flex-col border-l border-[#E2E2DC] bg-[#FFFFFF] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#E2E2DC] px-6 py-4">
              <div>
                <p className="font-mono text-[12px] tabular-nums text-[#6B6E73]">
                  {selectedTrack.code} · {selectedTrack.zoneLabel} · {selectedTrack.daypartLabel}
                </p>
                <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-[#18191B]">
                  {selectedTrack.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrack(null)}
                className="rounded-md p-1.5 text-[#5A5D62] hover:bg-[#F0F0EC] hover:text-[#18191B] cursor-pointer"
                aria-label="Закрыть карточку трека"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-[#ECECE7] pb-5 text-[13px]">
                <div>
                  <span className="text-[#6B6E73]">Поджанр</span>
                  <p className="mt-0.5 font-medium text-[#18191B]">{selectedTrack.subgenre}</p>
                </div>
                <div>
                  <span className="text-[#6B6E73]">Темп и тональность</span>
                  <p className="mt-0.5 font-mono font-medium tabular-nums text-[#18191B]">
                    {selectedTrack.bpm} BPM · {selectedTrack.key}
                  </p>
                </div>
                <div>
                  <span className="text-[#6B6E73]">Ведущий инструмент</span>
                  <p className="mt-0.5 font-medium text-[#18191B]">{selectedTrack.leadInstrument}</p>
                </div>
                <div>
                  <span className="text-[#6B6E73]">Вокал / кроссфейд</span>
                  <p className="mt-0.5 font-medium text-[#18191B]">
                    {selectedTrack.vocalLabel} · {selectedTrack.crossfadeSec} сек
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-[#18191B]">
                    Промпт для FlowMusic
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(selectedTrack)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1F4B43] hover:underline cursor-pointer"
                  >
                    {copiedId === selectedTrack.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Копировать</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="rounded-md border border-[#E2E2DC] bg-[#FAFAF8] p-3.5 font-mono text-[12.5px] leading-relaxed text-[#1D2024]">
                  {selectedTrack.flowPrompt}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[13px] font-semibold text-[#18191B]">
                  Исключения (Negative / Avoid)
                </h3>
                <p className="rounded-md bg-[#F4F4F0] p-3 font-mono text-[12px] leading-relaxed text-[#4A4D52]">
                  {selectedTrack.negativeCues}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[13px] font-semibold text-[#18191B]">
                  Аранжировочная разметка
                </h3>
                <p className="text-[13px] leading-relaxed text-[#35383C]">
                  {selectedTrack.arrangementCues}
                </p>
              </div>

              <div className="space-y-1.5 border-t border-[#ECECE7] pt-4 text-[12px] text-[#6B6E73]">
                <p>
                  Имя файла для радиостанции:{' '}
                  <span className="font-mono text-[#18191B]">
                    {selectedTrack.daypart.toUpperCase()}_{selectedTrack.zone.toUpperCase()}_{selectedTrack.bpm}_{selectedTrack.code}_{selectedTrack.title.replace(/\s+/g, '_')}.wav
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 border-t border-[#E2E2DC] px-6 py-4">
              <button
                type="button"
                onClick={() => handleCopyPrompt(selectedTrack)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#1F4B43] px-4 py-2.5 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#173A34] cursor-pointer"
              >
                <Copy className="h-4 w-4" />
                <span>{copiedId === selectedTrack.id ? 'Скопировано' : 'Копировать промпт'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleSaveTrack(selectedTrack)}
                className={`inline-flex items-center gap-2 rounded-md border px-4 py-2.5 text-[13px] font-medium cursor-pointer ${
                  savedTrackIds.has(selectedTrack.id)
                    ? 'border-[#1F4B43] bg-[#F0F4F2] text-[#1F4B43]'
                    : 'border-[#D7D7D0] bg-[#FFFFFF] text-[#18191B] hover:bg-[#F5F5F1]'
                }`}
              >
                <Bookmark
                  className="h-4 w-4"
                  fill={savedTrackIds.has(selectedTrack.id) ? 'currentColor' : 'none'}
                />
                <span>{savedTrackIds.has(selectedTrack.id) ? 'Сохранено' : 'В библиотеку'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
