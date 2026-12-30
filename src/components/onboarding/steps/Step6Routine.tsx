import React from "react";
import { RoutineType } from "../types";
import { StepLabel } from "../ui";

interface Step6RoutineProps {
  value?: RoutineType;
  onChange: (value: RoutineType) => void;
}

const ROUTINE_OPTIONS: RoutineType[] = [
  "Trabalho em período integral",
  "Trabalho ou estudo meio período",
  "Estudo em período integral",
  "Minha rotina varia",
  "Prefiro informar apenas meus horários",
];

export const Step6Routine: React.FC<Step6RoutineProps> = ({
  value,
  onChange,
}) => {
  return (
    <div id="step-6-routine" className="w-full">
      <StepLabel>Você trabalha ou tem outra atividade além dos estudos?</StepLabel>

      <div className="space-y-2.5">
        {ROUTINE_OPTIONS.map((opt) => {
          const isSelected = value === opt;
          return (
            <button
              key={opt}
              type="button"
              id={`routine-card-${opt.toLowerCase().replace(/\s+/g, "-")}`}
              aria-pressed={isSelected}
              onClick={() => onChange(opt)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                isSelected
                  ? "border-brand bg-brand-soft"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                  isSelected ? "border-brand" : "border-line-strong"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full transition-colors ${
                    isSelected ? "bg-brand" : "bg-transparent"
                  }`}
                />
              </span>
              <span
                className={`text-xs font-semibold ${isSelected ? "text-body" : "text-subtle"}`}
              >
                {opt}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
