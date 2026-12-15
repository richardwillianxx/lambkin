export type ThemeMode = "SYSTEM" | "LIGHT" | "DARK";
export type ResolvedTheme = "light" | "dark";
export type ExperienceMode = "STANDARD" | "CHILD";

export const THEME_MODES: readonly ThemeMode[] = ["SYSTEM", "LIGHT", "DARK"];
export const EXPERIENCE_MODES: readonly ExperienceMode[] = [
  "STANDARD",
  "CHILD",
];

/** Idade a partir da qual o usuário pode sair do Modo Jovem. */
export const CHILD_MODE_REQUIRED_UNDER_AGE = 14;

/**
 * Chave do localStorage. O script inline em index.html lê a mesma chave
 * para aplicar o tema antes do React montar (evita "flash" de tema claro).
 */
export const APPEARANCE_STORAGE_KEY = "lambkin.appearance";

export type StoredAppearance = {
  themeMode: ThemeMode;
  experienceMode: ExperienceMode;
};

export const DEFAULT_APPEARANCE: StoredAppearance = {
  themeMode: "SYSTEM",
  experienceMode: "STANDARD",
};

export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === "string" && THEME_MODES.includes(value as ThemeMode);
}

export function isExperienceMode(value: unknown): value is ExperienceMode {
  return (
    typeof value === "string" &&
    EXPERIENCE_MODES.includes(value as ExperienceMode)
  );
}

export function readStoredAppearance(): StoredAppearance {
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_APPEARANCE;

    const { themeMode, experienceMode } = parsed as Record<string, unknown>;

    return {
      themeMode: isThemeMode(themeMode)
        ? themeMode
        : DEFAULT_APPEARANCE.themeMode,
      experienceMode: isExperienceMode(experienceMode)
        ? experienceMode
        : DEFAULT_APPEARANCE.experienceMode,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function writeStoredAppearance(value: StoredAppearance) {
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Armazenamento indisponível (modo privado, cota): segue só em memória.
  }
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === "LIGHT") return "light";
  if (mode === "DARK") return "dark";
  return getSystemTheme();
}

/**
 * Idade em anos completos. Aceita Date ou "YYYY-MM-DD" (formato da API).
 * Retorna null para datas ausentes ou inválidas.
 */
export function getAgeInYears(
  birthDate: Date | string | null | undefined,
  today: Date = new Date(),
): number | null {
  if (!birthDate) return null;

  let year: number;
  let month: number;
  let day: number;

  if (typeof birthDate === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate);
    if (!match) return null;
    year = Number(match[1]);
    month = Number(match[2]) - 1;
    day = Number(match[3]);
  } else {
    if (Number.isNaN(birthDate.getTime())) return null;
    year = birthDate.getFullYear();
    month = birthDate.getMonth();
    day = birthDate.getDate();
  }

  let age = today.getFullYear() - year;
  const hadBirthday =
    today.getMonth() > month ||
    (today.getMonth() === month && today.getDate() >= day);
  if (!hadBirthday) age -= 1;

  return age;
}

/**
 * Regra de experiência visual: menores de 14 anos usam sempre o Modo Jovem.
 * Não substitui as regras de menoridade de autorização de imagem (12 anos)
 * nem é usada para permissões.
 */
export function isChildModeRequired(
  birthDate: Date | string | null | undefined,
  today?: Date,
): boolean {
  const age = getAgeInYears(birthDate, today);
  return age !== null && age < CHILD_MODE_REQUIRED_UNDER_AGE;
}
