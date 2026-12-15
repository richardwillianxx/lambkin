import { occurrencesBetween, type RecurringEvent } from './occurrences';

process.env.APP_TIMEZONE = 'America/Sao_Paulo';

// 19h30 em São Paulo (UTC-3) = 22h30 UTC
const wednesday = new Date('2026-12-02T22:30:00Z');

function event(overrides: Partial<RecurringEvent> = {}): RecurringEvent {
  return {
    starts_at: wednesday,
    duration_minutes: 90,
    recurrence: 'NONE',
    recurrence_until: null,
    ...overrides,
  };
}

const iso = (dates: { start: Date }[]) =>
  dates.map((item) => item.start.toISOString());

describe('occurrencesBetween', () => {
  it('evento único dentro e fora do intervalo', () => {
    expect(
      iso(
        occurrencesBetween(
          event(),
          new Date('2026-12-01T00:00:00Z'),
          new Date('2026-12-31T00:00:00Z'),
        ),
      ),
    ).toEqual(['2026-12-02T22:30:00.000Z']);

    expect(
      occurrencesBetween(
        event(),
        new Date('2026-12-03T00:00:00Z'),
        new Date('2026-12-31T00:00:00Z'),
      ),
    ).toEqual([]);
  });

  it('evento em andamento no começo do intervalo aparece', () => {
    const result = occurrencesBetween(
      event(),
      new Date('2026-12-02T23:00:00Z'),
      new Date('2026-12-03T00:00:00Z'),
    );
    expect(result).toHaveLength(1);
  });

  it('toda quarta às 19h30', () => {
    expect(
      iso(
        occurrencesBetween(
          event({ recurrence: 'WEEKLY' }),
          new Date('2026-12-01T00:00:00Z'),
          new Date('2027-01-01T00:00:00Z'),
        ),
      ),
    ).toEqual([
      '2026-12-02T22:30:00.000Z',
      '2026-12-09T22:30:00.000Z',
      '2026-12-16T22:30:00.000Z',
      '2026-12-23T22:30:00.000Z',
      '2026-12-30T22:30:00.000Z',
    ]);
  });

  it('a cada duas semanas, com data final', () => {
    expect(
      iso(
        occurrencesBetween(
          event({
            recurrence: 'BIWEEKLY',
            recurrence_until: new Date('2026-12-16T00:00:00Z'),
          }),
          new Date('2026-11-01T00:00:00Z'),
          new Date('2027-02-01T00:00:00Z'),
        ),
      ),
    ).toEqual(['2026-12-02T22:30:00.000Z', '2026-12-16T22:30:00.000Z']);
  });

  it('mensal pula meses sem o dia 31', () => {
    const day31 = new Date('2027-01-31T13:00:00Z'); // 10h em São Paulo
    expect(
      iso(
        occurrencesBetween(
          event({ starts_at: day31, recurrence: 'MONTHLY' }),
          new Date('2027-01-01T00:00:00Z'),
          new Date('2027-06-01T00:00:00Z'),
        ),
      ),
    ).toEqual([
      '2027-01-31T13:00:00.000Z',
      '2027-03-31T13:00:00.000Z',
      '2027-05-31T13:00:00.000Z',
    ]);
  });

  it('não começa do zero para intervalos distantes', () => {
    const result = occurrencesBetween(
      event({ recurrence: 'WEEKLY' }),
      new Date('2030-06-01T00:00:00Z'),
      new Date('2030-06-15T00:00:00Z'),
    );
    expect(result).toHaveLength(2);
    expect(result.every((item) => item.start.getUTCHours() === 22)).toBe(true);
  });

  it('não gera nada antes do início do evento', () => {
    expect(
      occurrencesBetween(
        event({ recurrence: 'WEEKLY' }),
        new Date('2026-11-01T00:00:00Z'),
        new Date('2026-12-01T00:00:00Z'),
      ),
    ).toEqual([]);
  });
});
