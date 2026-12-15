import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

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
