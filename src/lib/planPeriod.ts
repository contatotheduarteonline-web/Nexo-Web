/**
 * Período do plano de estudos.
 *
 * O plano vale apenas entre a data de início e a data de término. Fora desse
 * intervalo não existe matéria planejada para o dia — nem antes do começo, nem
 * depois do fim.
 */

export interface PlanPeriod {
  startDate?: string;
  endDate?: string;
}

/** Data local no formato YYYY-MM-DD. */
export function toLocalYmd(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

/** `true` quando o dia (YYYY-MM-DD) faz parte do período do plano. */
export function isDateInPlanPeriod(plan: PlanPeriod | undefined, ymd: string): boolean {
  if (!plan) return false;
  const start = plan.startDate?.slice(0, 10);
  const end = plan.endDate?.slice(0, 10);
  if (start && ymd < start) return false;
  if (end && ymd > end) return false;
  return true;
}
