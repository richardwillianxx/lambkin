import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type {
  AccountListItem,
  GuardianRelationship,
  MessageResponse,
  Paginated,
  PersonDetail,
  PersonListItem,
  PersonPayload,
  PersonRole,
  RecordStatus,
  VerificationChannel,
} from "@/lib/api/types";

export type PeopleFilters = {
  search?: string;
  congregationId?: number;
  role?: PersonRole;
  status?: RecordStatus;
};

export const peopleKeys = {
  all: ["people"] as const,
  list: (filters: PeopleFilters) => ["people", "list", filters] as const,
  detail: (id: number) => ["people", "detail", id] as const,
  accounts: (filters: { search?: string; status?: RecordStatus }) =>
    ["people", "accounts", filters] as const,
};

export function usePeople(filters: PeopleFilters = {}) {
  return useQuery({
    queryKey: peopleKeys.list(filters),
    queryFn: () => api<PersonListItem[]>("/people", { query: filters }),
    placeholderData: keepPreviousData,
  });
}

export const ADMIN_PAGE_SIZE = 20;

/** Lista paginada de pessoas (tela de administração). */
export function usePeoplePage(filters: PeopleFilters, page: number) {
  return useQuery({
    queryKey: [...peopleKeys.list(filters), "page", page],
    queryFn: () =>
      api<Paginated<PersonListItem>>("/people", {
        query: { ...filters, page, limit: ADMIN_PAGE_SIZE },
      }),
    placeholderData: keepPreviousData,
  });
}

/** Lista paginada de contas (tela de administração). */
export function useAccountsPage(
  filters: { search?: string; status?: RecordStatus },
  page: number,
) {
  return useQuery({
    queryKey: [...peopleKeys.accounts(filters), "page", page],
    queryFn: () =>
      api<Paginated<AccountListItem>>("/users", {
        query: { ...filters, page, limit: ADMIN_PAGE_SIZE },
      }),
    placeholderData: keepPreviousData,
  });
}

export function usePerson(id: number) {
  return useQuery({
    queryKey: peopleKeys.detail(id),
    queryFn: () => api<PersonDetail>(`/people/${id}`),
    enabled: Number.isFinite(id),
  });
}

export function useAccounts(
  filters: { search?: string; status?: RecordStatus } = {},
) {
  return useQuery({
    queryKey: peopleKeys.accounts(filters),
    queryFn: () => api<AccountListItem[]>("/users", { query: filters }),
    placeholderData: keepPreviousData,
  });
}

function useInvalidatePeople() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: peopleKeys.all });
}

export function useSavePerson() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: Partial<PersonPayload> & { id?: number }) =>
      id
        ? api<{ id: number }>(`/people/${id}`, {
            method: "PATCH",
            body: payload,
          })
        : api<{ id: number }>("/people", { method: "POST", body: payload }),
    onSuccess: invalidate,
  });
}

export function useCreateAccount() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: ({
      personId,
      ...payload
    }: {
      personId: number;
      username: string;
      password: string;
      isSystemAdmin?: boolean;
    }) => api(`/people/${personId}/account`, { method: "POST", body: payload }),
    onSuccess: invalidate,
  });
}

export function useUpdateAccount() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: ({
      personId,
      ...payload
    }: {
      personId: number;
      username?: string;
      isSystemAdmin?: boolean;
      status?: RecordStatus;
    }) =>
      api(`/people/${personId}/account`, { method: "PATCH", body: payload }),
    onSuccess: invalidate,
  });
}

export function useResetAccountPassword() {
  return useMutation({
    mutationFn: ({
      personId,
      newPassword,
    }: {
      personId: number;
      newPassword: string;
    }) =>
      api<MessageResponse>(`/people/${personId}/account/password`, {
        method: "POST",
        body: { newPassword },
      }),
  });
}

export function useMarkAccountVerified() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: ({
      personId,
      channel,
    }: {
      personId: number;
      channel: VerificationChannel;
    }) =>
      api<MessageResponse>(`/people/${personId}/account/verify`, {
        method: "POST",
        body: { channel },
      }),
    onSuccess: invalidate,
  });
}

export function useLinkGuardian() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: ({
      personId,
      guardianPersonId,
      relationship,
    }: {
      personId: number;
      guardianPersonId: number;
      relationship: GuardianRelationship;
    }) =>
      api(`/people/${personId}/guardians`, {
        method: "POST",
        body: { guardianPersonId, relationship },
      }),
    onSuccess: invalidate,
  });
}

export function useUnlinkGuardian() {
  const invalidate = useInvalidatePeople();
  return useMutation({
    mutationFn: ({
      personId,
      guardianPersonId,
    }: {
      personId: number;
      guardianPersonId: number;
    }) =>
      api<MessageResponse>(
        `/people/${personId}/guardians/${guardianPersonId}`,
        {
          method: "DELETE",
        },
      ),
    onSuccess: invalidate,
  });
}
