/**
 * Fuso horário do app (padrão: America/Sao_Paulo).
 * Aniversários e "hoje" seguem este fuso, não o do servidor.
 */
export function appTimeZone() {
  return process.env.APP_TIMEZONE || 'America/Sao_Paulo';
}

/** Ano, mês (1-12) e dia de hoje no fuso do app. */
export function todayInAppZone(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: appTimeZone(),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  return { year: get('year'), month: get('month'), day: get('day') };
}

export function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
