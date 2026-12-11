import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';

/** Resumo legível do navegador/aparelho a partir do User-Agent. */
export function describeUserAgent(userAgent: string | null) {
  if (!userAgent)
    return { browser: 'Navegador', device: 'Aparelho desconhecido' };

  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /OPR\/|Opera/.test(userAgent)
      ? 'Opera'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Chrome\//.test(userAgent)
          ? 'Chrome'
          : /Safari\//.test(userAgent)
            ? 'Safari'
            : 'Navegador';

  const device = /iPhone/.test(userAgent)
    ? 'iPhone'
    : /iPad/.test(userAgent)
      ? 'iPad'
      : /Android/.test(userAgent)
        ? /Mobile/.test(userAgent)
          ? 'Celular Android'
          : 'Tablet Android'
        : /Windows/.test(userAgent)
          ? 'Computador Windows'
          : /Mac OS X|Macintosh/.test(userAgent)
            ? 'Mac'
            : /Linux/.test(userAgent)
              ? 'Computador Linux'
              : 'Aparelho desconhecido';

  return { browser, device };
}

/**
 * "Onde estou conectado": lista as sessões ativas da pessoa e permite sair
 * de um aparelho ou de todos os outros. Encerrar uma sessão vale na hora,
 * porque o guard confere a sessão no banco a cada requisição.
 */
@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedUser) {
    const sessions = await this.prisma.user_sessions.findMany({
      where: {
        user_id: user.sub,
        status: 'A',
        expires_at: { gt: new Date() },
      },
      orderBy: [{ last_used_at: 'desc' }, { id: 'desc' }],
    });

    return sessions
      .map((session) => ({
        id: session.id,
        ...describeUserAgent(session.user_agent),
        ipAddress: session.ip_address,
        createdAt: session.created_at,
        lastUsedAt: session.last_used_at ?? session.created_at,
        current: session.id === user.sessionId,
      }))
      .sort((a, b) => Number(b.current) - Number(a.current));
  }

  async revoke(user: AuthenticatedUser, sessionId: number) {
    const result = await this.prisma.user_sessions.updateMany({
      where: { id: sessionId, user_id: user.sub, status: 'A' },
      data: { status: 'I' },
    });

    if (result.count === 0) {
      throw new NotFoundException('Sessão não encontrada.');
    }

    await this.audit.log({
      userId: user.sub,
      action: 'SESSION_REVOKE',
      entityType: 'user_session',
      entityId: sessionId,
      metadata: { current: sessionId === user.sessionId },
    });

    return { ok: true, current: sessionId === user.sessionId };
  }

  async revokeOthers(user: AuthenticatedUser) {
    const result = await this.prisma.user_sessions.updateMany({
      where: {
        user_id: user.sub,
        status: 'A',
        id: { not: user.sessionId },
      },
      data: { status: 'I' },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'SESSION_REVOKE_OTHERS',
      entityType: 'user',
      entityId: user.sub,
      metadata: { revoked: result.count },
    });

    return { revoked: result.count };
  }
}
