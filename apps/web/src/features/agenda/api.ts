import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { api, apiBlob } from "@/lib/api/client";

export type EventCategory =
  "WORSHIP" | "REHEARSAL" | "MEETING" | "YOUTH" | "CHILDREN" | "OTHER";

export type EventRecurrence = "NONE" | "WEEKLY" | "BIWEEKLY" | "MONTHLY";

type EventBase = {
  eventId: number;
  congregationId: number;
  title: string;
  description: string | null;
  location: string | null;
  category: EventCategory;
  startsAt: string;
  durationMinutes: number | null;
  recurrence: EventRecurrence;
  recurrenceUntil: string | null;
  createdBy: string;
  canManage: boolean;
  /** Versão da foto (muda quando troca); null = sem foto. */
  coverVersion: string | null;
};

export type EventOccurrence = EventBase & {
  start: string;
  end: string | null;
};

export type EventDetails = EventBase & {
  nextOccurrences: { start: string; end: string | null }[];
};

export type EventsRange = {
  from: string;
  to: string;
  congregationId: number;
  items: EventOccurrence[];
};

export type EventPayload = {
  title: string;
  description: string | null;
  location: string | null;
  category: EventCategory;
  startsAt: string;
  durationMinutes: number | null;
  recurrence: EventRecurrence;
  recurrenceUntil: string | null;
  congregationId?: number;
};

export const eventKeys = {
  all: ["events"] as const,
  range: (from: string, to: string, congregationId?: number) =>
    ["events", "range", from, to, congregationId ?? null] as const,
  detail: (id: number) => ["events", "detail", id] as const,
};

/** Ocorrências entre duas datas (AAAA-MM-DD, inclusive). */
export function useEvents(from: string, to: string, congregationId?: number) {
  return useQuery({
    queryKey: eventKeys.range(from, to, congregationId),
    queryFn: () =>
      api<EventsRange>("/events", { query: { from, to, congregationId } }),
  });
}

export function useEvent(id: number) {
  return useQuery({
    queryKey: eventKeys.detail(id),
    queryFn: () => api<EventDetails>(`/events/${id}`),
    enabled: Number.isFinite(id),
  });
}

export function useSaveEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: EventPayload & { id?: number }) =>
      id
        ? api<EventDetails>(`/events/${id}`, { method: "PATCH", body: payload })
        : api<EventDetails>("/events", { method: "POST", body: payload }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api(`/events/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export function useSetEventCover() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, image }: { id: number; image: Blob }) => {
      const form = new FormData();
      form.append("image", image, "foto.jpg");
      return api<EventDetails>(`/events/${id}/cover`, {
        method: "PUT",
        body: form,
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export function useRemoveEventCover() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api<EventDetails>(`/events/${id}/cover`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

/**
 * Foto do evento como URL local (blob:), porque <img> não manda o token.
 * A versão faz buscar de novo quando a foto muda.
 */
export function useEventCoverUrl(
  event: { eventId: number; coverVersion: string | null } | null | undefined,
) {
  const blob = useQuery({
    queryKey: [
      "events",
      "cover",
      event?.eventId ?? 0,
      event?.coverVersion ?? "",
    ],
    queryFn: () => apiBlob(`/events/${event!.eventId}/cover`),
    enabled: Boolean(event?.coverVersion),
    staleTime: Infinity,
  });
  const url = useMemo(
    () => (blob.data ? URL.createObjectURL(blob.data) : null),
    [blob.data],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return event?.coverVersion ? url : null;
}

/** Meus lembretes da agenda: quando avisar e de quais tipos de evento. */
export type ReminderPrefs = {
  week: boolean;
  day: boolean;
  hour: boolean;
  categories: EventCategory[];
};

const reminderPrefsKey = ["me", "event-reminders"] as const;

export function useReminderPrefs() {
  return useQuery({
    queryKey: reminderPrefsKey,
    queryFn: () => api<ReminderPrefs>("/me/event-reminders"),
  });
}

export function useSaveReminderPrefs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (prefs: ReminderPrefs) =>
      api<ReminderPrefs>("/me/event-reminders", {
        method: "PUT",
        body: prefs,
      }),
    onSuccess: (saved) => queryClient.setQueryData(reminderPrefsKey, saved),
  });
}
