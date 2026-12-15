/**
 * Permissões de interface. Espelham as regras da API para esconder ações
 * que o usuário não pode fazer; a API continua sendo quem decide.
 *
 * Importante: o Modo Jovem (experienceMode) nunca entra aqui.
 */
import type { AuthUser } from "@/lib/api/types";

type User = Pick<AuthUser, "id" | "isSystemAdmin" | "role"> | null | undefined;

export function isAdmin(user: User) {
  return Boolean(user?.isSystemAdmin);
}

/** Admin, Ministério ou Auxiliar. */
export function canCreateQuiz(user: User) {
  return (
    isAdmin(user) || user?.role === "MINISTRY" || user?.role === "ASSISTANT"
  );
}

/** Admin ou Auxiliar (o Auxiliar cadastra para a própria congregação). */
export function canCreateRecitative(user: User) {
  return isAdmin(user) || user?.role === "ASSISTANT";
}

/** Publicar em nome da congregação: Admin, Ministério ou Auxiliar. */
export function canPostForCongregation(user: User) {
  return (
    isAdmin(user) || user?.role === "MINISTRY" || user?.role === "ASSISTANT"
  );
}

/** Designs da ficha de recitativo: Admin ou Auxiliar. */
export function canManageSheetDesigns(user: User) {
  return isAdmin(user) || user?.role === "ASSISTANT";
}

/** Autor/criador ou Admin. */
export function canManageOwned(user: User, ownerUserId: number) {
  return isAdmin(user) || user?.id === ownerUserId;
}
