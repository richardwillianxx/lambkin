import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type {
  AttemptDetail,
  AttemptResult,
  MessageResponse,
  MyAttempt,
  QuizDetail,
  QuizListItem,
  QuizRankingEntry,
  QuizState,
  QuizStructurePayload,
} from "@/lib/api/types";

export const quizKeys = {
  all: ["quizzes"] as const,
  list: ["quizzes", "list"] as const,
  detail: (id: number) => ["quizzes", "detail", id] as const,
  myAttempts: (id: number) => ["quizzes", "detail", id, "my-attempts"] as const,
  attempt: (quizId: number, attemptId: number) =>
    ["quizzes", "detail", quizId, "attempt", attemptId] as const,
  ranking: (id: number, congregationId?: number) =>
    ["quizzes", "detail", id, "ranking", congregationId ?? null] as const,
};

export function useQuizzes() {
  return useQuery({
    queryKey: quizKeys.list,
    queryFn: () => api<QuizListItem[]>("/quizzes"),
  });
}

export function useQuiz(id: number) {
  return useQuery({
    queryKey: quizKeys.detail(id),
    queryFn: () => api<QuizDetail>(`/quizzes/${id}`),
    enabled: Number.isFinite(id),
  });
}

export function useMyAttempts(id: number, enabled = true) {
  return useQuery({
    queryKey: quizKeys.myAttempts(id),
    queryFn: () => api<MyAttempt[]>(`/quizzes/${id}/my-attempts`),
    enabled: enabled && Number.isFinite(id),
  });
}

export function useAttemptDetail(quizId: number, attemptId: number) {
  return useQuery({
    queryKey: quizKeys.attempt(quizId, attemptId),
    queryFn: () =>
      api<AttemptDetail>(`/quizzes/${quizId}/attempts/${attemptId}`),
    enabled: Number.isFinite(quizId) && Number.isFinite(attemptId),
  });
}

export function useQuizRanking(
  id: number,
  congregationId?: number,
  enabled = true,
) {
  return useQuery({
    queryKey: quizKeys.ranking(id, congregationId),
    queryFn: () =>
      api<QuizRankingEntry[]>(`/quizzes/${id}/ranking`, {
        query: { congregationId },
      }),
    enabled: enabled && Number.isFinite(id),
  });
}

function useInvalidateQuizzes() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: quizKeys.all });
    queryClient.invalidateQueries({ queryKey: ["ranking"] });
  };
}

export function useSaveQuiz() {
  const invalidate = useInvalidateQuizzes();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id?: number;
      title: string;
      description?: string | null;
      maxAttempts: number;
    }) =>
      id
        ? api<{ id: number }>(`/quizzes/${id}`, {
            method: "PATCH",
            body: payload,
          })
        : api<{ id: number }>("/quizzes", { method: "POST", body: payload }),
    onSuccess: invalidate,
  });
}

export function useSaveQuizStructure() {
  const invalidate = useInvalidateQuizzes();
  return useMutation({
    mutationFn: ({ id, ...payload }: QuizStructurePayload & { id: number }) =>
      api<QuizDetail>(`/quizzes/${id}/structure`, {
        method: "PUT",
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useChangeQuizState() {
  const invalidate = useInvalidateQuizzes();
  return useMutation({
    mutationFn: ({
      id,
      quizState,
    }: {
      id: number;
      quizState: Exclude<QuizState, "DRAFT">;
    }) => api(`/quizzes/${id}/state`, { method: "PATCH", body: { quizState } }),
    onSuccess: invalidate,
  });
}

export function useDeleteQuiz() {
  const invalidate = useInvalidateQuizzes();
  return useMutation({
    mutationFn: (id: number) =>
      api<MessageResponse>(`/quizzes/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useSubmitAttempt() {
  const invalidate = useInvalidateQuizzes();
  return useMutation({
    mutationFn: ({
      quizId,
      answers,
    }: {
      quizId: number;
      answers: { questionId: number; selectedOptionId: number }[];
    }) =>
      api<AttemptResult>(`/quizzes/${quizId}/attempts`, {
        method: "POST",
        body: { answers },
      }),
    onSuccess: invalidate,
  });
}

export type CancelReason = "LEFT_PAGE" | "TAB_HIDDEN" | "GAVE_UP";

/**
 * Cancela o quiz em andamento (a tentativa conta como usada).
 * keepalive: a requisição continua mesmo se a página estiver fechando.
 */
export function cancelQuizAttempt(quizId: number, reason: CancelReason) {
  return api<{ attemptsRemaining: number; recorded: boolean }>(
    `/quizzes/${quizId}/attempts/cancel`,
    { method: "POST", body: { reason }, keepalive: true },
  );
}
