import type { PendingMedia } from "@/features/media/pending-media";
import {
  deleteMedia,
  MAX_MEDIA_PER_POST,
  uploadMedia,
} from "@/features/media/upload";
import { api, getErrorMessage } from "@/lib/api/client";

/**
 * Posições livres (1..MAX_MEDIA_PER_POST) em ordem crescente.
 * Preenche os buracos deixados por mídias removidas, porque a API só
 * aceita posições até o limite.
 */
export function freePositions(usedPositions: number[], count: number) {
  const used = new Set(usedPositions);
  const free: number[] = [];
  for (let position = 1; position <= MAX_MEDIA_PER_POST; position++) {
    if (free.length >= count) break;
    if (!used.has(position)) free.push(position);
  }
  return free;
}

/**
 * Envia os arquivos ao S3 e associa ao post na ordem escolhida.
 * Se algum arquivo falhar, os já enviados (ainda não associados) são removidos
 * e o erro é repassado; nada fica pela metade no post.
 */
export async function uploadAndAttach(
  postId: number,
  items: PendingMedia[],
  usedPositions: number[],
  onItemUpdate: (key: string, patch: Partial<PendingMedia>) => void,
) {
  const positions = freePositions(usedPositions, items.length);
  if (positions.length < items.length) {
    throw new Error(
      `Cada publicação pode ter até ${MAX_MEDIA_PER_POST} arquivos.`,
    );
  }

  const uploaded: { key: string; mediaId: number }[] = [];

  try {
    for (const item of items) {
      const media = await uploadMedia(item.file, (progress) =>
        onItemUpdate(item.key, { progress, error: undefined }),
      ).catch((error: unknown) => {
        onItemUpdate(item.key, { error: "Falhou" });
        throw error;
      });
      onItemUpdate(item.key, { progress: 1 });
      uploaded.push({ key: item.key, mediaId: media.id });
    }
  } catch (error) {
    await Promise.allSettled(
      uploaded.map((entry) => deleteMedia(entry.mediaId)),
    );
    throw new Error(getErrorMessage(error), { cause: error });
  }

  for (const [index, entry] of uploaded.entries()) {
    await api(`/posts/${postId}/media`, {
      method: "POST",
      body: { mediaId: entry.mediaId, position: positions[index] },
    });
  }
}
