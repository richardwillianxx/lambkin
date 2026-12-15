import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

import type {
  Gender,
  GuardianRelationship,
  PersonRole,
  QuizState,
  RecitativeGroup,
} from "@/lib/api/types";

function toDate(value: string | Date) {
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? date : null;
}

/** "YYYY-MM-DD" → Date local (evita o deslocamento de fuso de datas sem hora). */
export function parseDateOnly(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date =
    typeof value === "string" && value.length <= 10
      ? parseDateOnly(value)
      : toDate(value);
  return date ? format(date, "dd/MM/yyyy") : "—";
}

export function formatDateLong(value: string | Date) {
  const date =
    typeof value === "string" && value.length <= 10
      ? parseDateOnly(value)
      : toDate(value);
  return date ? format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR }) : "—";
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = toDate(value);
  return date ? format(date, "dd/MM/yyyy 'às' HH:mm") : "—";
}

/** "Hoje, 18:40" · "Ontem, 09:12" · "30 de agosto, 20:15" · "30/08/2025". */
export function formatRelative(value: string | Date) {
  const date = toDate(value);
  if (!date) return "—";

  const now = new Date();
  const days = differenceInCalendarDays(now, date);
  const time = format(date, "HH:mm");

  if (days === 0) return `Hoje, ${time}`;
  if (days === 1) return `Ontem, ${time}`;
  if (date.getFullYear() === now.getFullYear()) {
    return format(date, "d 'de' MMMM, HH:mm", { locale: ptBR });
  }
  return format(date, "dd/MM/yyyy");
}

/** "18/12" (data e hora ISO, no fuso local). */
export function formatShortDate(value: string | Date) {
  const date = toDate(value);
  return date ? format(date, "dd/MM") : "—";
}

export function formatDayMonth(value: string) {
  const date = parseDateOnly(value);
  return {
    day: format(date, "dd"),
    month: format(date, "MMM", { locale: ptBR }).replace(".", "").toUpperCase(),
    weekday: format(date, "EEEE", { locale: ptBR }),
  };
}

export function initials(name: string | null | undefined) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatPhone(value: string | null | undefined) {
  if (!value) return "—";
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return value;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function pluralize(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const roleLabels: Record<PersonRole, string> = {
  MINISTRY: "Ministério",
  ASSISTANT: "Auxiliar",
  GUARDIAN: "Responsável",
  LAMB: "Cordeiro",
};

export const genderLabels: Record<Gender, string> = {
  MALE: "Masculino",
  FEMALE: "Feminino",
};

export const relationshipLabels: Record<GuardianRelationship, string> = {
  FATHER: "Pai",
  MOTHER: "Mãe",
  GRANDFATHER: "Avô",
  GRANDMOTHER: "Avó",
  LEGAL_GUARDIAN: "Responsável legal",
  OTHER: "Outro",
};

export const quizStateLabels: Record<QuizState, string> = {
  DRAFT: "Rascunho",
  ACTIVE: "Disponível",
  CLOSED: "Encerrado",
};

export const recitativeGroupLabels: Record<RecitativeGroup, string> = {
  FIRST: "Primeiro conjunto",
  SECOND: "Segundo conjunto",
  THIRD: "Terceiro conjunto",
  FOURTH: "Quarto conjunto",
};

export function bibleReference(book: string, chapter: number, verse: string) {
  return `${book} ${chapter}:${verse}`;
}

/** Hoje em "YYYY-MM-DD" no fuso local. */
export function todayDateOnly() {
  return format(new Date(), "yyyy-MM-dd");
}
