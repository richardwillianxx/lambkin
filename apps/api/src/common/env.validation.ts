/**
 * Validação mínima das variáveis de ambiente na subida da API.
 * Falha cedo, com mensagem clara, em vez de quebrar na primeira requisição.
 */
export function validateEnv(config: Record<string, unknown>) {
  const required = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'AUTH_CODE_SECRET'];

  const missing = required.filter((key) => !config[key]);

  if (config.NODE_ENV === 'production') {
    for (const key of ['WEB_ORIGIN', 'AWS_REGION', 'AWS_S3_BUCKET']) {
      if (!config[key]) missing.push(key);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}. Veja .env.example.`,
    );
  }

  for (const key of ['JWT_ACCESS_SECRET', 'AUTH_CODE_SECRET']) {
    const value = String(config[key]);
    if (config.NODE_ENV === 'production' && value.length < 32) {
      throw new Error(
        `${key} precisa ter pelo menos 32 caracteres em produção.`,
      );
    }
  }

  return config;
}
