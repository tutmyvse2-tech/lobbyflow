import { useMemo, useRef, useState } from 'react';
import { Check, Download, Upload, X } from 'lucide-react';
import {
  buildStandardFilename,
  formatFileSize,
  matchAudioFilesToTracks,
} from '../utils/promptEngine';
import { downloadTextFile } from '../utils/clipboard';
import type { TrackBlueprint, TrackProductionRecord } from '../types/music';

interface BatchAudioModalProps {
  tracks: TrackBlueprint[];
  productionMap: Record<string, TrackProductionRecord>;
  onClose: () => void;
  onApplyBatchFiles: (items: Array<{ track: TrackBlueprint; file: File }>) => void;
}

interface PendingFileItem {
  file: File;
  targetCode: string;
  matchedBy: 'code' | 'queue' | 'manual';
}

export function BatchAudioModal({
  tracks,
  productionMap,
  onClose,
  onApplyBatchFiles,
}: BatchAudioModalProps) {
  const [pendingFiles, setPendingFiles] = useState<PendingFileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [appliedDone, setAppliedDone] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const trackMap = useMemo(() => {
    const map = new Map<string, TrackBlueprint>();
    for (const t of tracks) map.set(t.code, t);
    return map;
  }, [tracks]);

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const matches = matchAudioFilesToTracks(
      files.map((f) => f.name),
      tracks,
      productionMap
    );
    const items: PendingFileItem[] = matches.map((m) => ({
      file: files[m.fileIndex],
      targetCode: m.trackCode,
      matchedBy: m.matchedBy,
    }));
    setPendingFiles(items);
    setAppliedDone(false);
  };

  const handleChangeTarget = (index: number, newCode: string) => {
    setPendingFiles((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, targetCode: newCode, matchedBy: 'manual' } : item
      )
    );
  };

  const handleApply = () => {
    const pairs = pendingFiles
      .map((item) => {
        const track = trackMap.get(item.targetCode);
        return track ? { track, file: item.file } : null;
      })
      .filter((x): x is { track: TrackBlueprint; file: File } => x !== null);
    if (pairs.length === 0) return;
    onApplyBatchFiles(pairs);
    setAppliedDone(true);
  };

  const handleDownloadAllRenamed = () => {
    pendingFiles.forEach((item, idx) => {
      const track = trackMap.get(item.targetCode);
      if (!track) return;
      const newName = buildStandardFilename(track, item.file.name);
      window.setTimeout(() => {
        const url = URL.createObjectURL(item.file);
        const link = document.createElement('a');
        link.href = url;
        link.download = newName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, idx * 220);
    });
  };

  const handleExportRenameScript = () => {
    const lines = [
      '#!/usr/bin/env bash',
      '# Переименование аудиофайлов по стандарту LobbyFlow',
      '',
    ];
    for (const item of pendingFiles) {
      const track = trackMap.get(item.targetCode);
      if (!track) continue;
      const newName = buildStandardFilename(track, item.file.name);
      lines.push(`mv -n "${item.file.name}" "${newName}"`);
    }
    downloadTextFile(
      'rename-lobbyflow.sh',
      lines.join('\n'),
      'text/plain;charset=utf-8'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18191B]/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Пакетная привязка и переименование аудио"
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E2E2DC] px-6 py-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#18191B]">
              Пакетная привязка и переименование аудио
            </h2>
            <p className="mt-0.5 text-[13px] text-[#5A5D62]">
              Выберите несколько готовых файлов из FlowMusic — система сопоставит их по коду <code className="font-mono text-[12px] text-[#18191B]">LF-xxxx</code> или по очереди и переименует по стандарту.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#5A5D62] hover:bg-[#F0F0EC] hover:text-[#18191B] cursor-pointer"
            aria-label="Закрыть окно"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a"
            aria-label="Выбрать несколько аудиофайлов"
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            className={`rounded-lg border border-dashed px-6 py-6 text-center transition-colors ${
              isDragging
                ? 'border-[#1F4B43] bg-[#F0F4F2]'
                : 'border-[#D0D0C8] bg-[#FAFAF8]'
            }`}
          >
            <p className="text-[14px] font-medium text-[#18191B]">
              Перетащите партию .wav / .mp3 файлов сюда
            </p>
            <p className="mt-1 text-[12.5px] text-[#6B6E73]">
              Файлы остаются локально в браузере и не загружаются на сторонние серверы.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-4 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Выбрать файлы с диска</span>
            </button>
          </div>

          {pendingFiles.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-[#E2E2DC]">
              <div className="hidden border-b border-[#E2E2DC] bg-[#FAFAF8] px-3.5 py-2.5 text-[12px] font-medium text-[#6B6E73] sm:grid sm:grid-cols-[1fr_200px_1.1fr] sm:gap-3">
                <span>Исходный файл</span>
                <span>Карточка каталога</span>
                <span>Новое имя стандарта</span>
              </div>
              <div className="divide-y divide-[#ECECE7] text-[12.5px]">
                {pendingFiles.map((item, idx) => {
                  const track = trackMap.get(item.targetCode);
                  const standard = track
                    ? buildStandardFilename(track, item.file.name)
                    : '—';
                  return (
                    <div
                      key={`${item.file.name}-${idx}`}
                      className="grid grid-cols-1 gap-2 px-3.5 py-3 sm:grid-cols-[1fr_200px_1.1fr] sm:items-center sm:gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#18191B]" title={item.file.name}>
                          {item.file.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#6B6E73]">
                          {formatFileSize(item.file.size)} ·{' '}
                          {item.matchedBy === 'code'
                            ? 'совпадение по коду'
                            : item.matchedBy === 'manual'
                              ? 'выбрано вручную'
                              : 'по очереди'}
                        </p>
                      </div>
                      <div>
                        <select
                          aria-label={`Карточка для ${item.file.name}`}
                          value={item.targetCode}
                          onChange={(e) => handleChangeTarget(idx, e.target.value)}
                          className="w-full rounded border border-[#D7D7D0] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#18191B]"
                        >
                          {tracks.map((t) => (
                            <option key={t.code} value={t.code}>
                              {t.code} · {t.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className="break-all font-mono text-[11.5px] text-[#1F4B43]">
                        {standard}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E2DC] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {pendingFiles.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadAllRenamed}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[12.5px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Скачать переименованные</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportRenameScript}
                  className="rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[12.5px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
                >
                  Скрипт .sh
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#D7D7D0] px-4 py-2 text-[13px] font-medium text-[#18191B] hover:bg-[#F5F5F1] cursor-pointer"
            >
              Закрыть
            </button>
            <button
              type="button"
              disabled={pendingFiles.length === 0}
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4B43] px-4 py-2 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#173A34] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {appliedDone ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Привязано ({pendingFiles.length})</span>
                </>
              ) : (
                <span>Привязать к каталогу ({pendingFiles.length})</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
