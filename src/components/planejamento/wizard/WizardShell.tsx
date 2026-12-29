import React from "react";
import { Check, X } from "lucide-react";
import type { WizardStep, WizardSummaryData } from "./types";

interface WizardShellProps {
  steps: WizardStep[];
  currentIndex: number;
  summary: WizardSummaryData;
  eyebrow: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** Rodapé de navegação; quando ausente a etapa não tem rodapé (tela de escolha). */
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  canAdvance?: boolean;
  children: React.ReactNode;
}

const SummaryRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-3 py-0.5">
    <span className="text-xs text-muted">{label}</span>
    <span className="truncate text-xs font-bold text-body">{value}</span>
  </div>
);

/** Modal em duas colunas: etapas + resumo à esquerda, conteúdo e navegação à direita. */
export const WizardShell: React.FC<WizardShellProps> = ({
  steps,
  currentIndex,
  summary,
  eyebrow,
  title,
  subtitle,
  onClose,
  onBack,
  onNext,
  nextLabel = "Continuar",
  canAdvance = true,
  children,
}) => {
  const stepCount = `Etapa ${currentIndex + 1} de ${steps.length}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex h-[92vh] w-full max-w-5xl overflow-hidden rounded-3xl border border-line bg-surface-elevated shadow-2xl">
        {/* Sidebar: etapas + resumo */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-line bg-surface-input p-5 sm:flex">
          <div>
            <h2 className="text-lg font-bold text-body">Criar planejamento</h2>
            <p className="mt-0.5 text-xs text-muted">Leva cerca de 2 minutos</p>

            <ol className="mt-6 space-y-4">
              {steps.map((step, index) => {
                const isDone = index < currentIndex;
                const isActive = index === currentIndex;
                return (
                  <li key={step.key} className="flex items-start gap-3">
                    <span
                      className={`num-condensed mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                        isDone
                          ? "bg-success text-white"
                          : isActive
                          ? "bg-brand text-on-brand"
                          : "border border-line-strong text-muted"
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-xs font-bold ${
                          isActive || isDone ? "text-body" : "text-muted"
                        }`}
                      >
                        {step.label}
                      </span>
                      <span className="block text-[11px] leading-snug text-muted">{step.hint}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-6 rounded-2xl border border-line bg-surface p-3.5">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted">
              Seu planejamento
            </h3>
            <div className="mt-2">
              <SummaryRow label="Formato" value={summary.formato} />
              <SummaryRow label="Assuntos" value={summary.assuntos} />
              <SummaryRow label="Disciplinas" value={String(summary.disciplinas)} />
              <SummaryRow label="Por semana" value={summary.porSemana} />
              <SummaryRow label="Período" value={summary.periodo} />
            </div>
          </div>
        </aside>

        {/* Conteúdo */}
        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {eyebrow}
                </p>
                <h2 className="mt-1 text-xl font-bold leading-tight text-body sm:text-2xl">
                  {title}
                </h2>
                {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="cursor-pointer rounded-lg p-1 text-muted transition hover:bg-surface-hover hover:text-body"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">{children}</div>
          </div>

          {onNext && (
            <footer className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5 sm:px-8">
              <span className="text-xs text-muted">{stepCount}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onBack}
                  disabled={!onBack}
                  className="cursor-pointer rounded-xl px-3 py-2 text-xs font-bold text-subtle transition hover:text-body disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!canAdvance}
                  className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-on-brand transition hover:bg-brand-hover active:scale-95 disabled:cursor-not-allowed disabled:bg-surface-hover disabled:text-muted"
                >
                  {nextLabel}
                </button>
              </div>
            </footer>
          )}
        </section>
      </div>
    </div>
  );
};
