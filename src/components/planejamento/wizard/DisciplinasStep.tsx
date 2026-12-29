import React from "react";
import { Check } from "lucide-react";
import { PASTEL_COLORS } from "../planShared";
import type { DisciplineConfig } from "./types";

export interface WizardDiscipline {
  id: string;
  name: string;
  index: number;
  suggested: boolean;
}

interface DisciplinasStepProps {
  disciplines: WizardDiscipline[];
  config: Record<string, DisciplineConfig>;
  onToggle: (disciplineId: string) => void;
  onSelectSuggested: () => void;
  onSelectAll: () => void;
}

export const DisciplinasStep: React.FC<DisciplinasStepProps> = ({
  disciplines,
  config,
  onToggle,
  onSelectSuggested,
  onSelectAll,
}) => {
  const selectedCount = disciplines.filter((disc) => config[disc.id]?.enabled).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">
          {selectedCount} de {disciplines.length} selecionadas
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSelectSuggested}
            className="cursor-pointer rounded-lg bg-brand-soft px-3 py-1.5 text-[11px] font-bold text-brand transition hover:bg-surface-hover"
          >
            Só as sugeridas
          </button>
          <button
            type="button"
            onClick={onSelectAll}
            className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-[11px] font-bold text-subtle transition hover:border-line-strong hover:text-body"
          >
            Selecionar todas
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {disciplines.map((disc) => {
          const enabled = config[disc.id]?.enabled !== false;
          return (
            <button
              key={disc.id}
              type="button"
              onClick={() => onToggle(disc.id)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                enabled
                  ? "border-brand bg-brand-soft"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: PASTEL_COLORS[disc.index % PASTEL_COLORS.length] }}
              />
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-body">
                {disc.name}
              </span>
              {disc.suggested && (
                <span className="shrink-0 rounded bg-success/15 px-1.5 py-0.5 text-[9px] font-bold text-success">
                  Sugerida
                </span>
              )}
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  enabled ? "border-brand bg-brand text-on-brand" : "border-line-strong"
                }`}
              >
                {enabled && <Check className="h-3 w-3" />}
              </span>
            </button>
          );
        })}
      </div>

      {disciplines.length === 0 && (
        <p className="mt-4 text-xs text-muted">
          Este plano ainda não tem disciplinas. Adicione disciplinas ao edital para montar o
          planejamento.
        </p>
      )}
    </div>
  );
};
