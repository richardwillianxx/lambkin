export enum VerificationChannel {
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
}

export type PersonRoleValue = 'MINISTRY' | 'ASSISTANT' | 'GUARDIAN' | 'LAMB';

/** Conteúdo assinado do access token (JWT). */
export interface AccessTokenPayload {
  sub: number;
  personId: number;
  sessionId: number;
  username: string;
  isSystemAdmin: boolean;
}

/**
 * Usuário da requisição, montado pelo JwtAuthGuard a partir do banco.
 * role, congregationId e isSystemAdmin vêm sempre do banco (nunca do token),
 * então mudanças feitas pelo admin valem na próxima requisição.
 */
export interface AuthenticatedUser extends AccessTokenPayload {
  role: PersonRoleValue;
  congregationId: number;
}
