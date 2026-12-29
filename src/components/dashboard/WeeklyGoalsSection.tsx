import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface WeeklyDayData {
  label: string;
  minutes: number;
  questions: number;
  heightPercent: number;
  formatted: string;
  hasStudied: boolean;
}

export interface WeeklyChartData {
  weekRangeLabel: string;
  totalWeekHoursFormatted: string;
  totalWeekHoursNumber: string;
  totalWeekQuestions: number;
  days: WeeklyDayData[];
}

interface WeeklyGoalsSectionProps {
  weeklyChartData: WeeklyChartData;
  weeklyGoalHours: number;
  weeklyGoalQuestions: number;
  weekOffset: number;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onOpenEdit?: () => void;
}

export const WeeklyGoalsSection: React.FC<WeeklyGoalsSectionProps> = ({
  weeklyChartData,
  weeklyGoalHours,
  weeklyGoalQuestions,
  weekOffset,
  onPrevWeek,
  onNextWeek,
  onOpenEdit,
}) => {
  const hoursNum = parseFloat(weeklyChartData.totalWeekHoursNumber) || 0;
  const timeProgressPercent = Math.min(100, Math.round((hoursNum / Math.max(1, weeklyGoalHours)) * 100));
  const questionsProgressPercent = Math.min(
    100,
    Math.round((weeklyChartData.totalWeekQuestions / Math.max(1, weeklyGoalQuestions)) * 100)
  );

  return (
    <section
      id="section-meta-semana"
      onClick={onOpenEdit}
      title={onOpenEdit ? "Clique para editar suas metas" : undefined}
      className={`nx-card p-5 sm:p-6 ${onOpenEdit ? "cursor-pointer" : ""}`}
    >
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-line">
        <div className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-warning" />
          <h2 className="font-condensed text-[15px] font-bold text-white">
            META DA SEMANA
          </h2>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-line bg-surface-input px-1 py-1 text-[12px] text-body">
          <button
            type="button"
            id="btn-semana-anterior"
            onClick={(e) => { e.stopPropagation(); onPrevWeek(); }}
            className="rounded-full p-1 text-muted transition-colors duration-200 hover:bg-surface-hover hover:text-body cursor-pointer"
            title="Semana anterior"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="num-condensed px-1 font-bold text-body whitespace-nowrap">
            {weeklyChartData.weekRangeLabel}
          </span>
          <button
            type="button"
            id="btn-proxima-semana"
            onClick={(e) => { e.stopPropagation(); onNextWeek(); }}
            disabled={weekOffset >= 0}
            className="rounded-full p-1 text-muted transition-colors duration-200 hover:bg-surface-hover hover:text-body disabled:opacity-30 cursor-pointer"
            title="Próxima semana"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Metas: Barras de progresso numéricas */}
        <div className="lg:col-span-6 space-y-4">
          {/* Meta 1: Tempo de Estudo */}
          <div className="rounded-xl border border-line bg-surface-input p-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] font-medium text-muted">Horas de estudo</span>
              <div className="flex items-center gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="num-condensed text-[14px] font-bold text-body">
                    {weeklyChartData.totalWeekHoursFormatted}
                  </span>
                  <span className="num-condensed text-[12px] text-muted">/ {weeklyGoalHours}h</span>
                </div>
                <span className="num-condensed rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] font-bold text-warning">
                  {timeProgressPercent}%
                </span>
              </div>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                className="h-full rounded-full bg-warning transition-all duration-500"
                style={{ width: `${timeProgressPercent}%` }}
              />
            </div>
          </div>

          {/* Meta 2: Questões Resolvidas */}
          <div className="rounded-xl border border-line bg-surface-input p-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] font-medium text-muted">Questões resolvidas</span>
              <div className="flex items-center gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="num-condensed text-[14px] font-bold text-body">
                    {weeklyChartData.totalWeekQuestions}
                  </span>
                  <span className="num-condensed text-[12px] text-muted">/ {weeklyGoalQuestions}</span>
                </div>
                <span className="num-condensed rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">
                  {questionsProgressPercent}%
                </span>
              </div>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-hover">
              <div
                className="h-full rounded-full bg-brand transition-all duration-500"
                style={{ width: `${questionsProgressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Gráfico de Barras dos 7 Dias */}
        <div className="lg:col-span-6 rounded-xl border border-line bg-surface-input p-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted mb-3">
            Distribuição diária
          </div>
          <div className="flex items-stretch justify-between gap-2 h-24">
            {weeklyChartData.days.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
                <div
                  title={`${d.label}: ${d.formatted}`}
                  className="relative flex w-full flex-1 items-end rounded-md bg-surface-hover/40"
                >
                  <div
                    className={`w-full rounded-md transition-all ${
                      d.hasStudied ? "bg-brand" : "bg-line-strong"
                    }`}
                    style={{ height: `${Math.max(10, d.heightPercent)}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
                    d.hasStudied ? "text-warning" : "text-muted"
                  }`}
                >
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
