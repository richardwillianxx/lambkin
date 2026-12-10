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
  const forwarded = request.headers['x-forwarded-for'];
  const forwardedIp = Array.isArray(forwarded)
    ? forwarded[0]
    : forwarded?.split(',')[0];

  const ipAddress = (forwardedIp ?? request.ip ?? '').trim().slice(0, 45);

  storage.run({ ipAddress: ipAddress || null }, next);
}

export function getRequestIp(): string | null {
  return storage.getStore()?.ipAddress ?? null;
}
