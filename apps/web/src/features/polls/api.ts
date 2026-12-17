import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

export type ResultsVisibility = "ALWAYS" | "AFTER_VOTE" | "AFTER_CLOSE";

export type Poll = {
  id: number;
  congregationId: number;
  question: string;
  description: string | null;
  allowMultiple: boolean;
  resultsVisibility: ResultsVisibility;
  closesAt: string | null;
  closedAt: string | null;
  createdAt: string;
  createdBy: string;
  isOpen: boolean;
  hasVoted: boolean;
  myOptionIds: number[];
  canVote: boolean;
  canManage: boolean;
  canSeeResults: boolean;
  totalVoters: number | null;
  /** Votos de fora (pelo link público), quando dá para ver o resultado. */
  guestVoters: number | null;
  /** Só para quem gerencia: token do link público (null = desligado). */
  publicToken: string | null;
  /** Só para quem gerencia: quem votou de fora e o que escolheu. */
  guests: { name: string; optionIds: number[]; createdAt: string }[];
  options: {
    id: number;
    text: string;
    votes: number | null;
    percent: number | null;
  }[];
};

export type PollPayload = {
  question: string;
  description: string | null;
  options: string[];
  allowMultiple: boolean;
  resultsVisibility: ResultsVisibility;
  closesAt: string | null;
};

export const pollKeys = {
  all: ["polls"] as const,
  list: (status: "open" | "closed") => ["polls", "list", status] as const,
};

export const resultsVisibilityLabels: Record<ResultsVisibility, string> = {
  AFTER_VOTE: "Depois de votar",
  ALWAYS: "Sempre, mesmo sem votar",
  AFTER_CLOSE: "Só quando encerrar",
};

export function usePolls(status: "open" | "closed") {
  return useQuery({
    queryKey: pollKeys.list(status),
    queryFn: () => api<Poll[]>("/polls", { query: { status } }),
  });
}

function useInvalidatePolls() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: pollKeys.all });
}

export function useCreatePoll() {
  const invalidate = useInvalidatePolls();
  return useMutation({
    mutationFn: (payload: PollPayload) =>
      api<Poll>("/polls", { method: "POST", body: payload }),
    onSuccess: invalidate,
  });
}

export function useVotePoll() {
  const invalidate = useInvalidatePolls();
  return useMutation({
    mutationFn: ({
      pollId,
      optionIds,
    }: {
      pollId: number;
      optionIds: number[];
    }) =>
      api<Poll>(`/polls/${pollId}/vote`, {
        method: "POST",
        body: { optionIds },
      }),
    onSuccess: invalidate,
  });
}

export function useWithdrawVote() {
  const invalidate = useInvalidatePolls();
  return useMutation({
    mutationFn: (pollId: number) =>
      api<Poll>(`/polls/${pollId}/vote`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useClosePoll() {
  const invalidate = useInvalidatePolls();
  return useMutation({
    mutationFn: (pollId: number) =>
      api<Poll>(`/polls/${pollId}/close`, { method: "POST" }),
    onSuccess: invalidate,
  });
}

export function useDeletePoll() {
  const invalidate = useInvalidatePolls();
  return useMutation({
    mutationFn: (pollId: number) =>
      api(`/polls/${pollId}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useEnablePublicLink() {
  const invalidate = useInvalidatePolls();
  return useMutation({
    mutationFn: (pollId: number) =>
      api<Poll>(`/polls/${pollId}/public-link`, { method: "POST" }),
    onSuccess: invalidate,
  });
}

export function useDisablePublicLink() {
  const invalidate = useInvalidatePolls();
  return useMutation({
    mutationFn: (pollId: number) =>
      api<Poll>(`/polls/${pollId}/public-link`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

/** Endereço que pode ser mandado no WhatsApp para quem não tem conta. */
export function publicPollUrl(token: string) {
  return `${window.location.origin}/enquete/${token}`;
}

export type PublicPoll = {
  question: string;
  description: string | null;
  congregationName: string;
  allowMultiple: boolean;
  resultsVisibility: ResultsVisibility;
  closesAt: string | null;
  isOpen: boolean;
  voted: boolean;
  canSeeResults: boolean;
  totalVoters: number | null;
  options: {
    id: number;
    text: string;
    votes: number | null;
    percent: number | null;
  }[];
};
