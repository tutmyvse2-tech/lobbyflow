import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  Pause,
  Play,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  TRACK_QC_ITEMS,
  TRACK_STATUS_LABELS,
  buildNegativeTagsWithoutNo,
  buildStandardFilename,
  formatDuration,
  formatFileSize,
} from '../utils/promptEngine';
import { copyToClipboard } from '../utils/clipboard';
import type {
  AttachedAudioEntry,
  TrackBlueprint,
  TrackProductionRecord,
  TrackStatus,
} from '../types/music';

interface TrackProductionDrawerProps {
  track: TrackBlueprint;
  record: TrackProductionRecord;
  audioEntry?: AttachedAudioEntry;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (track: TrackBlueprint) => void;
  onUpdateStatus: (code: string, status: TrackStatus) => void;
  onUpdateNote: (code: string, note: string) => void;
  onToggleTrackQc: (code: string, qcId: string) => void;
  onAttachAudio: (track: TrackBlueprint, file: File) => void;
  onRemoveAudio: (code: string) => void;
  onUpdateAudioDuration: (code: string, durationSec: number) => void;
}

const STATUS_ORDER: TrackStatus[] = [
  'pending',
  'generated',
  'approved',
  'rejected',
  'on_air',
];

export function TrackProductionDrawer({
  track,
  record,
  audioEntry,
  isSaved,
  onClose,
  onToggleSave,
  onUpdateStatus,
  onUpdateNote,
  onToggleTrackQc,
  onAttachAudio,
  onRemoveAudio,
  onUpdateAudioDuration,
}: TrackProductionDrawerProps) {
  const [copiedKey, setCopiedKey] = useState<'prompt' | 'neg' | 'exclude' | 'filename' | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(audioEntry?.durationSec ?? 0);
  const [volume, setVolume] = useState(0.85);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const standardFilename = buildStandardFilename(
    track,
    audioEntry?.fileName ?? record.attachedFileName
  );
  const cleanExcludeTags = buildNegativeTagsWithoutNo(track.negativeCues);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(audioEntry?.durationSec ?? 0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [track.code, audioEntry?.objectUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const handleCopy = async (
    key: 'prompt' | 'neg' | 'exclude' | 'filename',
    value: string
  ) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const handleFilePick = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    onAttachAudio(track, file);
  };

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || !audioEntry) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const jumpToTime = async (targetSec: number) => {
    const el = audioRef.current;
    if (!el || !audioEntry) return;
    const clamped = Math.max(0, Math.min(duration || el.duration || 0, targetSec));
    el.currentTime = clamped;
    setCurrentTime(clamped);
    if (!isPlaying) {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        // Ignore autoplay restrictions
      }
    }
  };

  const handleDownloadRenamed = () => {
    if (!audioEntry) return;
    const link = document.createElement('a');
    link.href = audioEntry.objectUrl;
    link.download = standardFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeQcCount = TRACK_QC_ITEMS.filter((i) => record.qcChecks[i.id]).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18191B]/30 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Карточка трека ${track.title}`}
        className="flex h-full w-full max-w-xl flex-col border-l border-[#E2E2DC] bg-[#FFFFFF] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E2E2DC] px-6 py-4">
          <div>
            <p className="font-mono text-[12px] tabular-nums text-[#6B6E73]">
              {track.code} · {track.zoneLabel} · {track.daypartLabel}
            </p>
            <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-[#18191B]">
              {track.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#5A5D62] hover:bg-[#F0F0EC] hover:text-[#18191B] cursor-pointer"
            aria-label="Закрыть карточку трека"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Status Selector */}
          <section className="space-y-2">
            <span className="block text-[12px] font-semibold text-[#18191B]">
              Статус производства
            </span>
            <div className="flex flex-wrap gap-1.5 rounded-lg bg-[#F0F0EC] p-1">
              {STATUS_ORDER.map((status) => {
                const active = record.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onUpdateStatus(track.code, status)}
                    aria-pressed={active}
                    className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? status === 'rejected'
                          ? 'bg-[#B42318] text-[#FFFFFF]'
                          : status === 'approved' || status === 'on_air'
                            ? 'bg-[#1F4B43] text-[#FFFFFF]'
                            : 'bg-[#FFFFFF] text-[#18191B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                        : 'text-[#55585D] hover:text-[#18191B]'
                    }`}
                  >
                    {TRACK_STATUS_LABELS[status]}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Audio Attachment & QC Player */}
          <section className="space-y-3 rounded-lg border border-[#E2E2DC] bg-[#FAFAF8] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-[#18191B]">
                Аудиофайл и быстрая прослушка (QC)
              </h3>
              {audioEntry && (
                <button
                  type="button"
                  onClick={() => onRemoveAudio(track.code)}
                  className="inline-flex items-center gap-1 text-[12px] text-[#6B6E73] hover:text-[#B42318] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Открепить</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a"
              aria-label="Загрузить аудиофайл для трека"
              className="hidden"
              onChange={(e) => {
                handleFilePick(e.target.files);
                e.target.value = '';
              }}
            />

            {!audioEntry ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFilePick(e.dataTransfer.files);
                }}
                className={`rounded-md border border-dashed px-4 py-5 text-center transition-colors ${
                  isDragging
                    ? 'border-[#1F4B43] bg-[#F0F4F2]'
                    : 'border-[#D0D0C8] bg-[#FFFFFF]'
                }`}
              >
                <p className="text-[13px] text-[#35383C]">
                  Перетащите готовый .wav или .mp3 из FlowMusic сюда
                </p>
                {record.attachedFileName && (
                  <p className="mt-1 font-mono text-[11.5px] text-[#6B6E73]">
                    Ранее был привязан: {record.attachedFileName}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3.5 py-1.5 text-[12.5px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Выбрать аудиофайл</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <audio
                  ref={audioRef}
                  src={audioEntry.objectUrl}
                  onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (Number.isFinite(d) && d > 0) {
                      setDuration(d);
                      onUpdateAudioDuration(track.code, Math.round(d));
                    }
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onEnded={() => setIsPlaying(false)}
                />

                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate font-medium text-[#18191B]">
                    {audioEntry.fileName}
                  </span>
                  <span className="font-mono tabular-nums text-[#6B6E73] whitespace-nowrap shrink-0">
                    {formatFileSize(audioEntry.size)}
                  </span>
                </div>

                {/* Transport & Scrubber */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#1F4B43] text-[#FFFFFF] hover:bg-[#173A34] cursor-pointer"
                    aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 translate-x-[1px]" />
                    )}
                  </button>

                  <div className="flex-1 space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={duration || 1}
                      step={0.1}
                      value={currentTime}
                      aria-label="Позиция воспроизведения"
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCurrentTime(val);
                        if (audioRef.current) {
                          audioRef.current.currentTime = val;
                        }
                      }}
                      className="w-full accent-[#1F4B43]"
                    />
                    <div className="flex justify-between font-mono text-[11px] tabular-nums text-[#6B6E73]">
                      <span>{formatDuration(currentTime)}</span>
                      <span>{formatDuration(duration)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Volume2 className="h-3.5 w-3.5 text-[#6B6E73]" />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      aria-label="Громкость"
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="w-14 accent-[#1F4B43]"
                    />
                  </div>
                </div>

                {/* 20-sec QC Quick Jumps */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11.5px] text-[#6B6E73] mr-1">Точки QC:</span>
                  <button
                    type="button"
                    onClick={() => jumpToTime(0)}
                    className="rounded border border-[#D7D7D0] bg-[#FFFFFF] px-2.5 py-1 text-[11.5px] font-medium text-[#18191B] hover:bg-[#F0F0EC] cursor-pointer"
                  >
                    Старт (0:00)
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToTime((duration || 60) * 0.5)}
                    className="rounded border border-[#D7D7D0] bg-[#FFFFFF] px-2.5 py-1 text-[11.5px] font-medium text-[#18191B] hover:bg-[#F0F0EC] cursor-pointer"
                  >
                    Середина (50%)
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToTime(Math.max(0, (duration || 30) - 12))}
                    className="rounded border border-[#D7D7D0] bg-[#FFFFFF] px-2.5 py-1 text-[11.5px] font-medium text-[#18191B] hover:bg-[#F0F0EC] cursor-pointer"
                  >
                    Финал (-12с)
                  </button>
                </div>

                {/* Standard Rename & Download */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E6E0] pt-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[12px] font-medium text-[#5A5D62] hover:text-[#18191B] cursor-pointer"
                  >
                    Заменить файл
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadRenamed}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4B43] px-3 py-1.5 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#173A34] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Скачать с именем стандарта</span>
                  </button>
                </div>
              </div>
            )}

            {/* Standard Filename Reference */}
            <div className="flex items-center justify-between gap-2 border-t border-[#E6E6E0] pt-2.5 text-[11.5px]">
              <span className="truncate font-mono text-[#4A4D52]" title={standardFilename}>
                {standardFilename}
              </span>
              <button
                type="button"
                onClick={() => handleCopy('filename', standardFilename)}
                className="shrink-0 font-medium text-[#1F4B43] hover:underline cursor-pointer"
              >
                {copiedKey === 'filename' ? 'Скопировано' : 'Копировать имя'}
              </button>
            </div>
          </section>

          {/* Per-Track QC Checklist & Notes */}
          <section className="space-y-3 border-b border-[#ECECE7] pb-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-[#18191B]">
                Контроль качества трека ({activeQcCount}/{TRACK_QC_ITEMS.length})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateStatus(track.code, 'approved')}
                  className="text-[12px] font-medium text-[#1F4B43] hover:underline cursor-pointer"
                >
                  Принять
                </button>
                <span className="text-[#D0D0C8]">·</span>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(track.code, 'rejected')}
                  className="text-[12px] font-medium text-[#B42318] hover:underline cursor-pointer"
                >
                  В брак
                </button>
              </div>
            </div>

            <div className="grid gap-2">
              {TRACK_QC_ITEMS.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-[#2F3338]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(record.qcChecks[item.id])}
                    onChange={() => onToggleTrackQc(track.code, item.id)}
                    className="h-4 w-4 rounded accent-[#1F4B43]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="space-y-1.5 pt-1">
              <label
                htmlFor="track-prod-note"
                className="block text-[12px] font-medium text-[#5A5D62]"
              >
                Заметка редактора (попадёт в экспорт CSV/JSON)
              </label>
              <textarea
                id="track-prod-note"
                rows={2}
                value={record.note}
                onChange={(e) => onUpdateNote(track.code, e.target.value)}
                placeholder="Например: дубль 2 звучит мягче, поставить в утреннюю ротацию лобби"
                className="w-full resize-none rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[12.5px] text-[#18191B] placeholder:text-[#8E9196] focus:border-[#1F4B43]"
              />
            </div>
          </section>

          {/* Blueprint Metadata */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-[#ECECE7] pb-5 text-[13px]">
            <div>
              <span className="text-[#6B6E73]">Поджанр</span>
              <p className="mt-0.5 font-medium text-[#18191B]">{track.subgenre}</p>
            </div>
            <div>
              <span className="text-[#6B6E73]">Темп и тональность</span>
              <p className="mt-0.5 font-mono font-medium tabular-nums text-[#18191B]">
                {track.bpm} BPM · {track.key}
              </p>
            </div>
            <div>
              <span className="text-[#6B6E73]">Ведущий инструмент</span>
              <p className="mt-0.5 font-medium text-[#18191B]">{track.leadInstrument}</p>
            </div>
            <div>
              <span className="text-[#6B6E73]">Вокал / кроссфейд</span>
              <p className="mt-0.5 font-medium text-[#18191B]">
                {track.vocalLabel} · {track.crossfadeSec} сек
              </p>
            </div>
          </div>

          {/* Prompt */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-[#18191B]">
                Промпт для FlowMusic
              </h3>
              <button
                type="button"
                onClick={() => handleCopy('prompt', track.flowPrompt)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1F4B43] hover:underline cursor-pointer"
              >
                {copiedKey === 'prompt' ? (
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
              {track.flowPrompt}
            </p>
          </div>

          {/* Negative Cues */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-[#18191B]">
                Исключения (для поля Exclude)
              </h3>
              <button
                type="button"
                onClick={() => handleCopy('exclude', cleanExcludeTags)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1F4B43] hover:underline cursor-pointer"
              >
                {copiedKey === 'exclude' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Копировать теги без «no»</span>
                  </>
                )}
              </button>
            </div>
            <p className="rounded-md bg-[#F4F4F0] p-3 font-mono text-[12px] leading-relaxed text-[#4A4D52]">
              {track.negativeCues}
            </p>
          </div>

          {/* Arrangement Cues */}
          <div className="space-y-1.5">
            <h3 className="text-[13px] font-semibold text-[#18191B]">
              Аранжировочная разметка (ориентир QC)
            </h3>
            <p className="text-[13px] leading-relaxed text-[#35383C]">
              {track.arrangementCues}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-3 border-t border-[#E2E2DC] px-6 py-4">
          <button
            type="button"
            onClick={() => handleCopy('prompt', track.flowPrompt)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#1F4B43] px-4 py-2.5 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#173A34] cursor-pointer"
          >
            <Copy className="h-4 w-4" />
            <span>{copiedKey === 'prompt' ? 'Скопировано' : 'Копировать промпт'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(track)}
            className={`inline-flex items-center gap-2 rounded-md border px-4 py-2.5 text-[13px] font-medium cursor-pointer ${
              isSaved
                ? 'border-[#1F4B43] bg-[#F0F4F2] text-[#1F4B43]'
                : 'border-[#D7D7D0] bg-[#FFFFFF] text-[#18191B] hover:bg-[#F5F5F1]'
            }`}
          >
            <Bookmark
              className="h-4 w-4"
              fill={isSaved ? 'currentColor' : 'none'}
            />
            <span>{isSaved ? 'Сохранено' : 'В библиотеку'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
