import { ForbiddenException } from '@nestjs/common';
import type { AccessTokenPayload } from '../auth/auth.types';

/**
 * O guard JWT sobrescreve isSystemAdmin com o valor atual do banco,
 * então esta checagem não depende do payload antigo do token.
 */
export function ensureSystemAdmin(user: AccessTokenPayload) {
  if (!user.isSystemAdmin) {
    throw new ForbiddenException(
      'Acesso permitido somente para administrador.',
    );
  }
}
