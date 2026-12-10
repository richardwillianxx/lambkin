import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type { AuditLog, Paginated } from "@/lib/api/types";

export type AuditFilters = {
  action?: string;
  entityType?: string;
  userId?: number;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
};

export function useAuditLogs(filters: AuditFilters) {
  return useQuery({
    queryKey: ["audit", filters],
    queryFn: () =>
      api<Paginated<AuditLog>>("/admin/audit-logs", { query: filters }),
    placeholderData: keepPreviousData,
  });
}
