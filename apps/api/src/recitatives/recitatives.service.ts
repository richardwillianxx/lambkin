import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { assertAllowed, Permissions } from '../common/permissions';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRecitativeDto, UpdateRecitativeDto } from './dto/recitative.dto';
import { resolveVerses } from './verses';

@Injectable()
export class RecitativesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(user: AuthenticatedUser, dto: CreateRecitativeDto) {
    const congregationId = await this.resolveCongregationForCreate(
      user,
      dto.congregationId,
    );

    const recitativeDate = this.parseDate(dto.recitativeDate);
    const verses = resolveVerses(dto);

    if (!verses) {
      throw new BadRequestException('Informe o verso.');
    }

    const recitative = await this.prisma.recitatives.create({
      data: {
        name: dto.name,
        group_number: dto.groupNumber,
        bible_book: dto.bibleBook,
        bible_chapter: dto.bibleChapter,
        ...verses,
        gender: dto.gender,
        congregation_id: congregationId,
        created_by_user_id: user.sub,
        recitative_date: recitativeDate,
        after_text: dto.afterText ?? null,
        reciters_count: dto.recitersCount ?? null,
        status: 'A',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'RECITATIVE_CREATE',
      entityType: 'recitative',
      entityId: recitative.id,
      metadata: { congregationId },
    });

    return recitative;
  }

  async findAll(user: AuthenticatedUser) {
    const congregationId = this.getViewCongregation(user);

    return this.prisma.recitatives.findMany({
      where: {
        status: 'A',
        ...(congregationId !== null
          ? {
              congregation_id: congregationId,
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        group_number: true,
        bible_book: true,
        bible_chapter: true,
        bible_verse: true,
        verse_start: true,
        verse_end: true,
        gender: true,
        congregation_id: true,
        created_by_user_id: true,
        recitative_date: true,
        after_text: true,
        reciters_count: true,
        created_at: true,
        updated_at: true,
        congregations: {
          select: {
            id: true,
            name: true,
          },
        },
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
              },
            },
          },
        },
      },
      orderBy: [
        {
          recitative_date: 'desc',
        },
        {
          id: 'desc',
        },
      ],
    });
  }

  async findOne(user: AuthenticatedUser, recitativeId: number) {
    const recitative = await this.getRecitativeOrThrow(recitativeId);

    this.ensureCanView(user, recitative.congregation_id);

    return this.prisma.recitatives.findUnique({
      where: {
        id: recitativeId,
      },
      select: {
        id: true,
        name: true,
        group_number: true,
        bible_book: true,
        bible_chapter: true,
        bible_verse: true,
        verse_start: true,
        verse_end: true,
        gender: true,
        congregation_id: true,
        created_by_user_id: true,
        recitative_date: true,
        after_text: true,
        reciters_count: true,
        created_at: true,
        updated_at: true,
        congregations: {
          select: {
            id: true,
            name: true,
          },
        },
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
              },
            },
          },
        },
      },
    });
  }

  async update(
    user: AuthenticatedUser,
    recitativeId: number,
    dto: UpdateRecitativeDto,
  ) {
    const recitative = await this.getRecitativeOrThrow(recitativeId);

    this.ensureCanManage(user, recitative.created_by_user_id);

    const verses = resolveVerses(dto);

    const updated = await this.prisma.recitatives.update({
      where: {
        id: recitativeId,
      },
      data: {
        name: dto.name,
        group_number: dto.groupNumber,
        bible_book: dto.bibleBook,
        bible_chapter: dto.bibleChapter,
        ...(verses ?? {}),
        gender: dto.gender,
        recitative_date:
          dto.recitativeDate !== undefined
            ? this.parseDate(dto.recitativeDate)
            : undefined,
        after_text: dto.afterText,
        reciters_count: dto.recitersCount,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'RECITATIVE_UPDATE',
      entityType: 'recitative',
      entityId: recitativeId,
      metadata: { fields: Object.keys(dto) },
    });

    return updated;
  }

  async remove(user: AuthenticatedUser, recitativeId: number) {
    const recitative = await this.getRecitativeOrThrow(recitativeId);

    this.ensureCanManage(user, recitative.created_by_user_id);

    await this.prisma.recitatives.update({
      where: {
        id: recitativeId,
      },
      data: {
        status: 'I',
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'RECITATIVE_DELETE',
      entityType: 'recitative',
      entityId: recitativeId,
    });

    return {
      message: 'Recitativo removido.',
    };
  }

  private async getRecitativeOrThrow(recitativeId: number) {
    const recitative = await this.prisma.recitatives.findFirst({
      where: {
        id: recitativeId,
        status: 'A',
      },
    });

    if (!recitative) {
      throw new NotFoundException('Recitativo não encontrado.');
    }

    return recitative;
  }

  private async resolveCongregationForCreate(
    user: AuthenticatedUser,
    requestedCongregationId?: number,
  ) {
    if (user.isSystemAdmin) {
      if (requestedCongregationId === undefined) {
        throw new BadRequestException(
          'System Admin deve informar congregationId.',
        );
      }

      await this.ensureActiveCongregation(requestedCongregationId);

      return requestedCongregationId;
    }

    assertAllowed(
      Permissions.canCreateRecitative(user),
      'Usuário sem permissão para cadastrar recitativos.',
    );

    const congregationId = user.congregationId;

    await this.ensureActiveCongregation(congregationId);

    if (
      requestedCongregationId !== undefined &&
      requestedCongregationId !== congregationId
    ) {
      throw new ForbiddenException(
        'Usuário não pode cadastrar recitativos para outra congregação.',
      );
    }

    return congregationId;
  }

  /** Admin vê todas as congregações (null); os demais, só a própria. */
  private getViewCongregation(user: AuthenticatedUser) {
    return user.isSystemAdmin ? null : user.congregationId;
  }

  private ensureCanView(user: AuthenticatedUser, congregationId: number) {
    assertAllowed(
      Permissions.canViewCongregation(user, congregationId),
      'Usuário sem permissão para consultar este recitativo.',
    );
  }

  private ensureCanManage(user: AuthenticatedUser, createdByUserId: number) {
    assertAllowed(
      Permissions.canManageOwned(user, createdByUserId),
      'Usuário sem permissão para alterar este recitativo.',
    );
  }

  private async ensureActiveCongregation(congregationId: number) {
    const congregation = await this.prisma.congregations.findUnique({
      where: {
        id: congregationId,
      },
    });

    if (!congregation || congregation.status !== 'A') {
      throw new BadRequestException('Congregação inválida ou inativa.');
    }
  }

  private parseDate(value: string) {
    const parts = value.split('-');

    const year = Number(parts[0]);

    const month = Number(parts[1]);

    const day = Number(parts[2]);

    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      throw new BadRequestException('Data do recitativo inválida.');
    }

    return date;
  }
}
