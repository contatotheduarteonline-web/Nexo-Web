import React from "react";
import { ArrowRight } from "lucide-react";
import { Panel } from "../ui";

interface Step0WelcomeProps {
  onStart: () => void;
  isStarting?: boolean;
}

const PREVIEW_ITEMS = [
  {
    number: 1,
    title: "Seu objetivo e concurso",
    description: "Buscamos o edital e as disciplinas para você",
  },
  {
    number: 2,
    title: "Sua rotina",
    description: "Quanto tempo você tem e como é a sua semana",
  },
  {
    number: 3,
    title: "Suas prioridades",
    description: "O que você já domina e o que mais cai na prova",
  },
];

export const Step0Welcome: React.FC<Step0WelcomeProps> = ({ onStart, isStarting = false }) => {
  return (
    <div id="step-0-welcome" className="w-full">
      <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--brand-amber)]">
        Bem-vindo ao NEXO
      </p>

      <h1 className="mb-2 text-2xl font-bold leading-tight tracking-tight text-body">
        Vamos montar seu plano de estudos
      </h1>

      <p className="mb-5 text-xs leading-relaxed text-muted">
        Leva cerca de 3 minutos. A cada resposta, você vê o seu plano tomando forma.
      </p>

      <Panel className="mb-5 overflow-hidden">
        {PREVIEW_ITEMS.map((item, idx) => (
          <div
            key={item.number}
            className={`flex items-start gap-3 px-4 py-3 ${idx > 0 ? "border-t border-divider" : ""}`}
          >
            <span className="num-condensed flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand bg-brand-soft text-[11px] font-bold text-brand">
              {item.number}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-body">{item.title}</p>
              <p className="mt-0.5 text-[11px] text-muted">{item.description}</p>
            </div>
          </div>
        ))}
      </Panel>

      <div className="flex items-center gap-3">
        <button
          id="btn-onboarding-start"
          type="button"
          onClick={onStart}
          disabled={isStarting}
          className="group inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-xs font-bold text-on-brand transition-colors hover:bg-brand-hover disabled:opacity-50"
        >
          <span>Começar</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
        <span className="text-[11px] text-muted">Você pode ajustar tudo depois</span>
      </div>
    </div>
  );
};
