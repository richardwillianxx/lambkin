import type { AuthenticatedUser } from '../auth/auth.types';
import { assertAllowed } from './permissions';

/**
 * O guard JWT sobrescreve isSystemAdmin com o valor atual do banco,
 * então esta checagem não depende do payload antigo do token.
 */
export function ensureSystemAdmin(user: AuthenticatedUser) {
  assertAllowed(
    user.isSystemAdmin,
    'Acesso permitido somente para administrador.',
  );
}
