import React from "react";
import { ConcursoArea } from "../types";
import { Chip, StepLabel } from "../ui";

interface Step2AreaProps {
  value?: ConcursoArea;
  onChange: (value: ConcursoArea) => void;
}

const AREA_OPTIONS: ConcursoArea[] = [
  "Policial",
  "Militar",
  "Fiscal",
  "Tribunais",
  "Jurídica",
  "Administrativa",
  "Controle",
  "Educação",
  "Saúde",
  "Bancária",
  "Legislativa",
  "Outra",
  "Ainda não decidi",
];

export const Step2Area: React.FC<Step2AreaProps> = ({
  value,
  onChange,
}) => {
  return (
    <div id="step-2-area" className="w-full">
      <StepLabel>E qual a área?</StepLabel>

      <div className="flex flex-wrap gap-2">
        {AREA_OPTIONS.map((area) => (
          <Chip
            key={area}
            id={`area-chip-${area.toLowerCase().replace(/\s+/g, "-")}`}
            selected={value === area}
            onClick={() => onChange(area)}
          >
            {area}
          </Chip>
        ))}
      </div>
    </div>
  );
};
