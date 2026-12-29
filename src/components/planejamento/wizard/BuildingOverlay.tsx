import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";

interface BuildingOverlayProps {
  disciplineCount: number;
  weeklyLabel: string;
  minSessionMinutes: number;
  maxSessionMinutes: number;
  onComplete: () => void;
}

const STEP_INTERVAL_MS = 260;

/** Tela "Montando seu planejamento" exibida ao concluir o wizard. */
export const BuildingOverlay: React.FC<BuildingOverlayProps> = ({
  disciplineCount,
  weeklyLabel,
  minSessionMinutes,
  maxSessionMinutes,
  onComplete,
}) => {
  const items = [
    "Pesando importância e o que você já domina",
    `Dividindo o conteúdo em sessões de ${minSessionMinutes}min a ${maxSessionMinutes}min`,
    "Encaixando as sessões nos seus dias da semana",
    "Reservando o tempo de cada disciplina",
    "Conferindo se tudo cabe no seu tempo",
  ];
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (done >= items.length) {
      const timer = setTimeout(onComplete, 420);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setDone((prev) => prev + 1), STEP_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [done, items.length, onComplete]);

  const progress = Math.round((done / items.length) * 100);
  const radius = 30;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface-elevated px-6 py-8 text-center shadow-2xl">
        <div className="relative mx-auto h-20 w-20">
          <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
            <circle cx="40" cy="40" r={radius} fill="none" strokeWidth="6" className="stroke-surface-input" />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
              className="stroke-success transition-all duration-300"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (progress / 100) * circumference}
            />
          </svg>
          <span className="num-condensed absolute inset-0 flex items-center justify-center text-lg font-bold text-body">
            {progress}%
          </span>
        </div>

        <h3 className="mt-5 text-xl font-bold text-body">Montando seu planejamento</h3>
        <p className="mt-1 text-sm text-muted">
          {disciplineCount} {disciplineCount === 1 ? "disciplina" : "disciplinas"} · {weeklyLabel} por
          semana
        </p>

        <ul className="mx-auto mt-6 max-w-sm space-y-3 text-left">
          {items.map((item, index) => {
            const isDone = index < done;
            return (
              <li key={item} className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    isDone ? "border-success bg-success text-white" : "border-success/60"
                  }`}
                >
                  {isDone && <Check className="h-3 w-3" />}
                </span>
                <span
                  className={`text-sm leading-snug ${isDone ? "text-body" : "font-semibold text-body"}`}
                >
                  {item}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
