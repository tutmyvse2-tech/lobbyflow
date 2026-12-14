import { useMemo, useState } from 'react';
import { BookmarkPlus, Check, Copy, Download, ArrowRight } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/media';
import { PROMPT_VARIANTS } from '../data/promptContent';
import {
  buildSingleTrackExample,
  buildSystemPrompt,
} from '../utils/promptEngine';
import { copyToClipboard, downloadTextFile } from '../utils/clipboard';
import type {
  PromptConfig,
  PromptVariantId,
  StructureProfile,
  VocalPolicy,
} from '../types/music';

interface PromptArchitectViewProps {
  config: PromptConfig;
  onChangeConfig: (next: PromptConfig) => void;
  onSavePrompt: (title: string, content: string) => void;
  onOpenBatchGenerator: () => void;
}

const BATCH_SIZES = [10, 25, 50, 100];

const VOCAL_OPTIONS: Array<{ id: VocalPolicy; label: string }> = [
  { id: 'instrumental', label: 'Только инструментал' },
  { id: 'texture', label: 'Вокализ до 10%' },
  { id: 'soft_vocal', label: 'Мягкий вокал до 20%' },
];

const STRUCTURE_OPTIONS: Array<{ id: StructureProfile; label: string }> = [
  { id: 'seamless_radio', label: 'Бесшовное радио' },
  { id: 'classic_arc', label: 'Плавная дуга' },
  { id: 'short_loop', label: 'Короткий цикл' },
];

export function PromptArchitectView({
  config,
  onChangeConfig,
  onSavePrompt,
  onOpenBatchGenerator,
}: PromptArchitectViewProps) {
  const [copiedKey, setCopiedKey] = useState<'main' | 'example' | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeVariant =
    PROMPT_VARIANTS.find((v) => v.id === config.variantId) ?? PROMPT_VARIANTS[0];

  const promptText = useMemo(() => buildSystemPrompt(config), [config]);
  const singleExample = useMemo(() => buildSingleTrackExample(config), [config]);

  const charCount = promptText.length;
  const wordCount = useMemo(
    () => promptText.trim().split(/\s+/).filter(Boolean).length,
    [promptText]
  );

  const handleVariantChange = (id: PromptVariantId) => {
    const meta = PROMPT_VARIANTS.find((v) => v.id === id);
    onChangeConfig({
      ...config,
      variantId: id,
      vocalPolicy: meta?.defaultVocal ?? config.vocalPolicy,
      structureProfile: meta?.defaultStructure ?? config.structureProfile,
    });
  };

  const handleCopy = async (key: 'main' | 'example', text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleSave = () => {
    const title = `${activeVariant.label} · ${config.batchSize} треков · ${config.language.toUpperCase()}`;
    onSavePrompt(title, promptText);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleDownload = (ext: 'txt' | 'md') => {
    const filename = `flowmusic-${config.variantId}-${config.language}.${ext}`;
    const body =
      ext === 'md'
        ? `# FlowMusic: ${activeVariant.label}\n\n\`\`\`text\n${promptText}\n\`\`\`\n\n## Пример промпта одного трека\n\n\`${singleExample}\`\n`
        : promptText;
    downloadTextFile(filename, body, 'text/plain;charset=utf-8');
  };

  return (
    <div className="space-y-8">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#18191B]">
        <div className="relative min-h-[240px] lg:min-h-[268px] flex items-end">
          <img
            src={MEDIA_ASSETS.lobbyHero}
            alt="Спокойное архитектурное лобби бутик-отеля в мягком дневном свете"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#111314]/88 via-[#111314]/45 to-[#111314]/15"
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-full flex-col justify-between gap-6 p-6 lg:flex-row lg:items-end lg:p-8">
            <div className="max-w-2xl">
              <p className="text-[13px] font-medium text-[#E5E5DF]">
                Suno → FlowMusic · Ресепшн · Лобби · Ресторан
              </p>
              <h1 className="mt-2 text-[clamp(1.65rem,2.8vw,2.35rem)] font-semibold leading-[1.18] tracking-[-0.025em] text-[#FFFFFF] [text-wrap:balance]">
                Адаптация промпта под потоковую отельную музыку
              </h1>
              <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-[#E7E8E4]">
                Пять рабочих вариантов системного промпта для создания сотен спокойных, не утомляющих чилаут- и лаунж-композиций с контролем темпа, речи и повторов.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenBatchGenerator}
              className="inline-flex items-center gap-2 rounded-md bg-[#FFFFFF] px-4 py-2.5 text-[14px] font-medium text-[#18191B] transition-colors hover:bg-[#F0F0EC] whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-end"
            >
              <span>Сгенерировать 300 треков</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Variant Selector Bar */}
      <section aria-label="Варианты промпта" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#18191B]">
              01. Выберите готовый вариант промпта
            </h2>
            <p className="mt-1 text-[14px] text-[#5A5D62]">
              {activeVariant.shortDesc} · {activeVariant.defaultBpmRange}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-lg bg-[#ECECE7] p-1" role="tablist" aria-label="Режимы промпта FlowMusic">
          {PROMPT_VARIANTS.map((variant) => {
            const active = variant.id === config.variantId;
            return (
              <button
                key={variant.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleVariantChange(variant.id)}
                className={`rounded-md px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FFFFFF] text-[#18191B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-[#55585D] hover:text-[#18191B]'
                }`}
              >
                {variant.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Controls Left, Generated Prompt Right */}
      <section className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-5 rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] p-6 lg:col-span-4">
          <h3 className="text-[15px] font-semibold text-[#18191B]">
            Параметры адаптации
          </h3>

          <div className="space-y-2">
            <span className="block text-[13px] font-medium text-[#4A4D52]">
              Язык инструкций
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded-md bg-[#F0F0EC] p-1">
              {(['ru', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, language: lang })}
                  className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    config.language === lang
                      ? 'bg-[#FFFFFF] text-[#18191B] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                      : 'text-[#5A5D62] hover:text-[#18191B]'
                  }`}
                >
                  {lang === 'ru' ? 'Русский' : 'English'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="vocal-policy-select" className="block text-[13px] font-medium text-[#4A4D52]">
              Политика вокала
            </label>
            <select
              id="vocal-policy-select"
              value={config.vocalPolicy}
              onChange={(e) =>
                onChangeConfig({ ...config, vocalPolicy: e.target.value as VocalPolicy })
              }
              className="w-full rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#18191B] focus:border-[#1F4B43]"
            >
              {VOCAL_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="structure-select" className="block text-[13px] font-medium text-[#4A4D52]">
              Структура трека
            </label>
            <select
              id="structure-select"
              value={config.structureProfile}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  structureProfile: e.target.value as StructureProfile,
                })
              }
              className="w-full rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#18191B] focus:border-[#1F4B43]"
            >
              {STRUCTURE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <span className="block text-[13px] font-medium text-[#4A4D52]">
              Размер партии за 1 запрос
            </span>
            <div className="grid grid-cols-4 gap-1.5 rounded-md bg-[#F0F0EC] p-1">
              {BATCH_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, batchSize: size })}
                  className={`rounded px-2 py-1.5 font-mono text-[13px] tabular-nums font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    config.batchSize === size
                      ? 'bg-[#FFFFFF] text-[#18191B] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                      : 'text-[#5A5D62] hover:text-[#18191B]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#ECECE7] pt-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-[#35383C]">
              <input
                type="checkbox"
                checked={config.avoidTransients}
                onChange={(e) =>
                  onChangeConfig({ ...config, avoidTransients: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded accent-[#1F4B43]"
              />
              <span>Убрать резкие транзиенты и острые ударные пики</span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug text-[#35383C]">
              <input
                type="checkbox"
                checked={config.protectSpeechBand}
                onChange={(e) =>
                  onChangeConfig({ ...config, protectSpeechBand: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded accent-[#1F4B43]"
              />
              <span>Защита зоны речи (300–3000 Гц) для комфорта беседы</span>
            </label>
          </div>

          <div className="space-y-2 border-t border-[#ECECE7] pt-4">
            <label htmlFor="brand-note" className="block text-[13px] font-medium text-[#4A4D52]">
              Характер отеля (необязательно)
            </label>
            <textarea
              id="brand-note"
              rows={3}
              value={config.brandNote}
              onChange={(e) => onChangeConfig({ ...config, brandNote: e.target.value })}
              placeholder="Например: спа-курорт у соснового леса, светлый камень, тишина и натуральное дерево"
              className="w-full resize-none rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-2 text-[13px] leading-relaxed text-[#18191B] placeholder:text-[#8E9196] focus:border-[#1F4B43]"
            />
          </div>
        </div>

        <div className="space-y-5 lg:col-span-8">
          <div className="overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E2DC] px-5 py-3.5">
              <div className="flex items-center gap-2 text-[13px] text-[#5A5D62]">
                <span className="font-semibold text-[#18191B]">{activeVariant.label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{charCount} симв.</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{wordCount} слов</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium text-[#18191B] transition-colors hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
                >
                  {savedNotice ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1F4B43]" />
                      <span>Сохранено</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span>В библиотеку</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('md')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-medium text-[#18191B] transition-colors hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
                  aria-label="Скачать промпт в Markdown"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.md</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy('main', promptText)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4B43] px-3.5 py-1.5 text-[13px] font-medium text-[#FFFFFF] transition-colors hover:bg-[#173A34] whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'main' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Скопировать промпт</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre
              data-testid="generated-system-prompt"
              className="max-h-[470px] overflow-y-auto whitespace-pre-wrap break-words bg-[#FAFAF8] p-5 font-mono text-[13px] leading-[1.68] text-[#1D2024]"
            >
              {promptText}
            </pre>
          </div>

          <div className="rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-semibold text-[#18191B]">
                  Пример строки промпта для одного трека в FlowMusic
                </h3>
                <p className="mt-0.5 text-[12px] text-[#6B6E73]">
                  Подставляется напрямую в поле описания стиля/трека ({singleExample.length} симв.)
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('example', singleExample)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D7D0] px-3 py-1.5 text-[12px] font-medium text-[#18191B] hover:bg-[#F5F5F1] whitespace-nowrap cursor-pointer"
              >
                {copiedKey === 'example' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#1F4B43]" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Копировать строку</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-3 rounded-md bg-[#F4F4F0] px-4 py-3 font-mono text-[12.5px] leading-relaxed text-[#25282C]">
              {singleExample}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
