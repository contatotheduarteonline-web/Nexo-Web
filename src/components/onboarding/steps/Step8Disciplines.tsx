import React, { useState } from "react";
import { DisciplineDraftItem } from "../types";
import { Check, Plus, X } from "lucide-react";
import { Panel, StepHeading, inputClass } from "../ui";

interface CatalogDisciplineOption {
  id: string;
  name: string;
  recommended: boolean;
  color: string;
}

interface Step8DisciplinesProps {
  disciplines: DisciplineDraftItem[];
  catalogDisciplines: CatalogDisciplineOption[];
  onToggleCatalogDiscipline: (item: CatalogDisciplineOption) => void;
  onAddDiscipline: (name: string) => void;
  onRemoveDiscipline: (id: string) => void;
}

export const Step8Disciplines: React.FC<Step8DisciplinesProps> = ({
  disciplines = [],
  catalogDisciplines = [],
  onToggleCatalogDiscipline,
  onAddDiscipline,
  onRemoveDiscipline,
}) => {
  const [inputValue, setInputValue] = useState("");

  const selectedIds = new Set(disciplines.map((d) => d.id));
  const selectedCount = disciplines.length;
  const customDisciplines = disciplines.filter(
    (d) => !catalogDisciplines.some((c) => c.id === d.id)
  );

  const handleAdd = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    onAddDiscipline(trimmed);
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div id="step-8-disciplines" className="w-full">
      <StepHeading
        title="Com quais disciplinas você quer começar?"
        subtitle="Escolha as disciplinas que entram no seu plano agora."
      />

      <div className="mb-3 rounded-xl border border-line bg-surface-input px-3.5 py-2 text-xs text-muted">
        <span className="num-condensed font-bold text-body">{selectedCount}</span> de{" "}
        <span className="num-condensed font-bold text-body">
          {catalogDisciplines.length + customDisciplines.length}
        </span>{" "}
        selecionadas
      </div>

      {catalogDisciplines.length > 0 && (
        <div className="mb-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted">
            Disciplinas do edital
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {catalogDisciplines.map((disc) => {
              const isSelected = selectedIds.has(disc.id);
              return (
                <button
                  key={disc.id}
                  type="button"
                  id={`discipline-card-${disc.id}`}
                  aria-pressed={isSelected}
                  onClick={() => onToggleCatalogDiscipline(disc)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface hover:border-line-strong"
                  }`}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: disc.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-body">
                    {disc.name}
                  </span>
                  {disc.recommended && (
                    <span className="shrink-0 rounded bg-success/15 px-1.5 py-0.5 text-[9px] font-bold text-success">
                      Recomendada
                    </span>
                  )}
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      isSelected ? "border-brand bg-brand text-on-brand" : "border-line-strong"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Panel className="space-y-3 p-3.5">
        <div className="flex gap-2">
          <input
            id="input-new-discipline"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              catalogDisciplines.length > 0
                ? "Adicionar outra disciplina manualmente..."
                : "Nome da disciplina (ex: Português, Direito Constitucional...)"
            }
            className={inputClass}
          />
          <button
            type="button"
            id="btn-add-discipline"
            onClick={handleAdd}
            disabled={!inputValue.trim()}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-on-brand transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-surface-hover disabled:text-muted"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Adicionar</span>
          </button>
        </div>

        {customDisciplines.length > 0 ? (
          <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto pr-1">
            {customDisciplines.map((disc) => (
              <span
                key={disc.id}
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface-input px-2.5 py-1.5 text-xs font-medium text-body"
              >
                <span>{disc.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveDiscipline(disc.id)}
                  className="cursor-pointer rounded p-0.5 text-muted transition-colors hover:text-error"
                  title="Remover matéria"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[11px] italic text-muted">
            {catalogDisciplines.length > 0
              ? "Você também pode adicionar disciplinas extras manualmente."
              : "Selecione um edital na etapa Concurso ou adicione as disciplinas manualmente."}
          </p>
        )}
      </Panel>
    </div>
  );
};
