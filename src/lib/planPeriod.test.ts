import { test } from "node:test";
import assert from "node:assert/strict";
import { isDateInPlanPeriod, toLocalYmd } from "./planPeriod";

test("dia antes do início do plano fica fora do período", () => {
  assert.equal(isDateInPlanPeriod({ startDate: "2026-12-30" }, "2026-12-29"), false);
});

test("dia dentro do período continua valendo", () => {
  assert.equal(
    isDateInPlanPeriod({ startDate: "2026-12-30", endDate: "2027-03-10" }, "2026-12-30"),
    true
  );
  assert.equal(
    isDateInPlanPeriod({ startDate: "2026-12-30", endDate: "2027-03-10" }, "2027-01-05"),
    true
  );
  assert.equal(
    isDateInPlanPeriod({ startDate: "2026-12-30", endDate: "2027-03-10" }, "2027-03-10"),
    true
  );
});

test("dia depois do término do plano fica fora do período", () => {
  assert.equal(
    isDateInPlanPeriod({ startDate: "2026-12-30", endDate: "2027-03-10" }, "2027-03-11"),
    false
  );
});

test("plano sem data de término segue valendo depois do início", () => {
  assert.equal(isDateInPlanPeriod({ startDate: "2026-12-30" }, "2030-01-01"), true);
});

test("sem plano não há dia válido", () => {
  assert.equal(isDateInPlanPeriod(undefined, "2026-12-29"), false);
});

test("toLocalYmd devolve a data local em YYYY-MM-DD", () => {
  assert.equal(toLocalYmd(new Date(2026, 11, 29)), "2026-12-29");
  assert.equal(toLocalYmd(new Date(2027, 0, 5)), "2027-01-05");
});
