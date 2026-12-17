/**
 * Regras dos lembretes da agenda (funções puras).
 * Quem nunca escolheu nada recebe o padrão: 1 dia e 1 hora antes, de
 * todos os tipos de evento (como era antes das preferências).
 */

export const REMINDER_KINDS = ['WEEK', 'DAY', 'HOUR'] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

export const EVENT_CATEGORIES = [
  'WORSHIP',
  'REHEARSAL',
  'MEETING',
  'YOUTH',
  'CHILDREN',
  'OTHER',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type ReminderPrefs = {
  week: boolean;
  day: boolean;
  hour: boolean;
  categories: EventCategory[];
};

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  week: false,
  day: true,
  hour: true,
  categories: [...EVENT_CATEGORIES],
};

const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;
export const WEEK_MS = 7 * DAY_MS;

/**
 * Qual lembrete vale agora, pelo tempo que falta: até 1 h → HOUR;
 * até 1 dia → DAY; até 7 dias → WEEK. Só o mais próximo: um evento
 * marcado em cima da hora não dispara os avisos que já passaram.
 */
export function reminderKindFor(msUntilStart: number): ReminderKind | null {
  if (msUntilStart <= 0) return null;
  if (msUntilStart <= HOUR_MS) return 'HOUR';
  if (msUntilStart <= DAY_MS) return 'DAY';
  if (msUntilStart <= WEEK_MS) return 'WEEK';
  return null;
}

export function wantsReminder(
  prefs: ReminderPrefs,
  kind: ReminderKind,
  category: string,
) {
  const when =
    kind === 'WEEK' ? prefs.week : kind === 'DAY' ? prefs.day : prefs.hour;
  return when && prefs.categories.includes(category as EventCategory);
}

/** Preferência salva → regras (linha ausente ou lista estranha = padrão). */
export function readReminderPrefs(
  row: {
    remind_week: boolean;
    remind_day: boolean;
    remind_hour: boolean;
    categories: unknown;
  } | null,
): ReminderPrefs {
  if (!row) return DEFAULT_REMINDER_PREFS;
  const categories = Array.isArray(row.categories)
    ? EVENT_CATEGORIES.filter((category) =>
        (row.categories as unknown[]).includes(category),
      )
    : [...EVENT_CATEGORIES];
  return {
    week: row.remind_week,
    day: row.remind_day,
    hour: row.remind_hour,
    categories,
  };
}
