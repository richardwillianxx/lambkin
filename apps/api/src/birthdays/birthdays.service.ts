import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { isLeapYear, todayInAppZone } from '../common/app-time';
import { NotificationType } from '../notifications/in-app-notification.types';
import { InAppNotificationsService } from '../notifications/in-app-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ListBirthdaysQueryDto } from './dto/list-birthdays.dto';

/** De quanto em quanto tempo o aviso do dia é conferido. */
const CHECK_INTERVAL_MS = 60 * 60 * 1000;
/** Janela para não repetir o aviso do mesmo aniversário. */
const DEDUPE_WINDOW_MS = 48 * 60 * 60 * 1000;

type BirthdayRow = {
  id: number;
  preferred_name: string;
  congregation_id: number;
  day: number;
  month: number;
};

/**
 * Aniversariantes: lista do mês (só dia e mês, sem idade) e aviso no
 * sininho no dia, para a congregação da pessoa.
 *
 * O aviso roda ao subir a API e depois a cada hora. É idempotente: se a API
 * reiniciar ou houver mais de uma instância, ninguém recebe aviso repetido.
 * Quem faz aniversário em 29/02 é lembrado em 28/02 nos anos não bissextos.
 */
@Injectable()
export class BirthdaysService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BirthdaysService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: InAppNotificationsService,
  ) {}

  onModuleInit() {
    if (process.env.BIRTHDAY_NOTIFICATIONS === 'off') return;

    // Sem bloquear a subida da API.
    setTimeout(() => void this.safeNotifyToday(), 5_000);
    this.timer = setInterval(
      () => void this.safeNotifyToday(),
      CHECK_INTERVAL_MS,
    );
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async list(user: AuthenticatedUser, query: ListBirthdaysQueryDto) {
    const today = todayInAppZone();
    const month = query.month ?? today.month;
    const congregationId =
      user.isSystemAdmin && query.congregationId
        ? query.congregationId
        : user.congregationId;

    const rows = await this.prisma.$queryRaw<BirthdayRow[]>`
      SELECT id, preferred_name, congregation_id,
             DAY(birth_date) AS day, MONTH(birth_date) AS month
      FROM people
      WHERE status = 'A'
        AND congregation_id = ${congregationId}
        AND MONTH(birth_date) = ${month}
      ORDER BY DAY(birth_date), preferred_name
    `;

    const celebratesToday = this.celebratesToday(today);

    return {
      month,
      items: rows.map((row) => ({
        personId: Number(row.id),
        name: row.preferred_name,
        day: Number(row.day),
        month: Number(row.month),
        isToday: celebratesToday(Number(row.month), Number(row.day)),
      })),
    };
  }

  /** Cria os avisos de hoje que ainda não foram enviados. */
  async notifyToday() {
    const today = todayInAppZone();
    const feb28NonLeap =
      today.month === 2 && today.day === 28 && !isLeapYear(today.year);

    const rows = await this.prisma.$queryRaw<BirthdayRow[]>`
      SELECT id, preferred_name, congregation_id,
             DAY(birth_date) AS day, MONTH(birth_date) AS month
      FROM people
      WHERE status = 'A'
        AND (
          (MONTH(birth_date) = ${today.month} AND DAY(birth_date) = ${today.day})
          OR (${feb28NonLeap} AND MONTH(birth_date) = 2 AND DAY(birth_date) = 29)
        )
    `;

    let sent = 0;
    const since = new Date(Date.now() - DEDUPE_WINDOW_MS);

    for (const row of rows) {
      const personId = Number(row.id);

      const already = await this.prisma.notifications.count({
        where: {
          type: NotificationType.BIRTHDAY,
          entity_type: 'person',
          entity_id: personId,
          created_at: { gte: since },
        },
      });
      if (already > 0) continue;

      const ownAccount = await this.prisma.users.findUnique({
        where: { person_id: personId },
        select: { id: true },
      });

      const recipients = (
        await this.notifications.congregationUserIds(
          Number(row.congregation_id),
        )
      ).filter((id) => id !== ownAccount?.id);

      await this.notifications.notifyMany(recipients, {
        actorUserId: null,
        type: NotificationType.BIRTHDAY,
        entityType: 'person',
        entityId: personId,
        preview: row.preferred_name,
      });
      sent += 1;
    }

    return { birthdays: rows.length, notified: sent };
  }

  private celebratesToday(today: { year: number; month: number; day: number }) {
    const feb28NonLeap =
      today.month === 2 && today.day === 28 && !isLeapYear(today.year);
    return (month: number, day: number) =>
      (month === today.month && day === today.day) ||
      (feb28NonLeap && month === 2 && day === 29);
  }

  private async safeNotifyToday() {
    try {
      const result = await this.notifyToday();
      if (result.notified > 0) {
        this.logger.log(`Avisos de aniversário enviados: ${result.notified}`);
      }
    } catch (error) {
      this.logger.warn(`Falha nos avisos de aniversário: ${String(error)}`);
    }
  }
}
