import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';

type RequestContextStore = {
  ipAddress: string | null;
  userAgent: string | null;
};

const storage = new AsyncLocalStorage<RequestContextStore>();

/**
 * Guarda dados da requisição (IP e navegador) para serviços que não
 * recebem o objeto Request, como a auditoria e as sessões.
 */
export function requestContextMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
) {
  // request.ip já respeita o 'trust proxy' do Express: só usa o
  // X-Forwarded-For quando TRUST_PROXY=true. Ler o cabeçalho direto
  // deixaria qualquer cliente forjar o IP gravado na auditoria.
  const ipAddress = (request.ip ?? '').trim().slice(0, 45);

  const userAgent = (request.headers['user-agent'] ?? '').slice(0, 255);

  storage.run(
    { ipAddress: ipAddress || null, userAgent: userAgent || null },
    next,
  );
}

export function getRequestIp(): string | null {
  return storage.getStore()?.ipAddress ?? null;
}

export function getRequestUserAgent(): string | null {
  return storage.getStore()?.userAgent ?? null;
}
