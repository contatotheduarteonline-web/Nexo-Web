import { UserProfile } from "../types";

/** Janela em que uma conta recém-criada ainda é considerada de primeiro acesso. */
export const FIRST_ACCESS_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Decide se o onboarding deve abrir para este perfil.
 *
 * Regra: só abre para quem entra na plataforma pela primeira vez — conta sem
 * onboarding concluído, sem histórico de estudo e criada há menos de um dia.
 * `hasRemoteHistory` vem da checagem de planos/sessões/editais do usuário.
 */
export function isFirstAccessAccount(
  profile: Partial<UserProfile> | null | undefined,
  hasRemoteHistory: boolean,
  options: { isNewSignup?: boolean; now?: number } = {}
): boolean {
  if (profile?.onboarding?.completed) return false;
  if (options.isNewSignup) return true;
  if (profile?.onboardingCompleted === true) return false;

  const createdAt = profile?.createdAt ? new Date(profile.createdAt).getTime() : NaN;
  const accountIsOld =
    Number.isFinite(createdAt) && (options.now ?? Date.now()) - createdAt >= FIRST_ACCESS_WINDOW_MS;
  if (accountIsOld) return false;

  return !hasRemoteHistory;
}
