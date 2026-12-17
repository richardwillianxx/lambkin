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
import { ReminderPreferencesService } from './reminder-preferences.service';
import {
  reminderKindFor,
  wantsReminder,
  WEEK_MS,
  type ReminderKind,
} from './reminder-rules';

/** De quanto em quanto tempo os lembretes são conferidos. */
const CHECK_INTERVAL_MS = 5 * 60_000;

const NOTIFICATION_BY_KIND: Record<
  ReminderKind,
  (typeof NotificationType)[keyof typeof NotificationType]
> = {
  WEEK: NotificationType.EVENT_REMINDER_WEEK,
  DAY: NotificationType.EVENT_REMINDER_DAY,
  HOUR: NotificationType.EVENT_REMINDER_HOUR,
};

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
 * Lembretes da agenda no sininho: até 1 semana, até 1 dia e 1 hora antes.
 * Cada pessoa recebe só os que escolheu (quando e de quais tipos de
 * evento); sem escolha, 1 dia e 1 hora antes de tudo.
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
    private readonly preferences: ReminderPreferencesService,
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
    const windowEnd = new Date(now.getTime() + WEEK_MS);

    const events = await this.prisma.events.findMany({
      where: { status: 'A', starts_at: { lt: windowEnd } },
    });

    let sent = 0;

    for (const event of events) {
      for (const { start } of occurrencesBetween(event, now, windowEnd)) {
        const kind = reminderKindFor(start.getTime() - now.getTime());
        if (!kind) continue;

        try {
          await this.prisma.event_reminders.create({
            data: { event_id: event.id, occurrence_start: start, kind },
          });
        } catch (error) {
          if (isPrismaKnownError(error) && error.code === 'P2002') continue;
          throw error;
        }

        const members = await this.notifications.congregationUserIds(
          event.congregation_id,
        );
        const prefs = await this.preferences.forUsers(members);
        const recipients = members.filter((id) =>
          wantsReminder(prefs.get(id)!, kind, event.category),
        );

        await this.notifications.notifyMany(recipients, {
          actorUserId: null,
          type: NOTIFICATION_BY_KIND[kind],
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
