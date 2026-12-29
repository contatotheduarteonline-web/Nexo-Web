import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWeeklyPlan, splitDayIntoBlocks, SCHEDULER_DAYS } from "./planScheduler";

const disciplines = [
  { id: "d1", importance: 5, knowledgeLevel: 3 },
  { id: "d2", importance: 3, knowledgeLevel: 3 },
  { id: "d3", importance: 2, knowledgeLevel: 3 },
  { id: "d4", importance: 4, knowledgeLevel: 4 },
  { id: "d5", importance: 5, knowledgeLevel: 2 },
  { id: "d6", importance: 3, knowledgeLevel: 5 },
];

const availability = { seg: 3, ter: 3, qua: 3, qui: 3, sex: 3, sab: 3, dom: 0 };

test("cada dia é preenchido até o tempo configurado e a semana soma a carga total", () => {
  const plan = buildWeeklyPlan({ disciplines, dailyAvailability: availability, minSessionMinutes: 45, maxSessionMinutes: 90 });

  assert.equal(plan.totalWeeklyMinutes, 18 * 60);
  assert.equal(plan.scheduledMinutes, 18 * 60);

  SCHEDULER_DAYS.forEach((day) => {
    const dayMinutes = plan.weeklySchedule
      .filter((block) => block.day === day)
      .reduce((acc, block) => acc + block.targetMinutes, 0);
    const expected = (availability[day] || 0) * 60;
    assert.equal(dayMinutes, expected, `dia ${day} deveria somar ${expected} minutos`);
  });
});

test("todo bloco respeita o mínimo e o máximo de sessão e é múltiplo de 5", () => {
  const plan = buildWeeklyPlan({ disciplines, dailyAvailability: availability, minSessionMinutes: 45, maxSessionMinutes: 90 });

  assert.ok(plan.weeklySchedule.length > 0);
  plan.weeklySchedule.forEach((block) => {
    assert.ok(block.targetMinutes >= 45 && block.targetMinutes <= 90, `bloco de ${block.targetMinutes}min fora do limite`);
    assert.equal(block.targetMinutes % 5, 0, `bloco de ${block.targetMinutes}min não é múltiplo de 5`);
  });
});

test("o tempo por disciplina segue o peso e a soma fecha com a carga semanal", () => {
  const plan = buildWeeklyPlan({ disciplines, dailyAvailability: availability, minSessionMinutes: 45, maxSessionMinutes: 90 });

  const totalAllocated = plan.allocation.reduce((acc, item) => acc + item.totalMinutes, 0);
  assert.equal(totalAllocated, 18 * 60);

  const heaviest = [...plan.allocation].sort((a, b) => b.weightPercentage - a.weightPercentage)[0];
  const lightest = [...plan.allocation].sort((a, b) => a.weightPercentage - b.weightPercentage)[0];
  assert.ok(heaviest.totalMinutes > lightest.totalMinutes);

  // Minutos da grade por disciplina = minutos alocados (nenhum bloco perdido).
  const scores = disciplines.map((d) => Math.max(1, d.importance * (6 - d.knowledgeLevel)));
  const totalScore = scores.reduce((acc, score) => acc + score, 0);
  const remainingMinutes = 18 * 60 - disciplines.length * 45;

  plan.allocation.forEach((item, index) => {
    const scheduled = plan.weeklySchedule
      .filter((block) => block.disciplineId === item.disciplineId)
      .reduce((acc, block) => acc + block.targetMinutes, 0);
    assert.equal(scheduled, item.totalMinutes, `disciplina ${item.disciplineId} divergiu da alocação`);
    assert.equal(item.blockMinutes.reduce((acc, value) => acc + value, 0), item.totalMinutes);

    const expected = 45 + (scores[index] / totalScore) * remainingMinutes;
    assert.ok(
      Math.abs(scheduled - expected) <= 45,
      `disciplina ${item.disciplineId}: ${scheduled}min para um alvo de ${Math.round(expected)}min`
    );
  });
});

test("dia desativado não recebe bloco", () => {
  const plan = buildWeeklyPlan({ disciplines, dailyAvailability: { seg: 2, ter: 2, qua: 2, qui: 2, sex: 2, sab: 0, dom: 0 }, minSessionMinutes: 30, maxSessionMinutes: 60 });
  assert.equal(plan.weeklySchedule.filter((block) => block.day === "sab").length, 0);
  assert.equal(plan.weeklySchedule.filter((block) => block.day === "dom").length, 0);
  assert.equal(plan.scheduledMinutes, 10 * 60);
});

test("o ciclo repete os mesmos tamanhos de bloco da semana", () => {
  const plan = buildWeeklyPlan({ disciplines, dailyAvailability: availability, minSessionMinutes: 45, maxSessionMinutes: 90 });
  const cycleMinutes = plan.cycle.reduce((acc, step) => acc + step.targetMinutes, 0);
  assert.equal(cycleMinutes, plan.scheduledMinutes);
  assert.equal(plan.cycle.length, plan.weeklySchedule.length);
});

test("nenhuma disciplina fica sem bloco quando a carga semanal permite", () => {
  const plan = buildWeeklyPlan({
    disciplines,
    dailyAvailability: { seg: 1.5, ter: 1.5, qua: 1, qui: 1, sex: 1, sab: 0, dom: 0 },
    minSessionMinutes: 45,
    maxSessionMinutes: 120,
  });

  assert.equal(plan.scheduledMinutes, 6 * 60);
  plan.allocation.forEach((item) => {
    assert.ok(item.totalMinutes >= 45, `${item.disciplineId} ficou com ${item.totalMinutes}min`);
  });
  plan.weeklySchedule.forEach((block) => {
    assert.ok(block.targetMinutes >= 45 && block.targetMinutes <= 120);
  });
  const byDay = (day: string) =>
    plan.weeklySchedule.filter((b) => b.day === day).reduce((acc, b) => acc + b.targetMinutes, 0);
  assert.equal(byDay("seg"), 90);
  assert.equal(byDay("qua"), 60);
  assert.equal(byDay("dom"), 0);
});

test("dia mais curto que o mínimo vira um único bloco do tamanho do dia", () => {
  assert.deepEqual(splitDayIntoBlocks(30, 45, 90), [30]);
  assert.deepEqual(splitDayIntoBlocks(120, 45, 90), [60, 60]);
  assert.deepEqual(splitDayIntoBlocks(200, 45, 90), [70, 65, 65]);
});

test("o máximo de sessão define quantas disciplinas cabem no dia", () => {
  // 3h de máximo em um dia de 3h: uma sessão só (uma disciplina).
  assert.deepEqual(splitDayIntoBlocks(180, 45, 180), [180]);
  // 1h30 de máximo em um dia de 3h: duas sessões (duas disciplinas).
  assert.deepEqual(splitDayIntoBlocks(180, 45, 90), [90, 90]);
  // 1h de máximo em um dia de 3h: três sessões.
  assert.deepEqual(splitDayIntoBlocks(180, 45, 60), [60, 60, 60]);
});
