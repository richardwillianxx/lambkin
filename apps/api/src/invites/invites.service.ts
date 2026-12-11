import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { calculateAge, SELF_CONSENT_MIN_AGE } from '../common/age';
import { clampLimit, paged } from '../common/pagination';
import { getRequestIp } from '../common/request-context';
import { ensureSystemAdmin } from '../common/system-admin';
import { NotificationType } from '../notifications/in-app-notification.types';
import { InAppNotificationsService } from '../notifications/in-app-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AcceptInviteDto,
  CreateInviteDto,
  ListInviteRequestsQueryDto,
} from './dto/invite.dto';

const DAY_MS = 86_400_000;

export function hashInviteToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function parseBirthDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

/**
 * Convite por link.
 *
 * 1. O admin cria o convite (congregação, função, validade, quantas pessoas).
 *    O token aparece uma única vez; no banco fica só o hash.
 * 2. A pessoa abre o link e preenche o próprio cadastro (12 anos ou mais;
 *    crianças menores continuam sendo cadastradas pelo admin com responsável).
 * 3. O pedido fica PENDENTE até o admin aprovar: aí viram pessoa + conta.
 *    No primeiro login ela confirma o e-mail com o código, como qualquer conta.
 */
@Injectable()
export class InvitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: InAppNotificationsService,
  ) {}

  // ------------------------------------------------------------ admin

  async create(admin: AuthenticatedUser, dto: CreateInviteDto) {
    ensureSystemAdmin(admin);

    const congregation = await this.prisma.congregations.findUnique({
      where: { id: dto.congregationId },
      select: { status: true },
    });
    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('Congregação inválida ou inativa.');
    }

    const token = randomBytes(24).toString('base64url');

    const invite = await this.prisma.invites.create({
      data: {
        token_hash: hashInviteToken(token),
        congregation_id: dto.congregationId,
        role: dto.role,
        max_uses: dto.maxUses,
        expires_at: new Date(Date.now() + dto.validDays * DAY_MS),
        note: dto.note || null,
        created_by_user_id: admin.sub,
      },
    });

    await this.audit.log({
      userId: admin.sub,
      action: 'INVITE_CREATE',
      entityType: 'invite',
      entityId: invite.id,
      metadata: {
        congregationId: dto.congregationId,
        role: dto.role,
        maxUses: dto.maxUses,
        validDays: dto.validDays,
      },
    });

    // O token só volta aqui; depois não dá para recuperar.
    return { ...(await this.presentInvite(invite.id)), token };
  }

  async list(admin: AuthenticatedUser) {
    ensureSystemAdmin(admin);

    const invites = await this.prisma.invites.findMany({
      orderBy: { id: 'desc' },
      take: 100,
      select: { id: true },
    });

    return Promise.all(invites.map((invite) => this.presentInvite(invite.id)));
  }

  async revoke(admin: AuthenticatedUser, id: number) {
    ensureSystemAdmin(admin);

    const result = await this.prisma.invites.updateMany({
      where: { id, status: 'A' },
      data: { status: 'I' },
    });
    if (result.count === 0) {
      throw new NotFoundException('Convite não encontrado.');
    }

    await this.audit.log({
      userId: admin.sub,
      action: 'INVITE_REVOKE',
      entityType: 'invite',
      entityId: id,
    });

    return this.presentInvite(id);
  }

  async pendingCount(admin: AuthenticatedUser) {
    ensureSystemAdmin(admin);
    const count = await this.prisma.invite_requests.count({
      where: { request_status: 'PENDING' },
    });
    return { count };
  }

  async listRequests(
    admin: AuthenticatedUser,
    query: ListInviteRequestsQueryDto,
  ) {
    ensureSystemAdmin(admin);

    const where = { request_status: query.status ?? 'PENDING' } as const;
    const page = query.page ?? 1;
    const limit = clampLimit(20);

    const [total, requests] = await Promise.all([
      this.prisma.invite_requests.count({ where }),
      this.prisma.invite_requests.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          invites: {
            select: {
              id: true,
              role: true,
              note: true,
              congregations: { select: { id: true, name: true } },
            },
          },
          decided_by: {
            select: {
              person: { select: { preferred_name: true, full_name: true } },
            },
          },
        },
      }),
    ]);

    const items = requests.map((request) => ({
      id: request.id,
      fullName: request.full_name,
      preferredName: request.preferred_name,
      birthDate: request.birth_date.toISOString().slice(0, 10),
      age: calculateAge(request.birth_date),
      gender: request.gender,
      email: request.email,
      whatsapp: request.whatsapp,
      username: request.username,
      status: request.request_status,
      createdAt: request.created_at,
      decidedAt: request.decided_at,
      decidedBy: request.decided_by
        ? request.decided_by.person.preferred_name ||
          request.decided_by.person.full_name
        : null,
      personId: request.person_id,
      role: request.invites.role,
      congregation: request.invites.congregations,
      inviteNote: request.invites.note,
    }));

    return paged(items, total, page, limit);
  }

  /** Aprova: cria a pessoa e a conta (e-mail ainda não confirmado). */
  async approve(admin: AuthenticatedUser, requestId: number) {
    ensureSystemAdmin(admin);

    const request = await this.getPendingRequest(requestId);
    await this.ensureIdentityAvailable(request, request.id);

    const congregation = await this.prisma.congregations.findUnique({
      where: { id: request.invites.congregation_id },
      select: { status: true },
    });
    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('A congregação do convite está inativa.');
    }

    const now = new Date();

    const person = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.invite_requests.updateMany({
        where: { id: requestId, request_status: 'PENDING' },
        data: {
          request_status: 'APPROVED',
          decided_by_user_id: admin.sub,
          decided_at: now,
        },
      });
      if (claimed.count === 0) {
        throw new ConflictException('Este pedido já foi decidido.');
      }

      const created = await tx.people.create({
        data: {
          congregation_id: request.invites.congregation_id,
          role: request.invites.role,
          gender: request.gender,
          full_name: request.full_name,
          preferred_name: request.preferred_name,
          birth_date: request.birth_date,
          email: request.email,
          whatsapp: request.whatsapp,
          status: 'A',
        },
      });

      await tx.users.create({
        data: {
          person_id: created.id,
          username: request.username,
          password_hash: request.password_hash,
          is_system_admin: false,
          status: 'A',
        },
      });

      await tx.invite_requests.update({
        where: { id: requestId },
        data: { person_id: created.id },
      });

      return created;
    });

    await this.audit.log({
      userId: admin.sub,
      action: 'INVITE_REQUEST_APPROVE',
      entityType: 'invite_request',
      entityId: requestId,
      metadata: { personId: person.id },
    });

    return { ok: true, personId: person.id };
  }

  async reject(admin: AuthenticatedUser, requestId: number) {
    ensureSystemAdmin(admin);

    const result = await this.prisma.invite_requests.updateMany({
      where: { id: requestId, request_status: 'PENDING' },
      data: {
        request_status: 'REJECTED',
        decided_by_user_id: admin.sub,
        decided_at: new Date(),
        // A senha de um pedido recusado não precisa ficar guardada.
        password_hash: '',
      },
    });
    if (result.count === 0) {
      throw new NotFoundException('Pedido não encontrado ou já decidido.');
    }

    await this.audit.log({
      userId: admin.sub,
      action: 'INVITE_REQUEST_REJECT',
      entityType: 'invite_request',
      entityId: requestId,
    });

    return { ok: true };
  }

  // ------------------------------------------------------------ público

  /** O que a pessoa vê ao abrir o link. */
  async preview(token: string) {
    const invite = await this.getUsableInvite(token);
    return {
      congregationName: invite.congregations.name,
      role: invite.role,
      expiresAt: invite.expires_at,
    };
  }

  async accept(token: string, dto: AcceptInviteDto) {
    const invite = await this.getUsableInvite(token);

    if (calculateAge(parseBirthDate(dto.birthDate)) < SELF_CONSENT_MIN_AGE) {
      throw new BadRequestException(
        'Menores de 12 anos são cadastrados pela administração, junto com o responsável.',
      );
    }

    await this.ensureIdentityAvailable({
      username: dto.username,
      email: dto.email,
      whatsapp: dto.whatsapp ?? null,
      preferred_name: dto.preferredName,
    });

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const request = await this.prisma.$transaction(async (tx) => {
      // Usa uma vaga do convite de forma atômica (sem passar do limite).
      const used = await tx.$executeRaw`
        UPDATE invites SET uses = uses + 1
        WHERE id = ${invite.id} AND status = 'A'
          AND uses < max_uses AND expires_at > NOW(3)
      `;
      if (used === 0) {
        throw new GoneException('Este convite não está mais disponível.');
      }

      return tx.invite_requests.create({
        data: {
          invite_id: invite.id,
          full_name: dto.fullName,
          preferred_name: dto.preferredName,
          birth_date: parseBirthDate(dto.birthDate),
          gender: dto.gender,
          email: dto.email,
          whatsapp: dto.whatsapp ?? null,
          username: dto.username,
          password_hash: passwordHash,
          ip_address: getRequestIp(),
        },
      });
    });

    await this.audit.log({
      action: 'INVITE_REQUEST_CREATE',
      entityType: 'invite_request',
      entityId: request.id,
      metadata: { inviteId: invite.id },
    });

    await this.notifications.notifyMany(
      await this.notifications.adminUserIds(),
      {
        actorUserId: null,
        type: NotificationType.INVITE_REQUEST,
        entityType: 'invite_request',
        entityId: request.id,
        preview: `${dto.fullName} · ${invite.congregations.name}`,
      },
    );

    return {
      ok: true,
      message:
        'Cadastro enviado! Assim que a administração aprovar, você já pode entrar com o seu usuário e senha.',
    };
  }

  // ------------------------------------------------------------ apoio

  private async getUsableInvite(token: string) {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
      throw new NotFoundException('Convite não encontrado.');
    }

    const invite = await this.prisma.invites.findUnique({
      where: { token_hash: hashInviteToken(token) },
      include: { congregations: { select: { name: true, status: true } } },
    });

    if (!invite) {
      throw new NotFoundException('Convite não encontrado.');
    }

    if (
      invite.status !== 'A' ||
      invite.expires_at <= new Date() ||
      invite.uses >= invite.max_uses ||
      invite.congregations.status !== 'A'
    ) {
      throw new GoneException('Este convite expirou ou já foi usado.');
    }

    return invite;
  }

  private async getPendingRequest(requestId: number) {
    const request = await this.prisma.invite_requests.findUnique({
      where: { id: requestId },
      include: { invites: true },
    });
    if (!request || request.request_status !== 'PENDING') {
      throw new NotFoundException('Pedido não encontrado ou já decidido.');
    }
    return request;
  }

  /**
   * Usuário, e-mail, WhatsApp e apelido são únicos entre as pessoas/contas
   * e entre os pedidos ainda pendentes.
   */
  private async ensureIdentityAvailable(
    data: {
      username: string;
      email: string;
      whatsapp: string | null;
      preferred_name: string;
    },
    ignoreRequestId?: number,
  ) {
    const pendingOthers = {
      request_status: 'PENDING' as const,
      ...(ignoreRequestId ? { id: { not: ignoreRequestId } } : {}),
    };

    const [user, pendingUser] = await Promise.all([
      this.prisma.users.findUnique({ where: { username: data.username } }),
      this.prisma.invite_requests.findFirst({
        where: { ...pendingOthers, username: data.username },
      }),
    ]);
    if (user || pendingUser) {
      throw new ConflictException('Este nome de usuário já está em uso.');
    }

    const [emailPerson, emailPending] = await Promise.all([
      this.prisma.people.findFirst({ where: { email: data.email } }),
      this.prisma.invite_requests.findFirst({
        where: { ...pendingOthers, email: data.email },
      }),
    ]);
    if (emailPerson || emailPending) {
      throw new ConflictException(
        'Este e-mail já está cadastrado. Fale com a administração.',
      );
    }

    if (data.whatsapp) {
      const phone = await this.prisma.people.findFirst({
        where: { whatsapp: data.whatsapp },
      });
      if (phone) {
        throw new ConflictException(
          'Este WhatsApp já está cadastrado. Fale com a administração.',
        );
      }
    }

    const nickname = await this.prisma.people.findFirst({
      where: { preferred_name: data.preferred_name },
    });
    if (nickname) {
      throw new ConflictException(
        'Já existe alguém com esse nome de tratamento. Tente com o sobrenome.',
      );
    }
  }

  private async presentInvite(id: number) {
    const invite = await this.prisma.invites.findUniqueOrThrow({
      where: { id },
      include: {
        congregations: { select: { id: true, name: true } },
        users: {
          select: {
            person: { select: { preferred_name: true, full_name: true } },
          },
        },
        _count: {
          select: {
            invite_requests: { where: { request_status: 'PENDING' } },
          },
        },
      },
    });

    const now = new Date();
    const state =
      invite.status !== 'A'
        ? 'REVOKED'
        : invite.expires_at <= now
          ? 'EXPIRED'
          : invite.uses >= invite.max_uses
            ? 'USED_UP'
            : 'ACTIVE';

    return {
      id: invite.id,
      congregation: invite.congregations,
      role: invite.role,
      maxUses: invite.max_uses,
      uses: invite.uses,
      expiresAt: invite.expires_at,
      note: invite.note,
      state,
      pendingRequests: invite._count.invite_requests,
      createdAt: invite.created_at,
      createdBy:
        invite.users.person.preferred_name || invite.users.person.full_name,
    };
  }
}
