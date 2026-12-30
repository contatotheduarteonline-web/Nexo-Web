import React from "react";
import { StartDateOption } from "../types";
import { Check, Calendar as CalendarIcon } from "lucide-react";
import { StepHeading, inputClass } from "../ui";

interface Step11StartDateProps {
  value?: StartDateOption;
  customDate?: string;
  onChangeOption: (opt: StartDateOption) => void;
  onChangeCustomDate: (date: string) => void;
}

export const Step11StartDate: React.FC<Step11StartDateProps> = ({
  value,
  customDate = "",
  onChangeOption,
  onChangeCustomDate,
}) => {
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  const formatDisplay = (d: Date) =>
    d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

  const todayFormatted = formatDisplay(today);
  const tomorrowFormatted = formatDisplay(tomorrow);
  const todayIso = today.toISOString().split("T")[0];

  const options: { id: StartDateOption; title: string; description: string }[] = [
    { id: "hoje", title: "Hoje", description: todayFormatted },
    { id: "amanha", title: "Amanhã", description: tomorrowFormatted },
    {
      id: "custom",
      title: "Escolher outra data",
      description: "Definir uma data futura personalizada",
    },
  ];

  return (
    <div id="step-11-start-date" className="w-full">
      <StepHeading title="Quando você quer começar?" />

      <div className="space-y-2.5">
        {options.map((opt) => {
          const isSelected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              id={
                opt.id === "hoje"
                  ? "btn-start-today"
                  : opt.id === "amanha"
                  ? "btn-start-tomorrow"
                  : "btn-start-custom"
              }
              aria-pressed={isSelected}
              onClick={() => onChangeOption(opt.id)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                isSelected
                  ? "border-brand bg-brand-soft"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-body">{opt.title}</span>
                <span className="mt-0.5 block text-[11px] capitalize text-muted">
                  {opt.description}
                </span>
              </span>
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  isSelected ? "border-brand bg-brand text-on-brand" : "border-line-strong"
                }`}
              >
                {isSelected && <Check className="h-2.5 w-2.5" />}
              </span>
            </button>
          );
        })}
      </div>

      {value === "custom" && (
        <div className="mt-3">
          <label
            htmlFor="input-start-date-custom"
            className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted"
          >
            Data de início
          </label>
          <div className="relative">
            <input
              id="input-start-date-custom"
              type="date"
              min={todayIso}
              value={customDate}
              onChange={(e) => onChangeCustomDate(e.target.value)}
              className={`${inputClass} pr-9`}
              autoFocus
            />
            <CalendarIcon className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          </div>
        </div>
      )}
    </div>
  );
};
