import { createContext } from "react";

import type {
  ExperienceMode,
  ResolvedTheme,
  ThemeMode,
} from "@/lib/appearance/appearance";

export type AppearanceContextValue = {
  /** Preferência escolhida pelo usuário. */
  themeMode: ThemeMode;
  /** Tema efetivamente aplicado (SYSTEM já resolvido). */
  resolvedTheme: ResolvedTheme;
  setThemeMode: (mode: ThemeMode) => void;

  /** Experiência efetivamente aplicada (já considera a regra de idade). */
  experienceMode: ExperienceMode;
  /** Preferência salva, que pode ser ignorada quando o Modo Jovem é obrigatório. */
  preferredExperienceMode: ExperienceMode;
  /** true quando o usuário tem menos de 14 anos e não pode sair do Modo Jovem. */
  isChildModeLocked: boolean;
  setExperienceMode: (mode: ExperienceMode) => void;
};

export const AppearanceContext = createContext<AppearanceContextValue | null>(
  null,
);
