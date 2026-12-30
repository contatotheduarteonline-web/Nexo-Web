import React from "react";
import { ObjectiveType } from "../types";
import { ChoiceCard, StepHeading } from "../ui";

interface Step1ObjectiveProps {
  value?: ObjectiveType;
  onChange: (value: ObjectiveType) => void;
}

const OBJECTIVE_OPTIONS: { id: ObjectiveType; label: string; description: string }[] = [
  { id: "Concurso Público", label: "Concursos Públicos", description: "Federal, estadual e municipal" },
  { id: "OAB", label: "OAB", description: "Exame da Ordem" },
  { id: "ENEM", label: "ENEM", description: "ENEM e vestibulares" },
  { id: "Vestibular", label: "Faculdade", description: "Disciplinas da graduação" },
  { id: "Certificação", label: "Certificação", description: "Certificações, idiomas e outros" },
  { id: "Outro", label: "Outro", description: "Outros objetivos de estudo" },
];

export const Step1Objective: React.FC<Step1ObjectiveProps> = ({
  value,
  onChange,
}) => {
  return (
    <div id="step-1-objective" className="w-full">
      <StepHeading
        title="Para o que você está estudando?"
        subtitle="Escolha o seu principal objetivo agora. Dá para criar outros planos depois."
      />

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {OBJECTIVE_OPTIONS.map((opt) => (
          <ChoiceCard
            key={opt.id}
            id={`objective-card-${opt.id.toLowerCase().replace(/\s+/g, "-")}`}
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
