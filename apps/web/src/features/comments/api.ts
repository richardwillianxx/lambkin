import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { postKeys } from "@/features/posts/api";
import { api } from "@/lib/api/client";
import type { CommentsPage, Post, PostComment } from "@/lib/api/types";

export const COMMENTS_PAGE_SIZE = 20;

export const commentKeys = {
  list: (postId: number) => ["comments", postId] as const,
};

/** Comentários em ordem de criação; "carregar mais" busca os seguintes. */
export function useComments(postId: number) {
  return useInfiniteQuery({
    queryKey: commentKeys.list(postId),
    queryFn: ({ pageParam }) =>
      api<CommentsPage>(`/posts/${postId}/comments`, {
        query: { limit: COMMENTS_PAGE_SIZE, after: pageParam },
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.items[lastPage.items.length - 1]?.id
        : undefined,
    enabled: Number.isFinite(postId),
  });
}

function bumpCommentCount(
  queryClient: ReturnType<typeof useQueryClient>,
  postId: number,
  delta: number,
) {
  const update = (post: Post) =>
    post.id === postId
      ? { ...post, commentCount: Math.max(0, post.commentCount + delta) }
      : post;

  queryClient.setQueriesData<InfiniteData<Post[]>>(
    { queryKey: ["posts", "feed"] },
    (data) =>
      data
        ? { ...data, pages: data.pages.map((page) => page.map(update)) }
        : data,
  );
  queryClient.setQueryData<Post>(postKeys.detail(postId), (post) =>
    post ? update(post) : post,
  );
}

export function useCreateComment(postId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: string) =>
      api<PostComment>(`/posts/${postId}/comments`, {
        method: "POST",
        body: { body },
      }),
    onSuccess: (comment) => {
      queryClient.setQueryData<InfiniteData<CommentsPage>>(
        commentKeys.list(postId),
        (data) => {
          if (!data) return data;
          const pages = [...data.pages];
          const last = pages[pages.length - 1];
          // Só acrescenta se a última página já foi carregada (sem "mais").
          if (!last.hasMore) {
            pages[pages.length - 1] = {
              ...last,
              items: [...last.items, comment],
            };
          }
          return { ...data, pages };
        },
      );
      bumpCommentCount(queryClient, postId, 1);
    },
  });
}

export function useDeleteComment(postId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: number) =>
      api(`/posts/${postId}/comments/${commentId}`, { method: "DELETE" }),
    onSuccess: (_data, commentId) => {
      queryClient.setQueryData<InfiniteData<CommentsPage>>(
        commentKeys.list(postId),
        (data) =>
          data
            ? {
                ...data,
                pages: data.pages.map((page) => ({
                  ...page,
                  items: page.items.filter((item) => item.id !== commentId),
                })),
              }
            : data,
      );
      bumpCommentCount(queryClient, postId, -1);
    },
  });
}
