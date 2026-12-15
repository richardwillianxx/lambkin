import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { clampLimit, paged } from '../common/pagination';
import { assertAllowed, Permissions } from '../common/permissions';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateVideoDto,
  ListVideosQueryDto,
  ReorderVideosDto,
  UpdateVideoDto,
  VideoAudience,
  VideoTab,
} from './dto/video.dto';
import { YoutubeOembedService } from './youtube-oembed.service';
import {
  parseYoutubeId,
  youtubeThumbnailUrl,
  youtubeWatchUrl,
} from './youtube';

const videoInclude = {
  links: {
    include: { category: { select: { id: true, name: true } } },
  },
  users: {
    select: {
      person: { select: { preferred_name: true, full_name: true } },
    },
  },
} satisfies Prisma.videosInclude;

type VideoRecord = Prisma.videosGetPayload<{ include: typeof videoInclude }>;

const INVALID_LINK =
  'Link do YouTube inválido. Copie o endereço do vídeo (youtube.com/watch?v=... ou youtu.be/...).';

/** Públicos que aparecem em cada aba. */
const TAB_AUDIENCES: Record<VideoTab, VideoAudience[] | null> = {
  children: [VideoAudience.CHILDREN, VideoAudience.ALL],
  recommended: [VideoAudience.YOUTH, VideoAudience.ALL],
  all: null,
};

/**
 * Vídeos recomendados do YouTube, por congregação.
 * Ministério, Auxiliar ou Admin cadastram; todos da congregação assistem.
 * Todo vídeo tem um público (crianças, jovens, todos) e uma ou mais categorias.
 */
@Injectable()
export class VideosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly oembed: YoutubeOembedService,
  ) {}

  async list(user: AuthenticatedUser, query: ListVideosQueryDto) {
    const congregationId = this.viewCongregation(user, query.congregationId);
    const page = query.page ?? 1;
    const limit = clampLimit(query.limit);
    const audiences = TAB_AUDIENCES[query.tab ?? 'all'];

    const where: Prisma.videosWhereInput = {
      congregation_id: congregationId,
      ...(audiences ? { audience: { in: audiences } } : {}),
      ...(query.categoryId
        ? { links: { some: { category_id: query.categoryId } } }
        : {}),
      ...(query.search ? { title: { contains: query.search } } : {}),
      ...(query.featured !== undefined ? { featured: query.featured } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.videos.findMany({
        where,
        include: videoInclude,
        orderBy: [{ featured: 'desc' }, { position: 'asc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.videos.count({ where }),
    ]);

    return {
      ...paged(
        items.map((video) => this.present(video, user)),
        total,
        page,
        limit,
      ),
      congregationId,
      canManage: Permissions.canManageVideos(user, congregationId),
    };
  }

  async findOne(user: AuthenticatedUser, id: number) {
    const video = await this.getVideo(id);

    assertAllowed(
      Permissions.canViewCongregation(user, video.congregation_id),
      'Este vídeo é de outra congregação.',
    );

    return this.present(video, user);
  }

  /** Prévia do link antes de salvar: ID, capa, título e canal. */
  async lookup(user: AuthenticatedUser, url: string) {
    assertAllowed(
      Permissions.canManageVideos(user, user.congregationId),
      'Só Ministério, Auxiliar ou Admin cadastram vídeos.',
    );

    const youtubeId = parseYoutubeId(url);
    if (!youtubeId) {
      throw new BadRequestException(INVALID_LINK);
    }

    const info = await this.oembed.lookup(youtubeId);
    this.assertPlayable(info.status);

    return {
      youtubeId,
      thumbnailUrl: youtubeThumbnailUrl(youtubeId),
      watchUrl: youtubeWatchUrl(youtubeId),
      title: info.status === 'OK' ? info.title : null,
      channelName: info.status === 'OK' ? info.channelName : null,
      /** false: o YouTube não respondeu; peça o título para quem cadastra. */
      found: info.status === 'OK',
    };
  }

  async create(user: AuthenticatedUser, dto: CreateVideoDto) {
    const congregationId =
      user.isSystemAdmin && dto.congregationId
        ? dto.congregationId
        : user.congregationId;

    assertAllowed(
      Permissions.canManageVideos(user, congregationId),
      'Só Ministério, Auxiliar ou Admin cadastram vídeos.',
    );

    const youtubeId = parseYoutubeId(dto.url);
    if (!youtubeId) {
      throw new BadRequestException(INVALID_LINK);
    }

    await this.ensureActiveCongregation(congregationId);
    await this.assertCategories(congregationId, dto.categoryIds);

    const existing = await this.prisma.videos.findUnique({
      where: {
        congregation_id_youtube_id: {
          congregation_id: congregationId,
          youtube_id: youtubeId,
        },
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Este vídeo já está na lista.');
    }

    // A tela já validou o link em /videos/lookup. Aqui o YouTube só é
    // obrigatório quando falta o título; com título informado, só recusa o
    // vídeo que o dono não deixa tocar fora do YouTube.
    const info = await this.oembed.lookup(youtubeId);
    if (!dto.title || info.status === 'NOT_EMBEDDABLE') {
      this.assertPlayable(info.status);
    }

    const title = dto.title ?? (info.status === 'OK' ? info.title : null);
    if (!title) {
      throw new BadRequestException(
        'Não consegui buscar o título no YouTube. Escreva o título do vídeo.',
      );
    }

    const video = await this.prisma.videos.create({
      data: {
        congregation_id: congregationId,
        created_by_user_id: user.sub,
        youtube_id: youtubeId,
        title,
        description: dto.description ?? null,
        channel_name: info.status === 'OK' ? info.channelName : null,
        audience: dto.audience,
        featured: dto.featured ?? false,
        links: {
          create: dto.categoryIds.map((categoryId) => ({
            category_id: categoryId,
          })),
        },
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'VIDEO_CREATE',
      entityType: 'video',
      entityId: video.id,
      metadata: { congregationId, youtubeId },
    });

    return this.findOne(user, video.id);
  }

  async update(user: AuthenticatedUser, id: number, dto: UpdateVideoDto) {
    const video = await this.getVideo(id);

    assertAllowed(
      Permissions.canManageVideos(user, video.congregation_id),
      'Usuário sem permissão para alterar este vídeo.',
    );

    if (dto.categoryIds) {
      await this.assertCategories(video.congregation_id, dto.categoryIds);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.videos.update({
        where: { id },
        data: {
          title: dto.title,
          description: dto.description,
          audience: dto.audience,
          featured: dto.featured,
        },
      });

      if (dto.categoryIds) {
        await tx.video_category_links.deleteMany({ where: { video_id: id } });
        await tx.video_category_links.createMany({
          data: dto.categoryIds.map((categoryId) => ({
            video_id: id,
            category_id: categoryId,
          })),
        });
      }
    });

    await this.audit.log({
      userId: user.sub,
      action: 'VIDEO_UPDATE',
      entityType: 'video',
      entityId: id,
      metadata: { fields: Object.keys(dto) },
    });

    return this.findOne(user, id);
  }

  async remove(user: AuthenticatedUser, id: number) {
    const video = await this.getVideo(id);

    assertAllowed(
      Permissions.canManageVideos(user, video.congregation_id),
      'Usuário sem permissão para excluir este vídeo.',
    );

    await this.prisma.videos.delete({ where: { id } });

    await this.audit.log({
      userId: user.sub,
      action: 'VIDEO_DELETE',
      entityType: 'video',
      entityId: id,
      metadata: { youtubeId: video.youtube_id, title: video.title },
    });

    return { ok: true };
  }

  /** Grava a ordem escolhida (1, 2, 3…). Vídeos novos entram no topo (0). */
  async reorder(
    user: AuthenticatedUser,
    dto: ReorderVideosDto,
    requestedCongregationId?: number,
  ) {
    const congregationId = this.viewCongregation(user, requestedCongregationId);

    assertAllowed(
      Permissions.canManageVideos(user, congregationId),
      'Usuário sem permissão para organizar os vídeos.',
    );

    const found = await this.prisma.videos.count({
      where: { id: { in: dto.ids }, congregation_id: congregationId },
    });
    if (found !== dto.ids.length) {
      throw new BadRequestException(
        'A lista tem vídeos que não são desta congregação.',
      );
    }

    await this.prisma.$transaction(
      dto.ids.map((id, index) =>
        this.prisma.videos.update({
          where: { id },
          data: { position: index + 1 },
        }),
      ),
    );

    await this.audit.log({
      userId: user.sub,
      action: 'VIDEO_REORDER',
      entityType: 'congregation',
      entityId: congregationId,
      metadata: { count: dto.ids.length },
    });

    return { ok: true };
  }

  private assertPlayable(status: string) {
    if (status === 'NOT_FOUND') {
      throw new BadRequestException(
        'Vídeo não encontrado no YouTube. Ele pode ser privado ou ter sido removido.',
      );
    }
    if (status === 'NOT_EMBEDDABLE') {
      throw new BadRequestException(
        'O dono deste vídeo não deixa ele tocar fora do YouTube. Escolha outro.',
      );
    }
  }

  /** Todas as categorias precisam existir e ser da mesma congregação. */
  private async assertCategories(congregationId: number, ids: number[]) {
    const count = await this.prisma.video_categories.count({
      where: { id: { in: ids }, congregation_id: congregationId },
    });

    if (count !== ids.length) {
      throw new BadRequestException(
        'Categoria inválida. Escolha categorias desta congregação.',
      );
    }
  }

  private async getVideo(id: number) {
    const video = await this.prisma.videos.findUnique({
      where: { id },
      include: videoInclude,
    });

    if (!video) {
      throw new NotFoundException('Vídeo não encontrado.');
    }

    return video;
  }

  private present(video: VideoRecord, user: AuthenticatedUser) {
    return {
      id: video.id,
      congregationId: video.congregation_id,
      youtubeId: video.youtube_id,
      title: video.title,
      description: video.description,
      channelName: video.channel_name,
      audience: video.audience,
      featured: video.featured,
      position: video.position,
      thumbnailUrl: youtubeThumbnailUrl(video.youtube_id),
      watchUrl: youtubeWatchUrl(video.youtube_id),
      categories: video.links
        .map((link) => link.category)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      createdBy:
        video.users.person.preferred_name || video.users.person.full_name,
      createdAt: video.created_at,
      canManage: Permissions.canManageVideos(user, video.congregation_id),
    };
  }

  /** Admin escolhe a congregação; os demais veem só a própria. */
  private viewCongregation(user: AuthenticatedUser, requested?: number) {
    return user.isSystemAdmin && requested ? requested : user.congregationId;
  }

  private async ensureActiveCongregation(congregationId: number) {
    const congregation = await this.prisma.congregations.findUnique({
      where: { id: congregationId },
      select: { status: true },
    });

    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('Congregação inválida ou inativa.');
    }
  }
}
