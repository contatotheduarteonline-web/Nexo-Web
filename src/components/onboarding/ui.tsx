import React from "react";
import { Check } from "lucide-react";

/** Título e apoio de uma pergunta do onboarding (mesma escala do Planejamento). */
export const StepHeading: React.FC<{ title: string; subtitle?: string }> = ({
  title,
  subtitle,
}) => (
  <div className="mb-4">
    <h2 className="text-[15px] font-bold leading-tight tracking-tight text-body">{title}</h2>
    {subtitle && <p className="mt-1 text-xs leading-relaxed text-muted">{subtitle}</p>}
  </div>
);

/** Rótulo de um bloco de pergunta dentro da etapa. */
export const StepLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mb-2 text-xs font-bold text-body">{children}</p>
);

/** Cartão padrão das etapas. */
export const Panel: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = "",
  children,
}) => <div className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</div>;

interface ChoiceCardProps {
  id?: string;
  selected?: boolean;
  onClick: () => void;
  label: string;
  description?: string;
  className?: string;
}

/** Card de escolha com marcador — selecionado em destaque, como no Planejamento. */
export const ChoiceCard: React.FC<ChoiceCardProps> = ({
  id,
  selected = false,
  onClick,
  label,
  description,
  className = "",
}) => (
  <button
    type="button"
    id={id}
    aria-pressed={selected}
    onClick={onClick}
    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
      selected
        ? "border-onb-selected-border bg-onb-selected text-onb-selected-fg"
        : "border-line bg-surface text-body hover:border-line-strong"
    } ${className}`}
  >
    <span className="min-w-0">
      <span className="block text-[13px] font-semibold leading-tight">{label}</span>
      {description && (
        <span
          className={`mt-0.5 block text-[11px] leading-snug ${
            selected ? "text-onb-selected-fg/75" : "text-muted"
          }`}
        >
          {description}
        </span>
      )}
    </span>
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
        selected ? "border-brand bg-brand text-on-brand" : "border-line-strong"
      }`}
    >
      {selected && <Check className="h-3 w-3" />}
    </span>
  </button>
);

interface ChipProps {
  id?: string;
  selected?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

/** Chip de escolha rápida. */
export const Chip: React.FC<ChipProps> = ({ id, selected = false, onClick, children }) => (
  <button
    type="button"
    id={id}
    aria-pressed={selected}
    onClick={onClick}
    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
      selected
        ? "border-brand bg-brand text-on-brand"
        : "border-line bg-surface text-subtle hover:border-line-strong hover:text-body"
    }`}
  >
    {children}
  </button>
);

/** Campo de texto padrão das etapas. */
export const inputClass =
  "w-full rounded-xl border border-line-input bg-surface-input px-3.5 py-2.5 text-xs text-body placeholder:text-muted transition-colors focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand/40";
