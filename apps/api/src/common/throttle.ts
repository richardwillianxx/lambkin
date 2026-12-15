/**
 * Limites de requisição por IP, em requisições por minuto.
 * Lidos em tempo de execução para respeitar o .env.
 *
 * - API_RATE_LIMIT: limite geral (padrão 300/min).
 * - AUTH_RATE_LIMIT: login, códigos e reset de senha
 *   (padrão 10/min em produção, 300/min fora dela, para a bateria completa
 *   de testes caber em um minuto).
 */
export const RATE_LIMIT_TTL_MS = 60_000;

export const apiRateLimit = () => Number(process.env.API_RATE_LIMIT ?? 300);

export const authRateLimit = () =>
  Number(
    process.env.AUTH_RATE_LIMIT ??
      (process.env.NODE_ENV === 'production' ? 10 : 300),
  );

export const AUTH_THROTTLE = {
  default: { ttl: RATE_LIMIT_TTL_MS, limit: authRateLimit },
};
