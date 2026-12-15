import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuditService } from '../admin-audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { authUserInclude, buildAuthUserResponse } from './auth-user';
import { AccessTokenPayload } from './auth.types';
import {
  generateRefreshToken,
  hashRefreshToken,
  REFRESH_TOKEN_TTL_MS,
} from './auth.utils';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
  ) {}

  async login(dto: LoginDto) {
    const { username, password } = dto;

    const user = await this.prisma.users.findUnique({
      where: {
        username,
      },
      include: authUserInclude,
    });

    if (!user || user.status !== 'A' || user.person.status !== 'A') {
      await this.audit.log({
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'user',
        entityId: user?.id ?? null,
        metadata: { reason: user ? 'inactive' : 'unknown_user' },
      });
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    const passwordIsValid = await argon2.verify(user.password_hash, password);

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

    await this.prisma.user_sessions.update({
      where: {
        id: session.id,
      },
      data: {
        refresh_token_hash: hashRefreshToken(newRefreshToken),
        expires_at: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    });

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

  private createAccessToken(payload: AccessTokenPayload) {
    return this.jwtService.signAsync(payload);
  }
}
