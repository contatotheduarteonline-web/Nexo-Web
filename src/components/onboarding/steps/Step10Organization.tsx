import React from "react";
import { OrganizationPreference } from "../types";
import { Check, Compass, Calendar, Sparkles } from "lucide-react";
import { StepLabel } from "../ui";

interface Step10OrganizationProps {
  value?: OrganizationPreference;
  onChange: (value: OrganizationPreference) => void;
}

const ORG_CARDS: {
  id: Exclude<OrganizationPreference, "indeciso">;
  icon: React.ElementType;
  title: string;
  description: string;
  tag: string;
}[] = [
  {
    id: "ciclo",
    icon: Compass,
    title: "Ciclo de estudos",
    description: "Minhas semanas variam. Quero seguir uma sequência de disciplinas, sem dia fixo.",
    tag: "Mais flexível",
  },
  {
    id: "semanal",
    icon: Calendar,
    title: "Planejamento semanal",
    description: "Minha rotina é previsível. Quero dias e horários definidos para cada disciplina.",
    tag: "Mais estruturado",
  },
];

export const Step10Organization: React.FC<Step10OrganizationProps> = ({
  value,
  onChange,
}) => {
  return (
    <div id="step-10-organization" className="w-full">
      <StepLabel>Como você prefere organizar os estudos?</StepLabel>

      <div className="mb-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {ORG_CARDS.map((card) => {
          const Icon = card.icon;
          const isSelected = value === card.id;
          return (
            <button
              key={card.id}
              type="button"
              id={`btn-org-${card.id}`}
              aria-pressed={isSelected}
              onClick={() => onChange(card.id)}
              className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                isSelected
                  ? "border-brand bg-brand-soft"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-body">
                    <Icon className={`h-3.5 w-3.5 ${isSelected ? "text-brand" : "text-muted"}`} />
                    <span className="truncate">{card.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{card.description}</p>
                </div>
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected ? "border-brand bg-brand text-on-brand" : "border-line-strong"
                  }`}
                >
                  {isSelected && <Check className="h-2.5 w-2.5" />}
                </span>
              </div>
              <span
                className={`mt-2.5 inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                  isSelected ? "bg-brand text-on-brand" : "bg-surface-input text-muted"
                }`}
              >
                {card.tag}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        id="btn-org-indeciso"
        aria-pressed={value === "indeciso"}
        onClick={() => onChange("indeciso")}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
          value === "indeciso"
            ? "border-brand bg-brand-soft"
            : "border-line bg-surface hover:border-line-strong"
        }`}
      >
        <span className="flex items-center gap-2">
          <Sparkles
            className={`h-3.5 w-3.5 ${
              value === "indeciso" ? "text-[var(--brand-amber)]" : "text-muted"
            }`}
          />
          <span className="text-xs font-semibold text-body">Ainda não sei</span>
        </span>
        <span className="text-right text-[10px] text-muted">
          Começamos com uma configuração básica, que você poderá alterar.
        </span>
      </button>

      <p className="mt-2.5 text-[11px] text-muted">Dá para trocar de formato a qualquer momento.</p>
    </div>
  );
};
