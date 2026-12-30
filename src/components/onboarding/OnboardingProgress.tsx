import React from "react";

interface OnboardingProgressProps {
  currentStep: number; // 0 = welcome, 1..8 = etapas (4/5 = Rotina, 6/7 = Prioridades)
}

const SECTIONS = ["Objetivo", "Concurso", "Momento", "Rotina", "Prioridades", "Início"];

// Mapeia a etapa atual para o segmento da barra (Rotina e Prioridades cobrem 2 etapas cada)
const SECTION_OF_STEP: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 4, 6: 5, 7: 5, 8: 6 };

export const OnboardingProgress: React.FC<OnboardingProgressProps> = ({
  currentStep,
}) => {
  // Welcome screen has no visible progress yet
  if (currentStep <= 0) return null;

  const section = SECTION_OF_STEP[currentStep] ?? currentStep;

  return (
    <div
      id="onboarding-progress-bar-container"
      className="relative z-10 mx-auto w-full max-w-[460px] px-4"
    >
      <div className="flex items-stretch border-b border-line">
        {SECTIONS.map((label, idx) => {
          const seg = idx + 1;
          const done = section > seg;
          const active = section === seg;
          return (
            <span
              key={label}
              className={`-mb-px flex-1 border-b-2 pb-2 text-center text-[11px] leading-none transition-colors ${
                active
                  ? "border-brand font-semibold text-body"
                  : done
                  ? "border-transparent text-subtle"
                  : "border-transparent text-muted"
              }`}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
};
