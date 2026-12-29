/**
 * Motor único de montagem da grade de estudos.
 *
 * Regras (as mesmas para o wizard de planejamento e para o onboarding):
 * 1. Cada dia habilitado é preenchido por inteiro — a soma dos blocos do dia é
 *    exatamente o tempo configurado para aquele dia.
 * 2. Cada bloco respeita o mínimo e o máximo de sessão escolhidos e é múltiplo
 *    de 5 minutos.
 * 3. O tempo de cada disciplina é proporcional a importância × (6 − conhecimento)
 *    e a soma dos blocos da semana é exatamente a carga semanal configurada.
 */

export const SCHEDULER_DAYS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] as const;

export type SchedulerDay = (typeof SCHEDULER_DAYS)[number];

export interface SchedulerDiscipline {
  id: string;
  /** Importância/peso para a prova (1–5). */
  importance: number;
  /** Grau de conhecimento (1 = nunca estudei … 5 = muito bom). */
  knowledgeLevel: number;
}

export interface SchedulerInput {
  disciplines: SchedulerDiscipline[];
  /** Horas decimais disponíveis por dia (seg..dom). */
  dailyAvailability: Record<string, number>;
  minSessionMinutes?: number;
  maxSessionMinutes?: number;
}

export interface SchedulerAllocation {
  disciplineId: string;
  /** Percentual de peso da disciplina (importância × (6 − conhecimento)). */
  weightPercentage: number;
  /** Minutos planejados na semana para a disciplina. */
  totalMinutes: number;
  /** Tamanho de cada bloco da disciplina, na ordem em que aparecem no ciclo. */
  blockMinutes: number[];
}

export interface SchedulerBlock {
  day: SchedulerDay;
  disciplineId: string;
  targetMinutes: number;
  order: number;
}

export interface SchedulerCycleStep {
  disciplineId: string;
  targetMinutes: number;
  order: number;
}

export interface SchedulerResult {
  allocation: SchedulerAllocation[];
  cycle: SchedulerCycleStep[];
  weeklySchedule: SchedulerBlock[];
  /** Carga semanal configurada, em minutos. */
  totalWeeklyMinutes: number;
  /** Minutos efetivamente distribuídos na grade. */
  scheduledMinutes: number;
  weeklyGoalHours: number;
}

const STEP = 5;

const roundToStep = (minutes: number) => Math.round(minutes / STEP) * STEP;

/**
 * Divide o tempo de um dia em blocos entre o mínimo e o máximo de sessão.
 * O dia usa a menor quantidade de blocos que cabe no máximo escolhido, então o
 * máximo define quantas sessões (disciplinas) cabem no dia.
 */
export function splitDayIntoBlocks(
  dayMinutes: number,
  minSession: number,
  maxSession: number,
  countOverride?: number
): number[] {
  const total = Math.round(dayMinutes);
  if (total <= 0) return [];
  if (total <= maxSession && !countOverride) return [total];

  const minCount = Math.max(1, Math.ceil(total / maxSession));
  const maxCount = Math.max(1, Math.floor(total / minSession));
  // O máximo de sessão é o controle: o dia usa a menor quantidade de blocos que
  // cabe no máximo (3h → uma sessão; 1h30 → duas em um dia de 3h).
  const count = Math.min(maxCount, Math.max(minCount, countOverride ?? minCount));

  const base = Math.floor(total / count / STEP) * STEP;
  const sizes = new Array(count).fill(base) as number[];
  let rest = total - base * count;
  let index = 0;
  while (rest >= STEP) {
    sizes[index % count] += STEP;
    rest -= STEP;
    index += 1;
  }
  if (rest > 0) sizes[count - 1] += rest;
  return sizes;
}

/** Distribui os minutos da semana entre as disciplinas, em múltiplos de 5. */
function allocateMinutes(
  scored: Array<{ id: string; score: number; weightPercentage: number }>,
  totalMinutes: number,
  minSession: number
): SchedulerAllocation[] {
  const totalScore = scored.reduce((acc, item) => acc + item.score, 0) || 1;
  const canGiveMinimumToAll = totalMinutes >= scored.length * minSession;
  const baseMinutes = canGiveMinimumToAll ? minSession : 0;
  const remaining = totalMinutes - baseMinutes * scored.length;

  const raw = scored.map((item) => {
    const exact = baseMinutes + (item.score / totalScore) * remaining;
    return { ...item, exact, floored: Math.floor(exact / STEP) * STEP };
  });

  let leftover = totalMinutes - raw.reduce((acc, item) => acc + item.floored, 0);
  const byRemainder = [...raw].sort(
    (a, b) => b.exact - b.floored - (a.exact - a.floored) || b.score - a.score
  );
  let index = 0;
  while (leftover >= STEP && byRemainder.length > 0) {
    const target = byRemainder[index % byRemainder.length];
    target.floored += STEP;
    leftover -= STEP;
    index += 1;
  }

  return raw.map((item) => ({
    disciplineId: item.id,
    weightPercentage: item.weightPercentage,
    totalMinutes: Math.max(0, item.floored),
    blockMinutes: [],
  }));
}

/**
 * Monta a grade semanal: blocos de cada dia + ciclo intercalado + minutos por disciplina.
 */
export function buildWeeklyPlan(input: SchedulerInput): SchedulerResult {
  const minSession = Math.max(STEP, Math.round(input.minSessionMinutes || 30));
  const maxSession = Math.max(minSession, Math.round(input.maxSessionMinutes || 90));

  const dayMinutes = SCHEDULER_DAYS.map((day) => ({
    day,
    minutes: roundToStep((Number(input.dailyAvailability?.[day]) || 0) * 60),
  })).filter((entry) => entry.minutes > 0);

  const totalWeeklyMinutes = dayMinutes.reduce((acc, entry) => acc + entry.minutes, 0);
  const disciplines = input.disciplines || [];

  if (disciplines.length === 0 || totalWeeklyMinutes === 0) {
    return {
      allocation: [],
      cycle: [],
      weeklySchedule: [],
      totalWeeklyMinutes,
      scheduledMinutes: 0,
      weeklyGoalHours: Math.round((totalWeeklyMinutes / 60) * 10) / 10,
    };
  }

  const totalScore = disciplines.reduce(
    (acc, disc) => acc + Math.max(1, disc.importance * (6 - disc.knowledgeLevel)),
    0
  ) || 1;

  const scored = disciplines.map((disc) => {
    const score = Math.max(1, disc.importance * (6 - disc.knowledgeLevel));
    return {
      id: disc.id,
      score,
      weightPercentage: Math.round((score / totalScore) * 100),
    };
  });

  const allocation = allocateMinutes(scored, totalWeeklyMinutes, minSession);
  const weightById = new Map(allocation.map((item) => [item.disciplineId, item.weightPercentage]));

  const targets = new Map(allocation.map((item) => [item.disciplineId, item.totalMinutes]));
  const everyDisciplineFits = totalWeeklyMinutes >= allocation.length * minSession;

  // Quantidade de blocos por dia: se a carga semanal permite, abre blocos
  // suficientes para nenhuma disciplina ficar de fora.
  const dayPlan = dayMinutes.map((entry) => ({
    day: entry.day,
    minutes: entry.minutes,
    count: splitDayIntoBlocks(entry.minutes, minSession, maxSession).length,
    maxCount: Math.max(1, Math.floor(entry.minutes / minSession)),
  }));

  if (everyDisciplineFits) {
    let totalBlocks = dayPlan.reduce((acc, entry) => acc + entry.count, 0);
    while (totalBlocks < allocation.length) {
      let bestIndex = -1;
      let bestBlockSize = 0;
      dayPlan.forEach((entry, index) => {
        if (entry.count >= entry.maxCount) return;
        const blockSize = entry.minutes / entry.count;
        if (blockSize > bestBlockSize) {
          bestBlockSize = blockSize;
          bestIndex = index;
        }
      });
      if (bestIndex < 0) break;
      dayPlan[bestIndex].count += 1;
      totalBlocks += 1;
    }
  }

  // Cada dia é preenchido por inteiro; cada bloco vai para a disciplina com
  // mais minutos ainda a receber.
  const remaining = new Map<string, number>(targets);
  const assigned = new Map<string, number>(
    allocation.map((item) => [item.disciplineId, 0])
  );
  const weeklySchedule: SchedulerBlock[] = [];

  dayPlan.forEach((entry) => {
    const sizes = splitDayIntoBlocks(entry.minutes, minSession, maxSession, entry.count);
    let previousDisciplineId: string | null = null;

    sizes.forEach((size, index) => {
      const deficits = allocation
        .map((item) => ({
          disciplineId: item.disciplineId,
          deficit: remaining.get(item.disciplineId) || 0,
          weight: item.weightPercentage,
        }))
        .sort((a, b) => b.deficit - a.deficit || b.weight - a.weight);

      const absorbing = deficits.filter((item) => item.deficit >= size);
      const pool = absorbing.length > 0 ? absorbing : deficits;
      const chosen =
        pool.find((item) => item.disciplineId !== previousDisciplineId) || pool[0];

      weeklySchedule.push({
        day: entry.day,
        disciplineId: chosen.disciplineId,
        targetMinutes: size,
        order: index + 1,
      });
      remaining.set(chosen.disciplineId, (remaining.get(chosen.disciplineId) || 0) - size);
      assigned.set(chosen.disciplineId, (assigned.get(chosen.disciplineId) || 0) + size);
      previousDisciplineId = chosen.disciplineId;
    });
  });

  // Ninguém fica sem bloco quando a carga semanal permite: tira minutos de quem
  // passou do alvo e abre um bloco para a disciplina que ficou zerada.
  if (everyDisciplineFits) {
    allocation.forEach((item) => {
      const current = assigned.get(item.disciplineId) || 0;
      if (current >= minSession) return;
      const need = current === 0 ? minSession : minSession - current;

      const donor = weeklySchedule
        .map((block) => ({
          block,
          surplus:
            (assigned.get(block.disciplineId) || 0) - (targets.get(block.disciplineId) || 0),
        }))
        .filter(
          (entry) =>
            entry.surplus >= need && entry.block.targetMinutes - need >= minSession
        )
        .sort((a, b) => b.surplus - a.surplus || b.block.targetMinutes - a.block.targetMinutes)[0];

      if (!donor) return;

      donor.block.targetMinutes -= need;
      assigned.set(donor.block.disciplineId, (assigned.get(donor.block.disciplineId) || 0) - need);
      assigned.set(item.disciplineId, current + need);
      weeklySchedule.push({
        day: donor.block.day,
        disciplineId: item.disciplineId,
        targetMinutes: need,
        order: 0,
      });
    });
  }

  // Reordena os blocos de cada dia depois dos ajustes.
  const orderByDay = new Map<string, number>();
  weeklySchedule.forEach((block) => {
    const order = (orderByDay.get(block.day) || 0) + 1;
    orderByDay.set(block.day, order);
    block.order = order;
  });

  allocation.forEach((item) => {
    const blocks = weeklySchedule.filter((block) => block.disciplineId === item.disciplineId);
    item.blockMinutes = blocks.map((block) => block.targetMinutes);
    item.totalMinutes = item.blockMinutes.reduce((acc, minutes) => acc + minutes, 0);
  });

  // Ciclo intercalado: mesma sequência de tamanhos usada na semana.
  const pools = [...allocation]
    .filter((item) => item.blockMinutes.length > 0)
    .sort((a, b) => b.weightPercentage - a.weightPercentage)
    .map((item) => ({ disciplineId: item.disciplineId, sizes: [...item.blockMinutes], index: 0 }));

  const cycle: SchedulerCycleStep[] = [];
  let hasMore = pools.length > 0;
  while (hasMore) {
    hasMore = false;
    pools.forEach((pool) => {
      if (pool.index < pool.sizes.length) {
        hasMore = true;
        cycle.push({
          disciplineId: pool.disciplineId,
          targetMinutes: pool.sizes[pool.index],
          order: cycle.length + 1,
        });
        pool.index += 1;
      }
    });
  }

  const scheduledMinutes = weeklySchedule.reduce((acc, block) => acc + block.targetMinutes, 0);

  return {
    allocation: allocation.map((item) => ({
      ...item,
      weightPercentage: weightById.get(item.disciplineId) ?? item.weightPercentage,
    })),
    cycle,
    weeklySchedule,
    totalWeeklyMinutes,
    scheduledMinutes,
    weeklyGoalHours: Math.round((totalWeeklyMinutes / 60) * 10) / 10,
  };
}
