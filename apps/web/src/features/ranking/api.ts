import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type { GeneralRanking } from "@/lib/api/types";

export function useGeneralRanking(congregationId?: number, limit = 50) {
  return useQuery({
    queryKey: ["ranking", congregationId ?? null, limit],
    queryFn: () =>
      api<GeneralRanking>("/ranking", { query: { congregationId, limit } }),
  });
}
