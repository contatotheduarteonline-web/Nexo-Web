import React from "react";
import { PASTEL_COLORS } from "../planShared";
import type { WizardDiscipline } from "./DisciplinasStep";

interface RatingStepProps {
  disciplines: WizardDiscipline[];
  /** Valor de 1 a 5 por disciplina. */
  values: Record<string, number>;
  onChange: (disciplineId: string, value: number) => void;
  labels: string[];
  showHeaders?: boolean;
  groupLabel: string;
}

/**
 * Grade da tabela: o nome da disciplina mantém espaço legível e, em
 * contêineres estreitos (onboarding), as colunas de nível dividem o
 * espaço restante para os rótulos não se sobreporem.
 */
const RATING_GRID =
  "grid grid-cols-[minmax(0,1fr)_repeat(5,minmax(0,74px))] gap-1 px-3 " +
  "@max-[560px]:grid-cols-[minmax(0,2.2fr)_repeat(5,minmax(0,1fr))] @max-[560px]:px-2.5";

/** Tabela de 5 níveis usada nas etapas de Conhecimento e Peso na prova. */
export const RatingStep: React.FC<RatingStepProps> = ({
  disciplines,
  values,
  onChange,
  labels,
  showHeaders = true,
  groupLabel,
}) => {
  if (disciplines.length === 0) {
    return <p className="text-xs text-muted">Selecione as disciplinas na etapa anterior.</p>;
  }

  return (
    <div className="@container rounded-2xl border border-line bg-surface">
      {showHeaders && (
        <div className={`${RATING_GRID} items-end border-b border-line py-2`}>
          <span className="min-w-0 truncate text-[10px] font-bold uppercase tracking-wide text-muted">
            Disciplina
          </span>
          {labels.map((label) => (
            <span
              key={label}
              className="min-w-0 break-words text-center text-[10px] font-semibold leading-tight text-muted"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="divide-y divide-divider">
        {disciplines.map((disc) => {
          const value = values[disc.id] ?? 3;
          return (
            <div key={disc.id} className={`${RATING_GRID} items-center py-2.5`}>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-4 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: PASTEL_COLORS[disc.index % PASTEL_COLORS.length] }}
                />
                <span className="min-w-0 break-words text-xs font-semibold leading-snug text-body">
                  {disc.name}
                </span>
              </span>

              {labels.map((label, index) => {
                const level = index + 1;
                const active = value === level;
                return (
                  <span key={label} className="flex justify-center">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`${disc.name}: ${label}`}
                      onClick={() => onChange(disc.id, level)}
                      className={`flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-2 transition ${
                        active ? "border-success bg-success" : "border-line-strong hover:border-success"
                      }`}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </button>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>

      <span className="sr-only">{groupLabel}</span>
    </div>
  );
};
