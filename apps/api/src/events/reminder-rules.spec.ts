import {
  DEFAULT_REMINDER_PREFS,
  readReminderPrefs,
  reminderKindFor,
  wantsReminder,
} from './reminder-rules';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('reminderKindFor', () => {
  it('escolhe o aviso mais próximo', () => {
    expect(reminderKindFor(30 * MIN)).toBe('HOUR');
    expect(reminderKindFor(HOUR)).toBe('HOUR');
    expect(reminderKindFor(HOUR + 1)).toBe('DAY');
    expect(reminderKindFor(DAY)).toBe('DAY');
    expect(reminderKindFor(3 * DAY)).toBe('WEEK');
    expect(reminderKindFor(7 * DAY)).toBe('WEEK');
  });

  it('nada para o que já começou ou está longe', () => {
    expect(reminderKindFor(0)).toBeNull();
    expect(reminderKindFor(-MIN)).toBeNull();
    expect(reminderKindFor(7 * DAY + 1)).toBeNull();
  });
});

describe('wantsReminder', () => {
  it('padrão: 1 dia e 1 hora, todos os tipos, sem semana', () => {
    expect(wantsReminder(DEFAULT_REMINDER_PREFS, 'DAY', 'WORSHIP')).toBe(true);
    expect(wantsReminder(DEFAULT_REMINDER_PREFS, 'HOUR', 'OTHER')).toBe(true);
    expect(wantsReminder(DEFAULT_REMINDER_PREFS, 'WEEK', 'WORSHIP')).toBe(
      false,
    );
  });

  it('respeita quando e quais tipos', () => {
    const prefs = {
      week: true,
      day: false,
      hour: true,
      categories: ['REHEARSAL' as const],
    };
    expect(wantsReminder(prefs, 'WEEK', 'REHEARSAL')).toBe(true);
    expect(wantsReminder(prefs, 'DAY', 'REHEARSAL')).toBe(false);
    expect(wantsReminder(prefs, 'HOUR', 'WORSHIP')).toBe(false);
  });
});

describe('readReminderPrefs', () => {
  it('sem linha = padrão', () => {
    expect(readReminderPrefs(null)).toEqual(DEFAULT_REMINDER_PREFS);
  });

  it('ignora tipos desconhecidos e mantém a ordem', () => {
    const prefs = readReminderPrefs({
      remind_week: true,
      remind_day: false,
      remind_hour: false,
      categories: ['YOUTH', 'XYZ', 'WORSHIP'],
    });
    expect(prefs.categories).toEqual(['WORSHIP', 'YOUTH']);
    expect(prefs.week).toBe(true);
  });
});
