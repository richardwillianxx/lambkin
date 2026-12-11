import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type { Dependent, MessageResponse, MyProfile } from "@/lib/api/types";

export const profileKeys = {
  me: ["me"] as const,
  dependents: ["me", "dependents"] as const,
};

export function useMyProfile() {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: () => api<MyProfile>("/me"),
  });
}

export function useMyDependents() {
  return useQuery({
    queryKey: profileKeys.dependents,
    queryFn: () => api<Dependent[]>("/me/dependents"),
  });
}

export type UpdateProfilePayload = Partial<{
  email: string | null;
  whatsapp: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
}>;

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      api<MyProfile>("/me", { method: "PATCH", body: payload }),
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.me, profile);
    },
  });
}

export function useChangeMyPassword() {
  return useMutation({
    mutationFn: (payload: { currentPassword: string; newPassword: string }) =>
      api<MessageResponse>("/me/password", { method: "POST", body: payload }),
  });
}

/** Termo vigente de autorização de imagem. Altere aqui ao publicar nova versão. */
export const IMAGE_TERMS_VERSION = "2026-01";

export function useAuthorizeImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (personId: number) =>
      api(`/image-authorizations/${personId}`, {
        method: "POST",
        body: { termsVersion: IMAGE_TERMS_VERSION },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["people"] });
    },
  });
}

export function useRevokeImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (personId: number) =>
      api<MessageResponse>(`/image-authorizations/${personId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["people"] });
    },
  });
}

export type ActiveSession = {
  id: number;
  browser: string;
  device: string;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
};

const sessionsKey = ["me", "sessions"] as const;

/** Onde estou conectado. */
export function useMySessions() {
  return useQuery({
    queryKey: sessionsKey,
    queryFn: () => api<ActiveSession[]>("/me/sessions"),
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api<{ ok: boolean }>(`/me/sessions/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sessionsKey }),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<{ revoked: number }>("/me/sessions/revoke-others", {
        method: "POST",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sessionsKey }),
  });
}
