import React, { useState } from "react";
import { Clock, Play, Plus, ArrowUpRight } from "lucide-react";

export interface PlannedBlockItem {
  id: string;
  disciplineId: string;
  disciplineName: string;
  targetMinutes: number;
  color?: string;
  studiedMinutes?: number;
}

interface TodayScheduleSectionProps {
  plannedBlocks: PlannedBlockItem[];
  onStartStudy: (disciplineId: string, durationMinutes: number) => void;
  onOpenManualStudy: () => void;
  onNavigateToPlanning: () => void;
}

const formatMinutes = (m: number) =>
  m < 60 ? `${m}min` : `${Math.floor(m / 60)}h${(m % 60).toString().padStart(2, "0")}min`;

export const TodayScheduleSection: React.FC<TodayScheduleSectionProps> = ({
  plannedBlocks,
  onStartStudy,
  onOpenManualStudy,
  onNavigateToPlanning,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section id="section-planejamento-hoje" className="nx-card p-5 sm:p-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-line">
        <h2 className="font-condensed text-[15px] font-bold tracking-wide text-body">
          PLANEJAMENTO
        </h2>

        <button
          type="button"
          id="btn-gerenciar-planejamento"
          onClick={onNavigateToPlanning}
          className="group inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-warning transition-colors duration-200 hover:text-warning/80 hover:underline cursor-pointer"
        >
          <span>Gerenciar</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </button>
      </div>

      <div className="mt-4">
        {plannedBlocks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-surface-input px-4 py-8 text-center">
            <p className="text-[13px] font-medium text-subtle">
              Nenhum bloco agendado para hoje
            </p>
            <button
              type="button"
              id="btn-configurar-planejamento"
              onClick={onNavigateToPlanning}
              className="nx-btn-primary mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 text-[13px] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Configurar planejamento</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {plannedBlocks.map((block) => {
              const studied = block.studiedMinutes || 0;
              const progress = Math.min(
                100,
                block.targetMinutes > 0 ? Math.round((studied / block.targetMinutes) * 100) : 0
              );
              const color = block.color || "#F4B544";
              const isExpanded = expandedId === block.id;

              return (
                <div
                  key={block.id}
                  id={`planned-block-${block.id}`}
                  className={`group relative overflow-hidden rounded-xl border bg-surface-input py-3.5 pl-5 pr-4 touch-manipulation cursor-pointer transition-colors duration-200 ${
                    isExpanded
                      ? "border-warning/40"
                      : "border-transparent hover:border-line-strong"
                  }`}
                  onClick={() => setExpandedId(isExpanded ? null : block.id)}
                >
                  {/* Indicador vertical da disciplina */}
                  <span
                    className="absolute inset-y-0 left-0 w-[3px]"
                    style={{ backgroundColor: color }}
                  />

                  {/* Disciplina + tempo */}
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="truncate text-[12px] font-bold uppercase tracking-wide text-body">
                      {block.disciplineName}
                    </h3>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px]">
                      <Clock className="h-3.5 w-3.5 text-muted" />
                      <span className="num-condensed font-bold text-body">
                        {studied}min
                      </span>
                      <span className="text-muted">/ {formatMinutes(block.targetMinutes)}</span>
                    </span>
                  </div>

                  {/* Barra de progresso */}
                  <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${progress}%`, backgroundColor: color }}
                    />
                  </div>

                  {/* Ações: aparecem ao clicar na linha */}
                  <div
                    className={`flex flex-wrap items-center gap-2.5 ${
                      isExpanded ? "mt-4" : "hidden"
                    }`}
                  >
                    <button
                      type="button"
                      id={`btn-estudar-bloco-${block.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartStudy(block.disciplineId, block.targetMinutes);
                      }}
                      className="nx-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[13px] cursor-pointer touch-manipulation"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Iniciar Estudo</span>
                    </button>
                    <button
                      type="button"
                      id="btn-estudo-manual-planejamento"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenManualStudy();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-body transition-colors duration-200 hover:border-warning/40 hover:text-warning cursor-pointer touch-manipulation"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Adicionar Estudo Manualmente</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
