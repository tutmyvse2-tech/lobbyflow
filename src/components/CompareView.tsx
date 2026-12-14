import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/media';
import {
  COMPARISON_ROWS,
  ORIGINAL_SUNO_PROMPT,
  ORIGINAL_SUNO_PROMPT_EN,
} from '../data/promptContent';
import { buildSystemPrompt } from '../utils/promptEngine';
import { copyToClipboard } from '../utils/clipboard';
import type { HotelZone, PromptConfig, PromptLanguage } from '../types/music';

interface CompareViewProps {
  config: PromptConfig;
  onApplyZoneToBatch: (zone: HotelZone) => void;
}

const ZONE_CARDS: Array<{
  zone: HotelZone;
  title: string;
  bpm: string;
  desc: string;
  image: string;
  alt: string;
}> = [
  {
    zone: 'reception',
    title: 'Ресепшн и лобби',
    bpm: '72–88 BPM · -16 LUFS',
    desc: 'Тёплый акустический эмбиент, felt piano и мягкий Rhodes. Формирует спокойное первое впечатление при заселении.',
    image: MEDIA_ASSETS.receptionDawn,
    alt: 'Минималистичная стойка ресепшн бутик-отеля в утреннем свете',
  },
  {
    zone: 'restaurant',
    title: 'Ресторан и завтраки',
    bpm: '88–104 BPM · -14 LUFS',
    desc: 'Органичный чилаут, деликатная босса и акустическая гитара с чистой серединой, не мешающей разговору за столиком.',
    image: MEDIA_ASSETS.restaurantBistro,
    alt: 'Светлый зал ресторана отеля с дубовыми столами и зеленью',
  },
  {
    zone: 'night_bar',
    title: 'Ночной лаунж и бар',
    bpm: '84–96 BPM · -14 LUFS',
    desc: 'Глубокий даунтемпо, бархатный бас и тёплые аналоговые пэды без резких ударных для позднего вечера.',
    image: MEDIA_ASSETS.nightLounge,
    alt: 'Вечерний лаунж-бар отеля с тёплым светом ламп и тёмным деревом',
  },
];

export function CompareView({ config, onApplyZoneToBatch }: CompareViewProps) {
  const [promptLang, setPromptLang] = useState<PromptLanguage>(config.language);
  const [copied, setCopied] = useState(false);

  const originalPrompt =
    promptLang === 'en' ? ORIGINAL_SUNO_PROMPT_EN : ORIGINAL_SUNO_PROMPT;

  const adaptedPrompt = useMemo(
    () => buildSystemPrompt({ ...config, variantId: 'master', language: promptLang }),
    [config, promptLang]
  );

  const handleCopy = async () => {
    const ok = await copyToClipboard(adaptedPrompt);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-[#18191B]">
            Разбор изменений: Suno → FlowMusic
          </h1>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-[#5A5D62]">
            Исходный промпт создан для одиночных песен с текстом. Ниже показано, как он переработан для пакетного производства сотен фоновых композиций для отельного эфира.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 self-start rounded-lg bg-[#ECECE7] p-1 shrink-0 sm:self-end"
          role="group"
          aria-label="Язык промптов в сравнении"
        >
          {(['ru', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              aria-pressed={promptLang === lang}
              onClick={() => setPromptLang(lang)}
              className={`rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                promptLang === lang
                  ? 'bg-[#FFFFFF] text-[#18191B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-[#55585D] hover:text-[#18191B]'
              }`}
            >
              {lang === 'ru' ? 'Русский' : 'English'}
            </button>
          ))}
        </div>
      </div>

      {/* Side-by-Side Prompts */}
      <section className="grid gap-5 lg:grid-cols-2 items-stretch">
        <div className="flex flex-col overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]">
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E2DC] px-5 py-3.5">
            <span className="text-[13px] font-semibold text-[#5A5D62]">
              Исходный промпт (Suno · тексты песен)
            </span>
            <span className="font-mono text-[12px] tabular-nums text-[#7A7D82] whitespace-nowrap shrink-0">
              {originalPrompt.length} симв.
            </span>
          </div>
          <pre
            data-testid="compare-original-prompt"
            className="flex-1 max-h-[380px] overflow-y-auto whitespace-pre-wrap break-words bg-[#F8F8F5] p-5 font-mono text-[12.5px] leading-[1.65] text-[#4A4D52]"
          >
            {originalPrompt}
          </pre>
        </div>

        <div className="flex flex-col overflow-hidden rounded-lg border border-[#1F4B43]/30 bg-[#FFFFFF]">
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E2DC] px-5 py-3.5">
            <span className="text-[13px] font-semibold text-[#1F4B43]">
              Адаптированный мастер-промпт (FlowMusic)
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1F4B43] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Скопировать</span>
                </>
              )}
            </button>
          </div>
          <pre
            data-testid="compare-adapted-prompt"
            className="flex-1 max-h-[380px] overflow-y-auto whitespace-pre-wrap break-words bg-[#FAFAF8] p-5 font-mono text-[12.5px] leading-[1.65] text-[#1D2024]"
          >
            {adaptedPrompt}
          </pre>
        </div>
      </section>

      {/* Comparison Matrix */}
      <section className="overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]">
        <div className="border-b border-[#E2E2DC] px-5 py-4">
          <h2 className="text-[16px] font-semibold text-[#18191B]">
            Что именно изменилось и зачем
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E2DC] bg-[#FAFAF8] text-[12px] font-medium text-[#6B6E73]">
                <th className="w-[18%] px-5 py-3">Аспект</th>
                <th className="w-[27%] px-5 py-3">Было (Suno)</th>
                <th className="w-[29%] px-5 py-3">Стало (FlowMusic)</th>
                <th className="w-[26%] px-5 py-3">Польза для отеля</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECE7] text-[13px] leading-relaxed">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.aspect} className="align-top">
                  <td className="px-5 py-3.5 font-semibold text-[#18191B]">
                    {row.aspect}
                  </td>
                  <td className="px-5 py-3.5 text-[#5A5D62]">{row.sunoOriginal}</td>
                  <td className="px-5 py-3.5 text-[#18191B]">{row.flowMusicAdapted}</td>
                  <td className="px-5 py-3.5 text-[#3B4046]">{row.whyItMatters}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Hospitality Acoustic Zones */}
      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#18191B]">
          Звуковые профили пространств отеля
        </h2>
        <div className="grid gap-5 md:grid-cols-3 items-stretch">
          {ZONE_CARDS.map((card) => (
            <article
              key={card.zone}
              className="flex flex-col overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECECE7]">
                <img
                  src={card.image}
                  alt={card.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="font-mono text-[12px] tabular-nums text-[#6B6E73]">
                  {card.bpm}
                </p>
                <h3 className="mt-1.5 text-[16px] font-semibold text-[#18191B]">
                  {card.title}
                </h3>
                <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-[#5A5D62]">
                  {card.desc}
                </p>
                <button
                  type="button"
                  onClick={() => onApplyZoneToBatch(card.zone)}
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1F4B43] hover:underline cursor-pointer self-start"
                >
                  <span>Открыть в генераторе</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
