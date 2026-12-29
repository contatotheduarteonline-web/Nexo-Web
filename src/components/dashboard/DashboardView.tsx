import React, { useState, useMemo } from "react";
import { useStudy } from "../../context/StudyContext";
import { useAuth } from "../../context/AuthContext";
import { computeGamificationData } from "../../utils/gamificationBadges";
import { RegistroEstudoModal } from "../revisoes/RegistroEstudoModal";
import { FloatingTimerWidget } from "./FloatingTimerWidget";
import { ScheduledReview } from "../../types";
import { getReviewSessionAssociations } from "../revisoes/reviewHelpers";
import { isDateInPlanPeriod } from "../../lib/planPeriod";

import { StatCardsRow } from "./StatCardsRow";
import { EditalProgressCard } from "./EditalProgressCard";
import { OfensivaCard } from "./OfensivaCard";
import { TodayScheduleSection, PlannedBlockItem } from "./TodayScheduleSection";
import { ReviewsSection } from "./ReviewsSection";
import { DisciplinePerformanceSection, UnifiedDisciplineStat } from "./DisciplinePerformanceSection";
import { WeeklyGoalsSection, WeeklyChartData } from "./WeeklyGoalsSection";
import { RecentActivitiesSection } from "./RecentActivitiesSection";
import { RemindersSection } from "./RemindersSection";
import { DashboardHeaderActions } from "./DashboardHeaderActions";

interface DashboardViewProps {
  onOpenManualStudy: () => void;
}

function getLocalStudyDate(session: { studyDate?: string; date: string }): string {
  if (session.studyDate) return session.studyDate;
  const date = new Date(session.date);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayLocalYmd(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getSimuladoDateKey(simulado: { date: string }): string {
  const rawDate = simulado.date || "";
  if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) return rawDate.slice(0, 10);
  return getLocalStudyDate({ date: rawDate });
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onOpenManualStudy }) => {
  const {
    activeEdital,
    activePlan,
    userSettings,
    studySessions,
    scheduledReviews,
    simulados,
    setActiveTab,
    reminders,
    toggleReminder,
    addReminder,
    setTimerConfig,
    ignoreScheduledReview,
    launchStudySessionForTopic,
  } = useStudy();

  const { user } = useAuth();

  // Offset for weekly chart navigation
  const [weekOffset, setWeekOffset] = useState(0);

  // Review Detail Modal
  const [selectedReviewForModal, setSelectedReviewForModal] = useState<ScheduledReview | null>(null);

  // Greeting & User Name
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
  }, []);

  const userName = user?.name ? user.name.split(" ")[0] : "Estudante";

  // Gamification Computation (strictly for progress percentage and streaks)
  const gamification = useMemo(() => {
    return computeGamificationData(activeEdital, studySessions, scheduledReviews, simulados);
  }, [activeEdital, studySessions, scheduledReviews, simulados]);

  // Today's Study Sessions and metrics derived from the user's local study date.
  // Using studyDate avoids the UTC/local-time rollover bug that made evening studies
  // appear as 0h/0 questions on the Home dashboard.
  const todaySessions = useMemo(() => {
    const todayStr = getTodayLocalYmd();
    return studySessions.filter((s) => getLocalStudyDate(s) === todayStr);
  }, [studySessions]);

  const todaySimulados = useMemo(() => {
    const todayStr = getTodayLocalYmd();
    return simulados.filter((simulado) => getSimuladoDateKey(simulado) === todayStr);
  }, [simulados]);

  const todayMinutes = useMemo(() => {
    return (
      todaySessions.reduce((acc, s) => acc + s.durationMinutes, 0) +
      todaySimulados.reduce((acc, simulado) => acc + Number(simulado.durationMinutes || 0), 0)
    );
  }, [todaySessions, todaySimulados]);

  const todayQuestionsDone = useMemo(() => {
    return (
      todaySessions.reduce((acc, s) => acc + (s.questionsDone || 0), 0) +
      todaySimulados.reduce((acc, simulado) => acc + Number(simulado.totalQuestions || 0), 0)
    );
  }, [todaySessions, todaySimulados]);

  const todayQuestionsCorrect = useMemo(() => {
    return (
      todaySessions.reduce((acc, s) => acc + (s.questionsCorrect || 0), 0) +
      todaySimulados.reduce((acc, simulado) => acc + Number(simulado.totalCorrect || 0), 0)
    );
  }, [todaySessions, todaySimulados]);

  // Handle Quick Start Study for a planned block or discipline
  const handleStartStudy = (disciplineId: string, durationMinutes: number = 60) => {
    const disc = activeEdital?.disciplines.find((d) => d.id === disciplineId);
    if (!disc) {
      onOpenManualStudy();
      return;
    }

    const firstTopic =
      activeEdital?.topics.find((t) => t.disciplineId === disc.id && !t.isStudied) ||
      activeEdital?.topics.find((t) => t.disciplineId === disc.id);

    setTimerConfig({
      disciplineId: disc.id,
      disciplineName: disc.name,
      topicId: firstTopic?.id || "",
      topicName: firstTopic?.name || "Estudo da Disciplina",
      modality: "Teoria",
      targetMinutes: durationMinutes,
      mode: "stopwatch",
      elapsedSeconds: 0,
      isRunning: false,
      startedAt: undefined,
      scheduledReviewId: undefined,
    });

    // Abrir o cronômetro NÃO inicia a contagem.
    // O aluno decide quando começar pelo botão "Iniciar".
    setActiveTab("cronometro");
  };

  // Minutes studied today per discipline (for the progress bars)
  const studiedMinutesByDiscipline = useMemo(() => {
    const map = new Map<string, number>();
    todaySessions.forEach((s) => {
      const key = s.disciplineId || s.disciplineName;
      map.set(key, (map.get(key) || 0) + s.durationMinutes);
    });
    return map;
  }, [todaySessions]);

  // Planned blocks for today (completely generic, derived from activePlan or activeEdital)
  const todayPlannedBlocks: PlannedBlockItem[] = useMemo(() => {
    let list: PlannedBlockItem[] = [];

    // Fora do período do plano (antes do início ou depois do término) hoje não
    // tem matéria planejada — a grade semanal segue a mesma regra.
    if (activePlan && !isDateInPlanPeriod(activePlan, getTodayLocalYmd())) return list;

    if (activePlan) {
      const isWeekly = activePlan.organizationType === "semanal";
      if (isWeekly) {
        const dayKeys: Array<"dom" | "seg" | "ter" | "qua" | "qui" | "sex" | "sab"> = [
          "dom", "seg", "ter", "qua", "qui", "sex", "sab"
        ];
        const todayKey = dayKeys[new Date().getDay()];
        const todaySchedule = (activePlan.weeklySchedule || []).filter((b) => b.day === todayKey);

        if (todaySchedule.length > 0) {
          list = todaySchedule.map((b) => {
            const disc = activeEdital?.disciplines.find((d) => d.id === b.disciplineId);
            return {
              id: b.id,
              disciplineId: b.disciplineId,
              disciplineName: disc?.name || "Disciplina",
              targetMinutes: b.targetMinutes || 60,
              color: disc?.color,
              studiedMinutes: studiedMinutesByDiscipline.get(b.disciplineId) || 0,
            };
          });
        }
      } else {
        const cycle = activePlan.cycle || [];
        if (cycle.length > 0) {
          const currIdx = activePlan.currentCycleIndex || 0;
          const currentStep = cycle[currIdx % cycle.length];
          const nextStep = cycle[(currIdx + 1) % cycle.length];

          const steps = [currentStep, nextStep].filter(Boolean);
          list = steps.map((step) => {
            const disc = activeEdital?.disciplines.find((d) => d.id === step.disciplineId);
            return {
              id: step.id,
              disciplineId: step.disciplineId,
              disciplineName: disc?.name || "Disciplina",
              targetMinutes: step.targetMinutes || 60,
              color: disc?.color,
              studiedMinutes: studiedMinutesByDiscipline.get(step.disciplineId) || 0,
            };
          });
        }
      }
    }

    return list;
  }, [activePlan, activeEdital, studiedMinutesByDiscipline]);

  // Share the same completed-by-history association as the Revisões page.
  const reviewSessionAssociations = useMemo(
    () => getReviewSessionAssociations(scheduledReviews, studySessions),
    [scheduledReviews, studySessions]
  );
  const pendingReviews = useMemo(() => {
    return scheduledReviews
      .filter(
        (r) =>
          (!activeEdital || r.editalId === activeEdital.id) &&
          !r.completed &&
          r.status !== "Ignorada" &&
          r.status !== "Concluída" &&
          !reviewSessionAssociations.completedReviewIds.has(r.id)
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [scheduledReviews, activeEdital, reviewSessionAssociations]);

  // Unified Discipline Performance (Combines Questions, Accuracy, Time and Topic Progress)
  const unifiedDisciplineStats: UnifiedDisciplineStat[] = useMemo(() => {
    if (!activeEdital) return [];

    return activeEdital.disciplines.map((disc) => {
      const discTopics = activeEdital.topics.filter((t) => t.disciplineId === disc.id);
      const discSessions = studySessions.filter(
        (s) => s.disciplineId === disc.id || s.disciplineName === disc.name
      );

      const simulatedDisciplineResults = simulados
        .filter((simulado) => simulado.editalId === activeEdital.id)
        .flatMap((simulado) => simulado.resultsByDiscipline || [])
        .filter((result) => result.disciplineId === disc.id);
      const qDone =
        discSessions.reduce((acc, s) => acc + (s.questionsDone || 0), 0) +
        simulatedDisciplineResults.reduce((acc, result) => acc + Number(result.total || 0), 0);
      const qCorrect =
        discSessions.reduce((acc, s) => acc + (s.questionsCorrect || 0), 0) +
        simulatedDisciplineResults.reduce((acc, result) => acc + Number(result.correct || 0), 0);

      const totalMinutes = discSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
      const hoursInt = Math.floor(totalMinutes / 60);
      const minsInt = totalMinutes % 60;
      const timeFormatted = `${hoursInt}h${minsInt.toString().padStart(2, "0")}m`;

      const accuracy = qDone > 0 ? Math.round((qCorrect / qDone) * 100) : null;
      const studiedTopicsCount = discTopics.filter((t) => t.isStudied).length;
      const topicsProgressPercent =
        discTopics.length > 0 ? Math.round((studiedTopicsCount / discTopics.length) * 100) : 0;

      return {
        id: disc.id,
        name: disc.name,
        color: disc.color || "#F4B544",
        qDone,
        qCorrect,
        accuracy,
        timeFormatted,
        totalMinutes,
        studiedTopicsCount,
        topicsCount: discTopics.length,
        topicsProgressPercent,
      };
    });
  }, [activeEdital, studySessions, simulados]);

  // Weekly Goals & Chart calculation
  const weeklyChartData: WeeklyChartData = useMemo(() => {
    const daysLabels = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMonday = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1) + weekOffset * 7;

    const monday = new Date(now);
    monday.setDate(diffToMonday);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const weekRangeLabel = `${monday.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
    })} – ${sunday.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;

    const dayMinutes = [0, 0, 0, 0, 0, 0, 0];
    const dayQuestions = [0, 0, 0, 0, 0, 0, 0];

    studySessions.forEach((s) => {
      const sDate = new Date(s.date);
      if (sDate >= monday && sDate <= sunday) {
        const jsDay = sDate.getDay();
        const chartIdx = jsDay === 0 ? 6 : jsDay - 1;
        dayMinutes[chartIdx] += s.durationMinutes;
        dayQuestions[chartIdx] += s.questionsDone || 0;
      }
    });

    simulados.forEach((simulado) => {
      const dateKey = getSimuladoDateKey(simulado);
      if (!dateKey) return;
      const [year, month, day] = dateKey.split("-").map(Number);
      const simuladoDate = new Date(year, month - 1, day, 12, 0, 0);
      if (simuladoDate >= monday && simuladoDate <= sunday) {
        const jsDay = simuladoDate.getDay();
        const chartIdx = jsDay === 0 ? 6 : jsDay - 1;
        dayMinutes[chartIdx] += Number(simulado.durationMinutes || 0);
        dayQuestions[chartIdx] += Number(simulado.totalQuestions || 0);
      }
    });

    const totalWeekMinutes = dayMinutes.reduce((a, b) => a + b, 0);
    const totalWeekQuestions = dayQuestions.reduce((a, b) => a + b, 0);
    const maxMinute = Math.max(...dayMinutes, 120);

    return {
      weekRangeLabel,
      totalWeekHoursFormatted: `${Math.floor(totalWeekMinutes / 60)}h${(totalWeekMinutes % 60)
        .toString()
        .padStart(2, "0")}m`,
      totalWeekHoursNumber: (totalWeekMinutes / 60).toFixed(1),
      totalWeekQuestions,
      days: daysLabels.map((label, idx) => ({
        label,
        minutes: dayMinutes[idx],
        questions: dayQuestions[idx],
        heightPercent: Math.min(100, Math.max(8, Math.round((dayMinutes[idx] / maxMinute) * 100))),
        formatted: `${Math.floor(dayMinutes[idx] / 60)}h${(dayMinutes[idx] % 60)
          .toString()
          .padStart(2, "0")}m`,
        hasStudied: dayMinutes[idx] > 0,
      })),
    };
  }, [studySessions, simulados, weekOffset]);

  // Recent Study Sessions (Clean 4 items)
  const recentActivities = useMemo(() => {
    return studySessions
      .filter((s) => !activeEdital || s.editalId === activeEdital.id)
      .slice(0, 4);
  }, [studySessions, activeEdital]);

  // Handle Quick Reminder Creation
  const handleAddReminder = (data: { title: string; category: "INSCRICOES" | "PROVAS" | "PAGAMENTOS"; date: string }) => {
    addReminder({
      title: data.title,
      category: data.category,
      date: data.date,
      completed: false,
      editalId: activeEdital?.id,
    });
  };

  return (
    <div className="nx-home relative space-y-6 pb-20 max-w-7xl mx-auto lg:space-y-7">
      {/* ========================================================================= */}
      {/* CABEÇALHO                                                                 */}
      {/* ========================================================================= */}
      <div className="relative flex flex-col gap-4 pt-1 pb-1 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-condensed text-[32px] sm:text-[36px] font-bold leading-tight tracking-[0.01em]">
          <span className="text-white">{greeting}, </span>
          <span className="text-white">{userName}</span>
        </h1>

        <DashboardHeaderActions onOpenManualStudy={onOpenManualStudy} />
      </div>

      {/* ========================================================================= */}
      {/* 1. INDICADORES DE HOJE: TEMPO, DESEMPENHO E PROGRESSO NO EDITAL          */}
      {/* ========================================================================= */}
      <StatCardsRow
        todayMinutes={todayMinutes}
        todaySessionsCount={todaySessions.length}
        todayQuestionsDone={todayQuestionsDone}
        todayQuestionsCorrect={todayQuestionsCorrect}
      >
        <EditalProgressCard
          title={activeEdital?.title}
          cargo={activeEdital?.cargo}
          percentage={gamification.globalProgressPercentage}
          completedTopicsCount={gamification.completedTopicsCount}
          totalTopicsCount={gamification.totalTopicsCount}
          onNavigateToEdital={() => setActiveTab("edital")}
        />
      </StatCardsRow>

      {/* ========================================================================= */}
      {/* 2. OFENSIVA                                                               */}
      {/* ========================================================================= */}
      <OfensivaCard />

      {/* ========================================================================= */}
      {/* 3 E 4. GRID: PLANEJAMENTO E REVISÕES                                     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <TodayScheduleSection
          plannedBlocks={todayPlannedBlocks}
          onStartStudy={handleStartStudy}
          onOpenManualStudy={onOpenManualStudy}
          onNavigateToPlanning={() => setActiveTab("planejamento")}
        />

        <ReviewsSection
          pendingReviews={pendingReviews}
          studySessions={studySessions}
          onOpenReview={(rev) => setSelectedReviewForModal(rev)}
          onStartReview={(rev) => launchStudySessionForTopic(rev.disciplineId, rev.topicId, "Revisão", rev.id)}
          onIgnoreReview={(rev) => ignoreScheduledReview(rev.id)}
          onNavigateToReviews={() => setActiveTab("revisoes")}
        />
      </div>

      {/* ========================================================================= */}
      {/* 6. DESEMPENHO POR DISCIPLINA                                              */}
      {/* ========================================================================= */}
      <DisciplinePerformanceSection
        disciplines={unifiedDisciplineStats}
        onStartStudy={handleStartStudy}
        onNavigateToDisciplines={() => setActiveTab("disciplinas")}
      />

      {/* ========================================================================= */}
      {/* 7 E 8. GRID: META DA SEMANA E ÚLTIMAS ATIVIDADES                         */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <WeeklyGoalsSection
          weeklyChartData={weeklyChartData}
          weeklyGoalHours={userSettings?.weeklyGoalHours || 20}
          weeklyGoalQuestions={userSettings?.weeklyGoalQuestions || 100}
          weekOffset={weekOffset}
          onPrevWeek={() => setWeekOffset((prev) => prev - 1)}
          onNextWeek={() => setWeekOffset((prev) => Math.min(0, prev + 1))}
          onOpenEdit={() => setActiveTab("metas")}
        />

        <RecentActivitiesSection
          activities={recentActivities}
          onNavigateToHistory={() => setActiveTab("historico")}
        />
      </div>

      {/* ========================================================================= */}
      {/* 9. LEMBRETES                                                              */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RemindersSection
          reminders={reminders}
          onToggleReminder={toggleReminder}
          onAddReminder={handleAddReminder}
        />
      </div>

      {/* Modal compacto "Registro de Estudo" */}
      {selectedReviewForModal && (
        <RegistroEstudoModal
          open
          review={selectedReviewForModal}
          onClose={() => setSelectedReviewForModal(null)}
        />
      )}

      {/* Floating Clock / Study Tracker Widget in Bottom Right */}
      <FloatingTimerWidget />
    </div>
  );
};
