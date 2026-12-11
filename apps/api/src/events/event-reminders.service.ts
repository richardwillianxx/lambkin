import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { appTimeZone } from '../common/app-time';
import { isPrismaKnownError } from '../common/prisma-exception.filter';
import { NotificationType } from '../notifications/in-app-notification.types';
import { InAppNotificationsService } from '../notifications/in-app-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { occurrencesBetween } from './occurrences';

/** De quanto em quanto tempo os lembretes são conferidos. */
const CHECK_INTERVAL_MS = 5 * 60_000;
const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;

function describeStart(start: Date) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: appTimeZone(),
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(start);
}

/**
 * Lembretes da agenda no sininho: um até 24 h antes e outro 1 h antes.
 * Cada lembrete é registrado em event_reminders antes de avisar; o índice
 * único garante que ninguém recebe repetido, mesmo com várias instâncias.
 */
@Injectable()
export class EventRemindersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventRemindersService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: InAppNotificationsService,
  ) {}

  onModuleInit() {
    if (process.env.EVENT_REMINDERS === 'off') return;
    setTimeout(() => void this.safeRun(), 10_000);
    this.timer = setInterval(() => void this.safeRun(), CHECK_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async sendDueReminders(now = new Date()) {
    const windowEnd = new Date(now.getTime() + DAY_MS);

    const events = await this.prisma.events.findMany({
      where: { status: 'A', starts_at: { lt: windowEnd } },
    });

    let sent = 0;

    for (const event of events) {
      for (const { start } of occurrencesBetween(event, now, windowEnd)) {
        if (start <= now) continue;

        const kind =
          start.getTime() - now.getTime() <= HOUR_MS ? 'HOUR' : 'DAY';

        try {
          await this.prisma.event_reminders.create({
            data: { event_id: event.id, occurrence_start: start, kind },
          });
        } catch (error) {
          if (isPrismaKnownError(error) && error.code === 'P2002') continue;
          throw error;
        }

        const recipients = await this.notifications.congregationUserIds(
          event.congregation_id,
        );

        await this.notifications.notifyMany(recipients, {
          actorUserId: null,
          type:
            kind === 'HOUR'
              ? NotificationType.EVENT_REMINDER_HOUR
              : NotificationType.EVENT_REMINDER_DAY,
          entityType: 'event',
          entityId: event.id,
          preview: `${event.title} · ${describeStart(start)}`,
        });
        sent += 1;
      }
    }

    return { reminders: sent };
  }

  private async safeRun() {
    try {
      const { reminders } = await this.sendDueReminders();
      if (reminders > 0) {
        this.logger.log(`Lembretes de agenda enviados: ${reminders}`);
      }
    } catch (error) {
      this.logger.warn(`Falha nos lembretes da agenda: ${String(error)}`);
    }
  }
}
