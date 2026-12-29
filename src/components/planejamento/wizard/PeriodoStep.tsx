import React from "react";
import { CalendarDays } from "lucide-react";

export type PeriodStartMode = "today" | "tomorrow" | "other";
export type PeriodEndMode = "examEve" | "custom" | "none";

interface PeriodoStepProps {
  /** Data da prova do edital (YYYY-MM-DD), quando existir. */
  examDate?: string;
  startMode: PeriodStartMode;
  startDate: string;
  endMode: PeriodEndMode;
  endDate: string;
  onStartModeChange: (mode: PeriodStartMode) => void;
  onStartDateChange: (date: string) => void;
  onEndModeChange: (mode: PeriodEndMode) => void;
  onEndDateChange: (date: string) => void;
}

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export const toDateInputValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;

const parseDate = (value?: string) => {
  if (!value) return null;
  const parts = value.slice(0, 10).split("-");
  if (parts.length !== 3) return null;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return isNaN(date.getTime()) ? null : date;
};

export const formatShortDate = (value?: string) => {
  const date = parseDate(value);
  if (!date) return "—";
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
};

const formatMediumDate = (value?: string) => {
  const date = parseDate(value);
  if (!date) return "—";
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

/** Véspera da prova: um dia antes da data do edital. */
export const examEveDate = (examDate?: string) => {
  const date = parseDate(examDate);
  if (!date) return "";
  date.setDate(date.getDate() - 1);
  return toDateInputValue(date);
};

export const PeriodoStep: React.FC<PeriodoStepProps> = ({
  examDate,
  startMode,
  startDate,
  endMode,
  endDate,
  onStartModeChange,
  onStartDateChange,
  onEndModeChange,
  onEndDateChange,
}) => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const eve = examEveDate(examDate);

  const startOptions: Array<{ mode: PeriodStartMode; title: string; hint: string }> = [
    { mode: "today", title: "Hoje", hint: formatShortDate(toDateInputValue(today)) },
    { mode: "tomorrow", title: "Amanhã", hint: formatShortDate(toDateInputValue(tomorrow)) },
    { mode: "other", title: "Outro dia", hint: "Escolher data" },
  ];

  const endOptions: Array<{
    mode: PeriodEndMode;
    title: string;
    description: string;
    date?: string;
    recommended?: boolean;
  }> = [
    ...(examDate
      ? [
          {
            mode: "examEve" as PeriodEndMode,
            title: "Até a véspera da prova",
            description: "Termina um dia antes, para você chegar descansado",
            date: eve,
            recommended: true,
          },
        ]
      : []),
    {
      mode: "custom" as PeriodEndMode,
      title: "Escolher outra data",
      description: "Por exemplo, para deixar as últimas semanas só para revisão",
      date: endDate,
    },
    {
      mode: "none" as PeriodEndMode,
      title: "Sem data de término",
      description: "O planejamento segue até você encerrar",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-bold text-body">Quando você quer começar?</h4>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {startOptions.map((option) => {
            const active = startMode === option.mode;
            return (
              <div key={option.mode} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => onStartModeChange(option.mode)}
                  className={`w-full cursor-pointer rounded-xl border px-3 py-2.5 text-left transition ${
                    active ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-line-strong"
                  }`}
                >
                  <span className="block text-xs font-bold text-body">{option.title}</span>
                  <span className="block text-[11px] text-muted">{option.hint}</span>
                </button>
                {active && option.mode === "other" && (
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => onStartDateChange(e.target.value)}
                    aria-label="Data de início"
                    className="w-full rounded-xl border border-line-input bg-surface px-2 py-1.5 text-xs font-semibold text-body focus:border-link focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold text-body">Até quando vai o planejamento?</h4>

        {examDate && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-surface-input px-3 py-2.5">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
            <p className="text-xs text-subtle">
              Encontramos sua prova:{" "}
              <strong className="text-body">{formatMediumDate(examDate)}</strong>
            </p>
          </div>
        )}

        <div className="mt-2.5 space-y-2">
          {endOptions.map((option) => {
            const active = endMode === option.mode;
            return (
              <div key={option.mode}>
                <button
                  type="button"
                  onClick={() => onEndModeChange(option.mode)}
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-left transition ${
                    active ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-line-strong"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                      active ? "border-success bg-success" : "border-line-strong"
                    }`}
                  >
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-body">{option.title}</span>
                      {option.recommended && (
                        <span className="rounded bg-success/15 px-1.5 py-0.5 text-[9px] font-bold text-success">
                          Recomendado
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted">{option.description}</span>
                  </span>
                  {option.date && (
                    <span className="num-condensed shrink-0 text-xs font-semibold text-muted">
                      {formatMediumDate(option.date)}
                    </span>
                  )}
                </button>
                {active && option.mode === "custom" && (
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => onEndDateChange(e.target.value)}
                    aria-label="Data de término"
                    className="mt-1.5 w-full rounded-xl border border-line-input bg-surface px-2 py-1.5 text-xs font-semibold text-body focus:border-link focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
