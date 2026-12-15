import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import type { MessageResponse, Post, ReactionType } from "@/lib/api/types";

export const POSTS_PAGE_SIZE = 10;

export const postKeys = {
  all: ["posts"] as const,
  feed: (authorUserId?: number) =>
    ["posts", "feed", authorUserId ?? null] as const,
  detail: (id: number) => ["posts", "detail", id] as const,
  pinned: ["posts", "pinned"] as const,
  reacted: (type?: ReactionType) =>
    ["posts", "reacted", type ?? "all"] as const,
};

export type ReactedPost = {
  reactionId: number;
  reactionType: ReactionType;
  reactedAt: string;
  post: Post;
};

/** "Minhas curtidas": posts em que reagi, da reação mais recente. */
export function useReactedPosts(type?: ReactionType) {
  return useInfiniteQuery({
    queryKey: postKeys.reacted(type),
    queryFn: ({ pageParam }) =>
      api<ReactedPost[]>("/posts/reacted", {
        query: { limit: POSTS_PAGE_SIZE, before: pageParam, type },
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === POSTS_PAGE_SIZE
        ? lastPage[lastPage.length - 1].reactionId
        : undefined,
    staleTime: 60_000,
  });
}

/** Avisos fixados no topo do feed (da sua congregação; admin vê todos). */
export function usePinnedPosts() {
  return useQuery({
    queryKey: postKeys.pinned,
    queryFn: () => api<Post[]>("/posts/pinned"),
    staleTime: 60_000,
    refetchInterval: 45 * 60_000,
  });
}

export function usePinPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, until }: { postId: number; until: string }) =>
      api<Post>(`/posts/${postId}/pin`, { method: "POST", body: { until } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}

export function useUnpinPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (postId: number) =>
      api<Post>(`/posts/${postId}/pin`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}

export function useFeed(
  options: { authorUserId?: number; limit?: number } = {},
) {
  const limit = options.limit ?? POSTS_PAGE_SIZE;
  return useInfiniteQuery({
    queryKey: [...postKeys.feed(options.authorUserId), limit],
    queryFn: ({ pageParam }) =>
      api<Post[]>("/posts", {
        query: { limit, before: pageParam, authorUserId: options.authorUserId },
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === limit ? lastPage[lastPage.length - 1].id : undefined,
    // As URLs das mídias valem 1 h; recarrega antes de expirarem.
    staleTime: 60_000,
    refetchInterval: 45 * 60_000,
  });
}

export function usePost(id: number) {
  return useQuery({
    queryKey: postKeys.detail(id),
    queryFn: () => api<Post>(`/posts/${id}`),
    enabled: Number.isFinite(id),
    refetchInterval: 45 * 60_000,
  });
}

function patchPostEverywhere(
  queryClient: ReturnType<typeof useQueryClient>,
  postId: number,
  update: (post: Post) => Post,
) {
  queryClient.setQueriesData<InfiniteData<Post[]>>(
    { queryKey: ["posts", "feed"] },
    (data) =>
      data
        ? {
            ...data,
            pages: data.pages.map((page) =>
              page.map((post) => (post.id === postId ? update(post) : post)),
            ),
          }
        : data,
  );
  queryClient.setQueryData<Post>(postKeys.detail(postId), (post) =>
    post ? update(post) : post,
  );
}

/** Reage, troca a reação ou remove (quando reactionType é null). Atualização otimista. */
export function useReactToPost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      postId,
      reactionType,
    }: {
      postId: number;
      reactionType: ReactionType | null;
    }) =>
      reactionType
        ? api(`/posts/${postId}/reaction`, {
            method: "POST",
            body: { reactionType },
          })
        : api<MessageResponse>(`/posts/${postId}/reaction`, {
            method: "DELETE",
          }),
    onMutate: async ({ postId, reactionType }) => {
      await queryClient.cancelQueries({ queryKey: postKeys.all });
      const snapshot = queryClient.getQueriesData({ queryKey: postKeys.all });

      patchPostEverywhere(queryClient, postId, (post) => {
        const counts = { ...post.reactionCounts };
        if (post.myReaction) counts[post.myReaction] -= 1;
        if (reactionType) counts[reactionType] += 1;
        return {
          ...post,
          myReaction: reactionType,
          reactionCounts: counts,
          reactionTotal: counts.HEART + counts.CLAP,
        };
      });

      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      for (const [key, data] of context?.snapshot ?? []) {
        queryClient.setQueryData(key, data);
      }
    },
    // A lista "Minhas curtidas" muda quando reajo ou tiro a reação.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["posts", "reacted"] }),
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { caption: string; congregationId?: number }) =>
      api<{ id: number }>("/posts", { method: "POST", body: payload }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}

export function useUpdatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, caption }: { postId: number; caption: string }) =>
      api(`/posts/${postId}`, { method: "PATCH", body: { caption } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}

export function useDeletePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (postId: number) =>
      api<MessageResponse>(`/posts/${postId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}

export function useAttachMedia() {
  return useMutation({
    mutationFn: ({
      postId,
      mediaId,
      position,
    }: {
      postId: number;
      mediaId: number;
      position: number;
    }) =>
      api(`/posts/${postId}/media`, {
        method: "POST",
        body: { mediaId, position },
      }),
  });
}

export function useDetachMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, mediaId }: { postId: number; mediaId: number }) =>
      api<MessageResponse>(`/posts/${postId}/media/${mediaId}`, {
        method: "DELETE",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}
