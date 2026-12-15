import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { isPrismaKnownError } from '../common/prisma-exception.filter';
import { ensureSystemAdmin } from '../common/system-admin';
import { NotificationType } from '../notifications/in-app-notification.types';
import { InAppNotificationsService } from '../notifications/in-app-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateReportDto,
  ListReportsQueryDto,
  ReportTargetType,
  ResolveReportDto,
} from './dto/report.dto';

/** Máximo de grupos (conteúdos denunciados) por consulta da fila. */
const QUEUE_LIMIT = 100;

type TargetInfo = {
  postId: number;
  authorUserId: number;
  authorName: string;
  text: string | null;
  active: boolean;
  mediaCount: number;
};

/**
 * Denúncias e fila de moderação.
 * Qualquer usuário denuncia uma publicação ou comentário (uma vez por item).
 * O admin vê os itens agrupados e decide: ocultar (HIDE) ou manter (KEEP).
 */
@Injectable()
export class ModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: InAppNotificationsService,
  ) {}

  async report(user: AuthenticatedUser, dto: CreateReportDto) {
    const target = await this.loadTarget(dto.targetType, dto.targetId);

    if (!target || !target.active) {
      throw new NotFoundException('Conteúdo não encontrado.');
    }

    if (target.authorUserId === user.sub) {
      throw new BadRequestException(
        'Você não pode denunciar o próprio conteúdo.',
      );
    }

    let report: { id: number };
    try {
      report = await this.prisma.content_reports.create({
        data: {
          reporter_user_id: user.sub,
          target_type: dto.targetType,
          target_id: dto.targetId,
          reason: dto.reason,
          details: dto.details ?? null,
        },
        select: { id: true },
      });
    } catch (error) {
      if (isPrismaKnownError(error) && error.code === 'P2002') {
        throw new ConflictException('Você já denunciou este conteúdo.');
      }
      throw error;
    }

    await this.audit.log({
      userId: user.sub,
      action: 'REPORT_CREATE',
      entityType: 'content_report',
      entityId: report.id,
      metadata: {
        targetType: dto.targetType,
        targetId: dto.targetId,
        reason: dto.reason,
      },
    });

    await this.notifications.notifyMany(
      await this.notifications.adminUserIds(),
      {
        actorUserId: user.sub,
        type: NotificationType.REPORT_CREATED,
        entityType: 'report',
        entityId: report.id,
        preview: target.text,
      },
    );

    return { ok: true, message: 'Denúncia enviada. Obrigado por avisar.' };
  }

  async pendingCount(admin: AuthenticatedUser) {
    ensureSystemAdmin(admin);

    const groups = await this.prisma.content_reports.groupBy({
      by: ['target_type', 'target_id'],
      where: { report_status: 'PENDING' },
    });

    return { count: groups.length };
  }

  /** Fila agrupada por conteúdo, mais recentes primeiro. */
  async queue(admin: AuthenticatedUser, query: ListReportsQueryDto) {
    ensureSystemAdmin(admin);

    const status = query.status ?? 'PENDING';

    const groups = await this.prisma.content_reports.groupBy({
      by: ['target_type', 'target_id'],
      where: { report_status: status },
      _count: { _all: true },
      _max: { created_at: true, resolved_at: true },
      orderBy: { _max: { created_at: 'desc' } },
      take: QUEUE_LIMIT,
    });

    return Promise.all(
      groups.map(async (group) => {
        const reports = await this.prisma.content_reports.findMany({
          where: {
            target_type: group.target_type,
            target_id: group.target_id,
            report_status: status,
          },
          orderBy: { id: 'desc' },
          take: 10,
          include: {
            reporter: {
              select: {
                id: true,
                person: { select: { preferred_name: true, full_name: true } },
              },
            },
            resolved_by: {
              select: {
                person: { select: { preferred_name: true, full_name: true } },
              },
            },
          },
        });

        const reasons: Record<string, number> = {};
        for (const report of reports) {
          reasons[report.reason] = (reasons[report.reason] ?? 0) + 1;
        }

        const resolvedBy = reports.find((report) => report.resolved_by);

        return {
          targetType: group.target_type,
          targetId: group.target_id,
          reportsCount: group._count._all,
          lastReportedAt: group._max.created_at,
          resolvedAt: group._max.resolved_at,
          resolvedBy: resolvedBy?.resolved_by
            ? resolvedBy.resolved_by.person.preferred_name ||
              resolvedBy.resolved_by.person.full_name
            : null,
          reasons,
          reports: reports.map((report) => ({
            id: report.id,
            reason: report.reason,
            details: report.details,
            createdAt: report.created_at,
            reporterName:
              report.reporter.person.preferred_name ||
              report.reporter.person.full_name,
          })),
          target: await this.loadTarget(group.target_type, group.target_id),
        };
      }),
    );
  }

  async resolve(admin: AuthenticatedUser, dto: ResolveReportDto) {
    ensureSystemAdmin(admin);

    const target = await this.loadTarget(dto.targetType, dto.targetId);
    if (!target) {
      throw new NotFoundException('Conteúdo não encontrado.');
    }

    const now = new Date();
    const newStatus = dto.action === 'HIDE' ? 'HIDDEN' : 'KEPT';

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.content_reports.updateMany({
        where: {
          target_type: dto.targetType,
          target_id: dto.targetId,
          report_status: 'PENDING',
        },
        data: {
          report_status: newStatus,
          resolved_by_user_id: admin.sub,
          resolved_at: now,
        },
      });

      if (dto.action === 'HIDE') {
        if (dto.targetType === ReportTargetType.POST) {
          await tx.posts.update({
            where: { id: dto.targetId },
            data: { status: 'I', moderated_at: now },
          });
        } else {
          await tx.post_comments.update({
            where: { id: dto.targetId },
            data: { status: 'I', moderated_at: now },
          });
        }
      }

      return updated;
    });

    if (result.count === 0) {
      throw new BadRequestException(
        'Não há denúncias pendentes para este conteúdo.',
      );
    }

    await this.audit.log({
      userId: admin.sub,
      action: 'REPORT_RESOLVE',
      entityType:
        dto.targetType === ReportTargetType.POST ? 'post' : 'post_comment',
      entityId: dto.targetId,
      metadata: { action: dto.action, reports: result.count },
    });

    if (dto.action === 'HIDE' && target.active) {
      await this.notifications.notify({
        userId: target.authorUserId,
        actorUserId: null,
        type: NotificationType.CONTENT_HIDDEN,
        entityType: 'post',
        entityId: target.postId,
        preview:
          dto.targetType === ReportTargetType.POST
            ? 'Sua publicação foi ocultada pela moderação.'
            : 'Seu comentário foi ocultado pela moderação.',
      });
    }

    return { ok: true, resolved: result.count };
  }

  private async loadTarget(
    type: 'POST' | 'COMMENT',
    id: number,
  ): Promise<TargetInfo | null> {
    const author = {
      select: {
        id: true,
        person: { select: { preferred_name: true, full_name: true } },
      },
    } as const;

    if (type === 'POST') {
      const post = await this.prisma.posts.findUnique({
        where: { id },
        select: {
          id: true,
          caption: true,
          status: true,
          author_user_id: true,
          users: author,
          _count: { select: { post_media: { where: { status: 'A' } } } },
        },
      });
      if (!post) return null;
      return {
        postId: post.id,
        authorUserId: post.author_user_id,
        authorName:
          post.users.person.preferred_name || post.users.person.full_name,
        text: post.caption,
        active: post.status === 'A',
        mediaCount: post._count.post_media,
      };
    }

    const comment = await this.prisma.post_comments.findUnique({
      where: { id },
      select: {
        id: true,
        body: true,
        status: true,
        post_id: true,
        user_id: true,
        users: author,
        posts: { select: { status: true } },
      },
    });
    if (!comment) return null;
    return {
      postId: comment.post_id,
      authorUserId: comment.user_id,
      authorName:
        comment.users.person.preferred_name || comment.users.person.full_name,
      text: comment.body,
      active: comment.status === 'A' && comment.posts.status === 'A',
      mediaCount: 0,
    };
  }
}
