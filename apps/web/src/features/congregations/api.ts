import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type { Congregation, RecordStatus } from "@/lib/api/types";

export const congregationKeys = {
  all: ["congregations"] as const,
};

export function useCongregations(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: congregationKeys.all,
    queryFn: () => api<Congregation[]>("/congregations"),
    staleTime: 5 * 60_000,
    enabled: options.enabled ?? true,
  });
}

export type CongregationPayload = {
  name: string;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  status?: RecordStatus;
};

export function useSaveCongregation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: Partial<CongregationPayload> & { id?: number }) =>
      id
        ? api<Congregation>(`/congregations/${id}`, {
            method: "PATCH",
            body: payload,
          })
        : api<Congregation>("/congregations", {
            method: "POST",
            body: payload,
          }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: congregationKeys.all }),
  });
}
