import { CycleStep, WeeklyScheduleBlock } from "../types";
import { buildWeeklyPlan } from "./planScheduler";

/**
 * Motor de agendamento do plano usado pelo onboarding.
 * Delega para `planScheduler` — o mesmo motor do wizard de planejamento — para
 * que o plano já nasça com cada dia preenchido até o tempo configurado e cada
 * bloco dentro do mínimo/máximo de sessão.
 */

export interface ScheduleEngineDiscipline {
  id: string;
  name: string;
  /** Importância/peso para a prova (1–5). */
  importance: number;
  /** Grau de conhecimento (1 = nunca estudei … 5 = muito bom). */
  knowledgeLevel: number;
}

export interface ScheduleEngineInput {
  disciplines: ScheduleEngineDiscipline[];
  /** Horas decimais disponíveis por dia (seg..dom). */
  dailyAvailability: Record<string, number>;
  minSessionMinutes?: number;
  maxSessionMinutes?: number;
}

export interface ScheduleEngineResult {
  cycle: CycleStep[];
  weeklySchedule: WeeklyScheduleBlock[];
  weeklyGoalHours: number;
  /** Percentual de peso por disciplina (mesma exibida na etapa de pesos). */
  weightPercentageByDiscipline: Record<string, number>;
}

export function buildPlanSchedule(input: ScheduleEngineInput): ScheduleEngineResult {
  const plan = buildWeeklyPlan({
    disciplines: input.disciplines.map((disc) => ({
      id: disc.id,
      importance: disc.importance,
      knowledgeLevel: disc.knowledgeLevel,
    })),
    dailyAvailability: input.dailyAvailability,
    minSessionMinutes: input.minSessionMinutes,
    maxSessionMinutes: input.maxSessionMinutes,
  });

  const weightPercentageByDiscipline: Record<string, number> = {};
  plan.allocation.forEach((item) => {
    weightPercentageByDiscipline[item.disciplineId] = item.weightPercentage;
  });

  const cycle: CycleStep[] = plan.cycle.map((step) => ({
    id: `step-auto-${step.order}-${Date.now()}`,
    disciplineId: step.disciplineId,
    targetMinutes: step.targetMinutes,
    order: step.order,
    importance: input.disciplines.find((d) => d.id === step.disciplineId)?.importance,
    knowledgeLevel: input.disciplines.find((d) => d.id === step.disciplineId)?.knowledgeLevel,
    weightPercentage: weightPercentageByDiscipline[step.disciplineId],
  }));

  const weeklySchedule: WeeklyScheduleBlock[] = plan.weeklySchedule.map((block) => ({
    id: `wb-auto-${block.day}-${block.order}-${Date.now()}`,
    day: block.day,
    disciplineId: block.disciplineId,
    targetMinutes: block.targetMinutes,
    order: block.order,
  }));

  return {
    cycle,
    weeklySchedule,
    weeklyGoalHours: Math.max(2, Math.round(plan.totalWeeklyMinutes / 60)),
    weightPercentageByDiscipline,
  };
}
