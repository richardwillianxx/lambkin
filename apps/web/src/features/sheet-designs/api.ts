import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import type {
  BackgroundConfig,
  ConfigurableConfig,
  DesignKind,
} from "@/features/recitatives/print/design-config";
import { api, apiBlob } from "@/lib/api/client";

type DesignBase = {
  id: number;
  name: string;
  congregationId: number | null;
  congregationName: string | null;
  allCongregations: boolean;
  hasBackground: boolean;
  updatedAt: string;
  canManage: boolean;
};

export type SheetDesign =
  | (DesignBase & { kind: "CONFIGURABLE"; config: ConfigurableConfig })
  | (DesignBase & { kind: "BACKGROUND"; config: BackgroundConfig });

export type SheetDesignPayload = {
  name: string;
  kind: DesignKind;
  config: ConfigurableConfig | BackgroundConfig;
  allCongregations?: boolean;
};

export const sheetDesignKeys = {
  all: ["sheet-designs"] as const,
  detail: (id: number) => ["sheet-designs", id] as const,
  background: (id: number, version: string) =>
    ["sheet-designs", id, "background", version] as const,
};

export function useSheetDesigns() {
  return useQuery({
    queryKey: sheetDesignKeys.all,
    queryFn: () => api<SheetDesign[]>("/sheet-designs"),
  });
}

export function useSheetDesign(id: number) {
  return useQuery({
    queryKey: sheetDesignKeys.detail(id),
    queryFn: () => api<SheetDesign>(`/sheet-designs/${id}`),
    enabled: Number.isInteger(id) && id > 0,
  });
}

function useInvalidateDesigns() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: sheetDesignKeys.all });
}

export function useCreateSheetDesign() {
  const invalidate = useInvalidateDesigns();
  return useMutation({
    mutationFn: (payload: SheetDesignPayload) =>
      api<SheetDesign>("/sheet-designs", { method: "POST", body: payload }),
    onSuccess: invalidate,
  });
}

export function useUpdateSheetDesign() {
  const invalidate = useInvalidateDesigns();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: number;
      name?: string;
      config?: ConfigurableConfig | BackgroundConfig;
    }) =>
      api<SheetDesign>(`/sheet-designs/${id}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: invalidate,
  });
}

export function useUploadDesignBackground() {
  const invalidate = useInvalidateDesigns();
  return useMutation({
    mutationFn: ({ id, image }: { id: number; image: Blob }) => {
      const form = new FormData();
      form.append("image", image, "fundo.jpg");
      return api<SheetDesign>(`/sheet-designs/${id}/background`, {
        method: "PUT",
        body: form,
      });
    },
    onSuccess: invalidate,
  });
}

export function useDeleteSheetDesign() {
  const invalidate = useInvalidateDesigns();
  return useMutation({
    mutationFn: (id: number) =>
      api(`/sheet-designs/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

/**
 * Imagem de fundo como URL local (blob:), porque <img> não manda o token.
 * A versão (updatedAt) faz buscar de novo quando a imagem muda.
 */
export function useDesignBackgroundUrl(
  design: Pick<SheetDesign, "id" | "hasBackground" | "updatedAt"> | null,
) {
  const blob = useQuery({
    queryKey: sheetDesignKeys.background(
      design?.id ?? 0,
      design?.updatedAt ?? "",
    ),
    queryFn: () => apiBlob(`/sheet-designs/${design!.id}/background`),
    enabled: Boolean(design?.hasBackground),
    staleTime: Infinity,
  });
  const url = useMemo(
    () => (blob.data ? URL.createObjectURL(blob.data) : null),
    [blob.data],
  );

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );

  return design?.hasBackground ? url : null;
}
