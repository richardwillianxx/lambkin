import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { queryClient } from "@/lib/api/query-client";

import { AppearanceProvider } from "./appearance-provider";
import { AuthProvider } from "./auth-provider";
import { useAuth } from "./use-auth";

/** Liga a data de nascimento do usuário logado à regra do Modo Jovem. */
function AppearanceFromSession({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return (
    <AppearanceProvider userBirthDate={user?.birthDate}>
      {children}
    </AppearanceProvider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppearanceFromSession>{children}</AppearanceFromSession>
      </AuthProvider>
    </QueryClientProvider>
  );
}
