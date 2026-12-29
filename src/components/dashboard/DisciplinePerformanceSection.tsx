import React from "react";
import { Play, ArrowUpRight } from "lucide-react";

export interface UnifiedDisciplineStat {
  id: string;
  name: string;
  color: string;
  qDone: number;
  qCorrect: number;
  accuracy: number | null;
  timeFormatted: string;
  totalMinutes: number;
  studiedTopicsCount: number;
  topicsCount: number;
  topicsProgressPercent: number;
}

interface DisciplinePerformanceSectionProps {
  disciplines: UnifiedDisciplineStat[];
  onStartStudy: (disciplineId: string, durationMinutes: number) => void;
  onNavigateToDisciplines: () => void;
}

const accuracyTone = (accuracy: number) => {
  if (accuracy >= 70) return "border-success/30 bg-success/10 text-success";
  if (accuracy >= 50) return "border-brand/30 bg-brand/10 text-brand";
  return "border-error/30 bg-error/10 text-error";
};

export const DisciplinePerformanceSection: React.FC<DisciplinePerformanceSectionProps> = ({
  disciplines,
  onStartStudy,
  onNavigateToDisciplines,
}) => {
  return (
    <section
      id="section-desempenho-disciplinas"
      className="nx-card p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-line">
        <div className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-warning" />
          <h2 className="font-condensed text-[15px] font-bold text-white">
            PAINEL
          </h2>
          {disciplines.length > 0 && (
            <span className="num-condensed rounded-full border border-line bg-surface-input px-2 py-0.5 text-[11px] font-bold text-muted">
              {disciplines.length}
            </span>
          )}
        </div>

        <button
          type="button"
          id="btn-ver-detalhes-disciplinas"
          onClick={onNavigateToDisciplines}
          className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-warning transition-colors duration-200 hover:border-warning/50 hover:bg-warning/10 cursor-pointer"
        >
          <span>Ver todas</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-1 overflow-x-auto">
        {disciplines.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-white">
            Nenhuma disciplina cadastrada no edital ativo.
          </p>
        ) : (
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                <th className="py-3 pr-4 font-bold">Disciplina</th>
                <th className="py-3 px-3 text-center font-bold">Questões</th>
                <th className="py-3 px-3 text-center font-bold">Precisão</th>
                <th className="py-3 px-3 text-center font-bold">Tempo</th>
                <th className="py-3 px-3 font-bold">Progresso</th>
                <th className="py-3 pl-3 text-right font-bold">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {disciplines.map((d) => (
                <tr
                  key={d.id}
                  id={`discipline-row-${d.id}`}
                  className="group transition-colors duration-200 hover:bg-surface-hover/40"
                >
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2 w-2 rounded-full shrink-0 ring-4 ring-inset ring-white/5"
                        style={{ backgroundColor: d.color || "#F4B544" }}
                      />
                      <span className="truncate text-[12.5px] font-semibold uppercase tracking-[0.02em] text-body">
                        {d.name}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-3 text-center">
                    {d.qDone > 0 ? (
                      <span className="num-condensed inline-flex min-w-[3rem] justify-center rounded-full border border-line bg-surface-input px-2.5 py-1 text-[12px] font-bold text-body">
                        {d.qDone}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-center">
                    {d.accuracy !== null ? (
                      <span
                        className={`num-condensed inline-flex min-w-[3rem] items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-bold ${accuracyTone(
                          d.accuracy,
                        )}`}
                      >
                        {d.accuracy}%
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>

                  <td className="num-condensed py-3 px-3 text-center text-[13px] font-bold tabular-nums text-body whitespace-nowrap">
                    {d.timeFormatted}
                  </td>

                  <td className="py-3 px-3 min-w-[160px]">
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-3 text-[11px]">
                        <span className="text-muted">
                          {d.studiedTopicsCount}/{d.topicsCount} tópicos
                        </span>
                        <span className="num-condensed font-bold text-body">{d.topicsProgressPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-input">
                        <div
                          className="h-full rounded-full bg-brand transition-all duration-500"
                          style={{
                            width: `${d.topicsProgressPercent}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      id={`btn-estudar-disciplina-${d.id}`}
                      onClick={() => onStartStudy(d.id, 45)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-input px-3.5 py-1.5 text-[12px] font-semibold text-body transition-colors duration-200 hover:border-warning/50 hover:bg-warning/10 hover:text-warning cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>Estudar</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
