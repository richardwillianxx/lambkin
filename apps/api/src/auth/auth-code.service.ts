import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { randomBytes, timingSafeEqual } from 'crypto';
import { AuditService } from '../admin-audit/audit.service';
import {
  type CodePurpose,
  NotificationService,
} from '../notifications/notification.service';
import { PrismaService } from '../prisma/prisma.service';
import { VerificationChannel } from './auth.types';
import { generateAuthCode, hashAuthCode } from './auth.utils';
import {
  ResendVerificationDto,
  VerifyAccountDto,
} from './dto/verification.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password.dto';

type CodeTokenType =
  'EMAIL_VERIFICATION' | 'WHATSAPP_VERIFICATION' | 'PASSWORD_RESET';

const CODE_TOKEN_TYPES: CodeTokenType[] = [
  'EMAIL_VERIFICATION',
  'WHATSAPP_VERIFICATION',
  'PASSWORD_RESET',
];

/** Validade de cada código. */
const CODE_TTL_MS = 10 * 60 * 1000;
/** Tentativas por código. */
const CODE_MAX_ATTEMPTS = 5;
/** Intervalo mínimo entre dois códigos do mesmo tipo para o mesmo usuário. */
const CODE_COOLDOWN_MS = 60 * 1000;
/** Máximo de códigos por usuário por hora (todos os tipos). */
const CODE_MAX_PER_HOUR = 5;

type FoundUser = NonNullable<Awaited<ReturnType<AuthCodeService['findUser']>>>;

@Injectable()
export class AuthCodeService {
  private readonly codeSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    configService: ConfigService,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
  ) {
    this.codeSecret = configService.getOrThrow<string>('AUTH_CODE_SECRET');
  }

  /**
   * Sempre responde a mesma mensagem genérica, exista ou não a conta,
   * para não revelar quais usuários existem ou já estão verificados.
   */
  async resendVerification(dto: ResendVerificationDto) {
    const user = await this.findUser(dto.username);

    if (
      !this.isActive(user) ||
      user.email_verified_at ||
      user.whatsapp_verified_at ||
      !this.hasChannel(user, dto.channel)
    ) {
      return this.genericVerificationResponse();
    }

    const type =
      dto.channel === VerificationChannel.EMAIL
        ? 'EMAIL_VERIFICATION'
        : 'WHATSAPP_VERIFICATION';

    const code = await this.createCode(user.id, type);

    if (!code) {
      return this.genericVerificationResponse();
    }

    await this.deliverCode(user, dto.channel, code, 'VERIFICATION');

    return this.codeResponse(this.genericVerificationResponse().message, code);
  }

  async verifyAccount(dto: VerifyAccountDto) {
    const user = await this.findUser(dto.username);

    if (!this.isActive(user) || !this.hasChannel(user, dto.channel)) {
      throw new BadRequestException('Código inválido ou expirado.');
    }

    const type =
      dto.channel === VerificationChannel.EMAIL
        ? 'EMAIL_VERIFICATION'
        : 'WHATSAPP_VERIFICATION';

    await this.consumeCode(user.id, type, dto.code);

    await this.prisma.$transaction([
      this.prisma.users.update({
        where: {
          id: user.id,
        },
        data:
          dto.channel === VerificationChannel.EMAIL
            ? {
                email_verified_at: new Date(),
              }
            : {
                whatsapp_verified_at: new Date(),
              },
      }),
    ]);

    await this.audit.log({
      userId: user.id,
      action: 'AUTH_ACCOUNT_VERIFIED',
      entityType: 'user',
      entityId: user.id,
      metadata: { channel: dto.channel },
    });

    return {
      message: 'Conta verificada com sucesso.',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.findUser(dto.username);

    if (!this.isActive(user) || !this.hasChannel(user, dto.channel)) {
      return this.genericPasswordResponse();
    }

    const code = await this.createCode(user.id, 'PASSWORD_RESET');

    if (!code) {
      return this.genericPasswordResponse();
    }

    await this.deliverCode(user, dto.channel, code, 'PASSWORD_RESET');

    return this.codeResponse(this.genericPasswordResponse().message, code);
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.findUser(dto.username);

    if (!this.isActive(user)) {
      throw new BadRequestException('Código inválido ou expirado.');
    }

    await this.consumeCode(user.id, 'PASSWORD_RESET', dto.code);

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.$transaction([
      this.prisma.users.update({
        where: {
          id: user.id,
        },
        data: {
          password_hash: passwordHash,
        },
      }),

      this.prisma.user_sessions.updateMany({
        where: {
          user_id: user.id,
          status: 'A',
        },
        data: {
          status: 'I',
        },
      }),
    ]);

    await this.audit.log({
      userId: user.id,
      action: 'AUTH_PASSWORD_RESET',
      entityType: 'user',
      entityId: user.id,
    });

    return {
      message: 'Senha alterada com sucesso.',
    };
  }

  private async findUser(username: string) {
    return this.prisma.users.findUnique({
      where: {
        username,
      },
      include: {
        person: true,
        verificationPerson: true,
      },
    });
  }

  private isActive(user: FoundUser | null): user is FoundUser {
    return Boolean(user && user.status === 'A' && user.person.status === 'A');
  }

  private hasChannel(user: FoundUser, channel: VerificationChannel): boolean {
    const contactPerson = user.verificationPerson ?? user.person;

    if (channel === VerificationChannel.EMAIL) {
      return Boolean(contactPerson.email);
    }

    return Boolean(contactPerson.whatsapp);
  }

  private async deliverCode(
    user: FoundUser,
    channel: VerificationChannel,
    code: string,
    purpose: CodePurpose,
  ) {
    const contactPerson = user.verificationPerson ?? user.person;
    const to =
      channel === VerificationChannel.EMAIL
        ? contactPerson.email
        : contactPerson.whatsapp;

    if (!to) {
      return;
    }

    await this.notifications.sendCode({
      channel,
      to,
      code,
      purpose,
      recipientName: contactPerson.preferred_name,
    });
  }

  /**
   * Gera um novo código e invalida os anteriores do mesmo tipo.
   * Retorna null (sem gerar nada) se o usuário pediu um código do mesmo tipo
   * há menos de CODE_COOLDOWN_MS ou já pediu CODE_MAX_PER_HOUR (somando
   * todos os tipos) na última hora.
   */
  private async createCode(
    userId: number,
    tokenType: CodeTokenType,
  ): Promise<string | null> {
    const now = Date.now();

    const recent = await this.prisma.user_tokens.findMany({
      where: {
        user_id: userId,
        token_type: { in: CODE_TOKEN_TYPES },
        created_at: { gte: new Date(now - 60 * 60 * 1000) },
      },
      select: { created_at: true, token_type: true },
      orderBy: { created_at: 'desc' },
    });

    const lastOfType = recent.find((token) => token.token_type === tokenType);

    if (
      recent.length >= CODE_MAX_PER_HOUR ||
      (lastOfType && now - lastOfType.created_at.getTime() < CODE_COOLDOWN_MS)
    ) {
      return null;
    }

    await this.prisma.user_tokens.updateMany({
      where: {
        user_id: userId,
        token_type: tokenType,
        status: 'A',
      },
      data: {
        status: 'I',
      },
    });

    const code = generateAuthCode();

    const token = await this.prisma.user_tokens.create({
      data: {
        user_id: userId,
        token_type: tokenType,
        token_hash: randomBytes(32).toString('hex'),
        expires_at: new Date(now + CODE_TTL_MS),
        attempts: 0,
        status: 'A',
      },
    });

    await this.prisma.user_tokens.update({
      where: {
        id: token.id,
      },
      data: {
        token_hash: hashAuthCode(token.id, code, this.codeSecret),
      },
    });

    return code;
  }

  /**
   * Valida e consome o código de forma atômica:
   * - cada tentativa (certa ou errada) incrementa attempts no banco antes da
   *   comparação, então requisições paralelas não passam do limite;
   * - o consumo só vale para quem conseguir marcar used_at primeiro,
   *   então o mesmo código não é usado duas vezes.
   */
  private async consumeCode(
    userId: number,
    tokenType: CodeTokenType,
    code: string,
  ) {
    const invalid = () =>
      new BadRequestException('Código inválido ou expirado.');

    const token = await this.prisma.user_tokens.findFirst({
      where: {
        user_id: userId,
        token_type: tokenType,
        status: 'A',
        used_at: null,
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    if (!token) {
      throw invalid();
    }

    const now = new Date();

    if (token.expires_at <= now) {
      await this.prisma.user_tokens.update({
        where: { id: token.id },
        data: { status: 'I' },
      });
      throw invalid();
    }

    const attempt = await this.prisma.user_tokens.updateMany({
      where: {
        id: token.id,
        status: 'A',
        used_at: null,
        attempts: { lt: CODE_MAX_ATTEMPTS },
      },
      data: { attempts: { increment: 1 } },
    });

    if (attempt.count === 0) {
      await this.prisma.user_tokens.update({
        where: { id: token.id },
        data: { status: 'I' },
      });
      throw invalid();
    }

    const expected = Buffer.from(
      hashAuthCode(token.id, code, this.codeSecret),
      'hex',
    );
    const stored = Buffer.from(token.token_hash, 'hex');

    if (
      expected.length !== stored.length ||
      !timingSafeEqual(expected, stored)
    ) {
      await this.prisma.user_tokens.updateMany({
        where: { id: token.id, attempts: { gte: CODE_MAX_ATTEMPTS } },
        data: { status: 'I' },
      });
      throw invalid();
    }

    const consumed = await this.prisma.user_tokens.updateMany({
      where: { id: token.id, status: 'A', used_at: null },
      data: { status: 'I', used_at: now },
    });

    if (consumed.count === 0) {
      throw invalid();
    }
  }

  private genericVerificationResponse() {
    return {
      message: 'Se a conta existir, um código de verificação será enviado.',
    };
  }

  private genericPasswordResponse() {
    return {
      message: 'Se a conta existir, um código de recuperação será enviado.',
    };
  }

  /**
   * Em desenvolvimento e testes o código volta na resposta para facilitar.
   * Só quando NODE_ENV é explicitamente 'development' ou 'test':
   * se a variável estiver vazia ou com outro valor, o código não vaza.
   */
  private codeResponse(message: string, code: string) {
    const env = process.env.NODE_ENV;

    if (env !== 'development' && env !== 'test') {
      return { message };
    }

    return {
      message,
      developmentCode: code,
    };
  }
}
