import React from "react";
import { Minus, Plus } from "lucide-react";
import { WIZARD_DAYS } from "./types";

interface RotinaStepProps {
  dayEnabled: Record<string, boolean>;
  /** Horas decimais por dia. */
  dailyAvailability: Record<string, number>;
  onToggleDay: (dayKey: string, enabled: boolean) => void;
  /** Recebe o novo total do dia em minutos. */
  onChangeDay: (dayKey: string, minutes: number) => void;
  minSessionMinutes: number;
  maxSessionMinutes: number;
  onMinSessionChange: (value: number) => void;
  onMaxSessionChange: (value: number) => void;
  totalWeeklyMinutes: number;
}

const MIN_OPTIONS = [
  { label: "30min", value: 30 },
  { label: "45min", value: 45 },
  { label: "1h", value: 60 },
  { label: "1h30min", value: 90 },
  { label: "2h", value: 120 },
];

const MAX_OPTIONS = [
  { label: "1h", value: 60 },
  { label: "1h30min", value: 90 },
  { label: "2h", value: 120 },
  { label: "2h30min", value: 150 },
  { label: "3h", value: 180 },
];

const TIME_STEP_MINUTES = 30;

const formatDayMinutes = (minutes: number) => {
  const safe = Math.max(0, minutes);
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  if (safe === 0) return "0h";
  if (rest === 0) return `${hours}h`;
  return `${hours}h${rest}min`;
};

export const RotinaStep: React.FC<RotinaStepProps> = ({
  dayEnabled,
  dailyAvailability,
  onToggleDay,
  onChangeDay,
  minSessionMinutes,
  maxSessionMinutes,
  onMinSessionChange,
  onMaxSessionChange,
  totalWeeklyMinutes,
}) => (
  <div className="space-y-6">
    <div>
      <h4 className="text-sm font-bold text-body">Quanto tempo você tem em cada dia?</h4>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {WIZARD_DAYS.map((day) => {
          const enabled = dayEnabled[day.key] !== false;
          const minutes = Math.round((Number(dailyAvailability[day.key]) || 0) * 60);

          return (
            <div
              key={day.key}
              className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2"
            >
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={day.label}
                onClick={() => onToggleDay(day.key, !enabled)}
                className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition ${
                  enabled ? "bg-success" : "bg-surface-hover"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                    enabled ? "left-[18px]" : "left-0.5"
                  }`}
                />
              </button>

              <span
                className={`w-16 shrink-0 text-xs font-semibold ${
                  enabled ? "text-body" : "text-muted"
                }`}
              >
                {day.label}
              </span>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Diminuir ${day.label}`}
                  onClick={() => onChangeDay(day.key, Math.max(0, minutes - TIME_STEP_MINUTES))}
                  disabled={!enabled}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-line text-subtle transition hover:border-line-strong hover:text-body disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="num-condensed w-16 text-center text-xs font-bold text-body">
                  {enabled ? formatDayMinutes(minutes) : "0h"}
                </span>
                <button
                  type="button"
                  aria-label={`Aumentar ${day.label}`}
                  onClick={() => onChangeDay(day.key, Math.min(16 * 60, minutes + TIME_STEP_MINUTES))}
                  disabled={!enabled}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-line text-subtle transition hover:border-line-strong hover:text-body disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-end rounded-xl border border-line bg-surface-input px-3 py-2">
        <span className="text-xs font-semibold text-muted">Total na semana</span>
        <span className="num-condensed ml-3 text-sm font-bold text-body">
          {formatDayMinutes(totalWeeklyMinutes)}
        </span>
      </div>
    </div>

    <div className="border-t border-line pt-5">
      <h4 className="text-sm font-bold text-body">De quanto tempo é cada sessão de estudo?</h4>
      <p className="mt-0.5 text-xs text-muted">Duração mínima e máxima de cada bloco de estudo.</p>

      <div className="mt-3 flex items-center gap-2">
        <select
          value={minSessionMinutes}
          onChange={(e) => onMinSessionChange(Number(e.target.value))}
          aria-label="Duração mínima da sessão"
          className="cursor-pointer rounded-xl border border-line-input bg-surface px-3 py-2 text-xs font-semibold text-body focus:border-link focus:outline-none"
        >
          {MIN_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted">a</span>
        <select
          value={maxSessionMinutes}
          onChange={(e) => onMaxSessionChange(Number(e.target.value))}
          aria-label="Duração máxima da sessão"
          className="cursor-pointer rounded-xl border border-line-input bg-surface px-3 py-2 text-xs font-semibold text-body focus:border-link focus:outline-none"
        >
          {MAX_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-2 text-[11px] text-muted">
        💡 Sugestão do Nexo: de <strong className="text-body">45min</strong> a{" "}
        <strong className="text-body">1h30min</strong>
      </p>
    </div>
  </div>
);
