import React, { useState, useMemo, useCallback } from "react";
import { useStudy } from "../../context/StudyContext";
import { RegistroEstudoModal } from "../revisoes/RegistroEstudoModal";
import { PlanejamentoWizard } from "./PlanejamentoWizard";
import { ErrorBoundary } from "../layout/ErrorBoundary";
import { ScheduledReview, WeeklyScheduleBlock } from "../../types";
import {
  getReviewDueYmd,
  getReviewSessionAssociations,
  isPendingReview,
} from "../revisoes/reviewHelpers";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import {
  Play,
  Plus,
  Trash2,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Clock,
  RotateCw,
  RefreshCw,
  Sliders,
  PanelRight,
} from "lucide-react";
import {
  PASTEL_COLORS,
  DISCIPLINE_PALETTES,
  formatDurationHM,
  formatDurationRef,
} from "./planShared";

const MONTHS_SHORT = [
  "JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ",
];
const MONTHS_LONG = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const dateToStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

type WeekDayKey = WeeklyScheduleBlock["day"];

export const PlanejamentoViewContent: React.FC = () => {
  // =========================================================================
  // 1. ALL HOOKS CALLED AT THE VERY TOP (RULES OF HOOKS COMPLIANCE)
  // =========================================================================
  const {
    activeEdital,
    activePlan,
    updateStudyPlan,
    resetCycleProgress,
    setActiveTab,
    startTimer,
    setTimerConfig,
    scheduledReviews,
    studySessions,
  } = useStudy();

  const [isEditingWizard, setIsEditingWizard] = useState(false);
  const isCycleMode =
    activePlan?.planningMode === "CYCLE" ||
    (activePlan?.organizationType !== "semanal" && activePlan?.planningMode !== "WEEKLY");

  // Weekly agenda filter checkboxes
  const [showPlanejamento, setShowPlanejamento] = useState(true);
  const [showRevisoes, setShowRevisoes] = useState(true);
  const [showHistorico, setShowHistorico] = useState(true);

  // Mini calendar state
  const [currentCalendarDate, setCurrentCalendarDate] = useState<Date>(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date>(new Date());
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Right sidebar (calendar + week distribution) visibility
  const [showCalendarSidebar, setShowCalendarSidebar] = useState(true);

  // Arrastar bloco da grade semanal para outro dia
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<WeekDayKey | null>(null);

  // Add block modal state
  const [isAddBlockModalOpen, setIsAddBlockModalOpen] = useState(false);
  const [addDay, setAddDay] = useState<"dom" | "seg" | "ter" | "qua" | "qui" | "sex" | "sab">("seg");
  const [addDisciplineId, setAddDisciplineId] = useState<string>("");
  const [addDurationMinutes, setAddDurationMinutes] = useState<number>(60);

  // Review study registration modal
  const [selectedReview, setSelectedReview] = useState<ScheduledReview | null>(null);

  // Quick edit block modal state
  const [editingBlock, setEditingBlock] = useState<WeeklyScheduleBlock | null>(null);
  const [editDisciplineId, setEditDisciplineId] = useState<string>("");
  const [editDurationMinutes, setEditDurationMinutes] = useState<number>(60);

  // Safe variables
  const disciplines = activeEdital?.disciplines || [];
  const topics = activeEdital?.topics || [];
  const cycleSteps = activePlan?.cycle || [];
  const weeklySchedule = activePlan?.weeklySchedule || [];
  // Revisões mostradas no quadro semanal: as mesmas que a aba "Programadas"
  // de Revisões lista — pendentes (não concluídas/ignoradas, sem sessão de
  // revisão registrada) e do plano ativo. Antes o quadro trazia revisões de
  // outros planos e concluídas, aparecendo em dias sem tempo planejado.
  const reviewItems = useMemo(() => {
    const scoped = (scheduledReviews || []).filter(
      (r) => (!activeEdital || r.editalId === activeEdital.id) && isPendingReview(r)
    );
    const { completedReviewIds } = getReviewSessionAssociations(
      scoped,
      (studySessions || []).filter((s) => !activeEdital || s.editalId === activeEdital.id)
    );
    return scoped.filter((r) => !completedReviewIds.has(r.id));
  }, [scheduledReviews, studySessions, activeEdital]);
  const completedCycles = activePlan?.completedCycles || 0;
  const currentIndex = Math.min(
    Math.max(0, activePlan?.currentCycleIndex || 0),
    Math.max(0, (cycleSteps || []).length - 1)
  );
  const currentStep = (cycleSteps || [])[currentIndex] || (cycleSteps || [])[0];

  // Dynamic discipline color map
  const disciplineColorMap = useMemo(() => {
    const map = new Map<string, { color: string; palette: typeof DISCIPLINE_PALETTES[0] }>();
    (disciplines || []).forEach((d, idx) => {
      map.set(d.id, {
        color: PASTEL_COLORS[idx % PASTEL_COLORS.length],
        palette: DISCIPLINE_PALETTES[idx % DISCIPLINE_PALETTES.length],
      });
    });
    return map;
  }, [disciplines]);

  // Week distribution: planned minutes per discipline (right sidebar)
  const weeklyDistribution = useMemo(() => {
    const totals = new Map<string, number>();
    (weeklySchedule || []).forEach((block) => {
      totals.set(
        block.disciplineId,
        (totals.get(block.disciplineId) || 0) + (block.targetMinutes || 0)
      );
    });
    return Array.from(totals.entries())
      .map(([disciplineId, minutes]) => ({
        disciplineId,
        name: (disciplines || []).find((d) => d.id === disciplineId)?.name || "Disciplina",
        minutes,
        barColor:
          disciplineColorMap.get(disciplineId)?.palette?.barBg || PASTEL_COLORS[0],
      }))
      .sort((a, b) => b.minutes - a.minutes);
  }, [weeklySchedule, disciplines, disciplineColorMap]);

  const totalCycleMinutes = useMemo(
    () => (cycleSteps || []).reduce((acc, step) => acc + (step?.targetMinutes || 0), 0),
    [cycleSteps]
  );

  // Donut chart slices
  const donutData = useMemo(() => {
    if (!cycleSteps || cycleSteps.length === 0) return [];
    return cycleSteps.map((step, idx) => {
      const disc = (disciplines || []).find((d) => d.id === step?.disciplineId);
      const colorData = disciplineColorMap.get(step?.disciplineId);
      return {
        name: disc?.name || `Etapa ${idx + 1}`,
        value: step?.targetMinutes || 60,
        color: colorData?.color || PASTEL_COLORS[idx % PASTEL_COLORS.length],
      };
    });
  }, [cycleSteps, disciplines, disciplineColorMap]);

  // Weekly date navigation
  const weekDays = useMemo(() => {
    const now = new Date();
    const currentDay = now.getDay(); // 0 = Sun
    const sunday = new Date(now);
    sunday.setDate(now.getDate() - currentDay + weekOffset * 7);

    const dayKeys: Array<"dom" | "seg" | "ter" | "qua" | "qui" | "sex" | "sab"> = [
      "dom", "seg", "ter", "qua", "qui", "sex", "sab",
    ];
    const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const todayDate = new Date();

    return dayKeys.map((key, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      const isToday =
        d.getDate() === todayDate.getDate() &&
        d.getMonth() === todayDate.getMonth() &&
        d.getFullYear() === todayDate.getFullYear();

      return {
        key,
        shortLabel: `${dayNames[i]}, ${d.getDate()}`,
        date: d,
        isToday,
      };
    });
  }, [weekOffset]);

  // Mini calendar generation
  const miniCalendarDays = useMemo(() => {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Week range containing the selected date (highlighted block)
    const weekStart = new Date(selectedCalendarDate);
    weekStart.setDate(selectedCalendarDate.getDate() - selectedCalendarDate.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const inSelectedWeek = (d: number) => {
      const date = new Date(year, month, d);
      return date >= weekStart && date <= weekEnd;
    };

    const daysArray: Array<{ day: number | null; isToday: boolean; isSelected: boolean; inWeek: boolean }> = [];
    for (let i = 0; i < firstDayIndex; i++) {
      daysArray.push({ day: null, isToday: false, isSelected: false, inWeek: false });
    }

    const today = new Date();
    for (let d = 1; d <= totalDays; d++) {
      const isToday =
        today.getDate() === d && today.getMonth() === month && today.getFullYear() === year;
      const isSelected =
        selectedCalendarDate.getDate() === d &&
        selectedCalendarDate.getMonth() === month &&
        selectedCalendarDate.getFullYear() === year;
      daysArray.push({ day: d, isToday, isSelected, inWeek: inSelectedWeek(d) });
    }

    return daysArray;
  }, [currentCalendarDate, selectedCalendarDate]);

  // Handlers
  const handleStartStepStudy = useCallback(
    (disciplineId: string) => {
      const disc = (disciplines || []).find((d) => d.id === disciplineId);
      if (!disc) return;
      const firstTopic = (topics || []).find((t) => t.disciplineId === disc.id);

      setTimerConfig({
        disciplineId: disc.id,
        topicId: firstTopic?.id || "",
        modality: "Teoria",
        mode: "stopwatch",
      });
      startTimer();
      setActiveTab("cronometro");
    },
    [disciplines, topics, setTimerConfig, startTimer, setActiveTab]
  );

  const handleAddWeeklyBlock = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!addDisciplineId || !activePlan) return;

      const dayBlocks = (weeklySchedule || []).filter((b) => b.day === addDay);
      const newBlock: WeeklyScheduleBlock = {
        id: `ws-${Date.now()}`,
        day: addDay,
        disciplineId: addDisciplineId,
        targetMinutes: addDurationMinutes,
        order: (dayBlocks || []).length + 1,
      };

      updateStudyPlan(activePlan.id, {
        weeklySchedule: [...weeklySchedule, newBlock],
      });
      setIsAddBlockModalOpen(false);
      setAddDisciplineId("");
    },
    [addDisciplineId, activePlan, weeklySchedule, addDay, addDurationMinutes, updateStudyPlan]
  );

  const handleOpenEditBlock = useCallback((block: WeeklyScheduleBlock) => {
    setEditingBlock(block);
    setEditDisciplineId(block.disciplineId);
    setEditDurationMinutes(block.targetMinutes);
  }, []);

  const handleSaveEditBlock = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingBlock || !activePlan) return;

      const updated = (weeklySchedule || []).map((b) =>
        b.id === editingBlock.id
          ? { ...b, disciplineId: editDisciplineId, targetMinutes: editDurationMinutes }
          : b
      );

      updateStudyPlan(activePlan.id, { weeklySchedule: updated });
      setEditingBlock(null);
    },
    [editingBlock, activePlan, weeklySchedule, editDisciplineId, editDurationMinutes, updateStudyPlan]
  );

  const handleRemoveWeeklyBlock = useCallback(
    (blockId: string) => {
      if (!activePlan) return;
      const updated = (weeklySchedule || []).filter((b) => b.id !== blockId);
      updateStudyPlan(activePlan.id, { weeklySchedule: updated });
      if (editingBlock?.id === blockId) setEditingBlock(null);
    },
    [activePlan, weeklySchedule, updateStudyPlan, editingBlock]
  );

  // Move um bloco da grade para outro dia (arrastar e soltar)
  const handleMoveBlockToDay = useCallback(
    (blockId: string, targetDay: WeekDayKey) => {
      if (!activePlan) return;
      const block = (weeklySchedule || []).find((b) => b.id === blockId);
      if (!block || block.day === targetDay) return;

      const targetDayBlocks = (weeklySchedule || []).filter(
        (b) => b.day === targetDay && b.id !== blockId
      );
      const updated = (weeklySchedule || []).map((b) =>
        b.id === blockId
          ? { ...b, day: targetDay, order: targetDayBlocks.length + 1 }
          : b
      );

      updateStudyPlan(activePlan.id, { weeklySchedule: updated });
    },
    [activePlan, weeklySchedule, updateStudyPlan]
  );

  const handleRestartCycle = useCallback(() => {
    if (!activePlan) return;
    if (confirm("Deseja reiniciar a rotação do ciclo de estudos a partir do primeiro bloco?")) {
      resetCycleProgress(activePlan.id);
    }
  }, [activePlan, resetCycleProgress]);

  const handleClearWeeklySchedule = useCallback(() => {
    if (!activePlan) return;
    if (confirm("Deseja remover todos os blocos da grade semanal?")) {
      updateStudyPlan(activePlan.id, { weeklySchedule: [] });
    }
  }, [activePlan, updateStudyPlan]);

  const openAddBlockModal = useCallback((day: "dom" | "seg" | "ter" | "qua" | "qui" | "sex" | "sab") => {
    setAddDay(day);
    setIsAddBlockModalOpen(true);
  }, []);

  // =========================================================================
  // 2. EARLY RETURNS STRICTLY AFTER ALL HOOKS
  // =========================================================================
  if (!activePlan && !isEditingWizard) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-24 text-center shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
        <h1 className="font-condensed text-3xl font-bold uppercase tracking-wide text-[#0B1120] dark:text-white">
          Planejamento
        </h1>
        <p className="mt-4 text-sm text-[#718096] dark:text-[#C4CEDB]">
          Você ainda não tem um plano de estudos ativo.
        </p>
        <p className="mt-1 text-xs text-[#93A2B7] dark:text-[#718096]">
          Crie seu plano na aba Planos para configurar ciclos e horários de estudo.
        </p>
        <button
          onClick={() => setActiveTab("planos")}
          className="mt-6 rounded-xl bg-[#2ED3A6] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#17B287] cursor-pointer"
        >
          Criar Plano
        </button>
      </div>
    );
  }

  // Cycle progress calculations
  const cycleElapsedMinutes = (cycleSteps || []).reduce((acc, step, idx) => {
    if (idx < currentIndex) return acc + (step?.targetMinutes || 0);
    if (idx === currentIndex) return acc + (activePlan.currentStepElapsedMinutes || 0);
    return acc;
  }, 0);
  const cycleProgressPercentage =
    totalCycleMinutes > 0
      ? Math.min(100, Math.round((cycleElapsedMinutes / totalCycleMinutes) * 100))
      : 0;

  // Month label for the weekly navigation bar
  const navDate = weekDays[0]?.date || new Date();
  const navMonthLabel = `${MONTHS_LONG[navDate.getMonth()]}, ${navDate.getFullYear()}`;
  const weekRangeLabel =
    weekDays.length > 0
      ? `${weekDays[0].date.getDate()}/${weekDays[0].date.getMonth() + 1} – ${
          weekDays[6].date.getDate()
        }/${weekDays[6].date.getMonth() + 1}`
      : "";
  const weekAvailableMinutes = (
    Object.values(activePlan?.dailyAvailability || {}) as number[]
  ).reduce((acc, hours) => acc + Math.round((Number(hours) || 0) * 60), 0);
  const weekPlannedMinutes = (weeklySchedule || []).reduce(
    (acc, block) => acc + (block.targetMinutes || 0),
    0
  );
  const weekProgressPercentage =
    weekAvailableMinutes > 0
      ? Math.min(100, Math.round((weekPlannedMinutes / weekAvailableMinutes) * 100))
      : 0;

  return (
    <div className="space-y-5 pb-16">
      {/* ========================================================================= */}
      {/* TOP HEADER */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="font-condensed text-3xl font-bold uppercase tracking-wide text-[#0B1120] dark:text-white">
          Planejamento
        </h1>

        <div className="flex items-center gap-2.5">
          {isCycleMode ? (
            <>
              <button
                onClick={handleRestartCycle}
                className="flex items-center gap-2 rounded-xl border border-[#F4B544] px-4 py-2.5 text-xs font-bold text-[#F4B544] transition hover:bg-[#2ED3A6]/10 cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
                <span>Recomeçar Ciclo</span>
              </button>
              <button
                onClick={() => setIsEditingWizard(true)}
                className="flex items-center gap-2 rounded-xl bg-[#2ED3A6] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#17B287] cursor-pointer"
              >
                <Sliders className="h-4 w-4" />
                <span>Editar Planejamento</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleClearWeeklySchedule}
                className="flex items-center gap-2 rounded-xl bg-[#2ED3A6] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#17B287] cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>Remover</span>
              </button>
              <button
                onClick={() => setIsEditingWizard(true)}
                className="flex items-center gap-2 rounded-xl bg-[#2ED3A6] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#17B287] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Replanejamento</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LAYOUT 1: CICLO DE ESTUDOS */}
      {/* ========================================================================= */}
      {isCycleMode && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Top cards: CICLOS COMPLETOS & PROGRESSO */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4 flex items-center gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[3px] border-[#F4B544]">
                <span className="num-condensed text-3xl font-bold text-[#F4B544]">
                  {completedCycles}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#93A2B7] dark:text-[#718096]">
                Ciclos
                <br />
                Completos
              </span>
            </div>

            <div className="sm:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40] flex flex-col justify-center gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#93A2B7] dark:text-[#718096]">
                  Progresso
                </span>
                <span className="num-condensed text-sm font-bold text-[#0B1120] dark:text-white">
                  {formatDurationRef(cycleElapsedMinutes)} / {formatDurationHM(totalCycleMinutes)}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#101827]">
                <div
                  style={{ width: `${cycleProgressPercentage}%` }}
                  className="h-full rounded-full bg-[#2ED3A6] transition-all duration-300"
                />
              </div>
            </div>
          </div>

          {/* Main 2-column: sequence list / donut */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* LEFT: SEQUÊNCIA DOS ESTUDOS */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:bg-[#172235]">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B1120] dark:text-white">
                  Sequência dos Estudos
                </h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 num-condensed text-[10px] font-bold text-[#718096] dark:bg-[#101827] dark:text-[#93A2B7]">
                  {(cycleSteps || []).length} Blocos
                </span>
              </div>

              <div className="mt-4 max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
                {(cycleSteps || []).length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#93A2B7] dark:text-[#718096]">
                    Nenhum bloco configurado no ciclo.
                    <button
                      onClick={() => setIsEditingWizard(true)}
                      className="ml-1 font-bold text-[#F4B544] underline underline-offset-2 cursor-pointer"
                    >
                      Editar Planejamento
                    </button>
                  </div>
                ) : (
                  (cycleSteps || []).map((step, idx) => {
                    const disc = (disciplines || []).find((d) => d.id === step.disciplineId);
                    const isCurrent = idx === currentIndex;
                    const isPast = idx < currentIndex;
                    const barColor =
                      disciplineColorMap.get(step.disciplineId)?.color ||
                      PASTEL_COLORS[idx % PASTEL_COLORS.length];
                    const blockElapsed = isPast
                      ? step.targetMinutes
                      : isCurrent
                      ? activePlan.currentStepElapsedMinutes || 0
                      : 0;

                    return (
                      <div
                        key={step.id || `step-${idx}`}
                        className={`relative flex items-center justify-between rounded-xl border p-3 transition ${
                          isCurrent
                            ? "border-[#F4B544] bg-[#2ED3A6]/10 dark:bg-[#2ED3A6]/10"
                            : "border-slate-100 bg-slate-50 dark:bg-[#172235] dark:bg-[#111B2D]"
                        }`}
                      >
                        <div
                          style={{ backgroundColor: barColor }}
                          className="absolute left-2.5 top-2.5 bottom-2.5 w-1 rounded-full"
                        />

                        <div className="ml-4 flex items-center gap-3">
                          <span className="num-condensed text-xs font-bold text-[#93A2B7] dark:text-[#718096]">
                            #{idx + 1}
                          </span>
                          <p className="text-xs font-bold text-[#0B1120] dark:text-white">
                            {disc?.name || "Disciplina"}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 num-condensed text-xs font-bold text-[#718096] dark:text-[#C4CEDB]">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDurationRef(blockElapsed)} / {formatDurationRef(step.targetMinutes)}
                          </span>

                          {isCurrent && (
                            <button
                              onClick={() => handleStartStepStudy(step.disciplineId)}
                              className="flex items-center gap-1 rounded-lg bg-[#2ED3A6] px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-[#17B287] cursor-pointer"
                              title="Iniciar estudo agora no cronômetro"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              <span>Estudar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* RIGHT: CICLO DONUT */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40] flex flex-col">
              <div className="border-b border-slate-100 pb-3 dark:bg-[#172235]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#93A2B7] dark:text-[#718096]">
                  Ciclo
                </span>
              </div>

              <div className="relative my-4 flex flex-1 items-center justify-center">
                {(donutData || []).length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={donutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={75}
                        outerRadius={105}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {donutData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1D2B40",
                          border: "1px solid #39414F",
                          borderRadius: 12,
                          color: "#fff",
                        }}
                        formatter={(value: any, name: any) => [
                          formatDurationHM(Number(value)),
                          name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-[#93A2B7] dark:text-[#718096]">
                    Sem matérias no ciclo
                  </div>
                )}

                {(donutData || []).length > 0 && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="num-condensed text-2xl font-bold text-[#0B1120] dark:text-white">
                      {formatDurationHM(totalCycleMinutes)}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#93A2B7] dark:text-[#718096]">
                      1 Rotação
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LAYOUT 2: PLANEJAMENTO SEMANAL */}
      {/* ========================================================================= */}
      {!isCycleMode && (
        <>
          <div className="flex flex-col gap-4 animate-in fade-in duration-200 lg:flex-row lg:items-start">
            {/* Coluna direita: calendário compacto, agendas e distribuição da semana */}
            <aside
              className={`order-last w-full shrink-0 space-y-4 lg:w-[248px] ${
                showCalendarSidebar ? "" : "hidden"
              }`}
            >
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
              <div className="flex flex-col gap-4">
                <div className="w-full">
                {/* Month navigator */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:bg-[#172235]">
                  <button
                    type="button"
                    onClick={() => {
                      const prev = new Date(currentCalendarDate);
                      prev.setMonth(prev.getMonth() - 1);
                      setCurrentCalendarDate(prev);
                    }}
                    className="rounded-lg p-1 text-[#93A2B7] hover:bg-slate-100 hover:text-[#718096] dark:hover:bg-[#172235] dark:hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="num-condensed text-xs font-bold uppercase text-[#0B1120] dark:text-white">
                    {MONTHS_SHORT[currentCalendarDate.getMonth()]}. {currentCalendarDate.getFullYear()}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(currentCalendarDate);
                      next.setMonth(next.getMonth() + 1);
                      setCurrentCalendarDate(next);
                    }}
                    className="rounded-lg p-1 text-[#93A2B7] hover:bg-slate-100 hover:text-[#718096] dark:hover:bg-[#172235] dark:hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Day-of-week letters */}
                <div className="mt-3 grid grid-cols-7 text-center">
                  {["D", "S", "T", "Q", "Q", "S", "S"].map((letter, idx) => (
                    <span key={idx} className="num-condensed text-[10px] font-bold text-[#93A2B7] dark:text-[#718096]">
                      {letter}
                    </span>
                  ))}
                </div>

                {/* Days matrix (selected week highlighted) */}
                <div className="mt-2 grid grid-cols-7 gap-1 text-center">
                  {(miniCalendarDays || []).map((item, idx) => {
                    if (!item.day) return <div key={`empty-${idx}`} className="h-7 w-7" />;
                    return (
                      <button
                        key={`day-${item.day}`}
                        type="button"
                        onClick={() => {
                          const clicked = new Date(currentCalendarDate);
                          clicked.setDate(item.day!);
                          setSelectedCalendarDate(clicked);
                        }}
                        className={`mx-auto flex h-7 w-7 items-center justify-center rounded-md num-condensed text-xs font-medium transition ${
                          item.isToday
                            ? "bg-[#2ED3A6] font-bold text-white"
                            : item.isSelected
                            ? "bg-[#172235] text-white dark:bg-white dark:text-[#0B1120]"
                            : item.inWeek
                            ? "bg-[#2ED3A6]/20 text-[#0B1120] dark:text-white"
                            : "text-[#718096] hover:bg-slate-100 dark:text-[#93A2B7] dark:hover:bg-[#172235]"
                        }`}
                      >
                        {item.day}
                      </button>
                    );
                  })}
                </div>

                </div>

                {/* Mostrar no planejamento */}
                <div className="border-t border-slate-100 pt-4 dark:border-[#263447]">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#93A2B7] dark:text-[#718096]">
                    Mostrar no planejamento
                  </h4>
                  <div className="mt-3 space-y-2">
                    {[
                      { label: "REVISÕES", state: showRevisoes, set: setShowRevisoes, dot: "bg-[#22C55E]" },
                      { label: "HISTÓRICO", state: showHistorico, set: setShowHistorico, dot: "bg-[#58A6FF]" },
                      { label: "PLANEJAMENTO", state: showPlanejamento, set: setShowPlanejamento, dot: "bg-[#F4B544]" },
                    ].map((item) => (
                      <label key={item.label} className="flex cursor-pointer items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                          <span className="text-xs font-bold text-[#718096] dark:text-white">
                            {item.label}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={item.state}
                          onChange={(e) => item.set(e.target.checked)}
                          className="h-4 w-4 cursor-pointer rounded accent-[#F59E0B]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Distribuição da semana */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-[#263447]">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#93A2B7] dark:text-[#718096]">
                  Distribuição da semana
                </h4>
                <span className="num-condensed text-xs font-bold text-[#0B1120] dark:text-white">
                  {formatDurationRef(weekPlannedMinutes)}
                </span>
              </div>

              {weeklyDistribution.length === 0 ? (
                <p className="mt-3 text-[11px] text-[#93A2B7] dark:text-[#718096]">
                  Nada planejado ainda nesta semana.
                </p>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {weeklyDistribution.map((row) => (
                    <div key={row.disciplineId} className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: row.barColor }}
                      />
                      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[#718096] dark:text-[#C4CEDB]">
                        {row.name}
                      </span>
                      <span className="num-condensed shrink-0 text-[11px] font-bold text-[#0B1120] dark:text-white">
                        {formatDurationRef(row.minutes)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            </aside>

            {/* Main: week nav bar + 7-day grid */}
            <div className="min-w-0 flex-1 space-y-4">
              {/* Navigation bar */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-3 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setWeekOffset((prev) => prev - 1)}
                    className="rounded-lg p-1.5 text-[#93A2B7] hover:bg-slate-100 hover:text-[#718096] dark:hover:bg-[#172235] dark:hover:text-white"
                    title="Semana anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="leading-tight">
                    <span className="block text-sm font-bold text-[#0B1120] dark:text-white">
                      {navMonthLabel}
                    </span>
                    <span className="num-condensed block text-[10px] font-semibold text-[#93A2B7] dark:text-[#718096]">
                      {weekRangeLabel}
                    </span>
                  </div>
                  <button
                    onClick={() => setWeekOffset((prev) => prev + 1)}
                    className="rounded-lg p-1.5 text-[#93A2B7] hover:bg-slate-100 hover:text-[#718096] dark:hover:bg-[#172235] dark:hover:text-white"
                    title="Próxima semana"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  {weekOffset !== 0 && (
                    <button
                      onClick={() => setWeekOffset(0)}
                      className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-[#718096] hover:text-[#0B1120] dark:bg-[#172235] dark:text-white"
                    >
                      Hoje
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="hidden items-center gap-2.5 sm:flex">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-[#101827]">
                      <div
                        style={{ width: `${weekProgressPercentage}%` }}
                        className="h-full rounded-full bg-[#22C55E] transition-all duration-300"
                      />
                    </div>
                    <div className="leading-tight">
                      <span className="num-condensed block text-[10px] font-bold text-[#0B1120] dark:text-white">
                        {weekProgressPercentage}% da semana
                      </span>
                      <span className="num-condensed block text-[10px] text-[#93A2B7] dark:text-[#718096]">
                        {formatDurationRef(weekPlannedMinutes)}/
                        {formatDurationHM(weekAvailableMinutes)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsEditingWizard(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-[#718096] transition hover:bg-slate-50 dark:bg-[#172235] dark:text-white dark:hover:bg-[#172235]"
                    title="Refazer o planejamento"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Replanejar</span>
                  </button>

                  {/* Esconde/mostra a barra de calendário e a distribuição da semana */}
                  <button
                    type="button"
                    onClick={() => setShowCalendarSidebar((prev) => !prev)}
                    className="rounded-xl border border-slate-200 p-2 text-[#718096] transition hover:bg-slate-50 dark:border-[#263447] dark:bg-[#172235] dark:text-white dark:hover:bg-[#172235]"
                    title={showCalendarSidebar ? "Ocultar calendário" : "Mostrar calendário"}
                    aria-pressed={showCalendarSidebar}
                  >
                    <PanelRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 7-day timetable grid */}
              <div className="overflow-x-auto">
                <div className="grid min-w-[560px] grid-cols-7 gap-2">
                  {(weekDays || []).map((day) => {
                    // Dias anteriores ao início do planejamento ficam vazios
                    const beforePlanStart =
                      !!activePlan?.startDate && dateToStr(day.date) < activePlan.startDate;

                    const dayBlocks =
                      showPlanejamento && !beforePlanStart
                        ? (weeklySchedule || [])
                            .filter((b) => b.day === day.key)
                            .sort((a, b) => (a.order || 0) - (b.order || 0))
                        : [];

                    const dayReviews =
                      showRevisoes && !beforePlanStart
                        ? reviewItems.filter((r) => getReviewDueYmd(r) === dateToStr(day.date))
                        : [];
                    const dayPlannedMinutes = dayBlocks.reduce(
                      (acc, block) => acc + (block.targetMinutes || 0),
                      0
                    );
                    const dayAvailableMinutes = Math.round(
                      (Number(activePlan?.dailyAvailability?.[day.key]) || 0) * 60
                    );

                    return (
                      <div
                        key={day.key}
                        onDragOver={(e) => {
                          if (!draggingBlockId || beforePlanStart || !showPlanejamento) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          setDragOverDay(day.key);
                        }}
                        onDragLeave={() =>
                          setDragOverDay((prev) => (prev === day.key ? null : prev))
                        }
                        onDrop={(e) => {
                          e.preventDefault();
                          const blockId = e.dataTransfer.getData("text/plain") || draggingBlockId;
                          setDragOverDay(null);
                          setDraggingBlockId(null);
                          if (!blockId || beforePlanStart || !showPlanejamento) return;
                          handleMoveBlockToDay(blockId, day.key);
                        }}
                        className={`flex min-h-[420px] flex-col rounded-2xl border p-1.5 transition ${
                          dragOverDay === day.key && draggingBlockId
                            ? "border-[#2ED3A6] ring-2 ring-[#2ED3A6]/40"
                            : day.isToday
                            ? "border-[#F4B544]/60 bg-white dark:bg-[#1D2B40]"
                            : "border-slate-200/80 bg-white dark:border-[#263447] dark:bg-[#1E2430]"
                        }`}
                      >
                        {/* Day header: dia + tempo planejado/disponível */}
                        <div
                          className={`mb-2 rounded-xl px-1 py-2 text-center ${
                            day.isToday
                              ? "bg-[#2ED3A6]/15"
                              : "bg-slate-50 dark:bg-[#101827]"
                          }`}
                        >
                          <span className="block text-xs font-bold uppercase tracking-wide text-[#0B1120] dark:text-white">
                            {day.shortLabel}
                          </span>
                          <span className="num-condensed block text-[10px] font-semibold text-[#93A2B7] dark:text-[#718096]">
                            {dayPlannedMinutes > 0 ? formatDurationRef(dayPlannedMinutes) : "0h"}/
                            {formatDurationHM(dayAvailableMinutes)}
                          </span>
                        </div>

                        <div className="flex-1 space-y-2">
                          {/* Revisão blocks at top */}
                          {dayReviews.slice(0, 2).map((r) => {
                            const reviewPalette =
                              disciplineColorMap.get(r.disciplineId)?.palette ||
                              DISCIPLINE_PALETTES[0];
                            return (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => setSelectedReview(r)}
                                title="Registrar estudo desta revisão"
                                className={`w-full cursor-pointer rounded-xl border p-2 text-left transition hover:shadow-md ${reviewPalette.bg} ${reviewPalette.border}`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] font-black uppercase text-[#0B1120] dark:text-white">
                                    Revisão
                                  </span>
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 num-condensed text-[9px] font-bold ${reviewPalette.badgeBg} ${reviewPalette.badgeText}`}
                                  >
                                    {r.stage}
                                  </span>
                                </div>
                                <p className="mt-1 line-clamp-3 text-[9px] font-bold leading-tight text-[#0B1120] dark:text-white">
                                  {r.disciplineName}
                                </p>
                              </button>
                            );
                          })}
                          {dayReviews.length > 2 && (
                            <p className="text-center text-[9px] font-bold text-[#0B1120] dark:text-white">
                              +{dayReviews.length - 2} revisões
                            </p>
                          )}

                          {/* Planned blocks */}
                          {(dayBlocks || []).map((block) => {
                            const disc = (disciplines || []).find(
                              (d) => d.id === block.disciplineId
                            );
                            const palette =
                              disciplineColorMap.get(block.disciplineId)?.palette ||
                              DISCIPLINE_PALETTES[0];

                            return (
                              <div
                                key={block.id}
                                draggable
                                title="Arraste para outro dia"
                                onDragStart={(e) => {
                                  setDraggingBlockId(block.id);
                                  e.dataTransfer.effectAllowed = "move";
                                  e.dataTransfer.setData("text/plain", block.id);
                                }}
                                onDragEnd={() => {
                                  setDraggingBlockId(null);
                                  setDragOverDay(null);
                                }}
                                onClick={() => handleOpenEditBlock(block)}
                                className={`group relative cursor-grab rounded-xl border p-2.5 transition-all hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing ${palette.bg} ${palette.border} ${
                                  draggingBlockId === block.id ? "opacity-40" : ""
                                }`}
                              >
                                <p className="text-[10px] font-bold leading-tight line-clamp-2 text-[#0B1120] dark:text-white">
                                  {disc?.name || "Disciplina"}
                                </p>
                                <span className="mt-1 flex items-center gap-1 num-condensed text-[9px] font-semibold text-[#0B1120] opacity-80 dark:text-white">
                                  <Clock className="h-2.5 w-2.5" />
                                  {formatDurationRef(block.targetMinutes)}
                                </span>
                                {(() => {
                                  const topic = (topics || []).find(
                                    (t) =>
                                      t.disciplineId === block.disciplineId &&
                                      !t.parentId &&
                                      t.name
                                  );
                                  if (!topic) return null;
                                  return (
                                    <p className="mt-1 line-clamp-2 text-[9px] leading-snug text-[#0B1120] opacity-75 dark:text-white">
                                      {topic.name}
                                    </p>
                                  );
                                })()}
                                <div className="mt-2 flex items-center justify-end">
                                  <div
                                    className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      onClick={() => handleStartStepStudy(block.disciplineId)}
                                      className="rounded-md bg-white/80 p-1 text-[#172235] hover:bg-white dark:bg-[#172235] dark:text-white"
                                      title="Estudar agora"
                                    >
                                      <Play className="h-3 w-3 fill-current" />
                                    </button>
                                    <button
                                      onClick={() => handleRemoveWeeklyBlock(block.id)}
                                      className="rounded-md bg-white/80 p-1 text-[#F16D75] hover:bg-white dark:bg-[#172235]"
                                      title="Excluir bloco"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {showPlanejamento && !beforePlanStart && (dayBlocks || []).length === 0 && dayReviews.length === 0 && (
                            <button
                              type="button"
                              onClick={() => openAddBlockModal(day.key)}
                              className="flex w-full flex-1 cursor-pointer flex-col items-center justify-start gap-3 rounded-xl px-1 py-4 text-[#93A2B7] transition hover:bg-slate-50 dark:text-[#718096] dark:hover:bg-[#101827]"
                              title="Adicionar bloco"
                            >
                              <span className="text-[10px] font-semibold">
                                {dragOverDay === day.key && draggingBlockId
                                  ? "Soltar aqui"
                                  : "Nada planejado"}
                              </span>
                              <Plus className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        {/* Add button (não aparece nos dias anteriores ao início) */}
                        {!beforePlanStart && (
                        <button
                          type="button"
                          onClick={() => openAddBlockModal(day.key)}
                          className="mt-2 flex w-full items-center justify-center rounded-xl border border-dashed border-[#39475C] py-1.5 text-[#93A2B7] transition hover:border-[#F4B544] hover:text-[#F4B544] dark:bg-[#172235] dark:text-[#718096]"
                          title="Adicionar bloco"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Floating action button */}
          <button
            type="button"
            onClick={() => openAddBlockModal("seg")}
            className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#2ED3A6] text-white shadow-lg shadow-amber-500/20 transition hover:bg-[#17B287] active:scale-95"
            title="Adicionar bloco à agenda"
          >
            <Clock className="h-5 w-5" />
          </button>
        </>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDITAR BLOCO */}
      {/* ========================================================================= */}
      {editingBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-[#263447] dark:bg-[#1D2B40]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:bg-[#172235]">
              <h3 className="text-sm font-bold uppercase text-[#0B1120] dark:text-white">
                Editar Bloco de Estudo
              </h3>
              <button
                type="button"
                onClick={() => setEditingBlock(null)}
                className="rounded-lg p-1 text-[#93A2B7] hover:text-[#718096] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditBlock} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-[#718096] dark:text-[#93A2B7]">
                  Disciplina
                </label>
                <select
                  value={editDisciplineId}
                  onChange={(e) => setEditDisciplineId(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-[#0B1120] focus:border-[#4AE3B8] focus:outline-none dark:bg-[#172235] dark:bg-[#111B2D] dark:text-white"
                >
                  {(disciplines || []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (Peso {d.weight || 1})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#718096] dark:text-[#93A2B7]">
                  Duração da Sessão
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[30, 45, 60, 90, 120, 180].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setEditDurationMinutes(mins)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        editDurationMinutes === mins
                          ? "border-[#F4B544] bg-[#2ED3A6] text-white"
                          : "border-slate-200 bg-slate-50 text-[#718096] hover:bg-slate-100 dark:bg-[#172235] dark:bg-[#111B2D] dark:text-[#C4CEDB]"
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:bg-[#172235]">
                <button
                  type="button"
                  onClick={() => handleRemoveWeeklyBlock(editingBlock.id)}
                  className="flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-[#F16D75] transition hover:bg-[#3B2029] dark:hover:bg-[#F16D75]/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Excluir</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingBlock(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-[#718096] hover:bg-slate-50 dark:bg-[#172235] dark:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#2ED3A6] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#17B287]"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRO DE ESTUDO (revisão selecionada) */}
      {selectedReview && (
        <RegistroEstudoModal
          open
          review={selectedReview}
          onClose={() => setSelectedReview(null)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADICIONAR BLOCO */}
      {/* ========================================================================= */}
      {isAddBlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-[#263447] dark:bg-[#1D2B40]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:bg-[#172235]">
              <h3 className="text-sm font-bold uppercase text-[#0B1120] dark:text-white">
                Adicionar Bloco
              </h3>
              <button
                type="button"
                onClick={() => setIsAddBlockModalOpen(false)}
                className="rounded-lg p-1 text-[#93A2B7] hover:text-[#718096] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddWeeklyBlock} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-[#718096] dark:text-[#93A2B7]">
                  Dia da Semana
                </label>
                <select
                  value={addDay}
                  onChange={(e) => setAddDay(e.target.value as any)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-[#0B1120] focus:border-[#4AE3B8] focus:outline-none dark:bg-[#172235] dark:bg-[#111B2D] dark:text-white"
                >
                  <option value="dom">Domingo (DOM)</option>
                  <option value="seg">Segunda-feira (SEG)</option>
                  <option value="ter">Terça-feira (TER)</option>
                  <option value="qua">Quarta-feira (QUA)</option>
                  <option value="qui">Quinta-feira (QUI)</option>
                  <option value="sex">Sexta-feira (SEX)</option>
                  <option value="sab">Sábado (SÁB)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#718096] dark:text-[#93A2B7]">
                  Disciplina
                </label>
                <select
                  value={addDisciplineId}
                  onChange={(e) => setAddDisciplineId(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-[#0B1120] focus:border-[#4AE3B8] focus:outline-none dark:bg-[#172235] dark:bg-[#111B2D] dark:text-white"
                >
                  <option value="">Selecione uma disciplina...</option>
                  {(disciplines || []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (Peso {d.weight || 1})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#718096] dark:text-[#93A2B7]">
                  Duração da Sessão
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[30, 45, 60, 90, 120, 180].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setAddDurationMinutes(mins)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        addDurationMinutes === mins
                          ? "border-[#F4B544] bg-[#2ED3A6] text-white"
                          : "border-slate-200 bg-slate-50 text-[#718096] hover:bg-slate-100 dark:bg-[#172235] dark:bg-[#111B2D] dark:text-[#C4CEDB]"
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:bg-[#172235]">
                <button
                  type="button"
                  onClick={() => setIsAddBlockModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-[#718096] hover:bg-slate-50 dark:bg-[#172235] dark:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2ED3A6] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#17B287]"
                >
                  Salvar Bloco
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Wizard "Criar planejamento" sobre a página */}
      {isEditingWizard && <PlanejamentoWizard onFinish={() => setIsEditingWizard(false)} />}
    </div>
  );
};

export const PlanejamentoView: React.FC = () => {
  return (
    <ErrorBoundary fallbackTitle="Erro ao carregar o Planejamento">
      <PlanejamentoViewContent />
    </ErrorBoundary>
  );
};
