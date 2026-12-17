import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { clampLimit } from '../common/pagination';
import { assertAllowed, Permissions } from '../common/permissions';
import { NotificationType } from '../notifications/in-app-notification.types';
import { InAppNotificationsService } from '../notifications/in-app-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttachMediaDto } from './dto/media.dto';
import {
  CreatePostDto,
  ListPostsQueryDto,
  ListReactedQueryDto,
  PinPostDto,
  UpdatePostDto,
} from './dto/post.dto';

/** Prazo máximo de um aviso fixado. */
const MAX_PIN_DAYS = 30;
/** Quantos avisos fixados aparecem no topo, no máximo. */
const MAX_PINNED_SHOWN = 3;
import { ReactToPostDto } from './dto/reaction.dto';
import { MediaStorageService } from './media-storage.service';

const postInclude = {
  users: {
    select: {
      id: true,
      username: true,
      person: {
        select: {
          id: true,
          full_name: true,
          preferred_name: true,
          role: true,
          congregations: { select: { id: true, name: true } },
        },
      },
    },
  },
  congregations: { select: { id: true, name: true } },
  _count: {
    select: { post_comments: { where: { status: 'A' } } },
  },
  post_reactions: {
    where: { status: 'A' },
    select: {
      id: true,
      user_id: true,
      reaction_type: true,
      created_at: true,
    },
  },
  post_media: {
    where: { status: 'A', media: { status: 'A' } },
    orderBy: { position: 'asc' },
    select: {
      id: true,
      position: true,
      media: {
        select: {
          id: true,
          original_filename: true,
          mime_type: true,
          size_bytes: true,
          status: true,
          storage_key: true,
        },
      },
    },
  },
} satisfies Prisma.postsInclude;

type PostRecord = Prisma.postsGetPayload<{ include: typeof postInclude }>;

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: MediaStorageService,
    private readonly audit: AuditService,
    private readonly notifications: InAppNotificationsService,
  ) {}

  /**
   * Formato usado pelo feed e pelo detalhe. Mantém os campos crus do banco
   * (compatibilidade) e acrescenta dados prontos para a UI: contagem de
   * reações, reação do usuário, permissão de edição e URL temporária da mídia.
   */
  private async present(post: PostRecord, user: AuthenticatedUser) {
    const reactionCounts = { HEART: 0, CLAP: 0 };
    for (const reaction of post.post_reactions) {
      reactionCounts[reaction.reaction_type] += 1;
    }

    const myReaction =
      post.post_reactions.find((reaction) => reaction.user_id === user.sub)
        ?.reaction_type ?? null;

    const postMedia = await Promise.all(
      post.post_media.map(async (item) => {
        const { storage_key, ...media } = item.media;
        let url: string | null = null;
        try {
          url = await this.storage.createAccessUrl(storage_key);
        } catch {
          url = null;
        }
        return { ...item, media: { ...media, url } };
      }),
    );

    const { _count, ...rest } = post;

    return {
      ...rest,
      post_media: postMedia,
      commentCount: _count.post_comments,
      pinnedUntil: this.isPinned(post) ? post.pinned_until : null,
      canPin: Permissions.canPinPost(user, post.congregation_id),
      reactionCounts,
      reactionTotal: reactionCounts.HEART + reactionCounts.CLAP,
      myReaction,
      canManage: Permissions.canManageOwned(user, post.author_user_id),
    };
  }

  async create(user: AuthenticatedUser, dto: CreatePostDto) {
    if (dto.congregationId !== undefined) {
      await this.ensureCanPostForCongregation(user, dto.congregationId);
    }

    const post = await this.prisma.posts.create({
      data: {
        author_user_id: user.sub,
        congregation_id: dto.congregationId ?? null,
        caption: dto.caption,
        status: 'A',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POST_CREATE',
      entityType: 'post',
      entityId: post.id,
      metadata: { congregationId: post.congregation_id },
    });

    return post;
  }

  /**
   * Feed do mais novo para o mais antigo. Paginação por cursor: envie
   * `before` com o menor id já carregado para buscar a próxima página.
   * A ordem é pelo id (ordem de criação) para combinar com o cursor; ordenar
   * por created_at fazia "Carregar mais" repetir ou pular publicações quando
   * as datas não seguiam a ordem dos ids.
   */
  async findAll(user: AuthenticatedUser, query: ListPostsQueryDto = {}) {
    const posts = await this.prisma.posts.findMany({
      where: {
        status: 'A',
        ...(query.before ? { id: { lt: query.before } } : {}),
        ...(query.authorUserId
          ? { author_user_id: query.authorUserId }
          : // No feed geral, os avisos fixados para quem está vendo
            // aparecem só no topo (GET /posts/pinned), não repetidos.
            this.notPinnedScope(user)),
      },
      include: postInclude,
      orderBy: { id: 'desc' },
      take: clampLimit(query.limit),
    });

    return Promise.all(posts.map((post) => this.present(post, user)));
  }

  /**
   * "Minhas curtidas": publicações em que a pessoa reagiu, da reação mais
   * recente para a mais antiga. Cursor: `before` = menor reactionId.
   */
  async findReactedByMe(user: AuthenticatedUser, query: ListReactedQueryDto) {
    const reactions = await this.prisma.post_reactions.findMany({
      where: {
        user_id: user.sub,
        status: 'A',
        posts: { status: 'A' },
        ...(query.type ? { reaction_type: query.type } : {}),
        ...(query.before ? { id: { lt: query.before } } : {}),
      },
      orderBy: { id: 'desc' },
      take: clampLimit(query.limit),
      include: { posts: { include: postInclude } },
    });

    return Promise.all(
      reactions.map(async (reaction) => ({
        reactionId: reaction.id,
        reactionType: reaction.reaction_type,
        reactedAt: reaction.updated_at,
        post: await this.present(reaction.posts, user),
      })),
    );
  }

  /** Avisos fixados e ainda válidos para quem está vendo (máx. 3). */
  async findPinned(user: AuthenticatedUser) {
    const posts = await this.prisma.posts.findMany({
      where: { status: 'A', ...this.pinnedScope(user) },
      include: postInclude,
      orderBy: [{ pinned_at: 'desc' }, { id: 'desc' }],
      take: MAX_PINNED_SHOWN,
    });

    return Promise.all(posts.map((post) => this.present(post, user)));
  }

  async pin(user: AuthenticatedUser, postId: number, dto: PinPostDto) {
    const post = await this.ensurePostExists(postId);

    assertAllowed(
      Permissions.canPinPost(user, post.congregation_id),
      'Só publicações da congregação podem ser fixadas, por Ministério, Auxiliar ou Admin.',
    );

    const until = new Date(dto.until);
    const now = Date.now();

    if (until.getTime() <= now) {
      throw new BadRequestException('Escolha uma data no futuro.');
    }

    if (until.getTime() > now + MAX_PIN_DAYS * 24 * 60 * 60 * 1000) {
      throw new BadRequestException(
        `Um aviso pode ficar fixado por no máximo ${MAX_PIN_DAYS} dias.`,
      );
    }

    const wasPinned = this.isPinned(post);

    await this.prisma.posts.update({
      where: { id: postId },
      data: {
        pinned_until: until,
        pinned_at: wasPinned ? post.pinned_at : new Date(),
        pinned_by_user_id: user.sub,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POST_PIN',
      entityType: 'post',
      entityId: postId,
      metadata: { until: until.toISOString() },
    });

    // Avisa a congregação só na primeira vez (mudar a data não avisa de novo).
    if (!wasPinned && post.congregation_id !== null) {
      const userIds = await this.notifications.congregationUserIds(
        post.congregation_id,
      );
      await this.notifications.notifyMany(userIds, {
        actorUserId: user.sub,
        type: NotificationType.PINNED_NOTICE,
        entityType: 'post',
        entityId: postId,
        preview: post.caption,
      });
    }

    return this.findOne(user, postId);
  }

  async unpin(user: AuthenticatedUser, postId: number) {
    const post = await this.ensurePostExists(postId);

    assertAllowed(
      Permissions.canPinPost(user, post.congregation_id),
      'Usuário sem permissão para desafixar este aviso.',
    );

    await this.prisma.posts.update({
      where: { id: postId },
      data: { pinned_until: null, pinned_at: null, pinned_by_user_id: null },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POST_UNPIN',
      entityType: 'post',
      entityId: postId,
    });

    return this.findOne(user, postId);
  }

  private isPinned(post: { pinned_until: Date | null }) {
    return post.pinned_until !== null && post.pinned_until > new Date();
  }

  /**
   * Avisos fixados que a pessoa vê no topo: os da própria congregação.
   * O Admin vê os de todas.
   */
  private pinnedScope(user: AuthenticatedUser): Prisma.postsWhereInput {
    return {
      pinned_until: { gt: new Date() },
      ...(user.isSystemAdmin ? {} : { congregation_id: user.congregationId }),
    };
  }

  async findOne(user: AuthenticatedUser, id: number) {
    const post = await this.prisma.posts.findUnique({
      where: {
        id,
      },
      include: postInclude,
    });

    if (!post || post.status !== 'A') {
      throw new NotFoundException('Publicação não encontrada.');
    }

    return this.present(post, user);
  }

  async update(user: AuthenticatedUser, postId: number, dto: UpdatePostDto) {
    const post = await this.ensurePostExists(postId);

    this.ensureCanManagePost(user, post.author_user_id);

    const updated = await this.prisma.posts.update({
      where: {
        id: postId,
      },
      data: {
        caption: dto.caption,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POST_UPDATE',
      entityType: 'post',
      entityId: postId,
    });

    return updated;
  }

  async remove(user: AuthenticatedUser, postId: number) {
    const post = await this.ensurePostExists(postId);

    this.ensureCanManagePost(user, post.author_user_id);

    await this.prisma.posts.update({
      where: {
        id: postId,
      },
      data: {
        status: 'I',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'POST_DELETE',
      entityType: 'post',
      entityId: postId,
      metadata: { byAdmin: post.author_user_id !== user.sub },
    });

    return {
      message: 'Publicação removida.',
    };
  }

  async react(user: AuthenticatedUser, postId: number, dto: ReactToPostDto) {
    const post = await this.ensurePostExists(postId);

    // Aviso ao autor só na primeira reação desta pessoa no post
    // (trocar de coração para palmas não gera outro aviso).
    const notifyAuthor = () =>
      this.notifications.notifyOnce({
        userId: post.author_user_id,
        actorUserId: user.sub,
        type: NotificationType.POST_REACTION,
        entityType: 'post',
        entityId: postId,
        preview: post.caption,
      });

    const existing = await this.prisma.post_reactions.findUnique({
      where: {
        post_id_user_id: {
          post_id: postId,
          user_id: user.sub,
        },
      },
    });

    if (existing) {
      const updated = await this.prisma.post_reactions.update({
        where: {
          id: existing.id,
        },
        data: {
          reaction_type: dto.reactionType,
          status: 'A',
        },
      });
      await notifyAuthor();
      return updated;
    }

    const created = await this.prisma.post_reactions.create({
      data: {
        post_id: postId,
        user_id: user.sub,
        reaction_type: dto.reactionType,
        status: 'A',
      },
    });
    await notifyAuthor();
    return created;
  }

  async removeReaction(user: AuthenticatedUser, postId: number) {
    await this.ensurePostExists(postId);

    const reaction = await this.prisma.post_reactions.findUnique({
      where: {
        post_id_user_id: {
          post_id: postId,
          user_id: user.sub,
        },
      },
    });

    if (!reaction || reaction.status !== 'A') {
      throw new NotFoundException('Reação não encontrada.');
    }

    await this.prisma.post_reactions.update({
      where: {
        id: reaction.id,
      },
      data: {
        status: 'I',
      },
    });

    return {
      message: 'Reação removida.',
    };
  }
  async attachMedia(
    user: AuthenticatedUser,
    postId: number,
    dto: AttachMediaDto,
  ) {
    const post = await this.ensurePostExists(postId);

    this.ensureCanManagePost(user, post.author_user_id);

    const media = await this.prisma.media.findFirst({
      where: {
        id: dto.mediaId,
        status: 'A',
      },
    });

    if (!media) {
      throw new NotFoundException('Mídia não encontrada.');
    }

    if (media.uploaded_by_user_id !== user.sub && !user.isSystemAdmin) {
      throw new ForbiddenException(
        'Usuário não pode associar mídia de outro usuário.',
      );
    }

    const occupiedPosition = await this.prisma.post_media.findFirst({
      where: {
        post_id: postId,
        position: dto.position,
        status: 'A',
      },
    });

    if (occupiedPosition && occupiedPosition.media_id !== dto.mediaId) {
      throw new BadRequestException('Já existe uma mídia nesta posição.');
    }

    const existing = await this.prisma.post_media.findUnique({
      where: {
        post_id_media_id: {
          post_id: postId,
          media_id: dto.mediaId,
        },
      },
    });

    if (existing) {
      return this.prisma.post_media.update({
        where: {
          id: existing.id,
        },
        data: {
          position: dto.position,
          status: 'A',
        },
      });
    }

    return this.prisma.post_media.create({
      data: {
        post_id: postId,
        media_id: dto.mediaId,
        position: dto.position,
        status: 'A',
      },
    });
  }

  async detachMedia(user: AuthenticatedUser, postId: number, mediaId: number) {
    const post = await this.ensurePostExists(postId);

    this.ensureCanManagePost(user, post.author_user_id);

    const relation = await this.prisma.post_media.findUnique({
      where: {
        post_id_media_id: {
          post_id: postId,
          media_id: mediaId,
        },
      },
    });

    if (!relation || relation.status !== 'A') {
      throw new NotFoundException('Mídia não está associada à publicação.');
    }

    await this.prisma.post_media.update({
      where: {
        id: relation.id,
      },
      data: {
        status: 'I',
      },
    });

    return {
      message: 'Mídia removida da publicação.',
    };
  }

  private async ensureCanPostForCongregation(
    user: AuthenticatedUser,
    congregationId: number,
  ) {
    const congregation = await this.prisma.congregations.findUnique({
      where: { id: congregationId },
    });

    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('Congregação inválida ou inativa.');
    }

    assertAllowed(
      Permissions.canPostForCongregation(user, congregationId),
      'Usuário sem permissão para publicar pela congregação.',
    );
  }

  private ensureCanManagePost(user: AuthenticatedUser, authorUserId: number) {
    assertAllowed(
      Permissions.canManageOwned(user, authorUserId),
      'Usuário sem permissão para alterar esta publicação.',
    );
  }

  /**
   * O contrário de pinnedScope, escrito sem NOT: no SQL, NOT com colunas
   * nulas (pinned_until NULL) descartaria publicações que nunca foram fixadas.
   */
  private notPinnedScope(user: AuthenticatedUser): Prisma.postsWhereInput {
    const notActive: Prisma.postsWhereInput[] = [
      { pinned_until: null },
      { pinned_until: { lte: new Date() } },
    ];

    if (!user.isSystemAdmin) {
      notActive.push(
        { congregation_id: null },
        { congregation_id: { not: user.congregationId } },
      );
    }

    return { OR: notActive };
  }

  private async ensurePostExists(postId: number) {
    const post = await this.prisma.posts.findUnique({
      where: {
        id: postId,
      },
    });

    if (!post || post.status !== 'A') {
      throw new NotFoundException('Publicação não encontrada.');
    }

    return post;
  }
}
