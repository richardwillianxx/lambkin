import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

export type VideoAudience = "CHILDREN" | "YOUTH" | "ALL";
/** children: Crianças + Todos · recommended: Jovens + Todos · all: tudo. */
export type VideoTab = "children" | "recommended" | "all";

export type VideoCategory = {
  id: number;
  name: string;
  videoCount: number;
};

export type Video = {
  id: number;
  congregationId: number;
  youtubeId: string;
  title: string;
  description: string | null;
  channelName: string | null;
  audience: VideoAudience;
  featured: boolean;
  position: number;
  thumbnailUrl: string;
  watchUrl: string;
  categories: { id: number; name: string }[];
  createdBy: string;
  createdAt: string;
  canManage: boolean;
};

export type VideoPage = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: Video[];
  congregationId: number;
  canManage: boolean;
};

export type VideoLookup = {
  youtubeId: string;
  thumbnailUrl: string;
  watchUrl: string;
  title: string | null;
  channelName: string | null;
  found: boolean;
};

export type VideoPayload = {
  title?: string | null;
  description: string | null;
  audience: VideoAudience;
  categoryIds: number[];
  featured: boolean;
};

export type VideoFilters = {
  tab: VideoTab;
  categoryId?: number;
  search?: string;
  page?: number;
  limit?: number;
};

export const videoKeys = {
  all: ["videos"] as const,
  list: (filters: VideoFilters) => ["videos", "list", filters] as const,
  detail: (id: number) => ["videos", "detail", id] as const,
  categories: ["videos", "categories"] as const,
};

export function useVideos(filters: VideoFilters) {
  return useQuery({
    queryKey: videoKeys.list(filters),
    queryFn: () =>
      api<VideoPage>("/videos", {
        query: {
          tab: filters.tab,
          categoryId: filters.categoryId,
          search: filters.search || undefined,
          page: filters.page,
          limit: filters.limit,
        },
      }),
    placeholderData: (previous) => previous,
  });
}

export function useVideo(id: number) {
  return useQuery({
    queryKey: videoKeys.detail(id),
    queryFn: () => api<Video>(`/videos/${id}`),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useVideoCategories() {
  return useQuery({
    queryKey: videoKeys.categories,
    queryFn: () => api<VideoCategory[]>("/video-categories"),
  });
}

function useInvalidateVideos() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: videoKeys.all });
}

export function useLookupVideo() {
  return useMutation({
    mutationFn: (url: string) =>
      api<VideoLookup>("/videos/lookup", { query: { url } }),
    // O erro aparece embaixo do campo do link (sem toast).
    onError: () => undefined,
  });
}

export function useCreateVideo() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: (payload: VideoPayload & { url: string }) =>
      api<Video>("/videos", { method: "POST", body: payload }),
    onSuccess: invalidate,
  });
}

export function useUpdateVideo() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<VideoPayload> & { id: number }) =>
      api<Video>(`/videos/${id}`, { method: "PATCH", body: payload }),
    onSuccess: invalidate,
  });
}

export function useDeleteVideo() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: (id: number) => api(`/videos/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useReorderVideos() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: (ids: number[]) =>
      api("/videos/reorder", { method: "POST", body: { ids } }),
    onSuccess: invalidate,
  });
}

export function useCreateVideoCategory() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: (name: string) =>
      api<VideoCategory>("/video-categories", {
        method: "POST",
        body: { name },
      }),
    onSuccess: invalidate,
  });
}

export function useRenameVideoCategory() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      api<VideoCategory>(`/video-categories/${id}`, {
        method: "PATCH",
        body: { name },
      }),
    onSuccess: invalidate,
  });
}

export function useDeleteVideoCategory() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: (id: number) =>
      api(`/video-categories/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}
