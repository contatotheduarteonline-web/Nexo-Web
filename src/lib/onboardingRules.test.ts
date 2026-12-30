import { test } from "node:test";
import assert from "node:assert/strict";
import { isFirstAccessAccount, FIRST_ACCESS_WINDOW_MS } from "./onboardingRules";
import { UserProfile } from "../types";

const now = new Date("2026-12-30T12:00:00.000Z").getTime();
const recent = new Date(now - 60 * 1000).toISOString();
const old = new Date(now - FIRST_ACCESS_WINDOW_MS - 60 * 1000).toISOString();

const profile = (overrides: Partial<UserProfile>): Partial<UserProfile> => ({
  id: "synthetic-user",
  email: "synthetic@example.invalid",
  createdAt: recent,
  ...overrides,
});

test("conta recém-criada sem histórico abre o onboarding", () => {
  const newUser = profile({
    onboarding: { completed: false, currentStep: 0, version: 1 },
  });
  assert.equal(isFirstAccessAccount(newUser, false, { now }), true);
  assert.equal(isFirstAccessAccount(profile({ createdAt: undefined }), false, { now }), true);
});

test("conta com histórico não abre o onboarding", () => {
  const existing = profile({
    onboarding: { completed: false, currentStep: 0, version: 1 },
  });
  assert.equal(isFirstAccessAccount(existing, true, { now }), false);
});

test("conta antiga com onboarding incompleto volta para a plataforma", () => {
  const stuck = profile({
    createdAt: old,
    onboarding: { completed: false, currentStep: 0, version: 1 },
  });
  assert.equal(isFirstAccessAccount(stuck, false, { now }), false);
});

test("onboarding já concluído ou marcado no perfil nunca reabre", () => {
  assert.equal(
    isFirstAccessAccount(
      profile({ onboarding: { completed: true, currentStep: 8, version: 1 } }),
      false,
      { now }
    ),
    false
  );
  assert.equal(isFirstAccessAccount(profile({ onboardingCompleted: true }), false, { now }), false);
});

test("cadastro desta sessão abre o onboarding mesmo com data reciclada", () => {
  assert.equal(isFirstAccessAccount(profile({ createdAt: old }), true, { now, isNewSignup: true }), true);
});
