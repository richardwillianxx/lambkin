import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { clampLimit } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import type { NotifyInput } from './in-app-notification.types';

const PREVIEW_MAX = 200;

function trimPreview(text?: string | null) {
  if (!text) return null;
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > PREVIEW_MAX
    ? `${clean.slice(0, PREVIEW_MAX - 1)}…`
    : clean;
}

/**
 * Notificações do sininho.
 *
 * Quem dispara (posts, quizzes, moderação) chama notify/notifyMany. Falhar ao
 * notificar nunca derruba a ação principal: o erro só vai para o log.
 */
@Injectable()
export class InAppNotificationsService {
  private readonly logger = new Logger(InAppNotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Cria uma notificação. Não notifica a pessoa sobre a própria ação. */
  async notify(input: NotifyInput) {
    if (input.actorUserId && input.actorUserId === input.userId) return;

    try {
      await this.prisma.notifications.create({
        data: this.toData(input),
      });
    } catch (error) {
      this.logger.warn(`Falha ao criar notificação: ${String(error)}`);
    }
  }

  /**
   * Igual a notify, mas não repete: se já existe uma notificação do mesmo
   * tipo, da mesma pessoa, sobre o mesmo item, não cria outra.
   * Usado em reações (trocar de reação não gera aviso novo).
   */
  async notifyOnce(input: NotifyInput) {
    if (input.actorUserId && input.actorUserId === input.userId) return;

    try {
      const existing = await this.prisma.notifications.findFirst({
        where: {
          user_id: input.userId,
          type: input.type,
          entity_type: input.entityType ?? null,
          entity_id: input.entityId ?? null,
          actor_user_id: input.actorUserId ?? null,
        },
        select: { id: true },
      });

      if (!existing) {
        await this.prisma.notifications.create({ data: this.toData(input) });
      }
    } catch (error) {
      this.logger.warn(`Falha ao criar notificação: ${String(error)}`);
    }
  }

  /** Mesma notificação para várias pessoas (ex.: quiz novo para todos). */
  async notifyMany(userIds: number[], input: Omit<NotifyInput, 'userId'>) {
    const recipients = [...new Set(userIds)].filter(
      (id) => id !== input.actorUserId,
    );
    if (recipients.length === 0) return;

    try {
      await this.prisma.notifications.createMany({
        data: recipients.map((userId) => this.toData({ ...input, userId })),
      });
    } catch (error) {
      this.logger.warn(`Falha ao criar notificações: ${String(error)}`);
    }
  }

  /** IDs de todos os usuários ativos (para avisos gerais). */
  async activeUserIds() {
    const users = await this.prisma.users.findMany({
      where: { status: 'A', person: { status: 'A' } },
      select: { id: true },
    });
    return users.map((user) => user.id);
  }

  /** IDs dos usuários ativos de uma congregação. */
  async congregationUserIds(congregationId: number) {
    const users = await this.prisma.users.findMany({
      where: {
        status: 'A',
        person: { status: 'A', congregation_id: congregationId },
      },
      select: { id: true },
    });
    return users.map((user) => user.id);
  }

  /** IDs dos administradores ativos. */
  async adminUserIds() {
    const users = await this.prisma.users.findMany({
      where: { status: 'A', is_system_admin: true, person: { status: 'A' } },
      select: { id: true },
    });
    return users.map((user) => user.id);
  }

  /** Lista do usuário, mais recentes primeiro. Cursor: `before` = menor id. */
  async list(user: AuthenticatedUser, before?: number, limit?: number) {
    const items = await this.prisma.notifications.findMany({
      where: {
        user_id: user.sub,
        ...(before ? { id: { lt: before } } : {}),
      },
      orderBy: { id: 'desc' },
      take: clampLimit(limit),
      include: {
        actor: {
          select: {
            id: true,
            person: { select: { preferred_name: true, full_name: true } },
          },
        },
      },
    });

    return items.map((item) => ({
      id: item.id,
      type: item.type,
      entityType: item.entity_type,
      entityId: item.entity_id,
      preview: item.preview,
      readAt: item.read_at,
      createdAt: item.created_at,
      actor: item.actor
        ? {
            id: item.actor.id,
            name:
              item.actor.person.preferred_name || item.actor.person.full_name,
          }
        : null,
    }));
  }

  async unreadCount(user: AuthenticatedUser) {
    const count = await this.prisma.notifications.count({
      where: { user_id: user.sub, read_at: null },
    });
    return { count };
  }

  async markRead(user: AuthenticatedUser, id: number) {
    const result = await this.prisma.notifications.updateMany({
      where: { id, user_id: user.sub, read_at: null },
      data: { read_at: new Date() },
    });

    if (result.count === 0) {
      const exists = await this.prisma.notifications.count({
        where: { id, user_id: user.sub },
      });
      if (!exists) throw new NotFoundException('Notificação não encontrada.');
    }

    return { ok: true };
  }

  async markAllRead(user: AuthenticatedUser) {
    const result = await this.prisma.notifications.updateMany({
      where: { user_id: user.sub, read_at: null },
      data: { read_at: new Date() },
    });
    return { updated: result.count };
  }

  private toData(input: NotifyInput) {
    return {
      user_id: input.userId,
      actor_user_id: input.actorUserId ?? null,
      type: input.type,
      entity_type: input.entityType ?? null,
      entity_id: input.entityId ?? null,
      preview: trimPreview(input.preview),
    };
  }
}
