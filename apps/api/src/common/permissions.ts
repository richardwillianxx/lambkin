import { ForbiddenException } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';

/**
 * Regras de permissão em um só lugar (espelhadas em apps/web/src/lib/permissions).
 * Funções puras: o guard já carregou papel, congregação e admin do banco.
 */
export const Permissions = {
  isAdmin(user: AuthenticatedUser) {
    return user.isSystemAdmin;
  },

  /** Admin, Ministério ou Auxiliar. */
  canCreateQuiz(user: AuthenticatedUser) {
    return (
      user.isSystemAdmin ||
      user.role === 'MINISTRY' ||
      user.role === 'ASSISTANT'
    );
  },

  /** Admin (qualquer congregação) ou Auxiliar (a própria). */
  canCreateRecitative(user: AuthenticatedUser) {
    return user.isSystemAdmin || user.role === 'ASSISTANT';
  },

  /** Publicar em nome da congregação: Admin, ou Ministério/Auxiliar dela. */
  canPostForCongregation(user: AuthenticatedUser, congregationId: number) {
    if (user.isSystemAdmin) return true;
    return (
      (user.role === 'MINISTRY' || user.role === 'ASSISTANT') &&
      user.congregationId === congregationId
    );
  },

  /**
   * Fixar aviso no topo: só publicações da congregação (não pessoais),
   * por quem pode publicar em nome dela (Admin, Ministério ou Auxiliar).
   */
  canPinPost(user: AuthenticatedUser, postCongregationId: number | null) {
    return (
      postCongregationId !== null &&
      Permissions.canPostForCongregation(user, postCongregationId)
    );
  },

  /**
   * Agenda: Admin (qualquer congregação) ou Ministério/Auxiliar da
   * própria congregação (qualquer um deles edita a agenda da congregação).
   */
  canManageEvents(user: AuthenticatedUser, congregationId: number) {
    return Permissions.canPostForCongregation(user, congregationId);
  },

  /**
   * Vídeos recomendados (e suas categorias): Admin, ou Ministério/Auxiliar
   * da própria congregação.
   */
  canManageVideos(user: AuthenticatedUser, congregationId: number) {
    return Permissions.canPostForCongregation(user, congregationId);
  },

  /**
   * Designs da ficha de recitativo: Admin (de qualquer congregação ou de
   * todas, quando congregationId é null) ou Auxiliar da própria congregação.
   */
  canManageSheetDesigns(
    user: AuthenticatedUser,
    congregationId: number | null,
  ) {
    if (user.isSystemAdmin) return true;
    return (
      congregationId !== null &&
      user.role === 'ASSISTANT' &&
      user.congregationId === congregationId
    );
  },

  /** Autor/criador ou Admin. */
  canManageOwned(user: AuthenticatedUser, ownerUserId: number) {
    return user.isSystemAdmin || user.sub === ownerUserId;
  },

  /** Quiz: criador (que ainda possa criar quizzes) ou Admin. */
  canManageQuiz(user: AuthenticatedUser, createdByUserId: number) {
    return (
      Permissions.canManageOwned(user, createdByUserId) &&
      Permissions.canCreateQuiz(user)
    );
  },

  /** Admin vê tudo; os demais, só a própria congregação. */
  canViewCongregation(user: AuthenticatedUser, congregationId: number) {
    return user.isSystemAdmin || user.congregationId === congregationId;
  },
};

export function assertAllowed(allowed: boolean, message: string) {
  if (!allowed) {
    throw new ForbiddenException(message);
  }
}
