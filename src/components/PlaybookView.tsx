import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  DAYPART_SCHEDULE,
  IMPROVEMENT_CHAPTERS,
  QC_CHECKLIST,
} from '../data/promptContent';
import { buildDaypartCurvePoints } from '../utils/promptEngine';
import type { DaypartId } from '../types/music';

interface PlaybookViewProps {
  qcState: Record<string, boolean>;
  onToggleQc: (id: string) => void;
  onResetQc: () => void;
  onApplyDaypartToBatch: (daypart: DaypartId) => void;
}

export function PlaybookView({
  qcState,
  onToggleQc,
  onResetQc,
  onApplyDaypartToBatch,
}: PlaybookViewProps) {
  const [selectedSlotId, setSelectedSlotId] = useState<DaypartId>('sunset');

  const curvePoints = useMemo(() => buildDaypartCurvePoints(), []);
  const selectedSlot =
    DAYPART_SCHEDULE.find((s) => s.id === selectedSlotId) ?? DAYPART_SCHEDULE[0];

  const completedCount = QC_CHECKLIST.filter((item) => qcState[item.id]).length;
  const progressPct = Math.round((completedCount / QC_CHECKLIST.length) * 100);

  // Build crisp SVG polyline coordinates for 24-hour BPM curve
  const chartW = 720;
  const chartH = 190;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const minVal = 65;
  const maxVal = 108;

  const xy = curvePoints.map((pt, idx) => {
    const x = padL + (idx / 23) * plotW;
    const y = padT + plotH - ((pt.bpm - minVal) / (maxVal - minVal)) * plotH;
    return { ...pt, x, y };
  });

  const linePath = xy
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${xy[xy.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xy[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-[#18191B]">
          Сетка вещания и улучшения процесса
        </h1>
        <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-[#5A5D62]">
          Практический план, как системно производить и поддерживать каталог из 300–500+ композиций без выгорания, повторов и жалоб гостей на громкость.
        </p>
      </div>

      {/* Interactive 24h Dayparting Chart */}
      <section className="rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#18191B]">
              Суточная кривая темпа (Dayparting 00:00–23:00)
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6B6E73]">
              Выберите слот времени, чтобы посмотреть целевые параметры и применить их в генераторе.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-md bg-[#F0F0EC] p-1">
            {DAYPART_SCHEDULE.map((slot) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => setSelectedSlotId(slot.id)}
                className={`rounded px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedSlotId === slot.id
                    ? 'bg-[#FFFFFF] text-[#18191B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-[#5A5D62] hover:text-[#18191B]'
                }`}
              >
                {slot.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-auto w-full min-w-[520px]"
            role="img"
            aria-label="График рекомендуемого темпа BPM по часам суток"
          >
            {[70, 80, 90, 100].map((tick) => {
              const y = padT + plotH - ((tick - minVal) / (maxVal - minVal)) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    stroke="#ECECE7"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#7A7D82"
                    fontSize="11"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            <path d={areaPath} fill="#1F4B43" fillOpacity="0.09" />
            <path d={linePath} fill="none" stroke="#1F4B43" strokeWidth="2.2" />

            {xy.map((pt) => {
              const isSelected = pt.slotId === selectedSlotId;
              return (
                <g
                  key={pt.hour}
                  className="cursor-pointer"
                  onClick={() => setSelectedSlotId(pt.slotId)}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 4.2 : 2.2}
                    fill={isSelected ? '#1F4B43' : '#FFFFFF'}
                    stroke="#1F4B43"
                    strokeWidth={isSelected ? 2 : 1.3}
                  />
                  {pt.hour % 3 === 0 && (
                    <text
                      x={pt.x}
                      y={chartH - 8}
                      textAnchor="middle"
                      fill="#7A7D82"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {pt.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-5 grid gap-5 border-t border-[#ECECE7] pt-5 lg:grid-cols-12 lg:items-center">
          <div className="space-y-1.5 lg:col-span-8">
            <p className="font-mono text-[12px] tabular-nums text-[#6B6E73]">
              {selectedSlot.label} · {selectedSlot.timeRange} · {selectedSlot.targetBpmMin}–{selectedSlot.targetBpmMax} BPM · вокал до {selectedSlot.vocalMaxPercent}%
            </p>
            <p className="text-[14px] leading-relaxed text-[#2F3338]">
              {selectedSlot.description}
            </p>
            <p className="text-[12.5px] text-[#5A5D62]">
              Поджанры: {selectedSlot.subgenres.join(' · ')}
            </p>
          </div>
          <div className="flex lg:justify-end lg:col-span-4">
            <button
              type="button"
              onClick={() => onApplyDaypartToBatch(selectedSlot.id)}
              className="inline-flex items-center gap-2 rounded-md bg-[#1F4B43] px-4 py-2.5 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#173A34] whitespace-nowrap cursor-pointer"
            >
              <span>Сгенерировать слот «{selectedSlot.label}»</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 8 Process Improvements + QC Checklist */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <section className="space-y-4 lg:col-span-8">
          <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#18191B]">
            8 способов усовершенствовать процесс
          </h2>
          <div className="divide-y divide-[#E2E2DC] rounded-lg border border-[#E2E2DC] bg-[#FFFFFF]">
            {IMPROVEMENT_CHAPTERS.map((ch) => (
              <article key={ch.number} className="p-5">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[13px] font-medium tabular-nums text-[#1F4B43]">
                    {ch.number}.
                  </span>
                  <h3 className="text-[15.5px] font-semibold text-[#18191B]">
                    {ch.title}
                  </h3>
                </div>
                <p className="mt-2 pl-8 text-[13.5px] leading-relaxed text-[#4A4D52]">
                  {ch.summary}
                </p>
                <ul className="mt-3 space-y-1.5 pl-8 text-[13px] leading-relaxed text-[#35383C]">
                  {ch.actionableSteps.map((step) => (
                    <li key={step} className="list-disc ml-4">
                      {step}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <aside className="rounded-lg border border-[#E2E2DC] bg-[#FFFFFF] p-5 lg:col-span-4 lg:sticky lg:top-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#18191B]">
              Чек-лист отбора (QC)
            </h2>
            <button
              type="button"
              onClick={onResetQc}
              className="inline-flex items-center gap-1 text-[12px] text-[#6B6E73] hover:text-[#18191B] cursor-pointer"
              aria-label="Сбросить чек-лист"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Сбросить</span>
            </button>
          </div>
          <p className="mt-1 text-[12.5px] text-[#6B6E73] tabular-nums">
            Готовность трека к эфиру: {completedCount} из {QC_CHECKLIST.length} ({progressPct}%)
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECECE7]">
            <div
              className="h-full bg-[#1F4B43] transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${completedCount / QC_CHECKLIST.length})` }}
            />
          </div>

          <div className="mt-4 space-y-3">
            {QC_CHECKLIST.map((item) => {
              const checked = Boolean(qcState[item.id]);
              return (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-snug"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleQc(item.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#1F4B43]"
                  />
                  <span>
                    <span className="block text-[11.5px] font-medium text-[#6B6E73]">
                      {item.category}
                    </span>
                    <span className={checked ? 'text-[#7A7D82] line-through' : 'text-[#25282C]'}>
                      {item.text}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
