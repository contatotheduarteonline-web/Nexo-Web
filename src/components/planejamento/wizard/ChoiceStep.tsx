import React from "react";
import { ArrowRight, Percent, SlidersHorizontal, Wand2 } from "lucide-react";

interface ChoiceStepProps {
  onChoose: (mode: "simple" | "detailed") => void;
  onManual: () => void;
}

const ChoiceCard: React.FC<{
  title: string;
  description: string;
  steps: string;
  duration: string;
  cta: string;
  icon: React.ReactNode;
  onClick: () => void;
}> = ({ title, description, steps, duration, cta, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex cursor-pointer flex-col items-start rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-brand"
  >
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-on-brand">
      {icon}
    </span>
    <span className="mt-3 text-sm font-bold text-body">{title}</span>
    <span className="mt-1 text-xs leading-relaxed text-muted">{description}</span>
    <span className="mt-3 flex items-center gap-1.5">
      <span className="rounded-md border border-line px-2 py-0.5 text-[10px] font-semibold text-subtle">
        {steps}
      </span>
      <span className="rounded-md border border-line px-2 py-0.5 text-[10px] font-semibold text-subtle">
        {duration}
      </span>
    </span>
    <span className="mt-3 flex items-center gap-1 text-xs font-bold text-brand">
      {cta}
      <ArrowRight className="h-3.5 w-3.5" />
    </span>
  </button>
);

export const ChoiceStep: React.FC<ChoiceStepProps> = ({ onChoose, onManual }) => (
  <div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <ChoiceCard
        title="Começar simples"
        description="Escolha as disciplinas e diga quanto tempo tem. O Nexo distribui o resto e você ajusta depois."
        steps="4 etapas"
        duration="~1 min"
        cta="Começar"
        icon={<Percent className="h-4 w-4" />}
        onClick={() => onChoose("simple")}
      />
      <ChoiceCard
        title="Ajustar em detalhe"
        description="Duas etapas a mais: diga quanto já domina de cada disciplina e quanto ela pesa na prova, e o tempo é dividido com base nisso."
        steps="6 etapas"
        duration="~2 min"
        cta="Ajustar"
        icon={<SlidersHorizontal className="h-4 w-4" />}
        onClick={() => onChoose("detailed")}
      />
    </div>

    <button
      type="button"
      onClick={onManual}
      className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 text-left transition hover:border-line-strong"
    >
      <Wand2 className="h-4 w-4 shrink-0 text-muted" />
      <span className="flex-1 text-xs font-semibold text-body">
        Prefiro montar do zero, disciplina por disciplina
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
    </button>
  </div>
);
