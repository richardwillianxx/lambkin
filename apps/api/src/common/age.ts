/** Idade em anos completos, considerando a data de nascimento em UTC (coluna DATE). */
export function calculateAge(
  birthDate: Date,
  today: Date = new Date(),
): number {
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();

  const monthDifference = today.getUTCMonth() - birthDate.getUTCMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getUTCDate() < birthDate.getUTCDate())
  ) {
    age--;
  }

  return age;
}

/** Idade mínima para consentir o uso da própria imagem e verificar a própria conta. */
export const SELF_CONSENT_MIN_AGE = 12;
