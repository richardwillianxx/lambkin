import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { detectImageMime, MAX_IMAGE_BYTES } from '../common/image-upload';
import { AuditService } from '../admin-audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { todayInAppZone, zonedToUtc } from '../common/app-time';
import { assertAllowed, Permissions } from '../common/permissions';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateEventDto,
  EventRecurrence,
  ListEventsQueryDto,
  UpdateEventDto,
} from './dto/event.dto';
import { occurrencesBetween } from './occurrences';

/** Maior intervalo consultado de uma vez. */
const MAX_RANGE_DAYS = 100;
const DAY_MS = 86_400_000;

type EventRecord = Awaited<ReturnType<EventsService['getEvent']>>;

function parseDateOnly(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new BadRequestException(`Data inválida: ${value}`);
  }
  return { year, month, day, date };
}

/** Início do dia (fuso do app) em UTC. */
function startOfLocalDay(value: string) {
  const { year, month, day } = parseDateOnly(value);
  return zonedToUtc(year, month, day, 0, 0);
}

function toDateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Agenda da congregação.
 * Só a própria congregação vê (o Admin escolhe qual). Ministério e Auxiliar
 * da congregação (ou o Admin) criam, editam e excluem.
 */
@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Ocorrências entre `from` e `to` (inclusive), em ordem. */
  async list(user: AuthenticatedUser, query: ListEventsQueryDto) {
    const congregationId = this.viewCongregation(user, query.congregationId);

    const today = todayInAppZone();
    const fromDay =
      query.from ??
      `${today.year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}`;
    const from = startOfLocalDay(fromDay);
    const toExclusive = query.to
      ? new Date(startOfLocalDay(query.to).getTime() + DAY_MS)
      : new Date(from.getTime() + 31 * DAY_MS);

    if (toExclusive <= from) {
      throw new BadRequestException(
        'O fim do período deve ser depois do início.',
      );
    }
    if (toExclusive.getTime() - from.getTime() > MAX_RANGE_DAYS * DAY_MS) {
      throw new BadRequestException(
        `Consulte no máximo ${MAX_RANGE_DAYS} dias por vez.`,
      );
    }

    const events = await this.prisma.events.findMany({
      where: {
        congregation_id: congregationId,
        status: 'A',
        starts_at: { lt: toExclusive },
      },
      include: this.include,
    });

    const items = events.flatMap((event) =>
      occurrencesBetween(event, from, toExclusive).map((occurrence) => ({
        ...this.present(event, user),
        start: occurrence.start,
        end: event.duration_minutes ? occurrence.end : null,
      })),
    );

    items.sort((a, b) => a.start.getTime() - b.start.getTime());

    return {
      from: fromDay,
      to: query.to ?? toDateOnly(new Date(toExclusive.getTime() - DAY_MS)),
      congregationId,
      items,
    };
  }

  /** Detalhe do evento + próximas 5 ocorrências. */
  async findOne(user: AuthenticatedUser, id: number) {
    const event = await this.getEvent(id);

    assertAllowed(
      Permissions.canViewCongregation(user, event.congregation_id),
      'Este evento é de outra congregação.',
    );

    const now = new Date();
    const next = occurrencesBetween(
      event,
      now,
      new Date(now.getTime() + 400 * DAY_MS),
    ).slice(0, 5);

    return {
      ...this.present(event, user),
      nextOccurrences: next.map((occurrence) => ({
        start: occurrence.start,
        end: event.duration_minutes ? occurrence.end : null,
      })),
    };
  }

  async create(user: AuthenticatedUser, dto: CreateEventDto) {
    const congregationId =
      user.isSystemAdmin && dto.congregationId
        ? dto.congregationId
        : user.congregationId;

    assertAllowed(
      Permissions.canManageEvents(user, congregationId),
      'Só Ministério, Auxiliar ou Admin cadastram eventos.',
    );

    await this.ensureActiveCongregation(congregationId);

    const startsAt = new Date(dto.startsAt);
    const until = this.validateRecurrence(
      dto.recurrence,
      startsAt,
      dto.recurrenceUntil ?? null,
    );

    const event = await this.prisma.events.create({
      data: {
        congregation_id: congregationId,
        created_by_user_id: user.sub,
        title: dto.title,
        description: dto.description ?? null,
        location: dto.location ?? null,
        category: dto.category,
        starts_at: startsAt,
        duration_minutes: dto.durationMinutes ?? null,
        recurrence: dto.recurrence,
        recurrence_until: until,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'EVENT_CREATE',
      entityType: 'event',
      entityId: event.id,
      metadata: { congregationId, recurrence: dto.recurrence },
    });

    return this.findOne(user, event.id);
  }

  async update(user: AuthenticatedUser, id: number, dto: UpdateEventDto) {
    const event = await this.getEvent(id);

    assertAllowed(
      Permissions.canManageEvents(user, event.congregation_id),
      'Usuário sem permissão para alterar este evento.',
    );

    const startsAt = dto.startsAt ? new Date(dto.startsAt) : event.starts_at;
    const recurrence = dto.recurrence ?? event.recurrence;
    const untilInput =
      dto.recurrenceUntil !== undefined
        ? dto.recurrenceUntil
        : event.recurrence_until
          ? toDateOnly(event.recurrence_until)
          : null;
    const until = this.validateRecurrence(
      recurrence as EventRecurrence,
      startsAt,
      untilInput,
    );

    await this.prisma.events.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        location: dto.location,
        category: dto.category,
        starts_at: startsAt,
        duration_minutes: dto.durationMinutes,
        recurrence,
        recurrence_until: until,
      },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'EVENT_UPDATE',
      entityType: 'event',
      entityId: id,
      metadata: { fields: Object.keys(dto) },
    });

    return this.findOne(user, id);
  }

  async remove(user: AuthenticatedUser, id: number) {
    const event = await this.getEvent(id);

    assertAllowed(
      Permissions.canManageEvents(user, event.congregation_id),
      'Usuário sem permissão para excluir este evento.',
    );

    await this.prisma.events.update({
      where: { id },
      data: { status: 'I' },
    });

    await this.audit.log({
      userId: user.sub,
      action: 'EVENT_DELETE',
      entityType: 'event',
      entityId: id,
    });

    return { ok: true };
  }

  /** Troca a foto do evento (PNG, JPG ou WebP, até 2 MB). */
  async setCover(
    user: AuthenticatedUser,
    id: number,
    file: { buffer: Buffer; size: number } | undefined,
  ) {
    const event = await this.getEvent(id);
    assertAllowed(
      Permissions.canManageEvents(user, event.congregation_id),
      'Usuário sem permissão para alterar este evento.',
    );

    if (!file || file.size === 0) {
      throw new BadRequestException('Envie a foto no campo "image".');
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new BadRequestException('A foto pode ter até 2 MB.');
    }
    const mime = detectImageMime(file.buffer);
    if (!mime) {
      throw new BadRequestException('Use uma foto PNG, JPG ou WebP.');
    }

    const data = {
      image: new Uint8Array(file.buffer),
      mime,
      updated_at: new Date(),
    };
    await this.prisma.event_covers.upsert({
      where: { event_id: id },
      create: { event_id: id, ...data },
      update: data,
    });

    await this.audit.log({
      userId: user.sub,
      action: 'EVENT_COVER_SET',
      entityType: 'event',
      entityId: id,
      metadata: { mime, bytes: file.size },
    });

    return this.findOne(user, id);
  }

  async removeCover(user: AuthenticatedUser, id: number) {
    const event = await this.getEvent(id);
    assertAllowed(
      Permissions.canManageEvents(user, event.congregation_id),
      'Usuário sem permissão para alterar este evento.',
    );

    await this.prisma.event_covers.deleteMany({ where: { event_id: id } });

    await this.audit.log({
      userId: user.sub,
      action: 'EVENT_COVER_REMOVE',
      entityType: 'event',
      entityId: id,
    });

    return this.findOne(user, id);
  }

  async getCover(user: AuthenticatedUser, id: number) {
    const event = await this.getEvent(id);
    assertAllowed(
      Permissions.canViewCongregation(user, event.congregation_id),
      'Este evento é de outra congregação.',
    );

    const cover = await this.prisma.event_covers.findUnique({
      where: { event_id: id },
    });
    if (!cover) {
      throw new NotFoundException('Este evento não tem foto.');
    }
    return { mime: cover.mime, data: Buffer.from(cover.image) };
  }

  private readonly include = {
    cover: { select: { updated_at: true } },
    users: {
      select: {
        id: true,
        person: { select: { preferred_name: true, full_name: true } },
      },
    },
  } as const;

  private async getEvent(id: number) {
    const event = await this.prisma.events.findUnique({
      where: { id },
      include: this.include,
    });

    if (!event || event.status !== 'A') {
      throw new NotFoundException('Evento não encontrado.');
    }

    return event;
  }

  private present(event: EventRecord, user: AuthenticatedUser) {
    return {
      eventId: event.id,
      congregationId: event.congregation_id,
      title: event.title,
      description: event.description,
      location: event.location,
      category: event.category,
      startsAt: event.starts_at,
      durationMinutes: event.duration_minutes,
      recurrence: event.recurrence,
      recurrenceUntil: event.recurrence_until
        ? toDateOnly(event.recurrence_until)
        : null,
      createdBy:
        event.users.person.preferred_name || event.users.person.full_name,
      canManage: Permissions.canManageEvents(user, event.congregation_id),
      /** Versão da foto (muda quando troca) ou null se não tem foto. */
      coverVersion: event.cover ? event.cover.updated_at.toISOString() : null,
    };
  }

  /** Admin escolhe a congregação; os demais veem só a própria. */
  private viewCongregation(user: AuthenticatedUser, requested?: number) {
    return user.isSystemAdmin && requested ? requested : user.congregationId;
  }

  /** Valida a data final da repetição e devolve como Date (ou null). */
  private validateRecurrence(
    recurrence: EventRecurrence,
    startsAt: Date,
    until: string | null,
  ) {
    if (recurrence === EventRecurrence.NONE || !until) return null;

    const { date } = parseDateOnly(until);
    const startDay = startOfLocalDay(toDateOnly(startsAt));

    if (startOfLocalDay(until) < startDay) {
      throw new BadRequestException(
        'A data final da repetição deve ser depois do primeiro evento.',
      );
    }

    if (date.getTime() - startsAt.getTime() > 3 * 366 * DAY_MS) {
      throw new BadRequestException(
        'A repetição pode ir até 3 anos. Deixe sem data final para não ter fim.',
      );
    }

    return date;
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
