import type { VideoAudience } from "@/features/videos/api";

export type VideoFieldsValue = {
  title: string;
  description: string;
  audience: VideoAudience;
  categoryIds: number[];
  featured: boolean;
};

/** Erro de validação local, antes de chamar a API. */
export function validateVideoFields(
  value: VideoFieldsValue,
  titleRequired: boolean,
) {
  if (titleRequired && !value.title.trim()) return "Escreva o título do vídeo.";
  if (value.categoryIds.length === 0)
    return "Escolha pelo menos uma categoria.";
  return null;
}
