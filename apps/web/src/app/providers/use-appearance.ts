import { useContext } from "react";

import { AppearanceContext } from "./appearance-context";

export function useAppearance() {
  const context = useContext(AppearanceContext);
  if (!context) {
    throw new Error(
      "useAppearance precisa estar dentro de <AppearanceProvider>.",
    );
  }
  return context;
}
