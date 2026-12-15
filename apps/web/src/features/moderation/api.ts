import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/app/providers/use-auth";
import { postKeys } from "@/features/posts/api";
import { api } from "@/lib/api/client";
import type {
  ReportGroup,
  ReportReason,
  ReportStatus,
  ReportTargetType,
} from "@/lib/api/types";
import { isAdmin } from "@/lib/permissions";

export const moderationKeys = {
  all: ["moderation"] as const,
  queue: (status: ReportStatus) => ["moderation", "queue", status] as const,
  pending: ["moderation", "pending"] as const,
};

export const reportReasonLabels: Record<ReportReason, string> = {
  OFFENSIVE: "Ofensivo ou desrespeitoso",
  INAPPROPRIATE: "Impróprio para a comunidade",
  SPAM: "Spam ou propaganda",
  PRIVACY: "Expõe alguém sem permissão",
  OTHER: "Outro motivo",
};

export function useReportContent() {
  return useMutation({
    mutationFn: (payload: {
      targetType: ReportTargetType;
      targetId: number;
      reason: ReportReason;
      details?: string;
    }) =>
      api<{ message: string }>("/reports", { method: "POST", body: payload }),
  });
}

/** Selo no menu de administração (só busca para admin). */
export function usePendingReportsCount() {
  const { user } = useAuth();
  return useQuery({
    queryKey: moderationKeys.pending,
    queryFn: () => api<{ count: number }>("/admin/reports/pending-count"),
    select: (data) => data.count,
    enabled: isAdmin(user),
    refetchInterval: 120_000,
  });
}

export function useReportQueue(status: ReportStatus) {
  return useQuery({
    queryKey: moderationKeys.queue(status),
    queryFn: () => api<ReportGroup[]>("/admin/reports", { query: { status } }),
  });
}

export function useResolveReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      targetType: ReportTargetType;
      targetId: number;
      action: "HIDE" | "KEEP";
    }) => api("/admin/reports/resolve", { method: "POST", body: payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: moderationKeys.all });
      queryClient.invalidateQueries({ queryKey: postKeys.all });
      queryClient.invalidateQueries({ queryKey: ["comments"] });
    },
  });
}
