import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useStudy } from "../../context/StudyContext";
import type {
  CycleStep,
  PlanCreationMethod,
  PlanningMode,
  StudyPlan,
  WeeklyScheduleBlock,
} from "../../types";
import { buildWeeklyPlan } from "../../lib/planScheduler";
import { formatDurationRef } from "./planShared";
import { WizardShell } from "./wizard/WizardShell";
import { ChoiceStep } from "./wizard/ChoiceStep";
import { FormatoStep } from "./wizard/FormatoStep";
import { DisciplinasStep, type WizardDiscipline } from "./wizard/DisciplinasStep";
import { RotinaStep } from "./wizard/RotinaStep";
import { RatingStep } from "./wizard/RatingStep";
import {
  PeriodoStep,
  examEveDate,
  formatShortDate,
  toDateInputValue,
  type PeriodEndMode,
  type PeriodStartMode,
} from "./wizard/PeriodoStep";
import { DistributionPreview, type DistributionRow } from "./wizard/DistributionPreview";
import { BuildingOverlay } from "./wizard/BuildingOverlay";
import {
  DETAILED_STEPS,
  IMPORTANCE_LABELS,
  KNOWLEDGE_LABELS,
  SIMPLE_STEPS,
  type DisciplineConfig,
  type WizardStep,
  type WizardSummaryData,
} from "./wizard/types";

interface PlanejamentoWizardProps {
  onFinish?: () => void;
}

const DEFAULT_AVAILABILITY: StudyPlan["dailyAvailability"] = {
  seg: 2,
  ter: 2,
  qua: 2,
  qui: 2,
  sex: 2,
  sab: 2,
  dom: 0,
};

const STEP_COPY: Record<
  WizardStep["key"],
  { title: string; subtitle: string }
> = {
  formato: {
    title: "Como você prefere organizar seus estudos?",
    subtitle: "Dá para trocar depois, sem perder o que você já registrou.",
  },
  disciplinas: {
    title: "Quais disciplinas entram no planejamento?",
    subtitle: "Comece pelas sugeridas se estiver em dúvida.",
  },
  rotina: {
    title: "Qual é a sua semana de estudos?",
    subtitle: "É com base nisso que o Nexo distribui as disciplinas na sua semana.",
  },
  conhecimento: {
    title: "Quanto você já conhece de cada disciplina?",
    subtitle: "Quanto menos você domina, mais tempo a disciplina ganha no planejamento.",
  },
  peso: {
    title: "Quanto cada disciplina pesa na prova?",
    subtitle: "Consulte o edital ou provas anteriores. Se não souber, marque “Médio”.",
  },
  periodo: {
    title: "Quando começa e até quando vai?",
    subtitle: "O Nexo usa o período para distribuir o conteúdo até a reta final.",
  },
};

const withDuration = (minutes: number) => (minutes > 0 ? formatDurationRef(minutes) : "—");

/**
 * Wizard "Criar planejamento": modal em duas colunas com as etapas de formato,
 * disciplinas, rotina, conhecimento, peso na prova e período. A grade é montada
 * pelo motor único (`planScheduler`), que preenche cada dia até o tempo
 * configurado e mantém cada bloco entre o mínimo e o máximo de sessão.
 */
export const PlanejamentoWizard: React.FC<PlanejamentoWizardProps> = ({ onFinish }) => {
  const { activeEdital, activePlan, updateStudyPlan } = useStudy();
  const disciplines = useMemo(() => activeEdital?.disciplines || [], [activeEdital]);

  const [stage, setStage] = useState<"choice" | "steps" | "building">("choice");
  const [wizardMode, setWizardMode] = useState<"simple" | "detailed">("detailed");
  const [stepIndex, setStepIndex] = useState(0);
  const [creationMethod, setCreationMethod] = useState<PlanCreationMethod>("automatico");

  const [planningMode, setPlanningMode] = useState<PlanningMode>("WEEKLY");
  const [topicSelection, setTopicSelection] = useState<"suggested" | "manual">("suggested");
  const [config, setConfig] = useState<Record<string, DisciplineConfig>>({});

  const [dailyAvailability, setDailyAvailability] =
    useState<StudyPlan["dailyAvailability"]>(DEFAULT_AVAILABILITY);
  const [dayEnabled, setDayEnabled] = useState<Record<string, boolean>>({
    seg: true,
    ter: true,
    qua: true,
    qui: true,
    sex: true,
    sab: true,
    dom: false,
  });
  const [minSessionMinutes, setMinSessionMinutes] = useState<number>(45);
  const [maxSessionMinutes, setMaxSessionMinutes] = useState<number>(90);

  const [startMode, setStartMode] = useState<PeriodStartMode>("today");
  const [startDate, setStartDate] = useState<string>(toDateInputValue(new Date()));
  const [endMode, setEndMode] = useState<PeriodEndMode>("none");
  const [endDate, setEndDate] = useState<string>("");

  // ---------- Estado inicial a partir do plano ativo ----------
  useEffect(() => {
    if (!activePlan) return;
    if (activePlan.planningMode) setPlanningMode(activePlan.planningMode);
    else if (activePlan.organizationType)
      setPlanningMode(activePlan.organizationType === "semanal" ? "WEEKLY" : "CYCLE");
    if (activePlan.creationMethod) setCreationMethod(activePlan.creationMethod);
    if (activePlan.topicSelection) setTopicSelection(activePlan.topicSelection);
    if (activePlan.dailyAvailability) {
      setDailyAvailability(activePlan.dailyAvailability);
      const enabled: Record<string, boolean> = {};
      Object.entries(activePlan.dailyAvailability).forEach(([dayKey, value]) => {
        enabled[dayKey] = (Number(value) || 0) > 0;
      });
      setDayEnabled(enabled);
    }
    if (activePlan.minSessionMinutes) setMinSessionMinutes(activePlan.minSessionMinutes);
    if (activePlan.maxSessionMinutes) setMaxSessionMinutes(activePlan.maxSessionMinutes);
    if (activePlan.startDate) setStartDate(activePlan.startDate);
    if (activePlan.examDate) {
      setEndMode(activePlan.endDate ? "custom" : "examEve");
      setEndDate(activePlan.endDate || examEveDate(activePlan.examDate));
    }
  }, [activePlan]);

  useEffect(() => {
    const hasBlocks =
      (activePlan?.weeklySchedule || []).length > 0 || (activePlan?.cycle || []).length > 0;
    const next: Record<string, DisciplineConfig> = {};
    disciplines.forEach((disc) => {
      const cycleStep = (activePlan?.cycle || []).find((step) => step.disciplineId === disc.id);
      const inSchedule = (activePlan?.weeklySchedule || []).some(
        (block) => block.disciplineId === disc.id
      );
      next[disc.id] = {
        importance:
          cycleStep?.importance ?? (disc.weight === 3 ? 5 : disc.weight === 2 ? 3 : 2),
        knowledge: cycleStep?.knowledgeLevel ?? disc.knowledgeLevel ?? 3,
        enabled: hasBlocks ? Boolean(inSchedule || cycleStep) : false,
      };
    });
    setConfig(next);
  }, [activePlan, disciplines]);

  // ---------- Derivados ----------
  const steps = wizardMode === "simple" ? SIMPLE_STEPS : DETAILED_STEPS;
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  const disciplineIndex = useMemo(() => {
    const map = new Map<string, number>();
    disciplines.forEach((disc, index) => map.set(disc.id, index));
    return map;
  }, [disciplines]);

  // Sugeridas: disciplinas de maior peso no edital. Quando o edital não traz
  // pesos altos, sugerimos a metade com mais peso e mais assuntos.
  const suggestedIds = useMemo(() => {
    const topics = activeEdital?.topics || [];
    const strong = disciplines.filter(
      (disc) => disc.priority === "alta" || (disc.weight || 1) >= 3
    );
    if (strong.length > 0) return new Set(strong.map((disc) => disc.id));

    const topicCount = (disciplineId: string) =>
      topics.filter((topic) => topic.disciplineId === disciplineId).length;
    const ranked = [...disciplines].sort(
      (a, b) => (b.weight || 1) - (a.weight || 1) || topicCount(b.id) - topicCount(a.id)
    );
    return new Set(ranked.slice(0, Math.ceil(ranked.length / 2)).map((disc) => disc.id));
  }, [disciplines, activeEdital]);

  const wizardDisciplines = useMemo<WizardDiscipline[]>(
    () =>
      disciplines.map((disc, index) => ({
        id: disc.id,
        name: disc.name,
        index,
        suggested: suggestedIds.has(disc.id),
      })),
    [disciplines, suggestedIds]
  );

  const enabledDisciplines = useMemo(
    () => wizardDisciplines.filter((disc) => config[disc.id]?.enabled),
    [wizardDisciplines, config]
  );

  const totalWeeklyMinutes = useMemo(
    () =>
      (Object.values(dailyAvailability) as number[]).reduce(
        (acc, value) => acc + Math.round((Number(value) || 0) * 60),
        0
      ),
    [dailyAvailability]
  );

  const schedule = useMemo(
    () =>
      buildWeeklyPlan({
        disciplines: enabledDisciplines.map((disc) => ({
          id: disc.id,
          importance: config[disc.id]?.importance ?? 3,
          knowledgeLevel: config[disc.id]?.knowledge ?? 3,
        })),
        dailyAvailability,
        minSessionMinutes,
        maxSessionMinutes,
      }),
    [enabledDisciplines, config, dailyAvailability, minSessionMinutes, maxSessionMinutes]
  );

  const distributionRows = useMemo<DistributionRow[]>(
    () =>
      schedule.allocation.map((item) => ({
        disciplineId: item.disciplineId,
        name: disciplines.find((disc) => disc.id === item.disciplineId)?.name || "Disciplina",
        index: disciplineIndex.get(item.disciplineId) ?? 0,
        minutes: item.totalMinutes,
        percentage: item.weightPercentage,
      })),
    [schedule, disciplines, disciplineIndex]
  );

  const periodLabel = useMemo(() => {
    if (endMode === "none" || !endDate) return "—";
    return `${formatShortDate(startDate)} → ${formatShortDate(endDate)}`;
  }, [endMode, endDate, startDate]);

  const summary: WizardSummaryData = useMemo(
    () => ({
      formato: planningMode === "WEEKLY" ? "Quadro semanal" : "Ciclo de estudos",
      assuntos: topicSelection === "suggested" ? "Sugeridos" : "Eu escolho",
      disciplinas: enabledDisciplines.length,
      porSemana: withDuration(totalWeeklyMinutes),
      periodo: periodLabel,
    }),
    [planningMode, topicSelection, enabledDisciplines.length, totalWeeklyMinutes, periodLabel]
  );

  // ---------- Handlers ----------
  const updateDisciplineConfig = (disciplineId: string, patch: Partial<DisciplineConfig>) =>
    setConfig((prev) => ({
      ...prev,
      [disciplineId]: {
        importance: prev[disciplineId]?.importance ?? 3,
        knowledge: prev[disciplineId]?.knowledge ?? 3,
        enabled: prev[disciplineId]?.enabled ?? true,
        ...patch,
      },
    }));

  const toggleDay = (dayKey: string, enabled: boolean) => {
    setDayEnabled((prev) => ({ ...prev, [dayKey]: enabled }));
    setDailyAvailability((prev) => ({
      ...prev,
      [dayKey]: enabled ? Number(prev[dayKey as keyof StudyPlan["dailyAvailability"]]) || 2 : 0,
    }));
  };

  const changeDay = (dayKey: string, minutes: number) => {
    setDailyAvailability((prev) => ({ ...prev, [dayKey]: minutes / 60 }));
    setDayEnabled((prev) => ({ ...prev, [dayKey]: minutes > 0 }));
  };

  const changeMinSession = (value: number) => {
    setMinSessionMinutes(value);
    if (value > maxSessionMinutes) setMaxSessionMinutes(value);
  };

  const changeMaxSession = (value: number) => {
    setMaxSessionMinutes(value);
    if (value < minSessionMinutes) setMinSessionMinutes(value);
  };

  const chooseMode = (mode: "simple" | "detailed") => {
    setWizardMode(mode);
    setCreationMethod("automatico");
    setStepIndex(0);
    setStage("steps");
  };

  const chooseManual = () => {
    setWizardMode("detailed");
    setCreationMethod("manual");
    setTopicSelection("manual");
    setConfig((prev) => {
      const next: Record<string, DisciplineConfig> = {};
      Object.entries(prev).forEach(([id, value]) => {
        next[id] = { ...(value as DisciplineConfig), enabled: false };
      });
      return next;
    });
    setStepIndex(0);
    setStage("steps");
  };

  const goNext = () => {
    if (stepIndex >= steps.length - 1) {
      setStage("building");
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  const goBack = () => {
    if (stepIndex === 0) {
      setStage("choice");
      return;
    }
    setStepIndex((prev) => prev - 1);
  };

  const handleFinish = useCallback(() => {
    if (activePlan) {
      const organizationType = planningMode === "WEEKLY" ? "semanal" : "ciclo";

      const generatedCycle: CycleStep[] = schedule.cycle.map((cycleStep) => ({
        id: `step-auto-${cycleStep.order}-${cycleStep.disciplineId}`,
        disciplineId: cycleStep.disciplineId,
        targetMinutes: cycleStep.targetMinutes,
        order: cycleStep.order,
        importance: config[cycleStep.disciplineId]?.importance,
        knowledgeLevel: config[cycleStep.disciplineId]?.knowledge,
        weightPercentage: distributionRows.find(
          (row) => row.disciplineId === cycleStep.disciplineId
        )?.percentage,
      }));

      const generatedWeeklySchedule: WeeklyScheduleBlock[] = schedule.weeklySchedule.map(
        (block) => ({
          id: `wb-auto-${block.day}-${block.order}-${block.disciplineId}`,
          day: block.day,
          disciplineId: block.disciplineId,
          targetMinutes: block.targetMinutes,
          order: block.order,
        })
      );

      updateStudyPlan(activePlan.id, {
        planningMode,
        organizationType,
        creationMethod,
        topicSelection,
        weeklyGoalHours: Math.round((totalWeeklyMinutes / 60) * 10) / 10,
        minSessionMinutes,
        maxSessionMinutes,
        dailyAvailability,
        cycle: generatedCycle.length > 0 ? generatedCycle : activePlan.cycle,
        weeklySchedule:
          generatedWeeklySchedule.length > 0
            ? generatedWeeklySchedule
            : activePlan.weeklySchedule,
        startDate,
        endDate: endMode === "none" ? undefined : endDate,
      });
    }
    onFinish?.();
  }, [
    activePlan,
    planningMode,
    creationMethod,
    topicSelection,
    totalWeeklyMinutes,
    minSessionMinutes,
    maxSessionMinutes,
    dailyAvailability,
    schedule,
    config,
    distributionRows,
    startDate,
    endDate,
    endMode,
    updateStudyPlan,
    onFinish,
  ]);

  const canAdvance =
    step.key === "disciplinas"
      ? enabledDisciplines.length > 0
      : step.key === "rotina"
      ? totalWeeklyMinutes > 0 && minSessionMinutes <= maxSessionMinutes
      : true;

  // ---------- Telas ----------
  if (stage === "building") {
    return (
      <BuildingOverlay
        disciplineCount={enabledDisciplines.length}
        weeklyLabel={withDuration(totalWeeklyMinutes)}
        minSessionMinutes={minSessionMinutes}
        maxSessionMinutes={maxSessionMinutes}
        onComplete={handleFinish}
      />
    );
  }

  if (stage === "choice") {
    return (
      <WizardShell
        steps={SIMPLE_STEPS}
        currentIndex={0}
        summary={{
          formato: "—",
          assuntos: "—",
          disciplinas: summary.disciplinas,
          porSemana: summary.porSemana,
          periodo: "—",
        }}
        eyebrow="Criar planejamento"
        title="Como você quer montar seu planejamento?"
        subtitle="Nos dois caminhos o Nexo monta a rotina para você."
        onClose={() => onFinish?.()}
      >
        <ChoiceStep onChoose={chooseMode} onManual={chooseManual} />
      </WizardShell>
    );
  }

  return (
    <WizardShell
      steps={steps}
      currentIndex={stepIndex}
      summary={summary}
      eyebrow={`Etapa ${stepIndex + 1} de ${steps.length}`}
      title={STEP_COPY[step.key].title}
      subtitle={STEP_COPY[step.key].subtitle}
      onClose={() => onFinish?.()}
      onBack={goBack}
      onNext={goNext}
      nextLabel={stepIndex === steps.length - 1 ? "Criar planejamento" : "Continuar"}
      canAdvance={canAdvance}
    >
      {step.key === "formato" && (
        <FormatoStep
          planningMode={planningMode}
          onPlanningModeChange={setPlanningMode}
          topicSelection={topicSelection}
          onTopicSelectionChange={setTopicSelection}
        />
      )}

      {step.key === "disciplinas" && (
        <DisciplinasStep
          disciplines={wizardDisciplines}
          config={config}
          onToggle={(disciplineId) =>
            updateDisciplineConfig(disciplineId, {
              enabled: !config[disciplineId]?.enabled,
            })
          }
          onSelectSuggested={() =>
            setConfig((prev) => {
              const next: Record<string, DisciplineConfig> = {};
              wizardDisciplines.forEach((disc) => {
                next[disc.id] = {
                  importance: prev[disc.id]?.importance ?? 3,
                  knowledge: prev[disc.id]?.knowledge ?? 3,
                  enabled: disc.suggested,
                };
              });
              return next;
            })
          }
          onSelectAll={() =>
            setConfig((prev) => {
              const next: Record<string, DisciplineConfig> = {};
              wizardDisciplines.forEach((disc) => {
                next[disc.id] = {
                  importance: prev[disc.id]?.importance ?? 3,
                  knowledge: prev[disc.id]?.knowledge ?? 3,
                  enabled: true,
                };
              });
              return next;
            })
          }
        />
      )}

      {step.key === "rotina" && (
        <RotinaStep
          dayEnabled={dayEnabled}
          dailyAvailability={dailyAvailability}
          onToggleDay={toggleDay}
          onChangeDay={changeDay}
          minSessionMinutes={minSessionMinutes}
          maxSessionMinutes={maxSessionMinutes}
          onMinSessionChange={changeMinSession}
          onMaxSessionChange={changeMaxSession}
          totalWeeklyMinutes={totalWeeklyMinutes}
        />
      )}

      {step.key === "conhecimento" && (
        <div className="space-y-4">
          <RatingStep
            disciplines={enabledDisciplines}
            values={Object.fromEntries(
              enabledDisciplines.map((disc) => [disc.id, config[disc.id]?.knowledge ?? 3])
            )}
            onChange={(disciplineId, value) =>
              updateDisciplineConfig(disciplineId, { knowledge: value })
            }
            labels={KNOWLEDGE_LABELS}
            groupLabel="Quanto você já conhece de cada disciplina"
          />
          <DistributionPreview rows={distributionRows} weeklyMinutes={totalWeeklyMinutes} />
        </div>
      )}

      {step.key === "peso" && (
        <div className="space-y-4">
          <RatingStep
            disciplines={enabledDisciplines}
            values={Object.fromEntries(
              enabledDisciplines.map((disc) => [disc.id, config[disc.id]?.importance ?? 3])
            )}
            onChange={(disciplineId, value) =>
              updateDisciplineConfig(disciplineId, { importance: value })
            }
            labels={IMPORTANCE_LABELS}
            showHeaders={false}
            groupLabel="Quanto cada disciplina pesa na prova"
          />
          <DistributionPreview rows={distributionRows} weeklyMinutes={totalWeeklyMinutes} />
        </div>
      )}

      {step.key === "periodo" && (
        <PeriodoStep
          examDate={activePlan?.examDate}
          startMode={startMode}
          startDate={startDate}
          endMode={endMode}
          endDate={endDate}
          onStartModeChange={(mode) => {
            setStartMode(mode);
            if (mode === "today") setStartDate(toDateInputValue(new Date()));
            if (mode === "tomorrow") {
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              setStartDate(toDateInputValue(tomorrow));
            }
          }}
          onStartDateChange={setStartDate}
          onEndModeChange={(mode) => {
            setEndMode(mode);
            if (mode === "examEve") setEndDate(examEveDate(activePlan?.examDate));
          }}
          onEndDateChange={setEndDate}
        />
      )}
    </WizardShell>
  );
};
