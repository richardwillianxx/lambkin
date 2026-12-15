import { calculateAge } from './age';

describe('calculateAge', () => {
  const birth = new Date('2012-06-15T00:00:00.000Z');

  it('conta o aniversário no próprio dia', () => {
    expect(calculateAge(birth, new Date('2026-06-15T12:00:00.000Z'))).toBe(14);
  });

  it('ainda não fez aniversário no ano', () => {
    expect(calculateAge(birth, new Date('2026-06-14T23:00:00.000Z'))).toBe(13);
  });

  it('já fez aniversário no ano', () => {
    expect(calculateAge(birth, new Date('2026-12-01T00:00:00.000Z'))).toBe(14);
  });
});
