import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import type { AccessTokenPayload, AuthenticatedUser } from './auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();

    const authorization = request.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token de acesso não informado.');
    }

    const token = authorization.substring(7);

    let payload: AccessTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Token de acesso inválido ou expirado.');
    }

    const session = await this.prisma.user_sessions.findUnique({
      where: {
        id: payload.sessionId,
      },
      include: {
        users: {
          include: {
            person: true,
          },
        },
      },
    });

    if (
      !session ||
      session.user_id !== payload.sub ||
      session.status !== 'A' ||
      session.expires_at <= new Date() ||
      session.users.status !== 'A' ||
      session.users.person.status !== 'A'
    ) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }

    // O payload pode estar desatualizado (ex.: admin revogado durante os 15 min
    // de validade do token). O valor do banco é a fonte da verdade.
    const person = session.users.person;

    request.user = {
      sub: payload.sub,
      personId: payload.personId,
      sessionId: payload.sessionId,
      username: session.users.username,
      isSystemAdmin: session.users.is_system_admin,
      role: person.role,
      congregationId: person.congregation_id,
    } satisfies AuthenticatedUser;

    return true;
  }
}
