import React from "react";
import type { PlanningMode } from "../../../types";

interface FormatoStepProps {
  planningMode: PlanningMode;
  onPlanningModeChange: (mode: PlanningMode) => void;
  topicSelection: "suggested" | "manual";
  onTopicSelectionChange: (value: "suggested" | "manual") => void;
}

const CycleIllustration: React.FC = () => (
  <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
    <circle cx="32" cy="32" r="20" fill="none" stroke="#2ED3A6" strokeWidth="10" strokeDasharray="42 84" />
    <circle
      cx="32"
      cy="32"
      r="20"
      fill="none"
      stroke="#F4B544"
      strokeWidth="10"
      strokeDasharray="26 100"
      strokeDashoffset="-42"
    />
    <circle
      cx="32"
      cy="32"
      r="20"
      fill="none"
      stroke="#22C55E"
      strokeWidth="10"
      strokeDasharray="26 100"
      strokeDashoffset="-68"
    />
  </svg>
);

const WeekIllustration: React.FC = () => {
  const colors = ["#F16D75", "#2ED3A6", "#22C55E", "#F4B544", "#C4B5FD", "#58A6FF"];
  return (
    <div className="grid h-14 w-14 grid-cols-4 grid-rows-3 gap-1" aria-hidden>
      {Array.from({ length: 12 }).map((_, index) => (
        <span
          key={index}
          className="rounded-[3px]"
          style={{ backgroundColor: index < 9 ? colors[index % colors.length] : "#2A3A52" }}
        />
      ))}
    </div>
  );
};

const OptionCard: React.FC<{
  active: boolean;
  onClick: () => void;
  title: string;
  description: string;
  badge: string;
  illustration: React.ReactNode;
}> = ({ active, onClick, title, description, badge, illustration }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition ${
      active
        ? "border-brand bg-brand-soft"
        : "border-line bg-surface hover:border-line-strong"
    }`}
  >
    <span className="flex h-20 w-full items-center justify-center rounded-xl bg-surface-input">
      {illustration}
    </span>
    <span className="mt-3 flex w-full items-center justify-between gap-2">
      <span className="text-sm font-bold text-body">{title}</span>
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
          active ? "border-success bg-success" : "border-line-strong"
        }`}
      >
        {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
      </span>
    </span>
    <span className="mt-1.5 text-xs leading-relaxed text-muted">{description}</span>
    <span className="mt-2.5 rounded-md bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">
      {badge}
    </span>
  </button>
);

export const FormatoStep: React.FC<FormatoStepProps> = ({
  planningMode,
  onPlanningModeChange,
  topicSelection,
  onTopicSelectionChange,
}) => (
  <div className="space-y-6">
    <div className="grid gap-3 sm:grid-cols-2">
      <OptionCard
        active={planningMode === "CYCLE"}
        onClick={() => onPlanningModeChange("CYCLE")}
        title="Ciclo de estudos"
        description="As disciplinas se revezam numa ordem fixa, sem depender do dia. Rendeu menos hoje? O ciclo continua de onde parou."
        badge="Para rotina imprevisível"
        illustration={<CycleIllustration />}
      />
      <OptionCard
        active={planningMode === "WEEKLY"}
        onClick={() => onPlanningModeChange("WEEKLY")}
        title="Quadro semanal"
        description="Cada dia tem suas disciplinas e sua carga de horas. Você abre o dia e já sabe exatamente o que estudar."
        badge="Para rotina fixa"
        illustration={<WeekIllustration />}
      />
    </div>

    <div>
      <h4 className="text-sm font-bold text-body">Como escolher os assuntos de cada sessão de estudo?</h4>
      <p className="mt-0.5 text-xs text-muted">
        Dá para trocar a qualquer momento nas configurações do plano.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {[
          {
            value: "suggested" as const,
            title: "O Nexo sugere",
            description: "Seguimos a ordem do seu edital.",
            recommended: true,
          },
          {
            value: "manual" as const,
            title: "Eu escolho",
            description: "Você define o assunto na hora de estudar.",
            recommended: false,
          },
        ].map((option) => {
          const active = topicSelection === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onTopicSelectionChange(option.value)}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                active ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                  active ? "border-success bg-success" : "border-line-strong"
                }`}
              >
                {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-body">{option.title}</span>
                  {option.recommended && (
                    <span className="rounded bg-success/15 px-1.5 py-0.5 text-[9px] font-bold text-success">
                      Recomendado
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-[11px] text-muted">{option.description}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);
