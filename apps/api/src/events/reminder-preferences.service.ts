import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { UpdateReminderPreferencesDto } from './dto/reminder-preferences.dto';
import {
  EVENT_CATEGORIES,
  readReminderPrefs,
  type ReminderPrefs,
} from './reminder-rules';

/** Quando e de quais eventos cada pessoa quer lembrete. */
@Injectable()
export class ReminderPreferencesService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: number): Promise<ReminderPrefs> {
    const row = await this.prisma.event_reminder_preferences.findUnique({
      where: { user_id: userId },
    });
    return readReminderPrefs(row);
  }

  async update(userId: number, dto: UpdateReminderPreferencesDto) {
    // Guarda na ordem fixa dos tipos (e só os conhecidos).
    const categories = EVENT_CATEGORIES.filter((category) =>
      dto.categories.includes(category),
    );
    const data = {
      remind_week: dto.week,
      remind_day: dto.day,
      remind_hour: dto.hour,
      categories,
    };
    await this.prisma.event_reminder_preferences.upsert({
      where: { user_id: userId },
      create: { user_id: userId, ...data },
      update: data,
    });
    return this.get(userId);
  }

  /** Preferências de vários usuários de uma vez (padrão para quem não tem). */
  async forUsers(userIds: number[]) {
    const rows = userIds.length
      ? await this.prisma.event_reminder_preferences.findMany({
          where: { user_id: { in: userIds } },
        })
      : [];
    const byUser = new Map(rows.map((row) => [row.user_id, row]));
    return new Map(
      userIds.map((id) => [id, readReminderPrefs(byUser.get(id) ?? null)]),
    );
  }
}
