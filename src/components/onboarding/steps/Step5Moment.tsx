import React from "react";
import { PreparationMoment } from "../types";
import { ChoiceCard, StepHeading } from "../ui";

interface Step5MomentProps {
  value?: PreparationMoment;
  onChange: (value: PreparationMoment) => void;
}

const MOMENT_OPTIONS: { id: PreparationMoment; label: string; description: string }[] = [
  { id: "Estou começando agora", label: "Estou começando agora", description: "Ainda não estudei as matérias" },
  { id: "Já estudo algumas matérias", label: "Já estudei algumas matérias", description: "Estou no meio do caminho" },
  { id: "Já tenho uma preparação avançada", label: "Já tenho uma preparação avançada", description: "Falta pouco para a prova" },
];

export const Step5Moment: React.FC<Step5MomentProps> = ({
  value,
  onChange,
}) => {
  return (
    <div id="step-5-moment" className="w-full">
      <StepHeading
        title="Em que momento dos estudos você está?"
        subtitle="Assim o plano não te faz recomeçar o que você já viu."
      />

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {MOMENT_OPTIONS.map((opt) => (
          <ChoiceCard
            key={opt.id}
            id={`moment-card-${opt.id.toLowerCase().replace(/\s+/g, "-")}`}
            selected={value === opt.id}
            onClick={() => onChange(opt.id)}
            label={opt.label}
            description={opt.description}
          />
        ))}
      </div>
    </div>
  );
};
