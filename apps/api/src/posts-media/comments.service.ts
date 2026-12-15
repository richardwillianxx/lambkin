import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { clampLimit } from '../common/pagination';
import { assertAllowed, Permissions } from '../common/permissions';
import { NotificationType } from '../notifications/in-app-notification.types';
import { InAppNotificationsService } from '../notifications/in-app-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommentDto, ListCommentsQueryDto } from './dto/comment.dto';

/** Limite anti-spam: comentários por pessoa por minuto. */
const COMMENTS_PER_MINUTE = 10;

const commentInclude = {
  users: {
    select: {
      id: true,
      person: {
        select: { preferred_name: true, full_name: true, role: true },
      },
    },
  },
} as const;

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: InAppNotificationsService,
  ) {}

  /** Comentários em ordem de criação; `after` = maior id já carregado. */
  async list(
    user: AuthenticatedUser,
    postId: number,
    query: ListCommentsQueryDto,
  ) {
    await this.ensureActivePost(postId);

    const limit = clampLimit(query.limit);
    const rows = await this.prisma.post_comments.findMany({
      where: {
        post_id: postId,
        status: 'A',
        ...(query.after ? { id: { gt: query.after } } : {}),
      },
      include: commentInclude,
      orderBy: { id: 'asc' },
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit).map((row) => this.present(row, user));

    return { items, hasMore };
  }

  async create(user: AuthenticatedUser, postId: number, dto: CreateCommentDto) {
    const post = await this.ensureActivePost(postId);

    const recent = await this.prisma.post_comments.count({
      where: {
        user_id: user.sub,
        created_at: { gte: new Date(Date.now() - 60_000) },
      },
    });

    if (recent >= COMMENTS_PER_MINUTE) {
      throw new HttpException(
        'Muitos comentários em pouco tempo. Aguarde um minuto.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const comment = await this.prisma.post_comments.create({
      data: { post_id: postId, user_id: user.sub, body: dto.body, status: 'A' },
      include: commentInclude,
    });

    await this.audit.log({
      userId: user.sub,
      action: 'COMMENT_CREATE',
      entityType: 'post_comment',
      entityId: comment.id,
      metadata: { postId },
    });

    await this.notifications.notify({
      userId: post.author_user_id,
      actorUserId: user.sub,
      type: NotificationType.POST_COMMENT,
      entityType: 'post',
      entityId: postId,
      preview: dto.body,
    });

    return this.present(comment, user);
  }

  /** Autor do comentário ou Admin. */
  async remove(user: AuthenticatedUser, postId: number, commentId: number) {
    const comment = await this.prisma.post_comments.findUnique({
      where: { id: commentId },
    });

    if (!comment || comment.post_id !== postId || comment.status !== 'A') {
      throw new NotFoundException('Comentário não encontrado.');
    }

    assertAllowed(
      Permissions.canManageOwned(user, comment.user_id),
      'Usuário sem permissão para apagar este comentário.',
    );

    await this.prisma.post_comments.update({
      where: { id: commentId },
      data: { status: 'I' },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'COMMENT_DELETE',
      entityType: 'post_comment',
      entityId: commentId,
      metadata: { postId, byAdmin: comment.user_id !== user.sub },
    });

    return { ok: true };
  }

  private present(
    row: {
      id: number;
      post_id: number;
      user_id: number;
      body: string;
      created_at: Date;
      users: {
        id: number;
        person: { preferred_name: string; full_name: string; role: string };
      };
    },
    user: AuthenticatedUser,
  ) {
    return {
      id: row.id,
      postId: row.post_id,
      body: row.body,
      createdAt: row.created_at,
      author: {
        id: row.users.id,
        name: row.users.person.preferred_name || row.users.person.full_name,
        role: row.users.person.role,
      },
      canDelete: Permissions.canManageOwned(user, row.user_id),
      canReport: row.user_id !== user.sub,
    };
  }

  private async ensureActivePost(postId: number) {
    const post = await this.prisma.posts.findUnique({
      where: { id: postId },
      select: { id: true, status: true, author_user_id: true },
    });

    if (!post || post.status !== 'A') {
      throw new NotFoundException('Publicação não encontrada.');
    }

    return post;
  }
}
