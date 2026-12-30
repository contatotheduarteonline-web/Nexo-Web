import React, { useMemo } from "react";
import { DisciplineDraftItem, DisciplineWeightLevel } from "../types";
import { RatingStep } from "../../planejamento/wizard/RatingStep";
import { IMPORTANCE_LABELS } from "../../planejamento/wizard/types";
import { PASTEL_COLORS } from "../../planejamento/planShared";
import { knowledgeToNumber, numberToWeight, weightToNumber } from "../scales";
import { Panel, StepHeading } from "../ui";

interface Step8bWeightsProps {
  disciplines: DisciplineDraftItem[];
  skipped?: boolean;
  onChangeLevel: (disciplineId: string, level: DisciplineWeightLevel) => void;
  onChangeKnowledgeLevel: (disciplineId: string, level: import("../types").KnowledgeLevel) => void;
  onSkip: () => void;
}

/**
 * Peso na prova — mesma tabela de 5 níveis da etapa "Peso na prova" do
 * Planejamento, com a distribuição resultante ao lado.
 */
export const Step8bWeights: React.FC<Step8bWeightsProps> = ({
  disciplines = [],
  skipped = false,
  onChangeLevel,
  onSkip,
}) => {
  const rows = useMemo(
    () =>
      disciplines.map((disc, index) => ({
        id: disc.id,
        name: disc.name,
        index,
        suggested: false,
      })),
    [disciplines]
  );

  const values = useMemo(
    () =>
      Object.fromEntries(
        disciplines.map((disc) => [disc.id, weightToNumber(disc.weightLevel)])
      ) as Record<string, number>,
    [disciplines]
  );

  // Distribuição percentual: mesma fórmula do Planejamento (importância × (6 − conhecimento))
  const distribution = useMemo(() => {
    const scored = disciplines.map((disc, index) => {
      const importance = weightToNumber(disc.weightLevel);
      const knowledge = knowledgeToNumber(disc.knowledgeLevel);
      return { id: disc.id, name: disc.name, index, score: importance * (6 - knowledge) };
    });
    const total = scored.reduce((acc, d) => acc + d.score, 0) || 1;
    return scored
      .map((d) => ({ ...d, percentage: Math.round((d.score / total) * 100) }))
      .sort((a, b) => b.percentage - a.percentage);
  }, [disciplines]);

  if (disciplines.length === 0) {
    return (
      <div id="step-8b-weights" className="w-full">
        <StepHeading
          title="Quanto cada disciplina pesa na prova?"
          subtitle="Consulte o edital ou provas anteriores. Na dúvida, pule esta etapa."
        />
        <Panel className="p-3.5">
          <p className="text-xs text-muted">
            Escolha as disciplinas na etapa Prioridades para definir os pesos.
          </p>
        </Panel>
      </div>
    );
  }

  return (
    <div id="step-8b-weights" className="w-full">
      <StepHeading
        title="Quanto cada disciplina pesa na prova?"
        subtitle="Consulte o edital ou provas anteriores. Na dúvida, pule esta etapa."
      />

      <RatingStep
        disciplines={rows}
        values={values}
        onChange={(disciplineId, value) => onChangeLevel(disciplineId, numberToWeight(value))}
        labels={IMPORTANCE_LABELS}
        showHeaders={false}
        groupLabel="Quanto cada disciplina pesa na prova"
      />

      <Panel className="mt-3 p-3.5">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted">
          Divisão do seu tempo
        </h4>
        <div className="mt-2 space-y-1.5">
          {distribution.map((item) => (
            <div key={item.id} className="flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: PASTEL_COLORS[item.index % PASTEL_COLORS.length] }}
              />
              <span className="min-w-0 flex-1 truncate text-xs text-body">{item.name}</span>
              <span className="num-condensed shrink-0 text-xs font-bold text-heading">
                {item.percentage}%
              </span>
            </div>
          ))}
        </div>
      </Panel>

      {skipped ? (
        <p className="mt-3 text-[11px] text-muted">
          Pesos pulados — usaremos os pesos do edital e o seu nível de conhecimento.
        </p>
      ) : (
        <button
          type="button"
          id="btn-skip-weights"
          onClick={onSkip}
          className="mt-3 cursor-pointer text-xs font-semibold text-brand transition-colors hover:text-brand-hover"
        >
          Não sei os pesos — pular esta etapa
        </button>
      )}
    </div>
  );
};
