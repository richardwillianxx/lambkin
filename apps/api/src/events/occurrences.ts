import { zonedParts, zonedToUtc } from '../common/app-time';

export type Recurrence = 'NONE' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

export type RecurringEvent = {
  starts_at: Date;
  duration_minutes: number | null;
  recurrence: Recurrence;
  /** Último dia (inclusive), como Date de calendário (UTC meia-noite). */
  recurrence_until: Date | null;
};

export type Occurrence = { start: Date; end: Date };

/** Teto de segurança para não gerar ocorrências sem fim. */
const MAX_OCCURRENCES = 500;

/**
 * Ocorrências de um evento que se cruzam com [from, to).
 *
 * As repetições seguem o horário "de parede" do fuso do app: um culto toda
 * quarta às 19h30 continua às 19h30 mesmo se houver horário de verão.
 * Mensal: mesmo dia do mês; meses sem esse dia (ex.: 31) são pulados.
 */
export function occurrencesBetween(
  event: RecurringEvent,
  from: Date,
  to: Date,
): Occurrence[] {
  const durationMs = (event.duration_minutes ?? 0) * 60_000;
  const base = zonedParts(event.starts_at);
  const untilEnd = event.recurrence_until
    ? zonedToUtc(
        event.recurrence_until.getUTCFullYear(),
        event.recurrence_until.getUTCMonth() + 1,
        event.recurrence_until.getUTCDate() + 1,
        0,
        0,
      )
    : null;

  const result: Occurrence[] = [];
  const push = (start: Date) => {
    const end = new Date(start.getTime() + durationMs);
    // Cruza o intervalo: começa antes do fim e termina depois do início.
    const overlaps =
      start < to && (durationMs > 0 ? end > from : start >= from);
    if (overlaps) result.push({ start, end });
  };

  if (event.recurrence === 'NONE') {
    push(event.starts_at);
    return result;
  }

  const at = (index: number): Date | null => {
    if (event.recurrence === 'MONTHLY') {
      const start = zonedToUtc(
        base.year,
        base.month + index,
        base.day,
        base.hour,
        base.minute,
      );
      // Mês sem o dia (ex.: 31/02 viraria março): pula.
      return zonedParts(start).day === base.day ? start : null;
    }

    const stepDays = event.recurrence === 'WEEKLY' ? 7 : 14;
    return zonedToUtc(
      base.year,
      base.month,
      base.day + index * stepDays,
      base.hour,
      base.minute,
    );
  };

  // Pula direto para perto de `from` (sem gerar desde o início).
  const approxStepMs =
    event.recurrence === 'MONTHLY'
      ? 28 * 86_400_000
      : (event.recurrence === 'WEEKLY' ? 7 : 14) * 86_400_000;
  const startIndex = Math.max(
    0,
    Math.floor(
      (from.getTime() - durationMs - event.starts_at.getTime()) / approxStepMs,
    ) - 2,
  );

  for (let index = startIndex; index < startIndex + MAX_OCCURRENCES; index++) {
    const start = at(index);
    if (!start) continue;
    if (start >= to) break;
    if (untilEnd && start >= untilEnd) break;
    push(start);
  }

  return result;
}
