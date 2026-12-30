import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

interface StepProcessingProps {
  /** Nome do plano/cargo exibido no primeiro item do checklist. */
  planName?: string;
  /** Quantidade de disciplinas sendo organizadas no plano. */
  disciplinesCount?: number;
  /** True quando o plano realmente terminou de ser criado no banco. */
  workDone?: boolean;
  onFinished?: () => void;
}

const STAGES_COUNT = 6;
const FIRST_STAGE_MS = 2000;
const STAGE_MS = 3600; // 6 etapas ≈ 20s no total
const RADIUS = 30;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const StepProcessing: React.FC<StepProcessingProps> = ({
  planName,
  disciplinesCount = 0,
  workDone = false,
  onFinished,
}) => {
  const [stage, setStage] = useState(0); // 0..6 — quantas etapas já foram concluídas
  const finishedRef = useRef(false);

  useEffect(() => {
    if (stage >= STAGES_COUNT) return;
    const delay = stage === 0 ? FIRST_STAGE_MS : STAGE_MS;
    const timer = setTimeout(() => setStage((s) => s + 1), delay);
    return () => clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage >= STAGES_COUNT && workDone && !finishedRef.current) {
      finishedRef.current = true;
      onFinished?.();
    }
  }, [stage, workDone, onFinished]);

  const items = [
    `Criando seu plano para ${planName?.trim() || "você"}`,
    `Organizando suas ${disciplinesCount} ${
      disciplinesCount === 1 ? "disciplina" : "disciplinas"
    }`,
    "Priorizando o que você menos domina",
    "Salvando sua rotina de estudos",
    "Definindo suas metas semanais",
    "Conferindo os últimos detalhes",
  ];

  const allDone = stage >= STAGES_COUNT && workDone;
  const percent = allDone ? 100 : Math.min(99, Math.round((stage / STAGES_COUNT) * 100));
  const dashOffset = CIRCUMFERENCE * (1 - percent / 100);

  return (
    <div
      id="onboarding-processing-screen"
      className="mx-auto flex w-full max-w-[460px] flex-col items-center justify-center px-4 py-12 text-center"
    >
      <div className="relative mb-6 h-24 w-24">
        <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90">
          <circle cx="40" cy="40" r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="6" />
          <circle
            cx="40"
            cy="40"
            r={RADIUS}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <span className="num-condensed absolute inset-0 flex items-center justify-center text-lg font-bold text-body">
          {percent}%
        </span>
      </div>

      <h2 className="mb-1 text-lg font-bold tracking-tight text-body">Montando seu plano</h2>
      <p className="mb-6 text-xs text-muted">
        {allDone ? "Tudo pronto!" : "Isso leva alguns segundos — montando tudo com cuidado."}
      </p>

      <div className="w-full max-w-sm space-y-2.5 text-left">
        {items.map((label, idx) => {
          const done = allDone || idx < stage;
          const active = !allDone && idx === stage;
          return (
            <div key={label} className="flex items-center gap-2.5">
              <span
                className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-300 ${
                  done
                    ? "border-success bg-success/15 text-success"
                    : active
                    ? "animate-pulse border-brand text-transparent"
                    : "border-line text-transparent"
                }`}
              >
                <Check className="h-2.5 w-2.5" />
              </span>
              <span
                className={`text-xs transition-colors duration-300 ${
                  done ? "font-semibold text-body" : active ? "text-subtle" : "text-muted"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
