import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/app/providers/use-auth";
import { api } from "@/lib/api/client";
import type { Paginated, PersonRole } from "@/lib/api/types";
import { isAdmin } from "@/lib/permissions";

export type InviteState = "ACTIVE" | "EXPIRED" | "USED_UP" | "REVOKED";

export type Invite = {
  id: number;
  congregation: { id: number; name: string };
  role: PersonRole;
  maxUses: number;
  uses: number;
  expiresAt: string;
  note: string | null;
  state: InviteState;
  pendingRequests: number;
  createdAt: string;
  createdBy: string;
};

export type InviteRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export type InviteRequest = {
  id: number;
  fullName: string;
  preferredName: string;
  birthDate: string;
  age: number;
  gender: "MALE" | "FEMALE";
  email: string;
  whatsapp: string | null;
  username: string;
  status: InviteRequestStatus;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  personId: number | null;
  role: PersonRole;
  congregation: { id: number; name: string };
  inviteNote: string | null;
};

export const inviteKeys = {
  all: ["invites"] as const,
  list: ["invites", "list"] as const,
  requests: (status: InviteRequestStatus) =>
    ["invites", "requests", status] as const,
  pending: ["invites", "pending"] as const,
};

/** Link completo para mandar para a pessoa. */
export function inviteLink(token: string) {
  return `${window.location.origin}/convite/${token}`;
}

export function useInvites() {
  return useQuery({
    queryKey: inviteKeys.list,
    queryFn: () => api<Invite[]>("/admin/invites"),
  });
}

export function useInviteRequests(status: InviteRequestStatus) {
  return useQuery({
    queryKey: inviteKeys.requests(status),
    queryFn: () =>
      api<Paginated<InviteRequest>>("/admin/invite-requests", {
        query: { status },
      }),
  });
}

/** Selo no menu da administração. */
export function usePendingInviteRequests() {
  const { user } = useAuth();
  return useQuery({
    queryKey: inviteKeys.pending,
    queryFn: () =>
      api<{ count: number }>("/admin/invite-requests/pending-count"),
    select: (data) => data.count,
    enabled: isAdmin(user),
    refetchInterval: 120_000,
  });
}

function useInvalidateInvites() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: inviteKeys.all });
    queryClient.invalidateQueries({ queryKey: ["people"] });
  };
}

export function useCreateInvite() {
  const invalidate = useInvalidateInvites();
  return useMutation({
    mutationFn: (payload: {
      congregationId: number;
      role: PersonRole;
      validDays: number;
      maxUses: number;
      note?: string;
    }) =>
      api<Invite & { token: string }>("/admin/invites", {
        method: "POST",
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useRevokeInvite() {
  const invalidate = useInvalidateInvites();
  return useMutation({
    mutationFn: (id: number) =>
      api<Invite>(`/admin/invites/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useDecideInviteRequest() {
  const invalidate = useInvalidateInvites();
  return useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number;
      action: "approve" | "reject";
    }) =>
      api<{ ok: boolean; personId?: number }>(
        `/admin/invite-requests/${id}/${action}`,
        { method: "POST" },
      ),
    onSuccess: invalidate,
  });
}
