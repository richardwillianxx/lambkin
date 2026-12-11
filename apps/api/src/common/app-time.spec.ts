import { isLeapYear, todayInAppZone } from './app-time';

describe('app-time', () => {
  it('usa o fuso de São Paulo: 01h UTC ainda é o dia anterior', () => {
    process.env.APP_TIMEZONE = 'America/Sao_Paulo';
    expect(todayInAppZone(new Date('2026-12-12T01:00:00Z'))).toEqual({
      year: 2026,
      month: 12,
      day: 11,
    });
  });

  it('ano bissexto', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
  });
});
