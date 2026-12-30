import { checkUserLegacyStatus, saveUserOnboardingState } from "./firestoreService";
import { isFirstAccessAccount } from "./onboardingRules";
import { UserOnboardingState, UserProfile } from "../types";

/**
 * O onboarding só abre para quem entra na plataforma pela primeira vez.
 *
 * Uma conta que já tem histórico (planos, sessões ou editais no Firestore) ou
 * que foi criada há mais de um dia não é de primeiro acesso: o estado salvo é
 * corrigido para concluído — inclusive quando ficou gravado como incompleto —
 * e o usuário segue direto para a plataforma.
 */
export async function resolveOnboardingState(
  uid: string,
  profile: Partial<UserProfile> | null | undefined,
  options: { isNewSignup?: boolean } = {}
): Promise<UserOnboardingState> {
  const stored = profile?.onboarding;

  if (stored?.completed) return stored;

  const base: UserOnboardingState = stored || {
    completed: false,
    currentStep: 0,
    version: 1,
    startedAt: profile?.createdAt || new Date().toISOString(),
    completedAt: null,
  };

  const completeOnboarding = (): UserOnboardingState => {
    const completed: UserOnboardingState = {
      ...base,
      completed: true,
      completedAt: base.completedAt || new Date().toISOString(),
    };
    // Corrige o estado salvo para o onboarding não voltar a abrir.
    saveUserOnboardingState(uid, completed).catch(() => {});
    return completed;
  };

  // Conta nova (cadastro nesta sessão) é sempre primeiro acesso.
  if (options.isNewSignup) return base;

  // Sinais locais (idade da conta, flags do perfil) já indicam usuário existente.
  if (!isFirstAccessAccount(profile, false, options)) return completeOnboarding();

  // Só consulta o histórico no Firestore quando a conta ainda parece de primeiro acesso.
  if (await checkUserLegacyStatus(uid)) return completeOnboarding();

  return base;
}
