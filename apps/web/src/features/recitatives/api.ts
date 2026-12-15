import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type {
  MessageResponse,
  Recitative,
  RecitativePayload,
} from "@/lib/api/types";

export const recitativeKeys = {
  all: ["recitatives"] as const,
  detail: (id: number) => ["recitatives", id] as const,
};

export function useRecitatives() {
  return useQuery({
    queryKey: recitativeKeys.all,
    queryFn: () => api<Recitative[]>("/recitatives"),
  });
}

export function useRecitative(id: number) {
  return useQuery({
    queryKey: recitativeKeys.detail(id),
    queryFn: () => api<Recitative>(`/recitatives/${id}`),
    enabled: Number.isFinite(id),
  });
}

export function useSaveRecitative() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: Partial<RecitativePayload> & { id?: number }) =>
      id
        ? api<Recitative>(`/recitatives/${id}`, {
            method: "PATCH",
            body: payload,
          })
        : api<Recitative>("/recitatives", { method: "POST", body: payload }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: recitativeKeys.all }),
  });
}

export function useDeleteRecitative() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api<MessageResponse>(`/recitatives/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: recitativeKeys.all }),
  });
}
