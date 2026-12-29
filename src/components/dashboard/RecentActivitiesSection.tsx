import React, { useMemo } from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import { StudySession } from "../../types";
import { useStudy } from "../../context/StudyContext";

interface RecentActivitiesSectionProps {
  activities: StudySession[];
  onNavigateToHistory: () => void;
}

const PASTEL_FALLBACK = [
  "#58A6FF", "#2BBF8A", "#8B5CF6", "#EC4899", "#F4B544",
  "#06B6D4", "#6366F1", "#D946EF", "#F16D75", "#84CC16",
];

/** Formata minutos como "52h38min" (ou "25min" quando menor que 1h). */
function formatHM(minutes: number): string {
  const total = Math.max(0, Math.round(minutes || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0) return `${h}h${String(m).padStart(2, "0")}min`;
  return `${m}min`;
}

export const RecentActivitiesSection: React.FC<RecentActivitiesSectionProps> = ({
  activities,
  onNavigateToHistory,
}) => {
  const { activeEdital, studySessions } = useStudy();

  // Mapa de cor por disciplina (mesma lógica do Histórico de Estudos)
  const disciplineColorMap = useMemo(() => {
    const map = new Map<string, string>();
    const disciplines = [
      ...((activeEdital?.disciplines || []) as { id: string; color?: string }[]),
      ...studySessions
        .filter((s) => s.disciplineId && s.disciplineName && !map.has(s.disciplineId))
        .map((s) => ({ id: s.disciplineId as string })),
    ];
    disciplines.forEach((d, idx) => {
      if (!map.has(d.id)) map.set(d.id, d.color || PASTEL_FALLBACK[idx % PASTEL_FALLBACK.length]);
    });
    return map;
  }, [activeEdital, studySessions]);

  return (
    <section
      id="section-ultimas-atividades"
      className="nx-card p-5 sm:p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-warning" />
            <h3 className="font-condensed text-[15px] font-bold text-white">
              HISTÓRICO
            </h3>
          </div>

          <button
            type="button"
            id="btn-historico-completo"
            onClick={onNavigateToHistory}
            className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-warning transition-colors duration-200 hover:border-warning/50 hover:bg-warning/10 cursor-pointer"
          >
            <span>Histórico</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4">
          {activities.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface-input py-8 text-center">
              <p className="text-[13px] text-muted">
                Nenhuma atividade registrada ainda.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-input">
              {activities.slice(0, 4).map((sess) => {
                const discColor =
                  disciplineColorMap.get(sess.disciplineId || "") || "#58A6FF";
                const correct = sess.questionsDone
                  ? sess.questionsCorrect
                  : 0;
                const errors = sess.questionsDone
                  ? (sess.questionsWrong ?? sess.questionsDone - sess.questionsCorrect)
                  : 0;

                return (
                  <div
                    key={sess.id}
                    id={`activity-item-${sess.id}`}
                    className="flex items-center gap-3 px-3 py-3 transition-colors duration-200 hover:bg-surface-hover/40"
                  >
                    {/* Barra de cor da disciplina */}
                    <div
                      className="h-9 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: discColor }}
                    />

                    {/* Disciplina + tópico */}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-bold uppercase tracking-[0.03em] text-body">
                        {sess.disciplineName || "Disciplina"}
                      </div>
                      <div className="mt-0.5 truncate text-[12px] text-muted">
                        {sess.topicName || sess.disciplineName || "Geral"}
                      </div>
                    </div>

                    {/* Duração + acertos */}
                    <div className="shrink-0 text-right">
                      <div className="flex items-center justify-end gap-1.5 text-[12px] text-muted">
                        <Clock className="h-3.5 w-3.5" />
                        <span className="num-condensed font-semibold text-body">
                          {formatHM(sess.durationMinutes)}
                        </span>
                      </div>
                      {sess.questionsDone ? (
                        <div className="num-condensed mt-0.5 text-[11px] font-bold">
                          <span className="text-success">{correct}</span>
                          <span className="text-muted">/</span>
                          <span className="text-error">{errors}</span>
                          <span className="font-medium text-muted"> acertos</span>
                        </div>
                      ) : (
                        <div className="mt-0.5 text-[11px] text-muted">
                          {sess.modality || "Estudo"}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
