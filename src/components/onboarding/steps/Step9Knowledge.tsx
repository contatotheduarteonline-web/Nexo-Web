import React, { useMemo } from "react";
import { DisciplineDraftItem, DisciplineWeightLevel, KnowledgeLevel } from "../types";
import { RatingStep } from "../../planejamento/wizard/RatingStep";
import { KNOWLEDGE_LABELS } from "../../planejamento/wizard/types";
import { knowledgeToNumber, numberToKnowledge } from "../scales";
import { StepHeading } from "../ui";

interface Step9KnowledgeProps {
  disciplines: DisciplineDraftItem[];
  onChangeLevel: (disciplineId: string, level: KnowledgeLevel) => void;
}

/**
 * Conhecimento por disciplina — mesma tabela de 5 níveis usada na etapa
 * "Conhecimento" do Planejamento.
 */
export const Step9Knowledge: React.FC<Step9KnowledgeProps> = ({
  disciplines,
  onChangeLevel,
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
        disciplines.map((disc) => [disc.id, knowledgeToNumber(disc.knowledgeLevel)])
      ) as Record<string, number>,
    [disciplines]
  );

  return (
    <div id="step-9-knowledge" className="w-full">
      <StepHeading
        title="Marque onde você está em cada disciplina"
        subtitle="Opcional — dá para marcar depois."
      />

      <RatingStep
        disciplines={rows}
        values={values}
        onChange={(disciplineId, value) =>
          onChangeLevel(disciplineId, numberToKnowledge(value))
        }
        labels={KNOWLEDGE_LABELS}
        groupLabel="Quanto você já conhece de cada disciplina"
      />
    </div>
  );
};
