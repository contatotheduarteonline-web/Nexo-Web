import React from "react";
import { WeeklyAvailability } from "../types";
import { Info, Minus, Plus } from "lucide-react";
import { Panel, StepHeading } from "../ui";

interface Step7AvailabilityProps {
  value: WeeklyAvailability;
  onChange: (value: WeeklyAvailability) => void;
}

const DAYS_META: { key: keyof WeeklyAvailability; label: string }[] = [
  { key: "seg", label: "Segunda" },
  { key: "ter", label: "Terça" },
  { key: "qua", label: "Quarta" },
  { key: "qui", label: "Quinta" },
  { key: "sex", label: "Sexta" },
  { key: "sab", label: "Sábado" },
  { key: "dom", label: "Domingo" },
];

const STEP_MINUTES = 30;
const MAX_MINUTES = 16 * 60;

export const Step7Availability: React.FC<Step7AvailabilityProps> = ({
  value,
  onChange,
}) => {
  // Toggle day active state
  const handleToggleDay = (dayKey: keyof WeeklyAvailability) => {
    const current = value[dayKey];
    onChange({
      ...value,
      [dayKey]: {
        ...current,
        enabled: !current.enabled,
        // If enabling and hours/minutes was 0, default to 2h00
        hours: !current.enabled && current.hours === 0 && current.minutes === 0 ? 2 : current.hours,
      },
    });
  };

  // Adjust a day's total time in fixed steps (±30min)
  const handleAdjustDayTime = (
    dayKey: keyof WeeklyAvailability,
    direction: 1 | -1
  ) => {
    const day = value[dayKey];
    const total = Math.max(0, Math.min(MAX_MINUTES, day.hours * 60 + day.minutes + direction * STEP_MINUTES));
    onChange({
      ...value,
      [dayKey]: {
        ...day,
        enabled: total > 0,
        hours: Math.floor(total / 60),
        minutes: total % 60,
      },
    });
  };

  // Format "2h00min" / "0h"
  const formatTime = (hours: number, minutes: number) =>
    minutes > 0 || hours > 0 ? `${hours}h${String(minutes).padStart(2, "0")}min` : "0h";

  // Calculate total weekly minutes
  const totalWeeklyMinutes = DAYS_META.reduce((acc, { key }) => {
    const day = value[key];
    if (!day.enabled) return acc;
    return acc + day.hours * 60 + day.minutes;
  }, 0);

  const formattedWeekly = `${Math.floor(totalWeeklyMinutes / 60)}h${String(
    totalWeeklyMinutes % 60
  ).padStart(2, "0")}`;

  return (
    <div id="step-7-availability" className="w-full">
      <StepHeading
        title="Quais dias e quanto tempo em cada um?"
        subtitle="Seja realista: um plano que cabe na sua semana rende mais do que um plano ideal."
      />

      <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-[var(--info-border)] bg-[var(--info-soft)] p-3">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--info)]" />
        <p className="text-[11px] leading-relaxed text-subtle">
          Quem trabalha em período integral costuma render de 2 a 3h por dia útil e de 3 a 5h nos
          fins de semana.
        </p>
      </div>

      <Panel className="overflow-hidden">
        {DAYS_META.map(({ key, label }, index) => {
          const day = value[key];
          return (
            <div
              key={key}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors ${
                index > 0 ? "border-t border-divider" : ""
              }`}
            >
              <button
                type="button"
                id={`toggle-day-${key}`}
                onClick={() => handleToggleDay(key)}
                className="group flex shrink-0 cursor-pointer items-center gap-2.5"
              >
                <span
                  className={`relative h-5 w-9 rounded-full transition-colors ${
                    day.enabled
                      ? "bg-brand"
                      : "border border-line-strong bg-surface-input group-hover:border-brand"
                  }`}
                >
                  <span
                    className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full shadow transition-all ${
                      day.enabled ? "left-[calc(100%-1.1rem)] bg-on-brand" : "left-0.5 bg-muted"
                    }`}
                  />
                </span>
                <span
                  className={`text-xs font-semibold transition-colors ${
                    day.enabled ? "text-body" : "text-muted"
                  }`}
                >
                  {label}
                </span>
              </button>

              <div
                className={`flex items-center rounded-lg border border-line bg-surface-input px-1 py-1 ${
                  day.enabled ? "" : "opacity-50"
                }`}
              >
                <button
                  type="button"
                  id={`step-down-${key}`}
                  onClick={() => handleAdjustDayTime(key, -1)}
                  disabled={!day.enabled}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-subtle transition-colors hover:bg-surface-hover hover:text-body disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Diminuir tempo de ${label}`}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="num-condensed w-16 text-center text-xs font-bold text-body">
                  {formatTime(day.hours, day.minutes)}
                </span>
                <button
                  type="button"
                  id={`step-up-${key}`}
                  onClick={() => handleAdjustDayTime(key, 1)}
                  disabled={!day.enabled}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-subtle transition-colors hover:bg-surface-hover hover:text-body disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Aumentar tempo de ${label}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </Panel>

      <p className="mt-3 text-xs text-muted">
        Total:{" "}
        <span className="num-condensed font-bold text-[var(--data-metas)]">{formattedWeekly}</span>{" "}
        por semana
      </p>
    </div>
  );
};
