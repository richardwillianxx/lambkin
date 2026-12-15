import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuditService } from '../admin-audit/audit.service';
import { getRequestIp, getRequestUserAgent } from '../common/request-context';
import { PrismaService } from '../prisma/prisma.service';
import { authUserInclude, buildAuthUserResponse } from './auth-user';
import { AccessTokenPayload } from './auth.types';
import {
  generateRefreshToken,
  hashRefreshToken,
  REFRESH_TOKEN_TTL_MS,
} from './auth.utils';
import { LoginDto } from './dto/login.dto';

/** Falhas de login por conta antes do bloqueio temporário. */
const LOGIN_MAX_FAILURES = 10;
/** Janela (e duração do bloqueio) para contar as falhas. */
const LOGIN_FAILURE_WINDOW_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService implements OnModuleInit {
  /**
   * Hash de uma senha aleatória, usado quando o usuário não existe:
   * o login gasta o mesmo tempo nos dois casos e não revela quais
   * usuários existem.
   */
  private dummyPasswordHash = '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
  ) {}

  async onModuleInit() {
    this.dummyPasswordHash = await argon2.hash(generateRefreshToken(), {
      type: argon2.argon2id,
    });
  }

  async login(dto: LoginDto) {
    const { username, password } = dto;

    const user = await this.prisma.users.findUnique({
      where: {
        username,
      },
      include: authUserInclude,
    });

    if (user) {
      await this.ensureNotLockedOut(user.id);
    }

    const passwordIsValid = await argon2.verify(
      user?.password_hash ?? this.dummyPasswordHash,
      password,
    );

    if (!user || user.status !== 'A' || user.person.status !== 'A') {
      await this.audit.log({
        userId: user?.id ?? null,
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'user',
        entityId: user?.id ?? null,
        metadata: { reason: user ? 'inactive' : 'unknown_user' },
      });
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    if (!passwordIsValid) {
      await this.audit.log({
        userId: user.id,
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'user',
        entityId: user.id,
        metadata: { reason: 'invalid_password' },
      });
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    if (!user.email_verified_at && !user.whatsapp_verified_at) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'ACCOUNT_NOT_VERIFIED',
        message: 'Conta ainda não verificada.',
      });
    }

    const refreshToken = generateRefreshToken();

    const session = await this.prisma.user_sessions.create({
      data: {
        user_id: user.id,
        refresh_token_hash: hashRefreshToken(refreshToken),
        expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        status: 'A',
        user_agent: getRequestUserAgent(),
        ip_address: getRequestIp(),
        last_used_at: new Date(),
      },
    });

    const accessToken = await this.createAccessToken({
      sub: user.id,
      personId: user.person_id,
      sessionId: session.id,
      username: user.username,
      isSystemAdmin: user.is_system_admin,
    });

    await this.audit.log({
      userId: user.id,
      action: 'AUTH_LOGIN',
      entityType: 'user',
      entityId: user.id,
    });

    return {
      accessToken,
      refreshToken,
      user: buildAuthUserResponse(user),
    };
  }

  async refresh(refreshToken: string) {
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const session = await this.prisma.user_sessions.findUnique({
      where: {
        refresh_token_hash: refreshTokenHash,
      },
      include: {
        users: {
          include: authUserInclude,
        },
      },
    });

    if (
      !session ||
      session.status !== 'A' ||
      session.expires_at <= new Date()
    ) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }

    const user = session.users;

    if (
      user.status !== 'A' ||
      user.person.status !== 'A' ||
      (!user.email_verified_at && !user.whatsapp_verified_at)
    ) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }

    const newRefreshToken = generateRefreshToken();

    // Rotação atômica: só troca se o token antigo ainda for o atual.
    // Duas requisições com o mesmo refresh token: só a primeira vence.
    const rotated = await this.prisma.user_sessions.updateMany({
      where: {
        id: session.id,
        status: 'A',
        refresh_token_hash: refreshTokenHash,
      },
      data: {
        refresh_token_hash: hashRefreshToken(newRefreshToken),
        expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        user_agent: getRequestUserAgent(),
        ip_address: getRequestIp(),
        last_used_at: new Date(),
      },
    });

    if (rotated.count === 0) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }

    const accessToken = await this.createAccessToken({
      sub: user.id,
      personId: user.person_id,
      sessionId: session.id,
      username: user.username,
      isSystemAdmin: user.is_system_admin,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
      user: buildAuthUserResponse(user),
    };
  }

  async logout(user: AccessTokenPayload) {
    await this.prisma.user_sessions.updateMany({
      where: {
        id: user.sessionId,
        status: 'A',
      },
      data: {
        status: 'I',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'AUTH_LOGOUT',
      entityType: 'user',
      entityId: user.sub,
    });
  }

  /** Encerra todas as sessões ativas do usuário, exceto a informada. */
  async revokeSessions(userId: number, exceptSessionId?: number) {
    await this.prisma.user_sessions.updateMany({
      where: {
        user_id: userId,
        status: 'A',
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { status: 'I' },
    });
  }

  async me(userId: number) {
    const user = await this.prisma.users.findUnique({
      where: {
        id: userId,
      },
      include: authUserInclude,
    });

    if (!user || user.status !== 'A' || user.person.status !== 'A') {
      throw new UnauthorizedException('Usuário não autenticado.');
    }

    return buildAuthUserResponse(user);
  }

  /**
   * Bloqueio por conta: muitas senhas erradas em pouco tempo bloqueiam o
   * login daquela conta por até 15 minutos, mesmo vindo de IPs diferentes
   * (o limite por IP fica no throttler).
   */
  private async ensureNotLockedOut(userId: number) {
    const failures = await this.prisma.audit_logs.count({
      where: {
        user_id: userId,
        action: 'AUTH_LOGIN_FAILED',
        created_at: { gte: new Date(Date.now() - LOGIN_FAILURE_WINDOW_MS) },
      },
    });

    if (failures >= LOGIN_MAX_FAILURES) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'ACCOUNT_TEMPORARILY_LOCKED',
          message:
            'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private createAccessToken(payload: AccessTokenPayload) {
    return this.jwtService.signAsync(payload);
  }
}
