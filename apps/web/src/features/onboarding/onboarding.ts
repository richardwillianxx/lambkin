/** Marca que o usuário já viu a tela de boas-vindas neste navegador. */
export const ONBOARDING_STORAGE_KEY = "lambkin.onboarding";

export function markOnboardingDone() {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, "done");
  } catch {
    // Sem armazenamento: a tela pode aparecer de novo, sem problema.
  }
}
