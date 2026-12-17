import {
  Baby,
  CalendarDays,
  Church,
  Music,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { EventCategory, EventRecurrence } from "@/features/agenda/api";

export const categoryLabels: Record<EventCategory, string> = {
  WORSHIP: "Culto",
  REHEARSAL: "Ensaio",
  MEETING: "Reunião",
  YOUTH: "Jovens",
  CHILDREN: "Crianças",
  OTHER: "Outro",
};

export const categoryIcons: Record<EventCategory, LucideIcon> = {
  WORSHIP: Church,
  REHEARSAL: Music,
  MEETING: Users,
  YOUTH: Sparkles,
  CHILDREN: Baby,
  OTHER: CalendarDays,
};

/** Cor de cada tipo no calendário (fundo suave + texto). */
export const categoryColors: Record<EventCategory, string> = {
  WORSHIP: "bg-blue-100 text-blue-900 dark:bg-blue-500/20 dark:text-blue-100",
  REHEARSAL:
    "bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-100",
  MEETING:
    "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-100",
  YOUTH: "bg-teal-100 text-teal-900 dark:bg-teal-500/20 dark:text-teal-100",
  CHILDREN: "bg-pink-100 text-pink-900 dark:bg-pink-500/20 dark:text-pink-100",
  OTHER: "bg-slate-100 text-slate-800 dark:bg-slate-500/20 dark:text-slate-100",
};

/** Bolinha de cada tipo (no celular, no lugar do nome). */
export const categoryDots: Record<EventCategory, string> = {
  WORSHIP: "bg-blue-500",
  REHEARSAL: "bg-violet-500",
  MEETING: "bg-amber-500",
  YOUTH: "bg-teal-500",
  CHILDREN: "bg-pink-500",
  OTHER: "bg-slate-400",
};

export const recurrenceLabels: Record<EventRecurrence, string> = {
  NONE: "Não se repete",
  WEEKLY: "Toda semana",
  BIWEEKLY: "A cada 2 semanas",
  MONTHLY: "Todo mês",
};

const pad = (value: number) => String(value).padStart(2, "0");

/** AAAA-MM-DD no fuso local. */
export function localDateOnly(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** HH:mm no fuso local. */
export function localTime(date: Date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "19:30 – 21:00" ou "19:30". */
export function timeRange(start: string, end: string | null) {
  const from = localTime(new Date(start));
  return end ? `${from} – ${localTime(new Date(end))}` : from;
}

/** Texto da repetição: "Toda semana até 20/12/2026". */
export function describeRecurrence(
  recurrence: EventRecurrence,
  until: string | null,
) {
  if (recurrence === "NONE") return recurrenceLabels.NONE;
  if (!until) return recurrenceLabels[recurrence];
  const [year, month, day] = until.split("-");
  return `${recurrenceLabels[recurrence]} até ${day}/${month}/${year}`;
}

/** Só a primeira letra maiúscula ("dezembro de 2026" → "Dezembro de 2026"). */
export function capitalizeFirst(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
