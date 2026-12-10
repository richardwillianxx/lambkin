import { useContext } from "react";

import { AuthContext } from "./auth-context";

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth precisa estar dentro de <AuthProvider>.");
  }
  return context;
}

/** Usuário logado. Só use dentro de rotas protegidas por <RequireAuth>. */
export function useCurrentUser() {
  const { user } = useAuth();
  if (!user) {
    throw new Error("useCurrentUser usado fora de uma rota autenticada.");
  }
  return user;
}
