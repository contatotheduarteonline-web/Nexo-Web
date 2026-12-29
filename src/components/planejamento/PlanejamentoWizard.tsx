import React, { useState, useEffect, useMemo } from "react";
import { useStudy } from "../../context/StudyContext";
import {
  PlanCreationMethod,
  PlanOrganization,
  PlanningMode,
  CycleStep,
  WeeklyScheduleBlock,
} from "../../types";
import { PASTEL_COLORS, formatDurationRef } from "./planShared";
import { buildWeeklyPlan } from "../../lib/planScheduler";
import {
  RotateCw,
  CalendarDays,
  ArrowRight,
  ArrowLeft,
  Check,
  X,
  HelpCircle,
} from "lucide-react";

interface PlanejamentoWizardProps {
  onFinish?: () => void;
}

// ---------- Time input helpers ----------
function decimalHoursToTimeString(hours: number): string {
  const totalMinutes = Math.round((Number(hours) || 0) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function parseTimeStringToDecimalHours(
  input: string
): { decimalHours: number; formattedStr: string } {
  const cleaned = input.replace(/[^\d:]/g, "");
  let hours = 0;
  let minutes = 0;

  if (cleaned.includes(":")) {
    const parts = cleaned.split(":");
    hours = parseInt(parts[0], 10) || 0;
    minutes = parseInt(parts[1], 10) || 0;
  } else {
    if (cleaned.length <= 2) {
      hours = parseInt(cleaned, 10) || 0;
    } else if (cleaned.length === 3) {
      hours = parseInt(cleaned.slice(0, 1), 10) || 0;
      minutes = parseInt(cleaned.slice(1), 10) || 0;
    } else {
      hours = parseInt(cleaned.slice(0, 2), 10) || 0;
      minutes = parseInt(cleaned.slice(2, 4), 10) || 0;
    }
  }

  if (minutes >= 60) {
    hours += Math.floor(minutes / 60);
    minutes = minutes % 60;
  }
  if (hours > 24 || (hours === 24 && minutes > 0)) {
    hours = 24;
    minutes = 0;
  }

  const decimalHours = hours + minutes / 60;
  const formattedStr = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  return { decimalHours, formattedStr };
}

function formatTimeStringOnType(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 4);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

const STEPS = [
  { num: 1, label: "Organização" },
  { num: 2, label: "Disciplinas" },
  { num: 3, label: "Relevância" },
  { num: 4, label: "Horários" },
];

const DAY_ROWS = [
  { key: "dom", label: "DOM" },
  { key: "seg", label: "SEG" },
  { key: "ter", label: "TER" },
  { key: "qua", label: "QUA" },
  { key: "qui", label: "QUI" },
  { key: "sex", label: "SEX" },
  { key: "sab", label: "SÁB" },
] as const;

const MIN_OPTIONS = [
  { label: "30min", value: 30 },
  { label: "45min", value: 45 },
  { label: "1h", value: 60 },
];

const MAX_OPTIONS = [
  { label: "1h", value: 60 },
  { label: "1h30min", value: 90 },
  { label: "2h", value: 120 },
];

// Simple stylized kanban-board illustration for the choice screen
const KanbanIllustration: React.FC = () => (
  <svg viewBox="0 0 340 190" className="mx-auto h-44 w-auto" fill="none">
    {/* Board */}
    <rect x="72" y="16" width="196" height="152" rx="10" fill="#111B2D" stroke="#39414F" strokeWidth="2" />
    <line x1="137" y1="20" x2="137" y2="164" stroke="#39414F" strokeWidth="1.5" />
    <line x1="202" y1="20" x2="202" y2="164" stroke="#39414F" strokeWidth="1.5" />
    {/* Sticky notes */}
    <rect x="83" y="28" width="42" height="26" rx="3" fill="#A3E4D7" />
    <rect x="83" y="60" width="42" height="26" rx="3" fill="#F7DC6F" />
    <rect x="83" y="92" width="42" height="26" rx="3" fill="#F5CBA7" />
    <rect x="148" y="28" width="42" height="26" rx="3" fill="#A2C2F5" />
    <rect x="148" y="60" width="42" height="26" rx="3" fill="#F1948A" />
    <rect x="213" y="28" width="42" height="26" rx="3" fill="#A2C2F5" />
    <rect x="213" y="60" width="42" height="26" rx="3" fill="#F7DC6F" />
    <rect x="213" y="92" width="42" height="26" rx="3" fill="#A3E4D7" />
    {/* Left figure */}
    <circle cx="36" cy="112" r="10" fill="#718096" />
    <rect x="24" y="126" width="24" height="42" rx="11" fill="#39475C" />
    {/* Right figure */}
    <circle cx="306" cy="104" r="10" fill="#93A2B7" />
    <rect x="294" y="118" width="24" height="42" rx="11" fill="#718096" />
  </svg>
);

export const PlanejamentoWizard: React.FC<PlanejamentoWizardProps> = ({ onFinish }) => {
  const { activeEdital, activePlan, updateStudyPlan, setActiveTab } = useStudy();

  const [stage, setStage] = useState<"choice" | "steps">(activePlan ? "steps" : "choice");
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [planningMode, setPlanningMode] = useState<PlanningMode>("CYCLE");
  const [creationMethod, setCreationMethod] = useState<PlanCreationMethod>("manual");

  const [dailyAvailability, setDailyAvailability] = useState({
    seg: 3,
    ter: 3,
    qua: 3,
    qui: 3,
    sex: 3,
    sab: 4,
    dom: 0,
  });
  const [dayEnabled, setDayEnabled] = useState<Record<string, boolean>>({
    seg: true,
    ter: true,
    qua: true,
    qui: true,
    sex: true,
    sab: true,
    dom: false,
  });
  const [dailyTimeStrings, setDailyTimeStrings] = useState<Record<string, string>>({
    seg: "03:00",
    ter: "03:00",
    qua: "03:00",
    qui: "03:00",
    sex: "03:00",
    sab: "04:00",
    dom: "00:00",
  });

  const [minSessionMinutes, setMinSessionMinutes] = useState<number>(30);
  const [maxSessionMinutes, setMaxSessionMinutes] = useState<number>(90);

  const [priorityConfig, setPriorityConfig] = useState<
    Record<string, { importance: number; knowledgeLevel: number; enabled: boolean }>
  >({});

  const disciplines = activeEdital?.disciplines || [];

  // Initialize data from activePlan or defaults
  useEffect(() => {
    if (activePlan) {
      if (activePlan.planningMode) {
        setPlanningMode(activePlan.planningMode);
      } else if (activePlan.organizationType) {
        setPlanningMode(activePlan.organizationType === "semanal" ? "WEEKLY" : "CYCLE");
      }
      if (activePlan.creationMethod) setCreationMethod(activePlan.creationMethod);
      if (activePlan.dailyAvailability) {
        setDailyAvailability(activePlan.dailyAvailability);
        const timeStrings: Record<string, string> = {};
        const enabled: Record<string, boolean> = {};
        Object.entries(activePlan.dailyAvailability).forEach(([dayKey, val]) => {
          timeStrings[dayKey] = decimalHoursToTimeString(Number(val) || 0);
          enabled[dayKey] = (Number(val) || 0) > 0;
        });
        setDailyTimeStrings(timeStrings);
        setDayEnabled(enabled);
      }
      if (activePlan.minSessionMinutes) setMinSessionMinutes(activePlan.minSessionMinutes);
      if (activePlan.maxSessionMinutes) setMaxSessionMinutes(activePlan.maxSessionMinutes);

      const map: Record<string, { importance: number; knowledgeLevel: number; enabled: boolean }> =
        {};
      const hasBlocks =
        (activePlan.cycle || []).length > 0 ||
        (activePlan.weeklySchedule || []).length > 0;
      disciplines.forEach((d) => {
        const existing = (activePlan.cycle || []).find((s) => s.disciplineId === d.id);
        map[d.id] = {
          importance: existing?.importance || (d.weight === 3 ? 5 : d.weight === 2 ? 3 : 2),
          knowledgeLevel: existing?.knowledgeLevel || 3,
          enabled: hasBlocks
            ? (activePlan.cycle || []).some((s) => s.disciplineId === d.id) ||
              (activePlan.weeklySchedule || []).some((b) => b.disciplineId === d.id)
            : true,
        };
      });
      setPriorityConfig(map);
    } else {
      const map: Record<string, { importance: number; knowledgeLevel: number; enabled: boolean }> =
        {};
      disciplines.forEach((d) => {
        map[d.id] = {
          importance: d.weight === 3 ? 5 : d.weight === 2 ? 3 : 2,
          knowledgeLevel: 3,
          enabled: true,
        };
      });
      setPriorityConfig(map);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlan, activeEdital]);

  const totalWeeklyHours = useMemo(() => {
    return (Object.values(dailyAvailability) as number[]).reduce(
      (a: number, b: number) => a + (Number(b) || 0),
      0
    );
  }, [dailyAvailability]);

  // ---------- Motor de cálculo ----------
  const enabledDisciplines = useMemo(() => {
    return disciplines.filter((d) => priorityConfig[d.id]?.enabled !== false);
  }, [disciplines, priorityConfig]);

  // Grade calculada pelo motor único: cada dia é preenchido até o tempo configurado,
  // cada bloco respeita o mínimo/máximo de sessão e a semana soma a carga definida.
  const schedule = useMemo(
    () =>
      buildWeeklyPlan({
        disciplines: enabledDisciplines.map((disc) => {
          const config = priorityConfig[disc.id];
          return {
            id: disc.id,
            importance: config?.importance ?? (disc.weight === 3 ? 5 : disc.weight === 2 ? 3 : 2),
            knowledgeLevel: config?.knowledgeLevel ?? 3,
          };
        }),
        dailyAvailability,
        minSessionMinutes,
        maxSessionMinutes,
      }),
    [enabledDisciplines, priorityConfig, dailyAvailability, minSessionMinutes, maxSessionMinutes]
  );

  const calculatedDistribution = useMemo(
    () =>
      schedule.allocation.flatMap((item) => {
        const discipline = disciplines.find((d) => d.id === item.disciplineId);
        if (!discipline) return [];
        return [
          {
            discipline,
            weightPercentage: item.weightPercentage,
            totalMinutes: item.totalMinutes,
            blockMinutes: item.blockMinutes,
          },
        ];
      }),
    [schedule, disciplines]
  );

  // Distribution badges sorted by percentage (highest first) for display
  const sortedDistribution = useMemo(
    () =>
      [...calculatedDistribution].sort(
        (a, b) => b.weightPercentage - a.weightPercentage
      ),
    [calculatedDistribution]
  );

  // Ciclo intercalado gerado a partir dos mesmos blocos da grade semanal
  const generatedCycle = useMemo<CycleStep[]>(
    () =>
      schedule.cycle.map((step) => ({
        id: `step-auto-${step.order}-${Date.now()}`,
        disciplineId: step.disciplineId,
        targetMinutes: step.targetMinutes,
        order: step.order,
        importance: priorityConfig[step.disciplineId]?.importance,
        knowledgeLevel: priorityConfig[step.disciplineId]?.knowledgeLevel,
        weightPercentage: calculatedDistribution.find(
          (item) => item.discipline.id === step.disciplineId
        )?.weightPercentage,
      })),
    [schedule, priorityConfig, calculatedDistribution]
  );

  // Blocos da semana: cada dia preenchido até o tempo configurado
  const generatedWeeklySchedule = useMemo<WeeklyScheduleBlock[]>(
    () =>
      schedule.weeklySchedule.map((block) => ({
        id: `wb-auto-${block.day}-${block.order}-${Date.now()}`,
        day: block.day,
        disciplineId: block.disciplineId,
        targetMinutes: block.targetMinutes,
        order: block.order,
      })),
    [schedule]
  );

  const handleSaveAndApply = () => {
    if (!activePlan) return;

    const organizationType: PlanOrganization = planningMode === "WEEKLY" ? "semanal" : "ciclo";

    updateStudyPlan(activePlan.id, {
      planningMode,
      organizationType,
      creationMethod,
      weeklyGoalHours: totalWeeklyHours,
      minSessionMinutes,
      maxSessionMinutes,
      dailyAvailability,
      cycle: generatedCycle.length > 0 ? generatedCycle : activePlan.cycle,
      weeklySchedule:
        generatedWeeklySchedule.length > 0
          ? generatedWeeklySchedule
          : activePlan.weeklySchedule,
    });

    if (onFinish) {
      onFinish();
    } else {
      setActiveTab("planejamento");
    }
  };

  // ---------- Time input handlers ----------
  const handleTimeChange = (dayKey: string, raw: string) => {
    const masked = formatTimeStringOnType(raw);
    setDailyTimeStrings((prev) => ({ ...prev, [dayKey]: masked }));
    if (masked.length >= 4) {
      const parsed = parseTimeStringToDecimalHours(masked);
      setDailyAvailability((prev) => ({ ...prev, [dayKey]: parsed.decimalHours }));
    }
  };

  const handleTimeBlur = (dayKey: string) => {
    const parsed = parseTimeStringToDecimalHours(dailyTimeStrings[dayKey] || "00:00");
    setDailyTimeStrings((prev) => ({ ...prev, [dayKey]: parsed.formattedStr }));
    setDailyAvailability((prev) => ({ ...prev, [dayKey]: parsed.decimalHours }));
  };

  const toggleDay = (dayKey: string, checked: boolean) => {
    setDayEnabled((prev) => ({ ...prev, [dayKey]: checked }));
    if (!checked) {
      setDailyAvailability((prev) => ({ ...prev, [dayKey]: 0 }));
      setDailyTimeStrings((prev) => ({ ...prev, [dayKey]: "00:00" }));
    } else if (!(dailyAvailability[dayKey as keyof typeof dailyAvailability] > 0)) {
      setDailyAvailability((prev) => ({ ...prev, [dayKey]: 1 }));
      setDailyTimeStrings((prev) => ({ ...prev, [dayKey]: "01:00" }));
    }
  };

  const footerBtnBase =
    "rounded-xl px-5 py-2.5 text-xs font-bold transition cursor-pointer flex items-center gap-2";
  const btnPrimary = `${footerBtnBase} bg-[#527DFF] text-white hover:bg-[#416CEB] active:scale-95`;
  const btnSecondary = `${footerBtnBase} border border-[#39475C] text-[#718096] hover:bg-slate-50 dark:bg-[#172235] dark:text-white dark:hover:bg-[#172235]`;

  // =========================================================================
  // CHOICE SCREEN: Manual vs Ajuda do Nexo
  // =========================================================================
  if (stage === "choice") {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
          <div className="flex items-start justify-between">
            <h2 className="font-condensed text-2xl font-bold uppercase text-[#0B1120] dark:text-white">
              Criar Planejamento
            </h2>
            {activePlan && (
              <button
                type="button"
                onClick={onFinish}
                className="rounded-lg p-1 text-[#93A2B7] hover:text-[#718096] dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-[#718096] dark:text-[#C4CEDB]">
            Como você deseja criar o seu Planejamento? De forma{" "}
            <strong className="text-[#0B1120] dark:text-white">manual</strong>, ou prefere a
            ajuda do <strong className="text-[#F4B544]">Nexo</strong>?
          </p>

          <div className="mt-6">
            <KanbanIllustration />
          </div>

          <div className="mt-6 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCreationMethod("automatico");
                setStage("steps");
              }}
              className="w-full max-w-xs rounded-xl bg-[#527DFF] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#416CEB] active:scale-95 transition cursor-pointer"
            >
              Quero Ajuda do Nexo
            </button>
            <button
              type="button"
              onClick={() => {
                setCreationMethod("manual");
                setStage("steps");
              }}
              className="text-xs text-[#718096] underline underline-offset-4 hover:text-[#172235] dark:text-[#93A2B7] dark:hover:text-white"
            >
              Criar de Forma Manual
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4-STEP WIZARD
  // =========================================================================
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Header + Stepper */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
        <div className="flex items-center justify-between">
          <h2 className="font-condensed text-xl font-bold uppercase text-[#0B1120] dark:text-white">
            {activePlan ? "Editar" : "Criar"} Planejamento
          </h2>
          {activePlan && (
            <button
              type="button"
              onClick={onFinish}
              className="rounded-lg p-1 text-[#93A2B7] hover:text-[#718096] dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Stepper */}
        <div className="mt-6 flex items-start">
          {STEPS.map((s, idx) => {
            const isActive = currentStep === s.num;
            const isDone = currentStep > s.num;
            return (
              <React.Fragment key={s.num}>
                <div className="flex w-20 flex-col items-center gap-1.5">
                  <div
                    className={`num-condensed flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold transition ${
                      isActive
                        ? "bg-[#527DFF] text-white shadow-sm"
                        : isDone
                        ? "border border-[#F4B544] bg-[#527DFF]/15 text-[#F4B544]"
                        : "border border-[#39475C] text-[#93A2B7] dark:border-[#223149] dark:text-[#718096]"
                    }`}
                  >
                    {String(s.num).padStart(2, "0")}
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wide ${
                      isActive
                        ? "text-[#0B1120] dark:text-white"
                        : "text-[#93A2B7] dark:text-[#718096]"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div
                    className={`mt-4 h-[2px] flex-1 rounded-full transition-colors ${
                      currentStep > s.num
                        ? "bg-[#527DFF]/60"
                        : "bg-slate-200 dark:bg-[#172235]"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* STEP 1: ORGANIZAÇÃO */}
      {/* ========================================================================= */}
      {currentStep === 1 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
          <p className="text-sm text-[#718096] dark:text-[#C4CEDB]">
            Para iniciar o seu planejamento, escolha a melhor forma de visualização para você:
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Ciclo de Estudos */}
            <button
              type="button"
              onClick={() => setPlanningMode("CYCLE")}
              className={`flex cursor-pointer flex-col items-center rounded-2xl border p-6 text-center transition-all ${
                planningMode === "CYCLE"
                  ? "border-[#F4B544] bg-[#527DFF]/10 ring-1 ring-[#527DFF]"
                  : "border-slate-200 bg-white hover:border-[#39475C] dark:border-[#39475C] dark:bg-[#172235] dark:bg-[#111B2D] dark:hover:border-[#39475C]"
              }`}
            >
              <RotateCw
                className={`h-12 w-12 transition ${
                  planningMode === "CYCLE" ? "text-[#F4B544]" : "text-[#718096] dark:text-[#93A2B7]"
                }`}
                strokeWidth={1.5}
              />
              <h4 className="mt-4 text-sm font-bold text-[#0B1120] dark:text-white">
                Ciclo de Estudos
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-[#718096] dark:text-[#93A2B7]">
                Estude as disciplinas em uma ordem rotativa, sem depender de dias fixos. Ideal
                para quem precisa de flexibilidade na rotina.
              </p>
            </button>

            {/* Planejamento Semanal */}
            <button
              type="button"
              onClick={() => setPlanningMode("WEEKLY")}
              className={`flex cursor-pointer flex-col items-center rounded-2xl border p-6 text-center transition-all ${
                planningMode === "WEEKLY"
                  ? "border-[#F4B544] bg-[#527DFF]/10 ring-1 ring-[#527DFF]"
                  : "border-slate-200 bg-white hover:border-[#39475C] dark:border-[#39475C] dark:bg-[#172235] dark:bg-[#111B2D] dark:hover:border-[#39475C]"
              }`}
            >
              <CalendarDays
                className={`h-12 w-12 transition ${
                  planningMode === "WEEKLY"
                    ? "text-[#F4B544]"
                    : "text-[#718096] dark:text-[#93A2B7]"
                }`}
                strokeWidth={1.5}
              />
              <h4 className="mt-4 text-sm font-bold text-[#0B1120] dark:text-white">
                Planejamento Semanal
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-[#718096] dark:text-[#93A2B7]">
                Define quais matérias estudar em cada dia da semana. Ótimo para quem prefere
                uma rotina fixa e estruturada.
              </p>
            </button>
          </div>

          <div className="mt-6 flex justify-end">
            <button type="button" onClick={() => setCurrentStep(2)} className={btnPrimary}>
              <span>Próximo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 2: DISCIPLINAS */}
      {/* ========================================================================= */}
      {currentStep === 2 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
          <p className="text-sm text-[#718096] dark:text-[#C4CEDB]">
            Selecione quais das <strong className="text-[#0B1120] dark:text-white">suas disciplinas</strong>{" "}
            você deseja colocar no seu planejamento.
          </p>
          <p className="mt-1 text-xs text-[#93A2B7] dark:text-[#718096]">
            Você poderá adicionar outras disciplinas a qualquer momento.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {disciplines.map((disc) => {
              const enabled = priorityConfig[disc.id]?.enabled !== false;
              return (
                <button
                  key={disc.id}
                  type="button"
                  onClick={() =>
                    setPriorityConfig((prev) => ({
                      ...prev,
                      [disc.id]: {
                        importance: prev[disc.id]?.importance || 3,
                        knowledgeLevel: prev[disc.id]?.knowledgeLevel || 3,
                        enabled: !enabled,
                      },
                    }))
                  }
                  className={`cursor-pointer rounded-xl border px-3 py-3 text-xs font-semibold leading-snug transition ${
                    enabled
                      ? "border-[#F4B544] bg-[#527DFF]/15 text-[#0B1120] dark:text-white"
                      : "border-slate-200 bg-white text-[#718096] hover:border-[#39475C] dark:bg-[#172235] dark:bg-[#111B2D] dark:text-[#93A2B7] dark:hover:border-[#39475C]"
                  }`}
                >
                  {disc.name}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button type="button" onClick={() => setCurrentStep(1)} className={btnSecondary}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              disabled={enabledDisciplines.length === 0}
              className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <span>Próximo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 3: RELEVÂNCIA */}
      {/* ========================================================================= */}
      {currentStep === 3 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
          <p className="text-sm text-[#718096] dark:text-[#C4CEDB]">
            Para cada disciplina, selecione a importância (ou peso) para sua prova e seu grau
            de conhecimento:
          </p>

          <div className="mt-5 flex flex-col gap-5 lg:flex-row">
            {/* Left: discipline cards with sliders */}
            <div className="flex-1 space-y-3">
              {enabledDisciplines.map((disc) => {
                const cfg = priorityConfig[disc.id] || {
                  importance: 3,
                  knowledgeLevel: 3,
                  enabled: true,
                };
                const setSlider = (field: "importance" | "knowledgeLevel", value: number) =>
                  setPriorityConfig((prev) => ({
                    ...prev,
                    [disc.id]: { ...cfg, [field]: value },
                  }));

                return (
                  <div
                    key={disc.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:bg-[#172235] dark:bg-[#111B2D]"
                  >
                    <p className="text-sm font-bold text-[#0B1120] dark:text-white">
                      {disc.name}
                    </p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#93A2B7]">
                            Importância
                          </span>
                          <span className="num-condensed text-sm font-bold text-[#F4B544]">
                            ({cfg.importance})
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          step={1}
                          value={cfg.importance}
                          onChange={(e) => setSlider("importance", Number(e.target.value))}
                          className="mt-1.5 w-full cursor-pointer accent-[#F4B544]"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#93A2B7]">
                            Conhecimento
                          </span>
                          <span className="num-condensed text-sm font-bold text-[#F4B544]">
                            ({cfg.knowledgeLevel})
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          step={1}
                          value={cfg.knowledgeLevel}
                          onChange={(e) => setSlider("knowledgeLevel", Number(e.target.value))}
                          className="mt-1.5 w-full cursor-pointer accent-[#F4B544]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: distribution badges */}
            <div className="w-full shrink-0 space-y-2 lg:w-60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#93A2B7]">
                Distribuição
              </span>
              {calculatedDistribution.length === 0 ? (
                <p className="text-xs text-[#93A2B7]">
                  Defina os horários na próxima etapa para calcular.
                </p>
              ) : (
                sortedDistribution.map((item, idx) => (
                  <div
                    key={item.discipline.id}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5"
                    style={{
                      backgroundColor: PASTEL_COLORS[idx % PASTEL_COLORS.length],
                    }}
                  >
                    <span className="num-condensed text-xs font-bold text-[#0B1120]">
                      {item.weightPercentage}%
                    </span>
                    <span className="truncate text-[11px] font-semibold text-[#0B1120]">
                      {item.discipline.name}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button type="button" onClick={() => setCurrentStep(2)} className={btnSecondary}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentStep(4)}
              disabled={enabledDisciplines.length === 0}
              className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <span>Próximo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* STEP 4: HORÁRIOS */}
      {/* ========================================================================= */}
      {currentStep === 4 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-[#263447] dark:bg-[#1D2B40]">
          <p className="text-sm text-[#718096] dark:text-[#C4CEDB]">
            Quais dias e quantas horas pretende estudar?
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {DAY_ROWS.map((day) => {
              const enabled = dayEnabled[day.key];
              return (
                <label
                  key={day.key}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:bg-[#172235]"
                >
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => toggleDay(day.key, e.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded accent-[#527DFF]"
                  />
                  <span
                    className={`flex h-8 min-w-[72px] items-center justify-center rounded-full px-4 text-[11px] font-bold tracking-wide transition ${
                      enabled
                        ? "bg-[#527DFF] text-white shadow-sm"
                        : "bg-slate-200 text-[#718096] dark:bg-[#39475C] dark:text-[#93A2B7]"
                    }`}
                  >
                    {day.label}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="00:00"
                    maxLength={5}
                    value={dailyTimeStrings[day.key] ?? "00:00"}
                    onChange={(e) => handleTimeChange(day.key, e.target.value)}
                    onBlur={() => handleTimeBlur(day.key)}
                    disabled={!enabled}
                    className="w-20 rounded-lg border border-slate-200 bg-white py-1 text-center font-mono text-sm font-semibold text-[#0B1120] focus:border-[#7DA2FF] focus:outline-none disabled:opacity-40 dark:bg-[#172235] dark:bg-[#111B2D] dark:text-white"
                  />
                  <span className="text-[10px] text-[#93A2B7]">horas diárias</span>
                </label>
              );
            })}
          </div>

          {/* Weekly total */}
          <div className="mt-4 flex justify-end">
            <div className="rounded-xl border border-[#F4B544] px-4 py-2 text-xs font-bold text-[#0B1120] dark:text-white">
              Total na Semana:{" "}
              <span className="num-condensed text-[#F4B544]">
                {totalWeeklyHours > 0 ? `${totalWeeklyHours}h` : "0min"}
              </span>
            </div>
          </div>

          {/* Min / Max per discipline */}
          <div className="mt-6 border-t border-slate-100 pt-5 dark:bg-[#172235]">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#0B1120] dark:text-white">
              Qual <span className="text-[#F4B544]">mínimo</span> e{" "}
              <span className="text-[#F4B544]">máximo</span> de tempo que deseja estudar uma
              mesma disciplina?
              <HelpCircle className="h-4 w-4 text-[#93A2B7]" />
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <select
                value={minSessionMinutes}
                onChange={(e) => setMinSessionMinutes(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1120] focus:border-[#7DA2FF] focus:outline-none dark:bg-[#172235] dark:bg-[#111B2D] dark:text-white"
              >
                {MIN_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <span className="text-xs text-[#93A2B7]">a</span>
              <select
                value={maxSessionMinutes}
                onChange={(e) => setMaxSessionMinutes(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B1120] focus:border-[#7DA2FF] focus:outline-none dark:bg-[#172235] dark:bg-[#111B2D] dark:text-white"
              >
                {MAX_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Prévia da semana que será gravada no planejamento */}
          {generatedWeeklySchedule.length > 0 && (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#263447] dark:bg-[#172235]">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#93A2B7]">
                  Prévia da semana
                </p>
                <span className="num-condensed text-xs font-bold text-[#F4B544]">
                  {formatDurationRef(schedule.scheduledMinutes)} · {generatedWeeklySchedule.length} blocos
                </span>
              </div>

              <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {DAY_ROWS.map((day) => {
                  const dayBlocks = generatedWeeklySchedule.filter((b) => b.day === day.key);
                  return (
                    <div
                      key={day.key}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#111B2D]"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wide text-[#93A2B7]">
                        {day.label}
                      </span>
                      <span className="num-condensed text-[11px] font-semibold text-[#0B1120] dark:text-white">
                        {dayBlocks.length === 0
                          ? "—"
                          : dayBlocks.map((b) => formatDurationRef(b.targetMinutes)).join(" + ")}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 space-y-1">
                {sortedDistribution.map((item, idx) => (
                  <div key={item.discipline.id} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 text-[11px] font-semibold text-[#0B1120] dark:text-white">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: PASTEL_COLORS[idx % PASTEL_COLORS.length] }}
                      />
                      <span className="truncate">{item.discipline.name}</span>
                    </span>
                    <span className="num-condensed shrink-0 text-[11px] font-bold text-[#718096] dark:text-[#C4CEDB]">
                      {formatDurationRef(item.totalMinutes)} · {item.blockMinutes.length}{" "}
                      {item.blockMinutes.length === 1 ? "bloco" : "blocos"}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-[10px] text-[#93A2B7]">
                Cada dia é preenchido até o tempo configurado e cada bloco respeita o mínimo e o
                máximo de sessão.
              </p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <button type="button" onClick={() => setCurrentStep(3)} className={btnSecondary}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAndApply}
              disabled={!activePlan || totalWeeklyHours === 0}
              className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>Concluir</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
