import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Trash2,
} from 'lucide-react';
import {
  TRACK_STATUS_LABELS,
  buildStandardFilename,
  exportCatalogToCSV,
  exportCatalogToSeedcastPlaylist,
  formatDuration,
} from '../utils/promptEngine';
import { copyToClipboard, downloadTextFile } from '../utils/clipboard';
import type {
  SavedPromptItem,
  TrackBlueprint,
  TrackProductionRecord,
} from '../types/music';

interface LibraryViewProps {
  savedPrompts: SavedPromptItem[];
  savedTracks: TrackBlueprint[];
  productionMap: Record<string, TrackProductionRecord>;
  onLoadPromptIntoArchitect: (item: SavedPromptItem) => void;
  onDeletePrompt: (id: string) => void;
  onRemoveTrack: (id: string) => void;
  onUpdateTrack: (id: string, patch: Partial<TrackBlueprint>) => void;
  onNavigateArchitect: () => void;
  onNavigateBatch: () => void;
}

export function LibraryView({
  savedPrompts,
  savedTracks,
  productionMap,
  onLoadPromptIntoArchitect,
  onDeletePrompt,
  onRemoveTrack,
  onUpdateTrack,
  onNavigateArchitect,
  onNavigateBatch,
}: LibraryViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const handleExportSavedTracks = () => {
    downloadTextFile(
      `lobbyflow-favorites-${savedTracks.length}.csv`,
      exportCatalogToCSV(savedTracks, productionMap),
      'text/csv;charset=utf-8'
    );
  };

  const handleExportPlaylist = () => {
    downloadTextFile(
      'playlist.json',
      exportCatalogToSeedcastPlaylist(savedTracks),
      'application/json;charset=utf-8'
    );
  };

  const readyCount = savedTracks.filter(
    (t) => (t.audioKey || '').trim() !== '' && t.durationSec >= 30
  ).length;

  const isEmpty = savedPrompts.length === 0 && savedTracks.length === 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-[#18191B]">
            Библиотека
          </h1>
          <p className="mt-1.5 text-[14px] text-[#5A5D62]">
            Сохранённые системные промпты и избранные карточки треков хранятся локально в браузере.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {savedTracks.length > 0 && (
            <button
              type="button"
              onClick={handleExportSavedTracks}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4B43] px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#173A34] whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Экспорт избранного CSV</span>
            </button>
          )}
          {readyCount > 0 && (
            <button
              type="button"
              onClick={handleExportPlaylist}
              title="Треки с заполненным R2 key и длительностью ≥ 30 с — совместимо с mixrender.py"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1F4B43] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#1F4B43] hover:bg-[#E9F6F3] whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>playlist.json · {readyCount}</span>
            </button>
          )}
        </div>
      </div>

      {isEmpty ? (
        <section className="rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] px-6 py-16 text-center">
          <h2 className="text-[17px] font-semibold text-[#18191B]">
            В библиотеке пока пусто
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-[#5A5D62]">
            Сохраните рабочий системный промпт из архитектора или отметьте понравившиеся треки в генераторе каталога.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onNavigateArchitect}
              className="rounded-md bg-[#1F4B43] px-4 py-2 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#173A34] cursor-pointer"
            >
              Открыть архитектор
            </button>
            <button
              type="button"
              onClick={onNavigateBatch}
              className="rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-4 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
            >
              Перейти к каталогу
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          {/* Saved Prompts */}
          <section className="space-y-3">
            <h2 className="text-[16px] font-semibold text-[#18191B] tabular-nums">
              Сохранённые промпты ({savedPrompts.length})
            </h2>
            {savedPrompts.length === 0 ? (
              <p className="text-[13px] text-[#6B6E73]">
                Нет сохранённых системных промптов.
              </p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {savedPrompts.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-[15px] font-semibold text-[#18191B]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 font-mono text-[11.5px] text-[#6B6E73]">
                          {item.createdAt} · {item.language.toUpperCase()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePrompt(item.id)}
                        className="rounded p-1.5 text-[#6B6E73] hover:bg-[#F0F0EC] hover:text-[#B42318] cursor-pointer"
                        aria-label={`Удалить промпт ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <pre className="mt-3 line-clamp-4 flex-1 overflow-hidden whitespace-pre-wrap rounded bg-[#F7F7F3] p-3 font-mono text-[12px] leading-relaxed text-[#35383C]">
                      {item.content}
                    </pre>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.content)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] px-3 py-1.5 text-[12.5px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#1F4B43]" />
                            <span>Скопировано</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Копировать</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadPromptIntoArchitect(item)}
                        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium text-[#1F4B43] hover:bg-[#F0F4F2] cursor-pointer"
                      >
                        <span>Открыть в редакторе</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Saved Tracks */}
          <section className="space-y-3">
            <h2 className="text-[16px] font-semibold text-[#18191B] tabular-nums">
              Избранные композиции ({savedTracks.length})
            </h2>
            {savedTracks.length === 0 ? (
              <p className="text-[13px] text-[#6B6E73]">
                Нет избранных треков.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E2DC] rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]">
                {savedTracks.map((track) => {
                  const rec = productionMap[track.code];
                  const statusLabel = TRACK_STATUS_LABELS[rec?.status ?? 'pending'];
                  const stdFile = buildStandardFilename(track, rec?.attachedFileName);

                  return (
                    <div
                      key={track.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[12px] tabular-nums text-[#6B6E73]">
                          {track.code} · {statusLabel} · {track.zoneLabel} · {track.daypartLabel} · {track.bpm} BPM · {track.key} · {formatDuration(rec?.attachedDurationSec ?? track.durationSec)}
                        </p>
                        <h3 className="mt-1 text-[15px] font-semibold text-[#18191B]">
                          {track.title}
                        </h3>
                        <p className="mt-1 font-mono text-[11.5px] text-[#1F4B43]">
                          {stdFile}
                        </p>
                        <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-[#4A4D52]">
                          {track.flowPrompt}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <input
                            value={track.audioKey ?? ''}
                            onChange={(e) => onUpdateTrack(track.id, { audioKey: e.target.value })}
                            placeholder="путь в R2 (key), напр. tracks/LF-0001.mp3"
                            className="min-w-[220px] flex-1 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[12px] text-[#18191B] placeholder:text-[#9B9DA1]"
                            aria-label={`R2 key для ${track.title}`}
                          />
                          <input
                            value={track.audioUrl ?? ''}
                            onChange={(e) => onUpdateTrack(track.id, { audioUrl: e.target.value })}
                            placeholder="публичный URL (необяз.)"
                            className="min-w-[200px] flex-1 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[12px] text-[#18191B] placeholder:text-[#9B9DA1]"
                            aria-label={`URL для ${track.title}`}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(track.id, track.flowPrompt)}
                          className="rounded-md border border-[#D7D7D0] px-2.5 py-1.5 text-[12px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer whitespace-nowrap"
                        >
                          {copiedId === track.id ? 'Скопировано' : 'Копировать'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveTrack(track.id)}
                          className="rounded-md p-1.5 text-[#6B6E73] hover:bg-[#F0F0EC] hover:text-[#B42318] cursor-pointer"
                          aria-label={`Удалить ${track.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
