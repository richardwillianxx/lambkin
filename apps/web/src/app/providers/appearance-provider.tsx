import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getSystemTheme,
  isChildModeRequired,
  readStoredAppearance,
  writeStoredAppearance,
  type ExperienceMode,
  type ResolvedTheme,
  type ThemeMode,
} from "@/lib/appearance/appearance";

import {
  AppearanceContext,
  type AppearanceContextValue,
} from "./appearance-context";

type AppearanceProviderProps = {
  children: ReactNode;
  /**
   * Data de nascimento do usuário logado ("YYYY-MM-DD" ou Date).
   * Enquanto não há sessão real, fica undefined e nenhuma trava é aplicada.
   */
  userBirthDate?: Date | string | null;
};

export function AppearanceProvider({
  children,
  userBirthDate,
}: AppearanceProviderProps) {
  const [stored] = useState(readStoredAppearance);
  const [themeMode, setThemeModeState] = useState<ThemeMode>(stored.themeMode);
  const [preferredExperienceMode, setPreferredExperienceMode] =
    useState<ExperienceMode>(stored.experienceMode);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  // Acompanha a preferência do sistema operacional.
  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemTheme(query.matches ? "dark" : "light");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: ResolvedTheme =
    themeMode === "SYSTEM"
      ? systemTheme
      : themeMode === "DARK"
        ? "dark"
        : "light";

  const isChildModeLocked = isChildModeRequired(userBirthDate);
  const experienceMode: ExperienceMode = isChildModeLocked
    ? "CHILD"
    : preferredExperienceMode;

  // Aplica no <html>.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.experience = experienceMode.toLowerCase();
    root.style.colorScheme = resolvedTheme;
  }, [resolvedTheme, experienceMode]);

  // Persiste a preferência (não a experiência forçada pela idade).
  useEffect(() => {
    writeStoredAppearance({
      themeMode,
      experienceMode: preferredExperienceMode,
    });
  }, [themeMode, preferredExperienceMode]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
  }, []);

  const setExperienceMode = useCallback(
    (mode: ExperienceMode) => {
      if (isChildModeLocked && mode !== "CHILD") return;
      setPreferredExperienceMode(mode);
    },
    [isChildModeLocked],
  );

  const value = useMemo<AppearanceContextValue>(
    () => ({
      themeMode,
      resolvedTheme,
      setThemeMode,
      experienceMode,
      preferredExperienceMode,
      isChildModeLocked,
      setExperienceMode,
    }),
    [
      themeMode,
      resolvedTheme,
      setThemeMode,
      experienceMode,
      preferredExperienceMode,
      isChildModeLocked,
      setExperienceMode,
    ],
  );

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}
