import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../admin-audit/audit.service';
import type { AccessTokenPayload } from '../auth/auth.types';
import { clampLimit } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { AttachMediaDto } from './dto/media.dto';
import {
  CreatePostDto,
  ListPostsQueryDto,
  UpdatePostDto,
} from './dto/post.dto';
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
  ) {}

  /**
   * Formato usado pelo feed e pelo detalhe. Mantém os campos crus do banco
   * (compatibilidade) e acrescenta dados prontos para a UI: contagem de
   * reações, reação do usuário, permissão de edição e URL temporária da mídia.
   */
  private async present(post: PostRecord, user: AccessTokenPayload) {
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

    return {
      ...post,
      post_media: postMedia,
      reactionCounts,
      reactionTotal: reactionCounts.HEART + reactionCounts.CLAP,
      myReaction,
      canManage: user.isSystemAdmin || post.author_user_id === user.sub,
    };
  }

  async create(user: AccessTokenPayload, dto: CreatePostDto) {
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
   * Feed em ordem decrescente. Paginação por cursor: envie `before` com o
   * menor id já carregado para buscar a próxima página.
   */
  async findAll(user: AccessTokenPayload, query: ListPostsQueryDto = {}) {
    const posts = await this.prisma.posts.findMany({
      where: {
        status: 'A',
        ...(query.before ? { id: { lt: query.before } } : {}),
        ...(query.authorUserId ? { author_user_id: query.authorUserId } : {}),
      },
      include: postInclude,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      take: clampLimit(query.limit),
    });

    return Promise.all(posts.map((post) => this.present(post, user)));
  }

  async findOne(user: AccessTokenPayload, id: number) {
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

  async update(user: AccessTokenPayload, postId: number, dto: UpdatePostDto) {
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

  async remove(user: AccessTokenPayload, postId: number) {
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

  async react(user: AccessTokenPayload, postId: number, dto: ReactToPostDto) {
    await this.ensurePostExists(postId);

    const existing = await this.prisma.post_reactions.findUnique({
      where: {
        post_id_user_id: {
          post_id: postId,
          user_id: user.sub,
        },
      },
    });

    if (existing) {
      return this.prisma.post_reactions.update({
        where: {
          id: existing.id,
        },
        data: {
          reaction_type: dto.reactionType,
          status: 'A',
        },
      });
    }

    return this.prisma.post_reactions.create({
      data: {
        post_id: postId,
        user_id: user.sub,
        reaction_type: dto.reactionType,
        status: 'A',
      },
    });
  }

  async removeReaction(user: AccessTokenPayload, postId: number) {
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
    user: AccessTokenPayload,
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

  async detachMedia(user: AccessTokenPayload, postId: number, mediaId: number) {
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
    user: AccessTokenPayload,
    congregationId: number,
  ) {
    const congregation = await this.prisma.congregations.findUnique({
      where: {
        id: congregationId,
      },
    });

    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('Congregação inválida ou inativa.');
    }

    if (user.isSystemAdmin) {
      return;
    }

    const account = await this.prisma.users.findUnique({
      where: {
        id: user.sub,
      },
      include: {
        person: true,
      },
    });

    if (!account || account.person.status !== 'A') {
      throw new ForbiddenException(
        'Usuário sem permissão para publicar pela congregação.',
      );
    }

    const allowedRoles = ['MINISTRY', 'ASSISTANT'];

    if (!allowedRoles.includes(account.person.role)) {
      throw new ForbiddenException(
        'Usuário sem permissão para publicar pela congregação.',
      );
    }

    if (account.person.congregation_id !== congregationId) {
      throw new ForbiddenException('Usuário não pertence a esta congregação.');
    }
  }

  private ensureCanManagePost(user: AccessTokenPayload, authorUserId: number) {
    if (user.sub !== authorUserId && !user.isSystemAdmin) {
      throw new ForbiddenException(
        'Usuário sem permissão para alterar esta publicação.',
      );
    }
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
