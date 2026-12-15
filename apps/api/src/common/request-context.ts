import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';

type RequestContextStore = {
  ipAddress: string | null;
};

const storage = new AsyncLocalStorage<RequestContextStore>();

/**
 * Guarda dados da requisição (hoje só o IP) para serviços que não recebem
 * o objeto Request, como a auditoria.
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

  storage.run({ ipAddress: ipAddress || null }, next);
}

export function getRequestIp(): string | null {
  return storage.getStore()?.ipAddress ?? null;
}
