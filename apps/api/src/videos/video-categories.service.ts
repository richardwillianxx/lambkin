import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { assertAllowed, Permissions } from '../common/permissions';
import { PrismaService } from '../prisma/prisma.service';
import { SaveVideoCategoryDto } from './dto/video.dto';

/** Categorias dos vídeos (cada congregação tem as suas). */
@Injectable()
export class VideoCategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedUser, requestedCongregationId?: number) {
    const congregationId =
      user.isSystemAdmin && requestedCongregationId
        ? requestedCongregationId
        : user.congregationId;

    const categories = await this.prisma.video_categories.findMany({
      where: { congregation_id: congregationId },
      include: { _count: { select: { links: true } } },
    });

    return categories
      .map((category) => ({
        id: category.id,
        name: category.name,
        videoCount: category._count.links,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }

  async create(user: AuthenticatedUser, dto: SaveVideoCategoryDto) {
    const congregationId =
      user.isSystemAdmin && dto.congregationId
        ? dto.congregationId
        : user.congregationId;

    assertAllowed(
      Permissions.canManageVideos(user, congregationId),
      'Só Ministério, Auxiliar ou Admin criam categorias.',
    );

    await this.assertUniqueName(congregationId, dto.name);

    const category = await this.prisma.video_categories.create({
      data: {
        congregation_id: congregationId,
        name: dto.name,
        created_by_user_id: user.sub,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'VIDEO_CATEGORY_CREATE',
      entityType: 'video_category',
      entityId: category.id,
      metadata: { congregationId, name: dto.name },
    });

    return { id: category.id, name: category.name, videoCount: 0 };
  }

  async rename(user: AuthenticatedUser, id: number, dto: SaveVideoCategoryDto) {
    const category = await this.getManageable(user, id);

    if (category.name !== dto.name) {
      await this.assertUniqueName(category.congregation_id, dto.name, id);
    }

    await this.prisma.video_categories.update({
      where: { id },
      data: { name: dto.name },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'VIDEO_CATEGORY_UPDATE',
      entityType: 'video_category',
      entityId: id,
      metadata: { from: category.name, to: dto.name },
    });

    return {
      id,
      name: dto.name,
      videoCount: await this.prisma.video_category_links.count({
        where: { category_id: id },
      }),
    };
  }

  /**
   * Exclui a categoria e tira dos vídeos. Recusa se algum vídeo ficaria
   * sem nenhuma categoria (todo vídeo precisa de pelo menos uma).
   */
  async remove(user: AuthenticatedUser, id: number) {
    const category = await this.getManageable(user, id);

    const orphans = await this.prisma.videos.count({
      where: {
        links: {
          some: { category_id: id },
          every: { category_id: id },
        },
      },
    });

    if (orphans > 0) {
      throw new ConflictException(
        orphans === 1
          ? '1 vídeo ficaria sem categoria. Troque a categoria dele antes de excluir.'
          : `${orphans} vídeos ficariam sem categoria. Troque a categoria deles antes de excluir.`,
      );
    }

    await this.prisma.video_categories.delete({ where: { id } });

    await this.audit.log({
      userId: user.sub,
      action: 'VIDEO_CATEGORY_DELETE',
      entityType: 'video_category',
      entityId: id,
      metadata: { name: category.name },
    });

    return { ok: true };
  }

  private async getManageable(user: AuthenticatedUser, id: number) {
    const category = await this.prisma.video_categories.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    assertAllowed(
      Permissions.canManageVideos(user, category.congregation_id),
      'Usuário sem permissão para alterar esta categoria.',
    );

    return category;
  }

  /** Nome único por congregação (sem diferenciar maiúsculas). */
  private async assertUniqueName(
    congregationId: number,
    name: string,
    exceptId?: number,
  ) {
    const clash = await this.prisma.video_categories.findFirst({
      where: {
        congregation_id: congregationId,
        name,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      select: { id: true },
    });

    if (clash) {
      throw new ConflictException('Já existe uma categoria com esse nome.');
    }
  }
}
